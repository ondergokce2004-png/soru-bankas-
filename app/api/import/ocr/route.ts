import { NextResponse } from 'next/server';
import { GoogleGenAI } from '@google/genai';
import { verifyFirebaseTeacherRequest } from '@/lib/import/verify-firebase-teacher';
import { LIMITS } from '@/lib/firebase/schema-constants';

export const runtime = 'nodejs';
export const maxDuration = 60;

const ALLOWED_OPTIONS = new Set(['A', 'B', 'C', 'D']);
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const MAX_PDF_BYTES = 10 * 1024 * 1024;

const OCR_SCHEMA = {
  type: 'object',
  properties: {
    prompt: {
      type: 'string',
      description:
        'Görseldeki veya PDF sayfasındaki soru kökü, öncüller (I, II, III), tablolar (| ... |) ve Unicode matematik ifadeleri (x², √, a/b, π, °, ×, ÷, ≤, ≥). Şık harflerini (A, B, C, D) burada tekrar etme.',
    },
    optionA: { type: 'string', description: 'Varsa A şıkkı metni (başında "A)" olmadan); yoksa "".' },
    optionB: { type: 'string', description: 'Varsa B şıkkı metni (başında "B)" olmadan); yoksa "".' },
    optionC: { type: 'string', description: 'Varsa C şıkkı metni (başında "C)" olmadan); yoksa "".' },
    optionD: { type: 'string', description: 'Varsa D şıkkı metni (başında "D)" olmadan); yoksa "".' },
    correctOption: {
      type: 'string',
      description: 'Görselde işaretli veya belirtilen cevap anahtarı varsa A, B, C veya D; yoksa "".',
    },
    explanation: {
      type: 'string',
      description: 'Görselde çözüm metni varsa yaz; yoksa "".',
    },
    hasVisual: {
      type: 'boolean',
      description: 'Metin dışında şekil, grafik, tablo çizimi, geometri şekli, harita veya deney düzeneği içeriyorsa true; yalnızca düz metin ise false.',
    },
    rawText: {
      type: 'string',
      description: 'Görseldeki okunan tüm metnin birebir düzenli hâli.',
    },
  },
  required: [
    'prompt',
    'optionA',
    'optionB',
    'optionC',
    'optionD',
    'correctOption',
    'explanation',
    'hasVisual',
    'rawText',
  ],
};

const SYSTEM_INSTRUCTION = [
  'Sen 7. Sınıf LGS soruları için yüksek doğruluklu bir OCR (görselden metin tanıma) asistanısın.',
  'Görevin, verilen görseldeki veya PDF sayfasındaki metni eksiksiz, Türkçe karakterleri (ğ, Ğ, ş, Ş, ı, İ, ö, Ö, ü, Ü, ç, Ç) bozmadan ve matematiksel ifadeleri (x², x³, √, π, °, ×, ÷, ≤, ≥, ≠, (a/b), Δ, ∠, ⊥, ∥) okunaklı Unicode biçiminde metne dönüştürmektir.',
  'Kurallar:',
  '1. Kesinlikle uydurma veya yeni metin ekleme; yalnızca görselde/belgede gerçekten görünen yazıları aktar.',
  '2. Tablo varsa "| Sütun 1 | Sütun 2 |" biçiminde düzenli satırlar hâlinde koru.',
  '3. Görselde A), B), C), D) seçenekleri varsa bunları optionA/optionB/optionC/optionD alanlarına ayır ve soru metninde (prompt) tekrarlama.',
  '4. Eğer görsel yalnızca bir soru parçası, paragraf veya formül ise prompt alanına o metni yaz ve şıkları "" bırak.',
  '5. Görselde yalnızca yazı/metin varsa hasVisual: false; geometri şekli, grafik, diyagram, deney düzeneği veya fotoğraf varsa hasVisual: true yap.',
  '6. Çıktı yalnızca geçerli JSON olmalıdır.',
].join('\n');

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

function isPdf(buf: Buffer): boolean {
  return buf.length >= 5 && buf.subarray(0, 5).toString('ascii') === '%PDF-';
}

export async function POST(request: Request) {
  const authResult = await verifyFirebaseTeacherRequest(request);
  if (!authResult.ok) {
    return NextResponse.json({ error: authResult.message }, { status: authResult.status });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return NextResponse.json(
      { error: 'Sunucuda görselden metin tanıma servisi yapılandırılmamış.' },
      { status: 500 }
    );
  }

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json({ error: 'Gönderilen dosya okunamadı.' }, { status: 400 });
  }

  const fileField = formData.get('file');
  if (!(fileField instanceof File)) {
    return NextResponse.json(
      { error: 'Lütfen metne dönüştürülecek bir görsel veya PDF dosyası gönderin.' },
      { status: 400 }
    );
  }

  if (fileField.size <= 0) {
    return NextResponse.json({ error: 'Gönderilen dosya boş görünüyor.' }, { status: 400 });
  }

  const buffer = Buffer.from(await fileField.arrayBuffer());
  const lowerName = (fileField.name || '').toLowerCase();
  const mime = (fileField.type || '').toLowerCase();

  const looksLikePdf = mime === 'application/pdf' || lowerName.endsWith('.pdf') || isPdf(buffer);
  let inputBlock: Record<string, unknown>;

  if (looksLikePdf) {
    if (fileField.size > MAX_PDF_BYTES) {
      return NextResponse.json(
        { error: 'Tek soru okuma için PDF boyutu en fazla 10 MB olabilir.' },
        { status: 400 }
      );
    }
    if (!isPdf(buffer)) {
      return NextResponse.json(
        { error: 'Dosya geçerli bir PDF belgesi değil.' },
        { status: 400 }
      );
    }
    inputBlock = {
      type: 'document',
      mime_type: 'application/pdf',
      data: buffer.toString('base64'),
    };
  } else {
    if (fileField.size > MAX_IMAGE_BYTES) {
      return NextResponse.json(
        { error: 'Görsel boyutu en fazla 5 MB olabilir.' },
        { status: 400 }
      );
    }
    let detectedMime: 'image/png' | 'image/jpeg' | 'image/webp' | null = null;
    if (isPng(buffer)) detectedMime = 'image/png';
    else if (isJpeg(buffer)) detectedMime = 'image/jpeg';
    else if (isWebp(buffer)) detectedMime = 'image/webp';

    if (!detectedMime) {
      return NextResponse.json(
        { error: 'Yalnızca PNG, JPG, WebP görselleri veya PDF dosyaları desteklenmektedir.' },
        { status: 400 }
      );
    }
    inputBlock = {
      type: 'image',
      mime_type: detectedMime,
      data: buffer.toString('base64'),
    };
  }

  const ai = new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });

  try {
    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      system_instruction: SYSTEM_INSTRUCTION,
      input: [
        inputBlock,
        {
          type: 'text',
          text: 'Bu görsel/belge içindeki soru metnini, matematiksel ifadeleri, tabloyu ve varsa A, B, C, D seçeneklerini birebir oku.',
        },
      ] as never,
      generation_config: {
        thinking_level: 'low',
      },
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: OCR_SCHEMA,
      },
    });

    const rawTextResponse = interaction.output_text?.trim() ?? '';
    const rawJson = rawTextResponse
      .replace(/^```(?:json)?\s*/i, '')
      .replace(/\s*```$/i, '')
      .trim();
    if (!rawJson) {
      return NextResponse.json(
        { error: 'Görselden okunabilir bir metin alınamadı. Daha net bir ekran görüntüsü ile tekrar deneyin.' },
        { status: 502 }
      );
    }

    let parsed: Record<string, unknown>;
    try {
      parsed = JSON.parse(rawJson) as Record<string, unknown>;
    } catch {
      return NextResponse.json(
        { error: 'Okunan metin ayrıştırılamadı. Lütfen tekrar deneyin.' },
        { status: 502 }
      );
    }

    const rawText = clampText(parsed.rawText, LIMITS.QUESTION_PROMPT_MAX);
    const prompt = clampText(parsed.prompt, LIMITS.QUESTION_PROMPT_MAX) || rawText;
    const optionA = clampText(parsed.optionA, LIMITS.OPTION_MAX);
    const optionB = clampText(parsed.optionB, LIMITS.OPTION_MAX);
    const optionC = clampText(parsed.optionC, LIMITS.OPTION_MAX);
    const optionD = clampText(parsed.optionD, LIMITS.OPTION_MAX);
    const rawCorrect = clampText(parsed.correctOption, 4).toUpperCase();
    const correctOption = (ALLOWED_OPTIONS.has(rawCorrect) ? rawCorrect : '') as '' | 'A' | 'B' | 'C' | 'D';
    const explanation = clampText(parsed.explanation, LIMITS.EXPLANATION_MAX);
    const hasVisual = Boolean(parsed.hasVisual);

    if (!prompt && !optionA && !optionB && !optionC && !optionD) {
      return NextResponse.json(
        { error: 'Görselde okunabilir bir yazı tespit edilemedi.' },
        { status: 422 }
      );
    }

    return NextResponse.json({
      prompt,
      optionA,
      optionB,
      optionC,
      optionD,
      correctOption,
      explanation,
      hasVisual,
      rawText,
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
            ? 'Metin tanıma servisi geçici olarak yoğun (kota sınırı). Lütfen kısa süre sonra tekrar deneyin.'
            : status === 502
            ? 'Metin tanıma servisi erişim doğrulamasından geçemedi.'
            : 'Görsel/PDF okunurken beklenmeyen bir hata oluştu. Lütfen tekrar deneyin.',
      },
      { status }
    );
  }
}
