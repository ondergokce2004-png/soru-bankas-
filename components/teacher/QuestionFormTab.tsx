'use client';

import { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  ClipboardPaste,
  Eye,
  ImagePlus,
  Loader2,
  PenSquare,
  RefreshCw,
  Save,
  ScanText,
  Sparkles,
  Trash2,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import { getOutcomesByTopic, getTopicsByUnit, getUnitsBySubject } from '@/lib/services/curriculum-repository';
import { ALLOWED_OPTIONS, LIMITS } from '@/lib/firebase/schema-constants';
import {
  createQuestionInFirestore,
  updateQuestionInFirestore,
  type AnswerOptionKey,
  type FirestoreQuestion,
  type QuestionDifficultyKey,
  type QuestionTypeKey,
  type QuestionVisibilityKey,
} from '@/lib/firebase/firestore-service';
import {
  deleteQuestionImage,
  uploadQuestionImage,
  validateQuestionImageFile,
} from '@/lib/firebase/storage-service';
import {
  getQuestionImageDataUrl,
  isFirestoreImageUrl,
} from '@/lib/firebase/question-image-store';
import { NEXT_GEN_SUBTYPES, type NextGenSubtype } from '@/lib/data/next-gen';
import QuestionEditorToolbar from '@/components/teacher/QuestionEditorToolbar';
import { QuestionImage } from '@/components/ui/QuestionImage';
import { readJsonSafely } from '@/lib/http/safe-json';
import {
  DEFAULT_EDITOR_FIELD_STYLE,
  applyBulletList,
  applyCaseTransform,
  applyIndentChange,
  applyLineSort,
  applyMultiLevelList,
  applyNumberedList,
  buildBorderClassName,
  buildEditorInlineStyle,
  formatWithParagraphMarks,
  stripUnicodeFormatting,
  toggleScriptText,
  type BulletStyleMode,
  type CaseTransformMode,
  type EditorFieldStyle,
  type MultiLevelStyleMode,
  type NumberStyleMode,
} from '@/lib/editor/text-format-utils';
import { renderSolutionDiagramToPng, type SolutionDiagramSpec } from '@/lib/editor/solution-diagram';
import { DEFAULT_GRADES } from '@/lib/data/curriculum/grades';
import type { GradeLevelItem, Subject, SubjectSlug } from '@/lib/types';

interface QuestionFormTabProps {
  subjects: Subject[];
  grades?: GradeLevelItem[];
  subjectsByGrade?: Record<number, Subject[]>;
  firebaseUser: User | null;
  isAdmin?: boolean;
  editingQuestion?: FirestoreQuestion | null;
  onSaved: (warningMessage?: string) => Promise<void>;
  onCancelEdit?: () => void;
  onGoToMyQuestions?: () => void;
  onGoToCurriculum?: () => void;
}

const DIFFICULTY_OPTIONS: Array<{
  key: QuestionDifficultyKey;
  label: string;
  activeClass: string;
  idleClass: string;
}> = [
  {
    key: 'easy',
    label: 'KOLAY',
    activeClass: 'bg-emerald-700 text-white border-emerald-700',
    idleClass: 'bg-white text-emerald-800 border-slate-300 hover:border-emerald-600 hover:bg-emerald-50/50',
  },
  {
    key: 'medium',
    label: 'ORTA',
    activeClass: 'bg-[#1D4ED8] text-white border-[#1D4ED8]',
    idleClass: 'bg-white text-[#1D4ED8] border-slate-300 hover:border-[#1D4ED8] hover:bg-blue-50/50',
  },
  {
    key: 'hard',
    label: 'ZOR',
    activeClass: 'bg-amber-700 text-white border-amber-700',
    idleClass: 'bg-white text-amber-800 border-slate-300 hover:border-amber-600 hover:bg-amber-50/50',
  },
];

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

async function normalizeClipboardImageBlob(blob: Blob): Promise<File | null> {
  if (
    (blob.type === 'image/png' || blob.type === 'image/jpeg') &&
    blob.size <= 3.5 * 1024 * 1024
  ) {
    const ext = blob.type === 'image/png' ? 'png' : 'jpg';
    return new File([blob], `pdf-gorsel-${Date.now()}.${ext}`, { type: blob.type });
  }
  if (!blob.type.startsWith('image/') && blob.type !== '') return null;

  // Desteklenmeyen veya çok büyük ekran görüntülerini canvas ile optimize edilmiş PNG/JPG'ye dönüştür
  const objectUrl = URL.createObjectURL(blob);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Görsel okunamadı'));
      el.src = objectUrl;
    });
    const maxDim = 2200;
    const natW = img.naturalWidth || 800;
    const natH = img.naturalHeight || 600;
    const scale = Math.min(1, maxDim / Math.max(natW, natH));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(natW * scale));
    canvas.height = Math.max(1, Math.round(natH * scale));
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    const pngBlob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob((res) => resolve(res), 'image/png')
    );
    if (pngBlob && pngBlob.size <= 4.5 * 1024 * 1024) {
      return new File([pngBlob], `pdf-gorsel-${Date.now()}.png`, { type: 'image/png' });
    }
    const jpgBlob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob((res) => resolve(res), 'image/jpeg', 0.9)
    );
    if (!jpgBlob) return null;
    return new File([jpgBlob], `pdf-gorsel-${Date.now()}.jpg`, { type: 'image/jpeg' });
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

function dataUrlToImageBlob(dataUrl: string): Blob | null {
  try {
    const match = dataUrl.match(/^data:(image\/(?:png|jpeg|jpg|webp));base64,(.+)$/i);
    if (!match) return null;
    const mime = match[1].toLowerCase() === 'image/jpg' ? 'image/jpeg' : match[1].toLowerCase();
    const binary = atob(match[2]);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) {
      bytes[i] = binary.charCodeAt(i);
    }
    return new Blob([bytes], { type: mime });
  } catch {
    return null;
  }
}

function isPdfLikeFile(file: File | null | undefined): boolean {
  if (!file) return false;
  return file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
}

function isImageLikeFile(file: File | null | undefined): boolean {
  if (!file) return false;
  if (file.type.startsWith('image/')) return true;
  return /\.(png|jpe?g|webp|bmp|gif)$/i.test(file.name);
}

function createPastedPdfFile(pdfBlob: Blob): File {
  return new File([pdfBlob], `pdf-yapistir-${Date.now()}.pdf`, { type: 'application/pdf' });
}

function extractClipboardMedia(data: DataTransfer | null): { pdfFile: File | null; imageBlob: Blob | null } {
  if (!data) return { pdfFile: null, imageBlob: null };

  // 1) Önce clipboardData.files kontrolü (Windows Dosya Gezgini, Adobe Reader, Edge)
  if (data.files && data.files.length > 0) {
    for (let i = 0; i < data.files.length; i += 1) {
      const f = data.files[i];
      if (isPdfLikeFile(f)) return { pdfFile: f, imageBlob: null };
    }
    for (let i = 0; i < data.files.length; i += 1) {
      const f = data.files[i];
      if (isImageLikeFile(f)) return { pdfFile: null, imageBlob: f };
    }
  }

  // 2) clipboardData.items kontrolü (Ekran Alıntısı Aracı, Chrome, macOS Preview)
  let imageBlob: Blob | null = null;
  if (data.items && data.items.length > 0) {
    for (let i = 0; i < data.items.length; i += 1) {
      const item = data.items[i];
      if (item.kind !== 'file') continue;
      const f = item.getAsFile();
      if (!f) continue;
      if (isPdfLikeFile(f)) return { pdfFile: f, imageBlob: null };
      if (!imageBlob && isImageLikeFile(f)) {
        imageBlob = f;
      }
    }
  }
  if (imageBlob) return { pdfFile: null, imageBlob };

  // 3) HTML içeriğindeki gömülü data:image/... görselini kontrol et (Word / PDF HTML kopyası)
  try {
    const html = data.getData('text/html');
    if (html) {
      const srcMatch = html.match(/src=["'](data:image\/(?:png|jpeg|jpg|webp);base64,[^"']+)["']/i);
      if (srcMatch?.[1]) {
        const htmlBlob = dataUrlToImageBlob(srcMatch[1]);
        if (htmlBlob) return { pdfFile: null, imageBlob: htmlBlob };
      }
    }
  } catch {
    // getData bazı tarayıcılarda kısıtlı olabilir
  }

  return { pdfFile: null, imageBlob: null };
}

export default function QuestionFormTab({
  subjects,
  grades,
  subjectsByGrade,
  firebaseUser,
  isAdmin = false,
  editingQuestion,
  onSaved,
  onCancelEdit,
  onGoToMyQuestions,
  onGoToCurriculum,
}: QuestionFormTabProps) {
  const availableGrades = grades && grades.length > 0 ? grades : DEFAULT_GRADES;
  const [gradeLevel, setGradeLevel] = useState<number>(editingQuestion?.gradeLevel ?? 7);
  const activeSubjects = subjectsByGrade?.[gradeLevel] ?? subjects;

  const initialSubject: SubjectSlug =
    editingQuestion?.subjectSlug ?? activeSubjects[0]?.slug ?? subjects[0]?.slug ?? 'matematik';
  const [subjectSlug, setSubjectSlug] = useState<SubjectSlug>(initialSubject);
  const activeSubjectSlug: SubjectSlug = activeSubjects.some((s) => s.slug === subjectSlug)
    ? subjectSlug
    : activeSubjects[0]?.slug ?? subjectSlug;
  const units = getUnitsBySubject(activeSubjects, activeSubjectSlug);
  const [unitId, setUnitId] = useState<string>(editingQuestion?.unitId ?? units[0]?.id ?? '');
  const activeUnitId = units.some((u) => u.id === unitId) ? unitId : units[0]?.id ?? '';
  const topics = getTopicsByUnit(activeSubjects, activeSubjectSlug, activeUnitId);
  const [topicId, setTopicId] = useState<string>(editingQuestion?.topicId ?? topics[0]?.id ?? '');
  const activeTopicId = topics.some((t) => t.id === topicId) ? topicId : topics[0]?.id ?? '';
  const outcomes = getOutcomesByTopic(activeSubjects, activeSubjectSlug, activeUnitId, activeTopicId);
  const [outcomeId, setOutcomeId] = useState<string>(editingQuestion?.outcomeId ?? outcomes[0]?.id ?? '');
  const activeOutcomeId = outcomes.some((o) => o.id === outcomeId) ? outcomeId : '';

  const [questionType, setQuestionType] = useState<QuestionTypeKey>(editingQuestion?.questionType ?? 'topic_based');
  const [nextGenSubtype, setNextGenSubtype] = useState<NextGenSubtype | ''>(editingQuestion?.nextGenSubtype ?? '');
  const [difficulty, setDifficulty] = useState<QuestionDifficultyKey | ''>(editingQuestion?.difficulty ?? '');
  const [visibility, setVisibility] = useState<QuestionVisibilityKey>(editingQuestion?.visibility ?? 'public');
  const [prompt, setPrompt] = useState(editingQuestion?.prompt ?? '');
  const [optionA, setOptionA] = useState(editingQuestion?.optionA ?? '');
  const [optionB, setOptionB] = useState(editingQuestion?.optionB ?? '');
  const [optionC, setOptionC] = useState(editingQuestion?.optionC ?? '');
  const [optionD, setOptionD] = useState(editingQuestion?.optionD ?? '');
  const [correctOption, setCorrectOption] = useState<AnswerOptionKey>(editingQuestion?.correctOption ?? 'A');
  const [explanation, setExplanation] = useState(editingQuestion?.explanation ?? '');

  // Görsel state
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const ocrFileInputRef = useRef<HTMLInputElement | null>(null);
  const promptRef = useRef<HTMLTextAreaElement | null>(null);
  const explanationRef = useRef<HTMLTextAreaElement | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [localPreviewUrl, setLocalPreviewUrl] = useState<string | null>(null);
  const [existingImageUrl, setExistingImageUrl] = useState<string | null>(editingQuestion?.imageUrl ?? null);
  const [existingImagePath, setExistingImagePath] = useState<string | null>(editingQuestion?.imagePath ?? null);
  const [removeExistingImage, setRemoveExistingImage] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const [promptDragActive, setPromptDragActive] = useState(false);
  const [imageError, setImageError] = useState<string | null>(null);
  const [pasteNotice, setPasteNotice] = useState<string | null>(null);
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const [ocrLoading, setOcrLoading] = useState(false);
  const [ocrNotice, setOcrNotice] = useState<string | null>(null);
  const [ocrError, setOcrError] = useState<string | null>(null);

  // Editör modu, aktif alan ve Word şerit biçimlendirme durumu
  const [editorMode, setEditorMode] = useState<'edit' | 'preview'>('edit');
  const [activeField, setActiveField] = useState<'prompt' | 'explanation'>('prompt');
  const [promptStyle, setPromptStyle] = useState<EditorFieldStyle>(DEFAULT_EDITOR_FIELD_STYLE);
  const [explanationStyle, setExplanationStyle] = useState<EditorFieldStyle>(DEFAULT_EDITOR_FIELD_STYLE);
  const [formatPainterStyle, setFormatPainterStyle] = useState<EditorFieldStyle | null>(null);
  const [showMarks, setShowMarks] = useState(false);
  const [sortDescending, setSortDescending] = useState(false);

  // Yapay zeka ayrıntılı çözüm durumu ve çözüm görseli
  const [solveLoading, setSolveLoading] = useState(false);
  const [solveNotice, setSolveNotice] = useState<string | null>(null);
  const [solveError, setSolveError] = useState<string | null>(null);
  const [solveSuggestedOption, setSolveSuggestedOption] = useState<AnswerOptionKey | null>(null);
  const [solutionImageFile, setSolutionImageFile] = useState<File | null>(null);
  const [solutionPreviewUrl, setSolutionPreviewUrl] = useState<string | null>(null);
  const [existingSolutionImageUrl, setExistingSolutionImageUrl] = useState<string | null>(
    editingQuestion?.solutionImageUrl ?? null
  );
  const [existingSolutionImagePath, setExistingSolutionImagePath] = useState<string | null>(
    editingQuestion?.solutionImagePath ?? null
  );
  const [removeExistingSolutionImage, setRemoveExistingSolutionImage] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  useEffect(() => {
    return () => {
      if (localPreviewUrl) {
        URL.revokeObjectURL(localPreviewUrl);
      }
    };
  }, [localPreviewUrl]);

  useEffect(() => {
    return () => {
      if (solutionPreviewUrl) {
        URL.revokeObjectURL(solutionPreviewUrl);
      }
    };
  }, [solutionPreviewUrl]);

  const selectedSubject = activeSubjects.find((s) => s.slug === activeSubjectSlug);
  const selectedUnit = units.find((u) => u.id === activeUnitId);
  const selectedTopic = topics.find((t) => t.id === activeTopicId);
  const selectedOutcome = outcomes.find((o) => o.id === activeOutcomeId);
  const activePreviewUrl = localPreviewUrl ?? (!removeExistingImage ? existingImageUrl : null);
  const activeSolutionPreviewUrl =
    solutionPreviewUrl ?? (!removeExistingSolutionImage ? existingSolutionImageUrl : null);

  const handleGradeChange = (nextGrade: number) => {
    setGradeLevel(nextGrade);
    const nextSubjects = subjectsByGrade?.[nextGrade] ?? subjects;
    const nextSubj = nextSubjects.some((s) => s.slug === activeSubjectSlug)
      ? activeSubjectSlug
      : nextSubjects[0]?.slug ?? 'matematik';
    setSubjectSlug(nextSubj);
    const nextUnits = getUnitsBySubject(nextSubjects, nextSubj);
    const nextUnit = nextUnits[0]?.id ?? '';
    setUnitId(nextUnit);
    const nextTopics = getTopicsByUnit(nextSubjects, nextSubj, nextUnit);
    const nextTopic = nextTopics[0]?.id ?? '';
    setTopicId(nextTopic);
    const nextOutcomes = getOutcomesByTopic(nextSubjects, nextSubj, nextUnit, nextTopic);
    setOutcomeId(nextOutcomes[0]?.id ?? '');
  };

  const handleSubjectChange = (nextSlug: SubjectSlug) => {
    setSubjectSlug(nextSlug);
    const nextUnits = getUnitsBySubject(activeSubjects, nextSlug);
    const nextUnit = nextUnits[0]?.id ?? '';
    setUnitId(nextUnit);
    const nextTopics = getTopicsByUnit(activeSubjects, nextSlug, nextUnit);
    const nextTopic = nextTopics[0]?.id ?? '';
    setTopicId(nextTopic);
    const nextOutcomes = getOutcomesByTopic(activeSubjects, nextSlug, nextUnit, nextTopic);
    setOutcomeId(nextOutcomes[0]?.id ?? '');
  };

  const handleUnitChange = (nextUnit: string) => {
    setUnitId(nextUnit);
    const nextTopics = getTopicsByUnit(activeSubjects, activeSubjectSlug, nextUnit);
    const nextTopic = nextTopics[0]?.id ?? '';
    setTopicId(nextTopic);
    const nextOutcomes = getOutcomesByTopic(activeSubjects, activeSubjectSlug, nextUnit, nextTopic);
    setOutcomeId(nextOutcomes[0]?.id ?? '');
  };

  const handleTopicChange = (nextTopic: string) => {
    setTopicId(nextTopic);
    const nextOutcomes = getOutcomesByTopic(activeSubjects, activeSubjectSlug, activeUnitId, nextTopic);
    setOutcomeId(nextOutcomes[0]?.id ?? '');
  };

  const applySelectedFile = (file: File | null | undefined, noticeMessage?: string) => {
    if (!file) return;
    setImageError(null);
    setPasteNotice(null);
    const validationMsg = validateQuestionImageFile(file);
    if (validationMsg) {
      setImageError(validationMsg);
      if (fileInputRef.current) fileInputRef.current.value = '';
      return;
    }
    if (localPreviewUrl) {
      URL.revokeObjectURL(localPreviewUrl);
    }
    setSelectedFile(file);
    setLocalPreviewUrl(URL.createObjectURL(file));
    setRemoveExistingImage(false);
    if (noticeMessage) {
      setPasteNotice(noticeMessage);
    }
  };

  const handleRemoveImage = () => {
    if (localPreviewUrl) {
      URL.revokeObjectURL(localPreviewUrl);
    }
    setSelectedFile(null);
    setLocalPreviewUrl(null);
    setImageError(null);
    setPasteNotice(null);
    if (existingImageUrl) {
      setRemoveExistingImage(true);
    }
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleDrop = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.stopPropagation();
    setDragActive(false);
    const file = event.dataTransfer.files?.[0];
    if (!file) return;
    applySelectedFile(file, 'Görsel sürükle-bırak ile soru editörüne eklendi.');
    if (!validateQuestionImageFile(file)) {
      void runPromptOcr(file, { attachAsImage: false });
    }
  };

  const runPromptOcr = async (file: File, options: { attachAsImage: boolean }) => {
    setOcrError(null);
    setOcrNotice(null);

    if (!firebaseUser) {
      setOcrError('Görsel veya PDF içindeki metni okuyabilmek için Google öğretmen hesabınızla oturum açın.');
      return;
    }

    const isPdfFile = file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
    if (options.attachAsImage && !isPdfFile) {
      applySelectedFile(
        file,
        'Yapıştırılan görsel soru görseli olarak da eklendi (metin okuma başlatıldı).'
      );
    }

    setOcrLoading(true);
    try {
      const idToken = await firebaseUser.getIdToken();
      const formData = new FormData();
      formData.append('file', file);

      const res = await fetch('/api/import/ocr', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${idToken}`,
        },
        body: formData,
      });

      const data = await readJsonSafely<{
        prompt?: string;
        optionA?: string;
        optionB?: string;
        optionC?: string;
        optionD?: string;
        correctOption?: '' | 'A' | 'B' | 'C' | 'D';
        explanation?: string;
        hasVisual?: boolean;
        error?: string;
      }>(res);

      if (!res.ok) {
        throw new Error(data.error || 'Görseldeki metin okunamadı.');
      }

      const detectedPrompt = (data.prompt || '').trim();
      if (detectedPrompt) {
        setPrompt((prev) => {
          const base = prev.trim();
          const merged = base ? `${base}\n\n${detectedPrompt}` : detectedPrompt;
          return merged.slice(0, LIMITS.QUESTION_PROMPT_MAX);
        });
      }

      const filledOptions: string[] = [];
      if (data.optionA && !optionA.trim()) {
        setOptionA(data.optionA.slice(0, LIMITS.OPTION_MAX));
        filledOptions.push('A');
      }
      if (data.optionB && !optionB.trim()) {
        setOptionB(data.optionB.slice(0, LIMITS.OPTION_MAX));
        filledOptions.push('B');
      }
      if (data.optionC && !optionC.trim()) {
        setOptionC(data.optionC.slice(0, LIMITS.OPTION_MAX));
        filledOptions.push('C');
      }
      if (data.optionD && !optionD.trim()) {
        setOptionD(data.optionD.slice(0, LIMITS.OPTION_MAX));
        filledOptions.push('D');
      }

      if (data.correctOption && ['A', 'B', 'C', 'D'].includes(data.correctOption)) {
        setCorrectOption(data.correctOption);
      }

      if (data.explanation && !explanation.trim()) {
        setExplanation(data.explanation.slice(0, LIMITS.EXPLANATION_MAX));
      }

      const notes: string[] = [
        isPdfFile
          ? 'PDF içindeki metin başarıyla algılandı ve soru metni alanına eklendi.'
          : 'Görseldeki metin başarıyla algılandı ve soru metni alanına eklendi.',
      ];
      if (filledOptions.length > 0) {
        notes.push(`${filledOptions.join(', ')} şıkları da otomatik dolduruldu.`);
      }
      if (!isPdfFile && options.attachAsImage && data.hasVisual === false) {
        notes.push('Görselde şekil bulunamadı; yalnızca metni tutmak isterseniz alttaki görseli Kaldır ile silebilirsiniz.');
      }
      setOcrNotice(notes.join(' '));
      setActiveField('prompt');
    } catch (err) {
      setOcrError(
        err instanceof Error && err.message
          ? err.message
          : 'Görsel/PDF metne dönüştürülürken bir hata oluştu.'
      );
    } finally {
      setOcrLoading(false);
    }
  };

  const handlePromptPaste = async (event: React.ClipboardEvent<HTMLTextAreaElement>) => {
    const { pdfFile, imageBlob } = extractClipboardMedia(event.clipboardData);

    if (!pdfFile && !imageBlob) {
      // Normal metin yapıştırmasına müdahale etme
      return;
    }

    event.preventDefault();
    event.stopPropagation();

    if (pdfFile) {
      await runPromptOcr(pdfFile, { attachAsImage: false });
      return;
    }

    if (imageBlob) {
      try {
        const normalized = await normalizeClipboardImageBlob(imageBlob);
        if (!normalized) {
          setOcrError('Panodaki görsel desteklenen PNG/JPG biçimine dönüştürülemedi.');
          return;
        }
        await runPromptOcr(normalized, { attachAsImage: true });
      } catch {
        setOcrError('Panodan görsel okunurken bir hata oluştu.');
      }
    }
  };

  const handlePromptDrop = async (event: React.DragEvent<HTMLTextAreaElement>) => {
    const file = event.dataTransfer.files?.[0];
    if (!file) return;
    const isPdf = isPdfLikeFile(file);
    const isImg = isImageLikeFile(file);
    if (!isPdf && !isImg) return;

    event.preventDefault();
    event.stopPropagation();
    setPromptDragActive(false);

    if (isPdf) {
      await runPromptOcr(file, { attachAsImage: false });
    } else {
      const normalized = await normalizeClipboardImageBlob(file);
      if (!normalized) {
        setOcrError('Bırakılan görsel desteklenen PNG/JPG biçimine dönüştürülemedi.');
        return;
      }
      await runPromptOcr(normalized, { attachAsImage: true });
    }
  };

  const handleOcrFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    const isPdf = isPdfLikeFile(file);
    if (isPdf) {
      await runPromptOcr(file, { attachAsImage: false });
    } else {
      const normalized = await normalizeClipboardImageBlob(file);
      if (!normalized) {
        setOcrError('Seçilen görsel desteklenen PNG/JPG biçimine dönüştürülemedi.');
        return;
      }
      await runPromptOcr(normalized, { attachAsImage: true });
    }
  };

  const handleEditorPaste = async (event: React.ClipboardEvent<HTMLFormElement>) => {
    const { pdfFile, imageBlob } = extractClipboardMedia(event.clipboardData);
    if (!pdfFile && !imageBlob) return;

    event.preventDefault();
    setImageError(null);

    if (pdfFile) {
      await runPromptOcr(pdfFile, { attachAsImage: false });
      return;
    }

    if (imageBlob) {
      try {
        const file = await normalizeClipboardImageBlob(imageBlob);
        if (!file) {
          setImageError('Panodaki görsel desteklenen PNG/JPG biçimine dönüştürülemedi.');
          return;
        }
        // Soru metni odaklıysa görseli hem soru görseli olarak ekle hem de metne dönüştür
        if (activeField === 'prompt') {
          await runPromptOcr(file, { attachAsImage: true });
        } else {
          applySelectedFile(file, 'PDF / ekran görüntüsü görseli panodan başarıyla yapıştırıldı. Metin olarak okumak için görselin üzerindeki "Metni Oku" düğmesine basabilirsiniz.');
        }
      } catch {
        setImageError('Panodan görsel alınırken bir hata oluştu. Görseli kaydedip dosya olarak yükleyebilirsiniz.');
      }
    }
  };

  const handlePasteButtonClick = async () => {
    setImageError(null);
    setPasteNotice(null);
    setOcrError(null);
    if (typeof navigator === 'undefined' || !navigator.clipboard) {
      setPasteNotice('Tarayıcınız doğrudan pano okuma düğmesini desteklemiyor. Yapıştırmak için Ctrl+V (Mac: Cmd+V) tuşlarına basın.');
      return;
    }
    try {
      if (typeof navigator.clipboard.read === 'function') {
        const clipboardItems = await navigator.clipboard.read();
        for (const item of clipboardItems) {
          if (item.types.includes('application/pdf')) {
            const pdfBlob = await item.getType('application/pdf');
            const pdfFile = createPastedPdfFile(pdfBlob);
            await runPromptOcr(pdfFile, { attachAsImage: false });
            return;
          }
          const imageType = item.types.find((t) => t.startsWith('image/'));
          if (imageType) {
            const blob = await item.getType(imageType);
            const file = await normalizeClipboardImageBlob(blob);
            if (file) {
              await runPromptOcr(file, { attachAsImage: true });
              return;
            }
          }
        }
      }
      if (typeof navigator.clipboard.readText === 'function') {
        const text = await navigator.clipboard.readText();
        if (text) {
          insertAtActiveField(text);
          setPasteNotice('Panodaki metin aktif alana yapıştırıldı.');
          return;
        }
      }
      setPasteNotice('Panoda yapıştırılabilir metin, görsel veya PDF bulunamadı.');
    } catch {
      setPasteNotice('Tarayıcı pano erişimine izin vermedi. Yapıştırmak için metin alanına tıklayıp Ctrl+V (Mac: Cmd+V) tuşlarına basın.');
    }
  };

  const getActiveControls = () => {
    const isPrompt = activeField === 'prompt';
    return {
      isPrompt,
      el: isPrompt ? promptRef.current : explanationRef.current,
      current: isPrompt ? prompt : explanation,
      maxLen: isPrompt ? LIMITS.QUESTION_PROMPT_MAX : LIMITS.EXPLANATION_MAX,
      setter: isPrompt ? setPrompt : setExplanation,
      style: isPrompt ? promptStyle : explanationStyle,
      setStyle: isPrompt ? setPromptStyle : setExplanationStyle,
    };
  };

  const insertAtActiveField = (snippet: string) => {
    const { el, current, maxLen, setter } = getActiveControls();
    const start = el ? el.selectionStart : current.length;
    const end = el ? el.selectionEnd : current.length;
    const nextValue = (current.slice(0, start) + snippet + current.slice(end)).slice(0, maxLen);
    setter(nextValue);

    requestAnimationFrame(() => {
      if (!el) return;
      el.focus();
      const caret = Math.min(start + snippet.length, nextValue.length);
      el.setSelectionRange(caret, caret);
    });
  };

  const handleFieldFocus = (field: 'prompt' | 'explanation') => {
    setActiveField(field);
    if (formatPainterStyle) {
      if (field === 'prompt') setPromptStyle({ ...formatPainterStyle });
      else setExplanationStyle({ ...formatPainterStyle });
      setFormatPainterStyle(null);
    }
  };

  const handleUpdateActiveStyle = (patch: Partial<EditorFieldStyle>) => {
    if (activeField === 'prompt') {
      setPromptStyle((prev) => ({ ...prev, ...patch }));
    } else {
      setExplanationStyle((prev) => ({ ...prev, ...patch }));
    }
  };

  const handleClearActiveFormatting = () => {
    const { el, current, maxLen, setter, setStyle } = getActiveControls();
    setStyle({ ...DEFAULT_EDITOR_FIELD_STYLE });
    if (el && el.selectionStart !== el.selectionEnd) {
      const start = el.selectionStart;
      const end = el.selectionEnd;
      const cleaned = stripUnicodeFormatting(current.slice(start, end));
      const nextValue = (current.slice(0, start) + cleaned + current.slice(end)).slice(0, maxLen);
      setter(nextValue);
      requestAnimationFrame(() => {
        el.focus();
        el.setSelectionRange(start, Math.min(start + cleaned.length, nextValue.length));
      });
    } else {
      const cleaned = stripUnicodeFormatting(current);
      if (cleaned !== current) setter(cleaned.slice(0, maxLen));
    }
  };

  const handleToggleFormatPainter = () => {
    const { style } = getActiveControls();
    setFormatPainterStyle((prev) => (prev ? null : { ...style }));
  };

  const handleCopySelection = async () => {
    const { el, current } = getActiveControls();
    if (!el) return;
    const start = el.selectionStart;
    const end = el.selectionEnd;
    const textToCopy = start !== end ? current.slice(start, end) : current;
    if (!textToCopy) return;
    try {
      await navigator.clipboard.writeText(textToCopy);
      setPasteNotice('Seçili metin panoya kopyalandı.');
    } catch {
      setPasteNotice('Tarayıcı panoya kopyalamaya izin vermedi. Ctrl+C tuşlarını kullanabilirsiniz.');
    }
  };

  const handleCutSelection = async () => {
    const { el, current, setter } = getActiveControls();
    if (!el) return;
    const start = el.selectionStart;
    const end = el.selectionEnd;
    if (start === end) return;
    const selected = current.slice(start, end);
    try {
      await navigator.clipboard.writeText(selected);
    } catch {
      // Kopyalama reddedilirse yine de silme yapma
      setPasteNotice('Tarayıcı pano kesme işlemine izin vermedi. Ctrl+X tuşlarını kullanabilirsiniz.');
      return;
    }
    const nextValue = current.slice(0, start) + current.slice(end);
    setter(nextValue);
    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(start, start);
    });
  };

  const applySelectionTransform = (transform: (selected: string) => string) => {
    const { el, current, maxLen, setter } = getActiveControls();
    if (!el) return;
    const start = el.selectionStart;
    const end = el.selectionEnd;
    if (start === end) return;
    const transformed = transform(current.slice(start, end));
    const nextValue = (current.slice(0, start) + transformed + current.slice(end)).slice(0, maxLen);
    setter(nextValue);
    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(start, Math.min(start + transformed.length, nextValue.length));
    });
  };

  const applyLineTransform = (
    fn: (text: string, start: number, end: number) => { nextText: string; nextStart: number; nextEnd: number }
  ) => {
    const { el, current, maxLen, setter } = getActiveControls();
    const start = el ? el.selectionStart : current.length;
    const end = el ? el.selectionEnd : current.length;
    const res = fn(current, start, end);
    const clamped = res.nextText.slice(0, maxLen);
    setter(clamped);
    requestAnimationFrame(() => {
      if (!el) return;
      el.focus();
      el.setSelectionRange(
        Math.min(res.nextStart, clamped.length),
        Math.min(res.nextEnd, clamped.length)
      );
    });
  };

  const handleToggleScript = (script: 'super' | 'sub') => {
    const { el } = getActiveControls();
    if (el && el.selectionStart !== el.selectionEnd) {
      applySelectionTransform((sel) => toggleScriptText(sel, script));
    } else {
      insertAtActiveField(script === 'super' ? '²' : '₂');
    }
  };

  const handleCaseTransform = (mode: CaseTransformMode) => {
    const { el, current, maxLen, setter } = getActiveControls();
    if (el && el.selectionStart !== el.selectionEnd) {
      applySelectionTransform((sel) => applyCaseTransform(sel, mode));
    } else if (current) {
      setter(applyCaseTransform(current, mode).slice(0, maxLen));
    }
  };

  const handleApplyBullet = (bullet: BulletStyleMode) => {
    applyLineTransform((text, s, e) => applyBulletList(text, s, e, bullet));
  };

  const handleApplyNumbering = (mode: NumberStyleMode) => {
    applyLineTransform((text, s, e) => applyNumberedList(text, s, e, mode));
  };

  const handleApplyMultiLevel = (mode: MultiLevelStyleMode) => {
    applyLineTransform((text, s, e) => applyMultiLevelList(text, s, e, mode));
  };

  const handleIndent = (dir: 'in' | 'out') => {
    applyLineTransform((text, s, e) => applyIndentChange(text, s, e, dir));
  };

  const handleSortLines = () => {
    const nextDesc = !sortDescending;
    setSortDescending(nextDesc);
    applyLineTransform((text, s, e) => applyLineSort(text, s, e, sortDescending));
  };

  const handleGenerateAiSolution = async () => {
    setSolveError(null);
    setSolveNotice(null);
    setSolveSuggestedOption(null);

    if (!firebaseUser) {
      setSolveError('Yapay zeka çözüm üretmek için önce Google hesabınızla oturum açın.');
      return;
    }
    if (prompt.trim().length < LIMITS.QUESTION_PROMPT_MIN) {
      setSolveError(`Yapay zeka çözüm için önce en az ${LIMITS.QUESTION_PROMPT_MIN} karakterlik soru metni girin.`);
      return;
    }

    setSolveLoading(true);
    try {
      const idToken = await firebaseUser.getIdToken();
      const formData = new FormData();
      formData.append('gradeLevel', String(gradeLevel));
      if (selectedSubject?.name) formData.append('subjectName', selectedSubject.name);
      if (selectedUnit?.title) formData.append('unitTitle', selectedUnit.title);
      if (selectedTopic?.title) formData.append('topicTitle', selectedTopic.title);
      if (selectedOutcome?.text) formData.append('outcomeText', selectedOutcome.text);
      formData.append('prompt', prompt.trim());
      formData.append('optionA', optionA.trim());
      formData.append('optionB', optionB.trim());
      formData.append('optionC', optionC.trim());
      formData.append('optionD', optionD.trim());
      formData.append('correctOption', correctOption);

      if (selectedFile) {
        const normalized = await normalizeClipboardImageBlob(selectedFile);
        formData.append('image', normalized ?? selectedFile);
      } else if (!removeExistingImage && existingImageUrl && isFirestoreImageUrl(existingImageUrl)) {
        const dataUrl = await getQuestionImageDataUrl(existingImageUrl);
        if (dataUrl) {
          const blob = dataUrlToImageBlob(dataUrl);
          if (blob) {
            const ext = blob.type === 'image/png' ? 'png' : blob.type === 'image/webp' ? 'webp' : 'jpg';
            formData.append('image', new File([blob], `soru-gorseli.${ext}`, { type: blob.type }));
          }
        }
      }

      const res = await fetch('/api/questions/solve', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${idToken}`,
        },
        body: formData,
      });

      const data = await readJsonSafely<{
        explanation?: string;
        suggestedCorrectOption?: '' | AnswerOptionKey;
        answerMismatch?: boolean;
        diagram?: SolutionDiagramSpec | null;
        error?: string;
      }>(res);

      if (!res.ok) {
        throw new Error(data.error || 'Ayrıntılı çözüm üretilemedi.');
      }

      if (!data.explanation) {
        throw new Error('Yapay zekadan geçerli bir çözüm metni alınamadı.');
      }

      setExplanation(data.explanation);
      setActiveField('explanation');

      let diagramAttached = false;
      if (data.diagram) {
        const rendered = await renderSolutionDiagramToPng(data.diagram);
        if (rendered) {
          if (solutionPreviewUrl) {
            URL.revokeObjectURL(solutionPreviewUrl);
          }
          setSolutionImageFile(rendered);
          setSolutionPreviewUrl(URL.createObjectURL(rendered));
          setRemoveExistingSolutionImage(false);
          diagramAttached = true;
        }
      }

      const diagramNote = diagramAttached ? ' Açıklayıcı çözüm şeması da eklendi.' : '';
      if (data.answerMismatch && data.suggestedCorrectOption) {
        setSolveSuggestedOption(data.suggestedCorrectOption);
        setSolveNotice(
          `Ayrıntılı çözüm eklendi.${diagramNote} Ancak yapay zeka doğru cevabı ${data.suggestedCorrectOption} olarak buldu (şu an ${correctOption} seçili). İnceleyip doğruladıktan sonra soruyu kaydedin.`
        );
      } else {
        setSolveNotice(
          `Adım adım basit ve anlaşılır çözüm oluşturuldu.${diagramNote} İnceleyip düzenledikten sonra soruyu kaydedebilirsiniz.`
        );
      }
    } catch (err) {
      setSolveError(
        err instanceof Error && err.message
          ? err.message
          : 'Ayrıntılı çözüm üretilirken bir hata oluştu.'
      );
    } finally {
      setSolveLoading(false);
    }
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setSuccess(null);
    setImageError(null);

    if (!firebaseUser) {
      setError('Soruyu veritabanına kaydetmek için önce üstteki bağlantı alanından Google hesabınızla oturum açın.');
      return;
    }
    if (editingQuestion && !isAdmin && editingQuestion.ownerId !== firebaseUser.uid) {
      setError('Başka bir öğretmenin eklediği soruyu düzenleme yetkiniz bulunmuyor.');
      return;
    }
    if (!selectedSubject || !activeUnitId || !activeTopicId) {
      setError('Lütfen ders, ünite/tema ve konu başlığı seçin.');
      return;
    }
    if (outcomes.length > 0 && !selectedOutcome) {
      setError('Lütfen bu konuya ait bir kazanım seçin.');
      return;
    }
    if (outcomes.length === 0) {
      setError('Seçilen konu için tanımlı kazanım bulunamadı. Önce Ders ve Konu Yönetimi bölümünden kazanım ekleyin.');
      return;
    }
    if (questionType === 'next_gen' && !nextGenSubtype) {
      setError('Yeni Nesil LGS sorusu için lütfen bir beceri alt türü seçin.');
      return;
    }
    if (!difficulty) {
      setError('Lütfen sorunun zorluk seviyesini seçin (KOLAY, ORTA veya ZOR).');
      return;
    }
    if (prompt.trim().length < LIMITS.QUESTION_PROMPT_MIN) {
      setError(`Soru metni en az ${LIMITS.QUESTION_PROMPT_MIN} karakter olmalıdır.`);
      return;
    }
    if (!optionA.trim() || !optionB.trim() || !optionC.trim() || !optionD.trim()) {
      setError('A, B, C ve D seçeneklerinin tamamı doldurulmalıdır.');
      return;
    }
    if (explanation.trim().length < LIMITS.EXPLANATION_MIN) {
      setError(`Ayrıntılı çözüm en az ${LIMITS.EXPLANATION_MIN} karakter olmalıdır.`);
      return;
    }

    setSubmitting(true);
    let newlyUploaded: { imageUrl: string; imagePath: string } | null = null;
    let newlyUploadedSolution: { imageUrl: string; imagePath: string } | null = null;
    const previousImagePath = existingImagePath;
    const previousSolutionImagePath = existingSolutionImagePath;

    try {
      let finalImageUrl: string | null | undefined;
      let finalImagePath: string | null | undefined;
      let finalSolutionImageUrl: string | null | undefined;
      let finalSolutionImagePath: string | null | undefined;

      if (selectedFile) {
        setUploadProgress(0);
        newlyUploaded = await uploadQuestionImage(
          firebaseUser.uid,
          selectedFile,
          (percent) => {
            setUploadProgress(percent);
          },
          visibility
        );
        finalImageUrl = newlyUploaded.imageUrl;
        finalImagePath = newlyUploaded.imagePath;
      } else if (editingQuestion && removeExistingImage) {
        finalImageUrl = null;
        finalImagePath = null;
      } else if (editingQuestion && existingImageUrl) {
        finalImageUrl = existingImageUrl;
        finalImagePath = existingImagePath ?? undefined;
      }

      if (solutionImageFile) {
        newlyUploadedSolution = await uploadQuestionImage(
          firebaseUser.uid,
          solutionImageFile,
          undefined,
          visibility
        );
        finalSolutionImageUrl = newlyUploadedSolution.imageUrl;
        finalSolutionImagePath = newlyUploadedSolution.imagePath;
      } else if (editingQuestion && removeExistingSolutionImage) {
        finalSolutionImageUrl = null;
        finalSolutionImagePath = null;
      } else if (editingQuestion && existingSolutionImageUrl) {
        finalSolutionImageUrl = existingSolutionImageUrl;
        finalSolutionImagePath = existingSolutionImagePath ?? undefined;
      }

      const payload = {
        gradeLevel,
        subjectSlug: activeSubjectSlug,
        subjectName: selectedSubject.name,
        unitId: activeUnitId,
        unitTitle: selectedUnit?.title,
        topicId: activeTopicId,
        topicTitle: selectedTopic?.title,
        outcomeId: selectedOutcome?.id,
        outcomeCode: selectedOutcome?.code,
        outcomeText: selectedOutcome?.text,
        questionType,
        nextGenSubtype: questionType === 'next_gen' && nextGenSubtype ? nextGenSubtype : null,
        difficulty,
        visibility,
        prompt,
        optionA,
        optionB,
        optionC,
        optionD,
        correctOption,
        explanation,
        ...(finalImageUrl !== undefined ? { imageUrl: finalImageUrl } : {}),
        ...(finalImagePath !== undefined ? { imagePath: finalImagePath } : {}),
        ...(finalSolutionImageUrl !== undefined ? { solutionImageUrl: finalSolutionImageUrl } : {}),
        ...(finalSolutionImagePath !== undefined ? { solutionImagePath: finalSolutionImagePath } : {}),
      };

      let cleanupWarning: string | undefined;
      if (editingQuestion) {
        await updateQuestionInFirestore(editingQuestion.id, payload);
        if ((newlyUploaded || removeExistingImage) && previousImagePath) {
          const storageResult = await deleteQuestionImage(previousImagePath);
          if (storageResult === 'failed') {
            cleanupWarning = 'Soru güncellendi ancak eski görsel kaydı veritabanından temizlenemedi.';
          }
        }
        if ((newlyUploadedSolution || removeExistingSolutionImage) && previousSolutionImagePath) {
          await deleteQuestionImage(previousSolutionImagePath);
        }
        setExistingImageUrl(newlyUploaded?.imageUrl ?? (removeExistingImage ? null : existingImageUrl));
        setExistingImagePath(newlyUploaded?.imagePath ?? (removeExistingImage ? null : existingImagePath));
        setExistingSolutionImageUrl(
          newlyUploadedSolution?.imageUrl ?? (removeExistingSolutionImage ? null : existingSolutionImageUrl)
        );
        setExistingSolutionImagePath(
          newlyUploadedSolution?.imagePath ?? (removeExistingSolutionImage ? null : existingSolutionImagePath)
        );
        setSelectedFile(null);
        setSolutionImageFile(null);
        if (localPreviewUrl) {
          URL.revokeObjectURL(localPreviewUrl);
          setLocalPreviewUrl(null);
        }
        if (solutionPreviewUrl) {
          URL.revokeObjectURL(solutionPreviewUrl);
          setSolutionPreviewUrl(null);
        }
        setRemoveExistingImage(false);
        setRemoveExistingSolutionImage(false);
        setSuccess(cleanupWarning ?? 'Soru ve görsel bilgileri başarıyla güncellendi.');
      } else {
        await createQuestionInFirestore(firebaseUser, payload);
        if (localPreviewUrl) {
          URL.revokeObjectURL(localPreviewUrl);
          setLocalPreviewUrl(null);
        }
        if (solutionPreviewUrl) {
          URL.revokeObjectURL(solutionPreviewUrl);
          setSolutionPreviewUrl(null);
        }
        setSelectedFile(null);
        setSolutionImageFile(null);
        setRemoveExistingImage(false);
        setRemoveExistingSolutionImage(false);
        setNextGenSubtype('');
        setDifficulty('');
        setPrompt('');
        setOptionA('');
        setOptionB('');
        setOptionC('');
        setOptionD('');
        setExplanation('');
        setCorrectOption('A');
        setSolveNotice(null);
        setSolveError(null);
        setSolveSuggestedOption(null);
        if (fileInputRef.current) fileInputRef.current.value = '';
        setSuccess(
          newlyUploaded || newlyUploadedSolution
            ? 'Soru ve görselleri Firebase veritabanına başarıyla kaydedildi.'
            : 'Soru Firebase Firestore veritabanına başarıyla kaydedildi.'
        );
      }
      await onSaved(cleanupWarning);
    } catch (err) {
      if (newlyUploaded) {
        await deleteQuestionImage(newlyUploaded.imagePath);
      }
      if (newlyUploadedSolution) {
        await deleteQuestionImage(newlyUploadedSolution.imagePath);
      }
      const message =
        err instanceof Error && err.message && !err.message.startsWith('FirebaseError') && !err.message.includes('{"error"')
          ? err.message
          : 'Soru kaydedilirken bir yetki veya bağlantı hatası oluştu. Lütfen tekrar deneyin.';
      setError(message);
    } finally {
      setSubmitting(false);
      setUploadProgress(null);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      onPaste={handleEditorPaste}
      className="p-6 sm:p-8 rounded-2xl bg-white border border-slate-200/90 space-y-8"
      noValidate
    >
      {/* Başlık & Mod Geçişi */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-5 border-b border-slate-100">
        <div>
          <h2 className="font-display text-xl font-bold text-[#0B1F3A]">
            {editingQuestion ? 'Soru Düzenleme Editörü' : 'Yeni Soru Editörü'}
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Semboller, hızlanma/ortalama şablonları ve şekil oluşturucuyu kullanın; PDF’ten kopyaladığınız görselleri <strong className="font-semibold text-slate-700">Ctrl+V</strong> ile doğrudan yapıştırın.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <div className="inline-flex p-1 rounded-xl bg-slate-100 border border-slate-200/80">
            <button
              type="button"
              onClick={() => setEditorMode('edit')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                editorMode === 'edit' ? 'bg-white text-[#0B1F3A] shadow-xs' : 'text-slate-600 hover:text-[#0B1F3A]'
              }`}
            >
              <PenSquare className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Düzenle</span>
            </button>
            <button
              type="button"
              onClick={() => setEditorMode('preview')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                editorMode === 'preview' ? 'bg-white text-[#0B1F3A] shadow-xs' : 'text-slate-600 hover:text-[#0B1F3A]'
              }`}
            >
              <Eye className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Canlı Önizleme</span>
            </button>
          </div>

          {editingQuestion && onCancelEdit && (
            <button
              type="button"
              onClick={onCancelEdit}
              className="px-4 py-2 text-xs sm:text-sm font-semibold text-slate-600 border border-slate-300 rounded-lg hover:bg-slate-50"
            >
              Düzenlemeyi İptal Et
            </button>
          )}
        </div>
      </div>

      {editorMode === 'preview' && (
        <section className="rounded-2xl border border-slate-200 bg-[#F8FAFD] p-5 sm:p-7 space-y-5" aria-label="Öğrenci görünümü ön izlemesi">
          <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
            <span className="px-2.5 py-1 rounded-md bg-[#0B1F3A] text-white">
              {selectedSubject?.name ?? 'Ders Seçilmedi'}
            </span>
            {selectedTopic && (
              <span className="px-2.5 py-1 rounded-md bg-white border border-slate-200 text-slate-700">
                {selectedTopic.title}
              </span>
            )}
            {selectedOutcome && (
              <span className="px-2.5 py-1 rounded-md bg-blue-50 border border-blue-200 text-[#1D4ED8] font-mono">
                {selectedOutcome.code}
              </span>
            )}
            {difficulty && (
              <span
                className={`px-2.5 py-1 rounded-md ${
                  difficulty === 'easy'
                    ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                    : difficulty === 'medium'
                    ? 'bg-blue-50 text-[#1D4ED8] border border-blue-200'
                    : 'bg-amber-50 text-amber-800 border border-amber-200'
                }`}
              >
                {difficulty === 'easy' ? 'KOLAY' : difficulty === 'medium' ? 'ORTA' : 'ZOR'}
              </span>
            )}
            {questionType === 'next_gen' && (
              <span className="px-2.5 py-1 rounded-md bg-indigo-50 border border-indigo-200 text-indigo-800">
                Yeni Nesil LGS
              </span>
            )}
          </div>

          <div className="rounded-xl bg-white border border-slate-200 p-5 sm:p-6 space-y-5">
            {activePreviewUrl && (
              <div className="rounded-lg border border-slate-200/80 bg-[#F8FAFD] p-3 flex items-center justify-center">
                <QuestionImage
                  src={activePreviewUrl}
                  alt="Soru görseli ön izlemesi"
                  className="max-h-[340px] w-auto object-contain rounded"
                />
              </div>
            )}

            <p
              className={`whitespace-pre-wrap rounded-lg p-3 ${buildBorderClassName(promptStyle.borderPreset)}`}
              style={buildEditorInlineStyle(promptStyle)}
            >
              {prompt.trim() || 'Soru metni henüz yazılmadı.'}
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {([
                ['A', optionA],
                ['B', optionB],
                ['C', optionC],
                ['D', optionD],
              ] as const).map(([key, text]) => {
                const isCorrect = correctOption === key;
                return (
                  <div
                    key={key}
                    className={`flex items-start gap-3 px-4 py-3 rounded-xl border text-sm ${
                      isCorrect
                        ? 'border-emerald-500 bg-emerald-50/50 text-emerald-950'
                        : 'border-slate-200 bg-white text-slate-800'
                    }`}
                  >
                    <span
                      className={`w-6 h-6 rounded-md text-xs font-bold flex items-center justify-center shrink-0 ${
                        isCorrect ? 'bg-emerald-700 text-white' : 'bg-slate-100 text-slate-700'
                      }`}
                    >
                      {key}
                    </span>
                    <span className="leading-snug">{text.trim() || `${key} şıkkı boş`}</span>
                  </div>
                );
              })}
            </div>

            <div className="rounded-xl bg-[#F8FAFD] border border-slate-200/80 p-4 space-y-1">
              <p className="text-xs font-bold text-[#0B1F3A]">
                Ayrıntılı Çözüm (Doğru Cevap: {correctOption})
              </p>
              <p
                className={`whitespace-pre-wrap rounded-lg p-2.5 ${buildBorderClassName(explanationStyle.borderPreset)}`}
                style={buildEditorInlineStyle(explanationStyle)}
              >
                {explanation.trim() || 'Çözüm metni henüz yazılmadı.'}
              </p>
            </div>
          </div>
        </section>
      )}

      {/* 1. Bölüm: Kategoriler */}
      <section className={editorMode === 'preview' ? 'hidden' : 'space-y-5'} aria-labelledby="qf-sec-categories">
        <div className="flex items-center justify-between gap-2">
          <h3 id="qf-sec-categories" className="text-sm font-bold text-[#0B1F3A]">
            1. Soru Kategorileri <span className="text-red-600">*</span>
          </h3>
          <span className="text-xs text-slate-400">Tüm alanlar zorunludur</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="relative">
            <label htmlFor="qf-grade" className="block text-xs font-semibold text-slate-600 mb-1.5">
              Sınıf Düzeyi <span className="text-red-600">*</span>
            </label>
            <select
              id="qf-grade"
              required
              value={gradeLevel}
              onChange={(e) => handleGradeChange(Number(e.target.value))}
              className="w-full appearance-none min-h-[46px] pl-3.5 pr-9 py-2.5 rounded-lg border border-slate-300 bg-white text-sm text-[#0B1F3A] focus:outline-none focus:border-[#1D4ED8]"
            >
              {availableGrades.map((g) => (
                <option key={g.level} value={g.level}>
                  {g.label}
                </option>
              ))}
            </select>
            <ChevronDown className="w-4 h-4 text-slate-400 pointer-events-none absolute right-3 bottom-3.5" aria-hidden="true" />
          </div>

          <div className="relative">
            <label htmlFor="qf-subject" className="block text-xs font-semibold text-slate-600 mb-1.5">
              Ders <span className="text-red-600">*</span>
            </label>
            <select
              id="qf-subject"
              required
              value={activeSubjectSlug}
              onChange={(e) => handleSubjectChange(e.target.value as SubjectSlug)}
              className="w-full appearance-none min-h-[46px] pl-3.5 pr-9 py-2.5 rounded-lg border border-slate-300 bg-white text-sm text-[#0B1F3A] focus:outline-none focus:border-[#1D4ED8]"
            >
              {activeSubjects.map((subject) => (
                <option key={subject.slug} value={subject.slug}>
                  {subject.name}
                </option>
              ))}
            </select>
            <ChevronDown className="w-4 h-4 text-slate-400 pointer-events-none absolute right-3 bottom-3.5" aria-hidden="true" />
          </div>

          <div className="relative">
            <label htmlFor="qf-unit" className="block text-xs font-semibold text-slate-600 mb-1.5">
              Ünite / Tema <span className="text-red-600">*</span>
            </label>
            <select
              id="qf-unit"
              required
              value={activeUnitId}
              onChange={(e) => handleUnitChange(e.target.value)}
              className="w-full appearance-none min-h-[46px] pl-3.5 pr-9 py-2.5 rounded-lg border border-slate-300 bg-white text-sm text-[#0B1F3A] focus:outline-none focus:border-[#1D4ED8]"
            >
              {units.map((unit) => (
                <option key={unit.id} value={unit.id}>
                  {unit.order}. {unit.title}
                </option>
              ))}
            </select>
            <ChevronDown className="w-4 h-4 text-slate-400 pointer-events-none absolute right-3 bottom-3.5" aria-hidden="true" />
          </div>

          <div className="relative">
            <label htmlFor="qf-topic" className="block text-xs font-semibold text-slate-600 mb-1.5">
              Konu Başlığı <span className="text-red-600">*</span>
            </label>
            <select
              id="qf-topic"
              required
              value={activeTopicId}
              onChange={(e) => handleTopicChange(e.target.value)}
              className="w-full appearance-none min-h-[46px] pl-3.5 pr-9 py-2.5 rounded-lg border border-slate-300 bg-white text-sm text-[#0B1F3A] focus:outline-none focus:border-[#1D4ED8]"
            >
              {topics.map((topic) => (
                <option key={topic.id} value={topic.id}>
                  {topic.title}
                </option>
              ))}
            </select>
            <ChevronDown className="w-4 h-4 text-slate-400 pointer-events-none absolute right-3 bottom-3.5" aria-hidden="true" />
          </div>

          <div className="relative">
            <label htmlFor="qf-outcome" className="block text-xs font-semibold text-slate-600 mb-1.5">
              Kazanım <span className="text-red-600">*</span>
            </label>
            <select
              id="qf-outcome"
              required
              value={activeOutcomeId}
              onChange={(e) => setOutcomeId(e.target.value)}
              disabled={outcomes.length === 0}
              className="w-full appearance-none min-h-[46px] pl-3.5 pr-9 py-2.5 rounded-lg border border-slate-300 bg-white text-sm text-[#0B1F3A] focus:outline-none focus:border-[#1D4ED8] disabled:bg-slate-50 disabled:text-slate-400"
            >
              <option value="">{outcomes.length === 0 ? 'Bu konuda kazanım yok' : 'Kazanım seçin'}</option>
              {outcomes.map((outcome) => (
                <option key={outcome.id} value={outcome.id}>
                  {outcome.code} — {outcome.text.length > 72 ? `${outcome.text.slice(0, 72)}…` : outcome.text}
                </option>
              ))}
            </select>
            <ChevronDown className="w-4 h-4 text-slate-400 pointer-events-none absolute right-3 bottom-3.5" aria-hidden="true" />
          </div>
        </div>

        {selectedOutcome && (
          <div className="p-3.5 rounded-xl bg-[#F8FAFD] border border-slate-200/80 text-xs leading-relaxed text-slate-700">
            <span className="font-mono font-semibold text-[#1D4ED8] mr-2">{selectedOutcome.code}</span>
            <span>{selectedOutcome.text}</span>
          </div>
        )}

        {outcomes.length === 0 && (
          <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <span>Bu konu altında henüz kazanım tanımlanmamış. Soru kaydedebilmek için önce bir kazanım ekleyin.</span>
            {onGoToCurriculum && (
              <button
                type="button"
                onClick={onGoToCurriculum}
                className="font-semibold text-amber-950 underline underline-offset-2 shrink-0 self-start sm:self-auto"
              >
                Kazanım Ekle
              </button>
            )}
          </div>
        )}

        {/* Zorluk Seviyesi & Ek Sınıflandırma */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 pt-1">
          <div className="lg:col-span-5">
            <span className="block text-xs font-semibold text-slate-600 mb-1.5">
              Zorluk Seviyesi <span className="text-red-600">*</span>
            </span>
            <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label="Zorluk seviyesi">
              {DIFFICULTY_OPTIONS.map((opt) => {
                const active = difficulty === opt.key;
                return (
                  <button
                    key={opt.key}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => setDifficulty(opt.key)}
                    className={`min-h-[46px] px-3 py-2 rounded-lg border text-xs sm:text-sm font-bold tracking-wide transition-colors ${
                      active ? opt.activeClass : opt.idleClass
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="lg:col-span-3 relative">
            <label htmlFor="qf-type" className="block text-xs font-semibold text-slate-600 mb-1.5">
              Soru Türü
            </label>
            <select
              id="qf-type"
              value={questionType}
              onChange={(e) => setQuestionType(e.target.value as QuestionTypeKey)}
              className="w-full appearance-none min-h-[46px] pl-3.5 pr-9 py-2.5 rounded-lg border border-slate-300 bg-white text-sm text-[#0B1F3A] focus:outline-none focus:border-[#1D4ED8]"
            >
              <option value="topic_based">Konu Bazlı</option>
              <option value="next_gen">Yeni Nesil LGS</option>
            </select>
            <ChevronDown className="w-4 h-4 text-slate-400 pointer-events-none absolute right-3 bottom-3.5" aria-hidden="true" />
          </div>

          <div className="lg:col-span-4 relative">
            <label htmlFor="qf-visibility" className="block text-xs font-semibold text-slate-600 mb-1.5">
              Paylaşım Durumu
            </label>
            <select
              id="qf-visibility"
              value={visibility}
              onChange={(e) => setVisibility(e.target.value as QuestionVisibilityKey)}
              className="w-full appearance-none min-h-[46px] pl-3.5 pr-9 py-2.5 rounded-lg border border-slate-300 bg-white text-sm text-[#0B1F3A] focus:outline-none focus:border-[#1D4ED8]"
            >
              <option value="public">Soru Bankasında Görünsün</option>
              <option value="private">Yalnızca Bana Özel</option>
            </select>
            <ChevronDown className="w-4 h-4 text-slate-400 pointer-events-none absolute right-3 bottom-3.5" aria-hidden="true" />
          </div>
        </div>

        {questionType === 'next_gen' && (
          <div className="relative p-4 rounded-xl bg-indigo-50/60 border border-indigo-200/80 space-y-2">
            <label htmlFor="qf-ng-subtype" className="block text-xs font-semibold text-indigo-950">
              Yeni Nesil Beceri Türü <span className="text-red-600">*</span>
            </label>
            <div className="relative">
              <select
                id="qf-ng-subtype"
                required
                value={nextGenSubtype}
                onChange={(e) => setNextGenSubtype(e.target.value as NextGenSubtype | '')}
                className="w-full appearance-none min-h-[46px] pl-3.5 pr-9 py-2.5 rounded-lg border border-indigo-300 bg-white text-sm text-[#0B1F3A] focus:outline-none focus:border-[#1D4ED8]"
              >
                <option value="">Beceri türü seçin (9 tür)</option>
                {NEXT_GEN_SUBTYPES.map((st) => (
                  <option key={st.value} value={st.value}>
                    {st.label} — {st.description}
                  </option>
                ))}
              </select>
              <ChevronDown className="w-4 h-4 text-slate-400 pointer-events-none absolute right-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
            </div>
            <p className="text-[11px] text-indigo-800">
              Seçtiğiniz soru 7. sınıf kazanımlarına bağlı olarak Yeni Nesil LGS Soruları modülünde ayrıca filtrelenecektir.
            </p>
          </div>
        )}
      </section>

      <hr className={editorMode === 'preview' ? 'hidden' : 'border-slate-100'} />

      {/* 2. Bölüm: Soru İçeriği & Editör Araç Çubuğu */}
      <section className={editorMode === 'preview' ? 'hidden' : 'space-y-5'} aria-labelledby="qf-sec-content">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 id="qf-sec-content" className="text-sm font-bold text-[#0B1F3A]">
            2. Soru Editörü, Şekiller ve Seçenekler
          </h3>
          <span className="text-[11px] text-slate-500">
            İpucu: PDF dosyasından kopyaladığınız şekli doğrudan <strong className="font-semibold text-slate-700">Ctrl+V</strong> ile yapıştırabilirsiniz
          </span>
        </div>

        <QuestionEditorToolbar
          activeField={activeField}
          fieldStyle={activeField === 'prompt' ? promptStyle : explanationStyle}
          formatPainterActive={Boolean(formatPainterStyle)}
          showMarks={showMarks}
          sortDescending={sortDescending}
          onUpdateStyle={handleUpdateActiveStyle}
          onClearFormatting={handleClearActiveFormatting}
          onPaste={() => {
            void handlePasteButtonClick();
          }}
          onPasteOcrFile={() => ocrFileInputRef.current?.click()}
          onCut={() => {
            void handleCutSelection();
          }}
          onCopy={() => {
            void handleCopySelection();
          }}
          onToggleFormatPainter={handleToggleFormatPainter}
          onToggleScript={handleToggleScript}
          onCaseTransform={handleCaseTransform}
          onApplyBullet={handleApplyBullet}
          onApplyNumbering={handleApplyNumbering}
          onApplyMultiLevel={handleApplyMultiLevel}
          onIndent={handleIndent}
          onSortLines={handleSortLines}
          onToggleShowMarks={() => setShowMarks((prev) => !prev)}
        />

        <div className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label htmlFor="qf-prompt" className="block text-xs font-semibold text-slate-600">
              Soru Metni <span className="text-red-600">*</span>
            </label>
            <div className="flex items-center gap-2">
              <input
                ref={ocrFileInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp,application/pdf,.png,.jpg,.jpeg,.webp,.pdf"
                onChange={(e) => {
                  void handleOcrFileChange(e);
                }}
                className="sr-only"
              />
              <button
                type="button"
                disabled={ocrLoading || submitting}
                onClick={() => ocrFileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 min-h-[30px] px-2.5 py-1 rounded-lg bg-[#EFF4FF] border border-[#BFDBFE] text-[11px] font-semibold text-[#1D4ED8] hover:bg-[#DBEAFE] disabled:opacity-60 transition-colors"
              >
                {ocrLoading ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                ) : (
                  <ScanText className="w-3.5 h-3.5" aria-hidden="true" />
                )}
                <span>{ocrLoading ? 'Metin Okunuyor...' : "Görsel / PDF'ten Metin Oku"}</span>
              </button>
              <span className="font-mono text-xs text-slate-400 tabular-nums">
                {prompt.length}/{LIMITS.QUESTION_PROMPT_MAX}
              </span>
            </div>
          </div>
          <textarea
            ref={promptRef}
            id="qf-prompt"
            required
            rows={6}
            maxLength={LIMITS.QUESTION_PROMPT_MAX}
            value={prompt}
            onFocus={() => handleFieldFocus('prompt')}
            onChange={(e) => setPrompt(e.target.value)}
            onPaste={(e) => {
              void handlePromptPaste(e);
            }}
            onDragOver={(e) => {
              e.preventDefault();
              setPromptDragActive(true);
            }}
            onDragLeave={() => setPromptDragActive(false)}
            onDrop={(e) => {
              void handlePromptDrop(e);
            }}
            style={buildEditorInlineStyle(promptStyle)}
            placeholder="Soru metnini yazın veya PDF’ten kopyaladığınız soru resmini / PDF dosyasını doğrudan buraya Ctrl+V ile yapıştırın (metin ve şıklar otomatik algılanır)..."
            className={`w-full px-4 py-3 rounded-xl focus:outline-none transition-colors ${buildBorderClassName(
              promptStyle.borderPreset
            )} ${
              promptDragActive
                ? 'border-[#1D4ED8] bg-[#EFF4FF]/60 ring-2 ring-[#1D4ED8]/20'
                : 'focus:border-[#1D4ED8]'
            }`}
          />
          {showMarks && activeField === 'prompt' && (
            <div className="rounded-lg border border-dashed border-slate-300 bg-slate-50 px-3 py-2 font-mono text-xs text-slate-500 whitespace-pre-wrap">
              {formatWithParagraphMarks(prompt)}
            </div>
          )}
          {ocrLoading && (
            <div role="status" className="flex items-center gap-2 text-xs text-[#1D4ED8] font-medium bg-[#EFF4FF] border border-[#BFDBFE] rounded-lg px-3 py-2">
              <Loader2 className="w-4 h-4 animate-spin shrink-0" aria-hidden="true" />
              <span>Yapıştırılan görsel / PDF taranıyor, soru metni ve şıklar algılanıyor...</span>
            </div>
          )}
          {ocrNotice && (
            <div role="status" className="flex items-start gap-2 text-xs text-emerald-900 bg-emerald-50 border border-emerald-200 rounded-lg px-3 py-2">
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-700" aria-hidden="true" />
              <span>{ocrNotice}</span>
            </div>
          )}
          {ocrError && (
            <div role="alert" className="flex items-start gap-2 text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{ocrError}</span>
            </div>
          )}
        </div>

        {/* Görsel Yükleme */}
        <div className="space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label htmlFor="qf-image-input" className="block text-xs font-semibold text-slate-600">
              Soru Görseli <span className="font-normal text-slate-400">(İsteğe bağlı · PNG, JPG, JPEG, WebP · Ctrl+V yapıştırma · en fazla 5 MB)</span>
            </label>
          </div>

          <input
            ref={fileInputRef}
            id="qf-image-input"
            type="file"
            accept="image/png,image/jpeg,image/webp,.png,.jpg,.jpeg,.webp"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (!file) return;
              applySelectedFile(file, 'Görsel eklendi. Soru metni otomatik okunuyor...');
              if (!validateQuestionImageFile(file)) {
                void runPromptOcr(file, { attachAsImage: false });
              }
            }}
            className="sr-only"
          />

          {activePreviewUrl ? (
            <div className="rounded-xl border border-slate-200 bg-[#F8FAFD] p-4 space-y-3">
              <div className="rounded-lg overflow-hidden bg-white border border-slate-200/80 flex items-center justify-center p-2 max-h-[360px]">
                <QuestionImage
                  src={activePreviewUrl}
                  alt="Soru görseli ön izlemesi"
                  className="max-h-[340px] w-auto object-contain rounded"
                />
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="min-w-0 text-xs text-slate-600">
                  {selectedFile ? (
                    <p className="truncate">
                      <strong className="text-[#0B1F3A]">{selectedFile.name}</strong>{' '}
                      <span className="font-mono text-slate-400 tabular-nums">({formatFileSize(selectedFile.size)})</span>
                    </p>
                  ) : (
                    <p className="font-medium text-slate-700">Kayıtlı soru görseli (Firestore)</p>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  {selectedFile && (
                    <button
                      type="button"
                      disabled={submitting || ocrLoading}
                      onClick={() => {
                        void runPromptOcr(selectedFile, { attachAsImage: false });
                      }}
                      className="inline-flex items-center gap-1.5 min-h-[36px] px-3 py-1.5 rounded-lg border border-[#BFDBFE] bg-[#EFF4FF] text-xs font-semibold text-[#1D4ED8] hover:bg-[#DBEAFE] disabled:opacity-50"
                    >
                      {ocrLoading ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                      ) : (
                        <ScanText className="w-3.5 h-3.5" aria-hidden="true" />
                      )}
                      <span>Metni Oku</span>
                    </button>
                  )}
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 min-h-[36px] px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-[#0B1F3A] hover:border-[#1D4ED8] disabled:opacity-50"
                  >
                    <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Değiştir</span>
                  </button>
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={handleRemoveImage}
                    className="inline-flex items-center gap-1.5 min-h-[36px] px-3 py-1.5 rounded-lg border border-red-200 bg-white text-xs font-semibold text-red-700 hover:bg-red-50 disabled:opacity-50"
                  >
                    <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Kaldır</span>
                  </button>
                </div>
              </div>

              {uploadProgress !== null && (
                <div className="space-y-1">
                  <div className="flex items-center justify-between text-xs text-[#1D4ED8] font-medium">
                    <span>Görsel sıkıştırılıp veritabanına kaydediliyor...</span>
                    <span className="font-mono tabular-nums">%{uploadProgress}</span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-slate-200 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[#1D4ED8] transition-all duration-150"
                      style={{ width: `${uploadProgress}%` }}
                    />
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setDragActive(true);
              }}
              onDragLeave={() => setDragActive(false)}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  fileInputRef.current?.click();
                }
              }}
              role="button"
              tabIndex={0}
              className={`rounded-xl border-2 border-dashed p-6 sm:p-8 text-center cursor-pointer transition-colors ${
                dragActive
                  ? 'border-[#1D4ED8] bg-[#EFF4FF]'
                  : 'border-slate-300 bg-[#F8FAFD] hover:border-[#1D4ED8]/70 hover:bg-[#EFF4FF]/40'
              }`}
            >
              <ImagePlus className="w-7 h-7 text-[#1D4ED8] mx-auto" aria-hidden="true" />
              <p className="mt-2.5 text-sm font-semibold text-[#0B1F3A]">
                Görsel seçin, sürükleyip bırakın veya PDF’ten Ctrl+V ile yapıştırın
              </p>
              <p className="mt-1 text-xs text-slate-500">
                PNG, JPG, JPEG, WebP desteklenir (otomatik sıkıştırılarak veritabanına kaydedilir).
              </p>
              <div className="mt-3 flex justify-center">
                <span
                  onClick={(e) => {
                    e.stopPropagation();
                    void handlePasteButtonClick();
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-emerald-600/40 text-xs font-semibold text-emerald-800 hover:bg-emerald-50"
                >
                  <ClipboardPaste className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Panodan Yapıştır (Ctrl+V)</span>
                </span>
              </div>
            </div>
          )}

          {pasteNotice && (
            <div
              role="status"
              className="flex items-start gap-2 text-xs text-emerald-900 bg-emerald-50 border border-emerald-200 rounded-lg px-3 py-2"
            >
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-700" aria-hidden="true" />
              <span>{pasteNotice}</span>
            </div>
          )}

          {editingQuestion && removeExistingImage && existingImageUrl && !selectedFile && (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-amber-900 bg-amber-50 border border-amber-200 rounded-lg px-3.5 py-2.5">
              <span>Değişiklikleri kaydettiğinizde mevcut soru görseli veritabanından kaldırılacaktır.</span>
              <button
                type="button"
                disabled={submitting}
                onClick={() => setRemoveExistingImage(false)}
                className="font-semibold text-amber-950 underline underline-offset-2 shrink-0 self-start sm:self-auto"
              >
                Mevcut Görseli Geri Al
              </button>
            </div>
          )}

          {imageError && (
            <div
              role="alert"
              className="flex items-start gap-2 text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{imageError}</span>
            </div>
          )}
        </div>

        {/* Seçenekler */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {(
            [
              ['A', optionA, setOptionA],
              ['B', optionB, setOptionB],
              ['C', optionC, setOptionC],
              ['D', optionD, setOptionD],
            ] as const
          ).map(([key, val, setter]) => {
            const isCorrect = correctOption === key;
            return (
              <div key={key}>
                <div className="flex items-center justify-between mb-1.5">
                  <label htmlFor={`qf-opt-${key}`} className="block text-xs font-semibold text-slate-600">
                    {key} Seçeneği <span className="text-red-600">*</span>
                  </label>
                  {isCorrect && <span className="text-[11px] font-semibold text-emerald-700">Doğru cevap</span>}
                </div>
                <input
                  id={`qf-opt-${key}`}
                  type="text"
                  required
                  maxLength={LIMITS.OPTION_MAX}
                  value={val}
                  onChange={(e) => setter(e.target.value)}
                  placeholder={`${key} şıkkını yazın`}
                  className={`w-full min-h-[46px] px-3.5 py-2 rounded-lg border text-sm text-[#0B1F3A] focus:outline-none ${
                    isCorrect
                      ? 'border-emerald-500 bg-emerald-50/40 focus:border-emerald-600'
                      : 'border-slate-300 bg-white focus:border-[#1D4ED8]'
                  }`}
                />
              </div>
            );
          })}
        </div>

        {/* Doğru Cevap */}
        <div>
          <span className="block text-xs font-semibold text-slate-600 mb-2">
            Doğru Cevap <span className="text-red-600">*</span>
          </span>
          <div className="inline-flex p-1 rounded-xl bg-slate-100 gap-1" role="radiogroup" aria-label="Doğru cevap">
            {ALLOWED_OPTIONS.map((opt) => (
              <button
                key={opt}
                type="button"
                role="radio"
                aria-checked={correctOption === opt}
                onClick={() => setCorrectOption(opt)}
                className={`w-14 min-h-[42px] rounded-lg text-sm font-bold transition-colors ${
                  correctOption === opt ? 'bg-[#0B1F3A] text-white' : 'text-slate-600 hover:text-[#0B1F3A]'
                }`}
              >
                {opt}
              </button>
            ))}
          </div>
        </div>

        {/* Ayrıntılı Çözüm */}
        <div className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label htmlFor="qf-explanation" className="block text-xs font-semibold text-slate-600">
              Ayrıntılı Çözüm <span className="text-red-600">*</span>
            </label>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={solveLoading || submitting}
                onClick={() => {
                  void handleGenerateAiSolution();
                }}
                className="inline-flex items-center gap-1.5 min-h-[34px] px-3 py-1.5 rounded-lg bg-[#0B1F3A] text-white text-xs font-semibold hover:bg-[#1D4ED8] disabled:opacity-60 transition-colors"
              >
                {solveLoading ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                ) : (
                  <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                )}
                <span>
                  {solveLoading
                    ? 'Yapay Zeka Çözüyor...'
                    : 'Ayrıntılı çözüm için yapay zekayı kullan'}
                </span>
              </button>
              <span className="font-mono text-xs text-slate-400 tabular-nums">
                {explanation.length} karakter (sınırsız)
              </span>
            </div>
          </div>

          {solveLoading && (
            <div
              role="status"
              className="flex items-center gap-2 text-xs text-[#1D4ED8] font-medium bg-[#EFF4FF] border border-[#BFDBFE] rounded-lg px-3 py-2"
            >
              <Loader2 className="w-4 h-4 animate-spin shrink-0" aria-hidden="true" />
              <span>Soru inceleniyor, adım adım ayrıntılı çözüm hazırlanıyor...</span>
            </div>
          )}

          {solveNotice && (
            <div
              role="status"
              className={`flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs rounded-lg px-3 py-2 border ${
                solveSuggestedOption
                  ? 'bg-amber-50 border-amber-200 text-amber-950'
                  : 'bg-emerald-50 border-emerald-200 text-emerald-900'
              }`}
            >
              <div className="flex items-start gap-2">
                {solveSuggestedOption ? (
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-amber-700" aria-hidden="true" />
                ) : (
                  <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-700" aria-hidden="true" />
                )}
                <span>{solveNotice}</span>
              </div>
              {solveSuggestedOption && (
                <button
                  type="button"
                  onClick={() => {
                    setCorrectOption(solveSuggestedOption);
                    setSolveSuggestedOption(null);
                    setSolveNotice(`Doğru cevap ${solveSuggestedOption} olarak güncellendi. Çözümü inceleyip soruyu kaydedebilirsiniz.`);
                  }}
                  className="shrink-0 px-2.5 py-1 rounded-md bg-amber-700 text-white font-semibold hover:bg-amber-800 transition-colors"
                >
                  Doğru cevabı {solveSuggestedOption} yap
                </button>
              )}
            </div>
          )}

          {solveError && (
            <div
              role="alert"
              className="flex items-start gap-2 text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{solveError}</span>
            </div>
          )}

          <textarea
            ref={explanationRef}
            id="qf-explanation"
            required
            rows={7}
            value={explanation}
            onFocus={() => handleFieldFocus('explanation')}
            onChange={(e) => setExplanation(e.target.value)}
            style={buildEditorInlineStyle(explanationStyle)}
            placeholder="Sorunun adım adım çözümünü yazın veya üstteki 'Ayrıntılı çözüm için yapay zekayı kullan' düğmesine tıklayın..."
            className={`w-full px-4 py-3 rounded-xl focus:outline-none transition-colors ${buildBorderClassName(
              explanationStyle.borderPreset
            )} focus:border-[#1D4ED8]`}
          />

          {activeSolutionPreviewUrl && (
            <div className="rounded-xl border border-[#BFDBFE] bg-[#EFF4FF]/40 p-4 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-semibold text-[#0B1F3A]">Çözüm Şeması / Görseli</p>
                <button
                  type="button"
                  onClick={() => {
                    if (solutionPreviewUrl) {
                      URL.revokeObjectURL(solutionPreviewUrl);
                    }
                    setSolutionImageFile(null);
                    setSolutionPreviewUrl(null);
                    if (existingSolutionImageUrl) {
                      setRemoveExistingSolutionImage(true);
                    }
                  }}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold text-red-700 hover:bg-red-50 transition-colors"
                >
                  <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Şemayı Kaldır</span>
                </button>
              </div>
              <div className="rounded-lg overflow-hidden bg-white border border-slate-200 flex items-center justify-center p-2">
                <QuestionImage
                  src={activeSolutionPreviewUrl}
                  alt="Yapay zeka çözüm şeması ön izlemesi"
                  className="max-h-[300px] w-auto object-contain rounded"
                />
              </div>
            </div>
          )}

          {showMarks && activeField === 'explanation' && (
            <div className="rounded-lg border border-dashed border-slate-300 bg-slate-50 px-3 py-2 font-mono text-xs text-slate-500 whitespace-pre-wrap">
              {formatWithParagraphMarks(explanation)}
            </div>
          )}
        </div>
      </section>

      {error && (
        <div
          role="alert"
          className="flex items-start gap-2.5 text-sm text-red-700 bg-red-50 border border-red-200 rounded-xl px-4 py-3"
        >
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      {success && (
        <div
          role="status"
          className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-sm text-emerald-900 bg-emerald-50 border border-emerald-200 rounded-xl px-4 py-3"
        >
          <div className="flex items-start gap-2.5">
            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-700" aria-hidden="true" />
            <span className="font-medium">{success}</span>
          </div>
          {onGoToMyQuestions && (
            <button
              type="button"
              onClick={onGoToMyQuestions}
              className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-900 hover:text-emerald-700 underline underline-offset-2 shrink-0 self-start sm:self-auto"
            >
              <span>Sorularım&apos;a Git</span>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          )}
        </div>
      )}

      <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-end gap-3 pt-2 border-t border-slate-100">
        {editingQuestion && onCancelEdit && (
          <button
            type="button"
            disabled={submitting}
            onClick={onCancelEdit}
            className="min-h-[46px] px-5 py-2.5 rounded-xl border border-slate-300 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            Vazgeç
          </button>
        )}
        <button
          type="submit"
          disabled={submitting}
          className="inline-flex items-center justify-center gap-2 min-h-[48px] px-7 py-2.5 rounded-xl bg-[#0B1F3A] text-white text-sm font-semibold hover:bg-[#1D4ED8] disabled:opacity-60 transition-colors"
        >
          {submitting ? <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" /> : <Save className="w-4 h-4" aria-hidden="true" />}
          <span>
            {submitting
              ? uploadProgress !== null
                ? `Görsel Yükleniyor (%${uploadProgress})...`
                : 'Kaydediliyor...'
              : editingQuestion
              ? 'Değişiklikleri Kaydet'
              : 'Soruyu Kaydet'}
          </span>
        </button>
      </div>
    </form>
  );
}
