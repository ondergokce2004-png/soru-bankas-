import { NextResponse } from 'next/server';
import { GoogleGenAI } from '@google/genai';
import { verifyFirebaseTeacherRequest } from '@/lib/import/verify-firebase-teacher';
import { LIMITS } from '@/lib/firebase/schema-constants';

export const runtime = 'nodejs';
export const maxDuration = 60;

const ALLOWED_OPTIONS = new Set(['A', 'B', 'C', 'D']);
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

const ALLOWED_DIAGRAM_TYPES = new Set(['number_line', 'bar_chart', 'fraction_bar', 'rectangle', 'triangle', 'flow_steps']);

const SOLVE_SCHEMA = {
  type: 'object',
  properties: {
    explanation: {
      type: 'string',
      description: 'Öğrencinin kolayca anlayabileceği, sade ve başlıklandırılmış adımlarla (Adım 1: ..., Adım 2: ..., Sonuç: ...) Türkçe çözüm metni. Markdown (**) veya HTML kullanma.',
    },
    suggestedCorrectOption: { type: 'string', description: 'Sorunun doğru seçeneği: yalnızca A, B, C veya D.' },
    diagram: {
      type: 'object',
      description: 'Çözümü kolaylaştıracak bir sayı doğrusu, sütun grafiği, kesir çubuğu, dikdörtgen, üçgen veya akış şeması gerekiyorsa doldur.',
      properties: {
        type: { type: 'string' },
        title: { type: 'string' },
        note: { type: 'string' },
        min: { type: 'number' },
        max: { type: 'number' },
        points: { type: 'array', items: { type: 'object', properties: { value: { type: 'number' }, label: { type: 'string' } } } },
        items: { type: 'array', items: { type: 'object', properties: { label: { type: 'string' }, value: { type: 'number' } } } },
        numerator: { type: 'number' },
        denominator: { type: 'number' },
        widthLabel: { type: 'string' },
        heightLabel: { type: 'string' },
        baseLabel: { type: 'string' },
        steps: { type: 'array', items: { type: 'string' } },
      },
    },
  },
  required: ['explanation', 'suggestedCorrectOption'],
};

const SYSTEM_INSTRUCTION = [
  'Sen deneyimli, sabırlı ve sade anlatımlı bir ortaokul (5–8. sınıf) öğretmenisin.',
  'Görevin, verilen çoktan seçmeli soruyu ÖNCE kendi başına doğru çözmek ve öğrencinin hiç zorlanmadan anlayabileceği, BASİT, AÇIK ve BAŞLIKLI ADIMLARLA Türkçe çözüm yazmaktır.',
  '1. Karmaşık cümleler kurma; günlük, sade ve öğrenci dostu dil kullan. Asla HTML veya markdown (** / ##) kullanma.',
  '2. Her adımı MUTLAKA başlığıyla başlat: "Adım 1: Soruyu Anlayalım", "Adım 2: ...", "Adım 3: ...", "Sonuç: Doğru cevap [A/B/C/D] seçeneğidir."',
  '3. Matematik ve fen ifadelerinde okunaklı Unicode simgeler kullan: ×, ÷, =, ≠, ≈, ≤, ≥, √, π, °, ², ³, ½, ¼, Δ, ∠.',
  '4. Görsel verilmişse şekil, grafik, tablo veya sayı doğrusunu dikkatlice okuyarak kullan.',
  '5. Şekil veya şema çözümü kolaylaştırıyorsa diagram alanını doldur; gerek yoksa boş bırak.',
  '6. Tüm işlemleri en az iki kez kontrol et. Öğretmenin seçtiği cevap yanlışsa suggestedCorrectOption alanına doğru seçeneği yaz.',
  '7. Uzunluk sınırı yoktur; gereksiz uzatmadan açık ve anlaşılır yaz.',
  '8. Çıktı yalnızca geçerli JSON olmalıdır.',
].join('\n');

function sanitizeDiagramSpec(raw: unknown): Record<string, unknown> | null {
  if (!raw || typeof raw !== 'object') return null;
  const d = raw as Record<string, unknown>;
  const type = typeof d.type === 'string' ? d.type.trim() : '';
  if (!ALLOWED_DIAGRAM_TYPES.has(type)) return null;
  const title = clampText(d.title, 72) || 'Çözüm Şeması';
  const note = clampText(d.note, 90);
  if (type === 'number_line') {
    const min = Number(d.min);
    const max = Number(d.max);
    const points = (Array.isArray(d.points) ? d.points : []).slice(0, 6).map((p) => ({ value: Number((p as Record<string, unknown>)?.value), label: clampText((p as Record<string, unknown>)?.label, 20) })).filter((p) => Number.isFinite(p.value) && p.label.length > 0);
    return Number.isFinite(min) && Number.isFinite(max) && max > min && points.length > 0 ? { type, title, min, max, points } : null;
  }
  if (type === 'bar_chart') {
    const items = (Array.isArray(d.items) ? d.items : []).slice(0, 7).map((it) => ({ label: clampText((it as Record<string, unknown>)?.label, 16), value: Number((it as Record<string, unknown>)?.value) })).filter((it) => it.label.length > 0 && Number.isFinite(it.value));
    return items.length > 0 ? { type, title, items } : null;
  }
  if (type === 'fraction_bar') {
    const numerator = Number(d.numerator);
    const denominator = Number(d.denominator);
    return Number.isFinite(numerator) && Number.isFinite(denominator) && denominator >= 1 ? { type, title, numerator, denominator, ...(note ? { note } : {}) } : null;
  }
  if (type === 'rectangle') {
    const widthLabel = clampText(d.widthLabel, 28);
    const heightLabel = clampText(d.heightLabel, 24);
    return widthLabel && heightLabel ? { type, title, widthLabel, heightLabel, ...(note ? { note } : {}) } : null;
  }
  if (type === 'triangle') {
    const baseLabel = clampText(d.baseLabel, 28);
    const heightLabel = clampText(d.heightLabel, 20);
    return baseLabel && heightLabel ? { type, title, baseLabel, heightLabel, ...(note ? { note } : {}) } : null;
  }
  if (type === 'flow_steps') {
    const steps = (Array.isArray(d.steps) ? d.steps : []).slice(0, 4).map((s) => clampText(s, 72)).filter(Boolean);
    return steps.length >= 2 ? { type, title, steps } : null;
  }
  return null;
}

function clampText(val: unknown, maxLen: number): string {
  if (typeof val !== 'string') return '';
  return val.trim().slice(0, maxLen);
}

function isPng(buf: Buffer): boolean {
  return (
    buf.length >= 8 &&
    buf[0] === 0x89 &&
    buf[1] === 0x50 &&
    buf[2] === 0x4e &&
    buf[3] === 0x47
  );
}

function isJpeg(buf: Buffer): boolean {
  return buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
}

function isWebp(buf: Buffer): boolean {
  return (
    buf.length >= 12 &&
    buf.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buf.subarray(8, 12).toString('ascii') === 'WEBP'
  );
}

export async function POST(request: Request) {
  const authResult = await verifyFirebaseTeacherRequest(request);
  if (!authResult.ok) {
    return NextResponse.json({ error: authResult.message }, { status: authResult.status });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return NextResponse.json(
      { error: 'Sunucuda yapay zeka çözüm servisi yapılandırılmamış.' },
      { status: 500 }
    );
  }

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json({ error: 'Gönderilen soru verileri okunamadı.' }, { status: 400 });
  }

  const gradeLevelRaw = Number.parseInt(clampText(formData.get('gradeLevel'), 4), 10);
  const gradeLevel = Number.isFinite(gradeLevelRaw) && gradeLevelRaw >= 1 && gradeLevelRaw <= 12 ? gradeLevelRaw : 7;
  const subjectName = clampText(formData.get('subjectName'), LIMITS.SUBJECT_NAME_MAX);
  const unitTitle = clampText(formData.get('unitTitle'), LIMITS.UNIT_TITLE_MAX);
  const topicTitle = clampText(formData.get('topicTitle'), LIMITS.TOPIC_TITLE_SNAPSHOT_MAX);
  const outcomeText = clampText(formData.get('outcomeText'), LIMITS.OUTCOME_TEXT_MAX);
  const prompt = clampText(formData.get('prompt'), LIMITS.QUESTION_PROMPT_MAX);
  const optionA = clampText(formData.get('optionA'), LIMITS.OPTION_MAX);
  const optionB = clampText(formData.get('optionB'), LIMITS.OPTION_MAX);
  const optionC = clampText(formData.get('optionC'), LIMITS.OPTION_MAX);
  const optionD = clampText(formData.get('optionD'), LIMITS.OPTION_MAX);
  const rawCorrect = clampText(formData.get('correctOption'), 4).toUpperCase();
  const teacherCorrectOption = ALLOWED_OPTIONS.has(rawCorrect) ? rawCorrect : '';

  if (prompt.length < LIMITS.QUESTION_PROMPT_MIN) {
    return NextResponse.json(
      { error: `Çözüm üretmek için soru metni en az ${LIMITS.QUESTION_PROMPT_MIN} karakter olmalıdır.` },
      { status: 400 }
    );
  }

  const contentBlocks: Array<Record<string, unknown>> = [];

  const imageField = formData.get('image');
  if (imageField instanceof File && imageField.size > 0) {
    if (imageField.size > MAX_IMAGE_BYTES) {
      return NextResponse.json(
        { error: 'Çözüme gönderilen görsel en fazla 5 MB olabilir.' },
        { status: 400 }
      );
    }
    const buf = Buffer.from(await imageField.arrayBuffer());
    let detectedMime: 'image/png' | 'image/jpeg' | 'image/webp' | null = null;
    if (isPng(buf)) detectedMime = 'image/png';
    else if (isJpeg(buf)) detectedMime = 'image/jpeg';
    else if (isWebp(buf)) detectedMime = 'image/webp';

    if (detectedMime) {
      contentBlocks.push({
        type: 'image',
        mime_type: detectedMime,
        data: buf.toString('base64'),
      });
    }
  }

  const questionTextParts = [
    `Sınıf Düzeyi: ${gradeLevel}. Sınıf`,
    subjectName ? `Ders: ${subjectName}` : '',
    unitTitle ? `Ünite: ${unitTitle}` : '',
    topicTitle ? `Konu: ${topicTitle}` : '',
    outcomeText ? `Kazanım: ${outcomeText}` : '',
    '',
    'Soru Metni:',
    prompt,
    '',
    'Seçenekler:',
    optionA ? `A) ${optionA}` : 'A) (boş)',
    optionB ? `B) ${optionB}` : 'B) (boş)',
    optionC ? `C) ${optionC}` : 'C) (boş)',
    optionD ? `D) ${optionD}` : 'D) (boş)',
    '',
    teacherCorrectOption
      ? `Öğretmenin işaretlediği cevap: ${teacherCorrectOption} (lütfen bunu bağımsız çözerek doğrula)`
      : 'Öğretmen henüz doğru cevabı işaretlemedi.',
    '',
    'Bu soruyu adım adım, ayrıntılı ve çok anlaşılır şekilde çöz.',
  ].filter((line, idx, arr) => line !== '' || (idx > 0 && arr[idx - 1] !== ''));

  contentBlocks.push({
    type: 'text',
    text: questionTextParts.join('\n'),
  });

  const ai = new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });

  try {
    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      system_instruction: SYSTEM_INSTRUCTION,
      input: contentBlocks as never,
      generation_config: {
        thinking_level: 'medium',
      },
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: SOLVE_SCHEMA,
      },
    });

    const rawTextResponse = interaction.output_text?.trim() ?? '';
    const rawJson = rawTextResponse
      .replace(/^```(?:json)?\s*/i, '')
      .replace(/\s*```$/i, '')
      .trim();

    if (!rawJson) {
      return NextResponse.json(
        { error: 'Yapay zekadan çözüm metni alınamadı. Lütfen tekrar deneyin.' },
        { status: 502 }
      );
    }

    let parsed: Record<string, unknown>;
    try {
      parsed = JSON.parse(rawJson) as Record<string, unknown>;
    } catch {
      return NextResponse.json(
        { error: 'Üretilen çözüm ayrıştırılamadı. Lütfen tekrar deneyin.' },
        { status: 502 }
      );
    }

    const explanation = clampText(parsed.explanation, LIMITS.EXPLANATION_MAX)
      .replace(/\*\*(.*?)\*\*/g, '$1')
      .replace(/^#{1,4}\s+/gm, '');

    if (explanation.length < LIMITS.EXPLANATION_MIN) {
      return NextResponse.json(
        { error: 'Üretilen çözüm yetersiz görünüyor. Soruyu daha açık yazıp tekrar deneyin.' },
        { status: 422 }
      );
    }

    const rawSuggested = clampText(parsed.suggestedCorrectOption, 4).toUpperCase();
    const suggestedCorrectOption = (
      ALLOWED_OPTIONS.has(rawSuggested) ? rawSuggested : teacherCorrectOption || ''
    ) as '' | 'A' | 'B' | 'C' | 'D';

    const diagram = sanitizeDiagramSpec(parsed.diagram);

    return NextResponse.json({
      explanation,
      suggestedCorrectOption,
      answerMismatch: Boolean(
        teacherCorrectOption &&
        suggestedCorrectOption &&
        teacherCorrectOption !== suggestedCorrectOption
      ),
      diagram,
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : '';
    const status =
      msg.includes('429') || msg.includes('RESOURCE_EXHAUSTED')
        ? 429
        : msg.includes('403') || msg.includes('PERMISSION_DENIED') || msg.includes('API_KEY_INVALID')
        ? 502
        : 500;

    return NextResponse.json(
      {
        error:
          status === 429
            ? 'Yapay zeka çözüm servisi geçici olarak yoğun (kota sınırı). Lütfen kısa süre sonra tekrar deneyin.'
            : status === 502
            ? 'Yapay zeka servisi erişim doğrulamasından geçemedi.'
            : 'Ayrıntılı çözüm üretilirken beklenmeyen bir hata oluştu. Lütfen tekrar deneyin.',
      },
      { status }
    );
  }
}
