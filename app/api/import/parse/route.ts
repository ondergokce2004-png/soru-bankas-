import { NextResponse } from 'next/server';
import { GoogleGenAI } from '@google/genai';
import { extractDocxContent } from '@/lib/import/docx-extractor';
import { verifyFirebaseTeacherRequest } from '@/lib/import/verify-firebase-teacher';
import { LIMITS } from '@/lib/firebase/schema-constants';

export const runtime = 'nodejs';
export const maxDuration = 120;

const ALLOWED_SUBJECTS = new Set([
  'matematik',
  'fen-bilimleri',
  'turkce',
  'sosyal-bilgiler',
  'ingilizce',
  'din-kulturu',
]);
const ALLOWED_DIFFICULTIES = new Set(['easy', 'medium', 'hard']);
const ALLOWED_OPTIONS = new Set(['A', 'B', 'C', 'D']);

const RESPONSE_SCHEMA = {
  type: 'object',
  properties: {
    questions: {
      type: 'array',
      description: 'Belgeden çıkarılan tüm çoktan seçmeli sorular.',
      items: {
        type: 'object',
        properties: {
          questionIndex: { type: 'integer', description: 'Sorunun sıradaki numarası (1, 2, 3...).' },
          pageNumber: { type: 'integer', description: 'Varsa sorunun bulunduğu sayfa numarası.' },
          prompt: {
            type: 'string',
            description:
              'Soru kökü, öncüller (I, II, III), varsa tablo satırları (| ... |) ve Unicode matematiksel ifadeler (x², √, a/b, π, °, ×, ÷, ≤, ≥).',
          },
          optionA: { type: 'string', description: 'A şıkkı metni (başında "A)" olmadan).' },
          optionB: { type: 'string', description: 'B şıkkı metni (başında "B)" olmadan).' },
          optionC: { type: 'string', description: 'C şıkkı metni (başında "C)" olmadan).' },
          optionD: { type: 'string', description: 'D şıkkı metni (başında "D)" olmadan).' },
          correctOption: {
            type: 'string',
            description: 'Belgede cevap anahtarı varsa A, B, C veya D; yoksa boş string "".',
          },
          explanation: {
            type: 'string',
            description: 'Belgede çözüm açıklaması varsa yaz; yoksa boş string "".',
          },
          suggestedSubjectSlug: {
            type: 'string',
            description:
              'En uygun ders kodu: matematik, fen-bilimleri, turkce, sosyal-bilgiler, ingilizce veya din-kulturu.',
          },
          suggestedDifficulty: {
            type: 'string',
            description: 'Tahmini zorluk: easy, medium veya hard.',
          },
          questionType: {
            type: 'string',
            description: 'topic_based veya beceri temelli/grafikli/uzun paragraflı ise next_gen.',
          },
          hasVisual: {
            type: 'boolean',
            description: 'Soru bir şekil, grafik, diyagram, harita, deney düzeneği veya gömülü görsel içeriyorsa true.',
          },
          visualDescription: {
            type: 'string',
            description: 'Varsa şeklin/grafiğin kısa Türkçe açıklaması.',
          },
          imageMarker: {
            type: 'string',
            description: 'Word belgesinden gelen [[GORSEL_N]] işaretleyicisi varsa aynen yaz; yoksa "".',
          },
          isIncomplete: {
            type: 'boolean',
            description: 'Seçeneklerden biri eksikse, soru metni yarım/okunamıyorsa veya kritik şekil eksikse true.',
          },
          warningReason: {
            type: 'string',
            description: 'Eksik/okunamayan/şüpheli bir durum varsa kısa Türkçe açıklama; yoksa "".',
          },
        },
        required: [
          'questionIndex',
          'prompt',
          'optionA',
          'optionB',
          'optionC',
          'optionD',
          'correctOption',
          'explanation',
          'suggestedSubjectSlug',
          'suggestedDifficulty',
          'questionType',
          'hasVisual',
          'isIncomplete',
        ],
      },
    },
  },
  required: ['questions'],
};

const SYSTEM_INSTRUCTION = [
  'Sen 7. Sınıf LGS (MEB müfredatı) için uzman bir soru ayrıştırma asistanısın.',
  'Görevin, verilen PDF veya Word (.docx) belgesindeki tüm çoktan seçmeli soruları eksiksiz tespit edip JSON şemasına uygun biçimde çıkarmaktır.',
  'Kurallar:',
  '1. Kesinlikle uydurma veya yeni soru ekleme; yalnızca belgede gerçekten var olan soruları çıkar.',
  '2. Türkçe karakterleri (ğ, Ğ, ş, Ş, ı, İ, ö, Ö, ü, Ü, ç, Ç) bozmadan koru.',
  '3. Matematiksel ifadeleri, kesirleri, üslü ve köklü ifadeleri okunaklı Unicode biçiminde koru (örn: 2x² + 3, √(16), (3/4), x̄, π, Δ, ∠, ⊥, ∥, °, ×, ÷, ≤, ≥, ≠).',
  '4. Tabloları soru metni içinde düzenli "| Sütun 1 | Sütun 2 |" satırları hâlinde koru.',
  '5. A, B, C, D şıklarını başlarındaki "A)", "A.", "B)" gibi harf öneklerini temizleyerek doğru alanlara ayır.',
  '6. Belgenin sonunda veya altında cevap anahtarı varsa ilgili sorunun correctOption alanını doldur; yoksa "" bırak.',
  '7. Word belgesinde [[GORSEL_1]], [[GORSEL_2]] gibi işaretleyiciler görürsen ilgili sorunun imageMarker alanına o işaretleyiciyi yaz ve hasVisual değerini true yap. Ayrıca metinde "aşağıdaki şekilde / grafikte / tabloda / görselde" geçen sorularda hasVisual: true yap.',
  '8. Herhangi bir şık eksikse, metin kesik/okunaksızsa isIncomplete: true ve warningReason alanında kısa Türkçe neden yaz.',
  '9. Çıktı yalnızca geçerli JSON olmalıdır.',
].join('\n');

function clampText(val: unknown, maxLen: number): string {
  if (typeof val !== 'string') return '';
  return val.trim().slice(0, maxLen);
}

function isValidPdfHeader(buf: Buffer): boolean {
  return buf.length >= 5 && buf.subarray(0, 5).toString('ascii') === '%PDF-';
}

function isValidZipHeader(buf: Buffer): boolean {
  return buf.length >= 4 && buf[0] === 0x50 && buf[1] === 0x4b && buf[2] === 0x03 && buf[3] === 0x04;
}

export interface ParsedQuestionResponseItem {
  questionIndex: number;
  pageNumber?: number;
  prompt: string;
  optionA: string;
  optionB: string;
  optionC: string;
  optionD: string;
  correctOption: '' | 'A' | 'B' | 'C' | 'D';
  explanation: string;
  suggestedSubjectSlug: 'matematik' | 'fen-bilimleri' | 'turkce' | 'ingilizce' | 'din-kulturu';
  suggestedDifficulty: 'easy' | 'medium' | 'hard';
  questionType: 'topic_based' | 'next_gen';
  hasVisual: boolean;
  visualDescription: string;
  imageMarker: string;
  isIncomplete: boolean;
  warningReason: string;
}

export async function POST(request: Request) {
  const authResult = await verifyFirebaseTeacherRequest(request);
  if (!authResult.ok) {
    return NextResponse.json({ error: authResult.message }, { status: authResult.status });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return NextResponse.json(
      {
        error:
          'Sunucuda soru tanıma servisi yapılandırılmamış. Lütfen GEMINI_API_KEY ayarını kontrol edin.',
      },
      { status: 500 }
    );
  }

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json({ error: 'Dosya yükleme verisi okunamadı.' }, { status: 400 });
  }

  const fileField = formData.get('file');
  if (!(fileField instanceof File)) {
    return NextResponse.json({ error: 'Lütfen bir Word (.docx) veya PDF (.pdf) dosyası seçin.' }, { status: 400 });
  }

  const rawName = (fileField.name || 'dosya').trim().slice(0, LIMITS.IMPORT_FILE_NAME_MAX);
  const lowerName = rawName.toLowerCase();
  const isPdf = lowerName.endsWith('.pdf');
  const isDocx = lowerName.endsWith('.docx');

  if (!isPdf && !isDocx) {
    return NextResponse.json(
      { error: 'Yalnızca Word (.docx) ve PDF (.pdf) dosyaları desteklenmektedir. Eski .doc dosyalarını .docx olarak kaydedin.' },
      { status: 400 }
    );
  }

  if (fileField.size <= 0) {
    return NextResponse.json({ error: 'Seçilen dosya boş görünüyor.' }, { status: 400 });
  }

  if (fileField.size > LIMITS.IMPORT_FILE_MAX_BYTES) {
    const maxMb = Math.round(LIMITS.IMPORT_FILE_MAX_BYTES / (1024 * 1024));
    return NextResponse.json(
      { error: `Dosya boyutu en fazla ${maxMb} MB olabilir.` },
      { status: 400 }
    );
  }

  const arrayBuffer = await fileField.arrayBuffer();
  const buffer = Buffer.from(arrayBuffer);

  if (isPdf && !isValidPdfHeader(buffer)) {
    return NextResponse.json(
      { error: 'Dosya uzantısı .pdf ancak içerik geçerli bir PDF belgesi değil.' },
      { status: 400 }
    );
  }
  if (isDocx && !isValidZipHeader(buffer)) {
    return NextResponse.json(
      { error: 'Dosya uzantısı .docx ancak içerik geçerli bir Word belgesi değil.' },
      { status: 400 }
    );
  }

  const ai = new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });

  const embeddedImages: Record<string, { mimeType: 'image/png' | 'image/jpeg'; fileName: string; dataUrl: string }> = {};
  let inputBlocks: Array<Record<string, unknown>> = [];

  if (isPdf) {
    const pdfBase64 = buffer.toString('base64');
    inputBlocks = [
      {
        type: 'document',
        mime_type: 'application/pdf',
        data: pdfBase64,
      },
      {
        type: 'text',
        text: `Dosya adı: ${rawName}\nBu PDF belgesindeki tüm 7. sınıf LGS çoktan seçmeli soruları eksiksiz ayrıştır, seçenekleri A/B/C/D olarak ayır, matematiksel ifadeleri/kesirleri/üsleri/köklü ifadeleri ve tabloları koru.`,
      },
    ];
  } else {
    let extracted;
    try {
      extracted = extractDocxContent(buffer);
    } catch (err) {
      return NextResponse.json(
        {
          error:
            err instanceof Error
              ? err.message
              : 'Word (.docx) dosyası çözümlenemedi.',
        },
        { status: 400 }
      );
    }

    if (!extracted.text && extracted.images.length === 0) {
      return NextResponse.json(
        { error: 'Word dosyasında okunabilir soru metni veya görsel bulunamadı.' },
        { status: 400 }
      );
    }

    for (const img of extracted.images) {
      embeddedImages[img.marker] = {
        mimeType: img.mimeType,
        fileName: img.fileName,
        dataUrl: `data:${img.mimeType};base64,${img.base64}`,
      };
    }

    const imageListSummary =
      extracted.images.length > 0
        ? `\nBelgede bulunan gömülü görseller: ${extracted.images.map((i) => i.marker).join(', ')}`
        : '';

    inputBlocks = [
      {
        type: 'text',
        text: `Dosya adı: ${rawName}${imageListSummary}\n\nBelge Metni:\n${extracted.text.slice(0, 60_000)}`,
      },
    ];

    for (const img of extracted.images.slice(0, 8)) {
      inputBlocks.push({
        type: 'text',
        text: `Görsel referansı: ${img.marker}`,
      });
      inputBlocks.push({
        type: 'image',
        mime_type: img.mimeType,
        data: img.base64,
      });
    }
  }

  try {
    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      system_instruction: SYSTEM_INSTRUCTION,
      input: inputBlocks as never,
      generation_config: {
        thinking_level: 'low',
      },
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: RESPONSE_SCHEMA,
      },
    });

    const rawTextResponse = interaction.output_text?.trim() ?? '';
    const rawJson = rawTextResponse
      .replace(/^```(?:json)?\s*/i, '')
      .replace(/\s*```$/i, '')
      .trim();
    if (!rawJson) {
      return NextResponse.json(
        { error: 'Dosya analiz edildi ancak okunabilir bir yanıt alınamadı. Lütfen daha net bir dosya ile tekrar deneyin.' },
        { status: 502 }
      );
    }

    let parsed: { questions?: unknown[] };
    try {
      parsed = JSON.parse(rawJson) as { questions?: unknown[] };
    } catch {
      return NextResponse.json(
        { error: 'Model yanıtı JSON olarak ayrıştırılamadı. Lütfen dosyayı tekrar yükleyin.' },
        { status: 502 }
      );
    }

    const rawQuestions = Array.isArray(parsed.questions) ? parsed.questions.slice(0, 100) : [];
    const questions: ParsedQuestionResponseItem[] = rawQuestions.map((item, idx) => {
      const obj = (typeof item === 'object' && item !== null ? item : {}) as Record<string, unknown>;
      const prompt = clampText(obj.prompt, LIMITS.QUESTION_PROMPT_MAX);
      const optionA = clampText(obj.optionA, LIMITS.OPTION_MAX);
      const optionB = clampText(obj.optionB, LIMITS.OPTION_MAX);
      const optionC = clampText(obj.optionC, LIMITS.OPTION_MAX);
      const optionD = clampText(obj.optionD, LIMITS.OPTION_MAX);

      const rawCorrect = clampText(obj.correctOption, 4).toUpperCase();
      const correctOption = (ALLOWED_OPTIONS.has(rawCorrect) ? rawCorrect : '') as '' | 'A' | 'B' | 'C' | 'D';

      const rawSubject = clampText(obj.suggestedSubjectSlug, 32).toLowerCase();
      const suggestedSubjectSlug = (
        ALLOWED_SUBJECTS.has(rawSubject) ? rawSubject : 'matematik'
      ) as ParsedQuestionResponseItem['suggestedSubjectSlug'];

      const rawDiff = clampText(obj.suggestedDifficulty, 16).toLowerCase();
      const suggestedDifficulty = (
        ALLOWED_DIFFICULTIES.has(rawDiff) ? rawDiff : 'medium'
      ) as ParsedQuestionResponseItem['suggestedDifficulty'];

      const questionType =
        clampText(obj.questionType, 20) === 'next_gen' ? 'next_gen' : 'topic_based';

      const rawPage = Number(obj.pageNumber);
      const pageNumber = Number.isFinite(rawPage) && rawPage >= 1 && rawPage <= 500 ? Math.round(rawPage) : undefined;

      const rawMarker = clampText(obj.imageMarker, 32);
      const imageMarker = rawMarker && embeddedImages[rawMarker] ? rawMarker : '';
      const hasVisual = Boolean(obj.hasVisual) || Boolean(imageMarker);

      const missingParts: string[] = [];
      if (prompt.length < LIMITS.QUESTION_PROMPT_MIN) missingParts.push('Soru metni kısa veya okunamadı');
      if (!optionA) missingParts.push('A şıkkı eksik');
      if (!optionB) missingParts.push('B şıkkı eksik');
      if (!optionC) missingParts.push('C şıkkı eksik');
      if (!optionD) missingParts.push('D şıkkı eksik');

      const modelIncomplete = Boolean(obj.isIncomplete);
      const isIncomplete = modelIncomplete || missingParts.length > 0;
      const modelWarning = clampText(obj.warningReason, LIMITS.IMPORT_WARNING_MAX);
      const warningReason =
        modelWarning || (missingParts.length > 0 ? missingParts.join(', ') : '');

      return {
        questionIndex: idx + 1,
        ...(pageNumber !== undefined ? { pageNumber } : {}),
        prompt,
        optionA,
        optionB,
        optionC,
        optionD,
        correctOption,
        explanation: clampText(obj.explanation, LIMITS.EXPLANATION_MAX),
        suggestedSubjectSlug,
        suggestedDifficulty,
        questionType,
        hasVisual,
        visualDescription: clampText(obj.visualDescription, LIMITS.IMPORT_VISUAL_DESC_MAX),
        imageMarker,
        isIncomplete,
        warningReason,
      };
    });

    return NextResponse.json({
      fileName: rawName,
      fileType: isPdf ? 'pdf' : 'docx',
      totalDetected: questions.length,
      questions,
      embeddedImages,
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
            ? 'Soru tanıma servisi geçici olarak yoğun (kota sınırı). Lütfen kısa süre sonra tekrar deneyin.'
            : status === 502
            ? 'Soru tanıma servisi erişim doğrulamasından geçemedi. Lütfen Settings > Secrets altındaki API anahtarını kontrol edin.'
            : 'Dosya işlenirken beklenmeyen bir hata oluştu. Dosyanın şifresiz ve okunabilir olduğundan emin olun.',
      },
      { status }
    );
  }
}
