'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  AlertTriangle,
  CheckCheck,
  CheckCircle2,
  Eye,
  EyeOff,
  FileText,
  FileUp,
  Loader2,
  RefreshCw,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  createQuestionInFirestore,
  deleteImportedDraftFromFirestore,
  deleteImportedDraftsBatch,
  listMyImportedDrafts,
  saveImportedDraftsBatch,
  updateImportedDraftInFirestore,
  type FirestoreQuestion,
  type ImportedDraftCreateInput,
  type QuestionDifficultyKey,
} from '@/lib/firebase/firestore-service';
import {
  deleteQuestionImage,
  uploadQuestionImage,
  validateImportSourceFile,
} from '@/lib/firebase/storage-service';
import { findDuplicateMatch, type ExistingPromptCandidate } from '@/lib/import/question-normalizer';
import { readJsonSafely } from '@/lib/http/safe-json';
import type { Subject, SubjectSlug } from '@/lib/types';
import ImportedQuestionCard, { type LocalDraftItem } from './ImportedQuestionCard';
import PdfCanvasViewer from './PdfCanvasViewer';

interface BulkImportTabProps {
  subjects: Subject[];
  existingQuestions: FirestoreQuestion[];
  firebaseUser: User | null;
  onApproved: () => Promise<void>;
}

type FileJobStatus = 'queued' | 'uploading' | 'parsing' | 'saving' | 'done' | 'error';

interface FileJob {
  id: string;
  fileName: string;
  fileSize: number;
  fileType: 'pdf' | 'docx';
  status: FileJobStatus;
  progress: number;
  detectedCount?: number;
  message?: string;
}

interface PdfPreviewItem {
  id: string;
  fileName: string;
  file: File;
}

type FilterKey = 'all' | 'ready' | 'incomplete' | 'duplicate' | 'visual';

interface ParseApiResponse {
  fileName?: string;
  fileType?: 'pdf' | 'docx';
  totalDetected?: number;
  questions?: Array<{
    questionIndex: number;
    pageNumber?: number;
    prompt: string;
    optionA: string;
    optionB: string;
    optionC: string;
    optionD: string;
    correctOption: '' | 'A' | 'B' | 'C' | 'D';
    explanation: string;
    suggestedSubjectSlug: SubjectSlug;
    suggestedDifficulty: QuestionDifficultyKey;
    questionType: 'topic_based' | 'next_gen';
    hasVisual: boolean;
    visualDescription: string;
    imageMarker: string;
    isIncomplete: boolean;
    warningReason: string;
  }>;
  embeddedImages?: Record<string, { mimeType: 'image/png' | 'image/jpeg'; fileName: string; dataUrl: string }>;
  error?: string;
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function dataUrlToFile(dataUrl: string, fileName: string, mimeType: 'image/png' | 'image/jpeg'): File | null {
  try {
    const commaIdx = dataUrl.indexOf(',');
    if (commaIdx === -1) return null;
    const base64 = dataUrl.slice(commaIdx + 1);
    const binary = atob(base64);
    const len = binary.length;
    const bytes = new Uint8Array(len);
    for (let i = 0; i < len; i += 1) {
      bytes[i] = binary.charCodeAt(i);
    }
    return new File([bytes], fileName, { type: mimeType });
  } catch {
    return null;
  }
}

export default function BulkImportTab({
  subjects,
  existingQuestions,
  firebaseUser,
  onApproved,
}: BulkImportTabProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const previewUrlsRef = useRef<string[]>([]);

  const [dragActive, setDragActive] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [jobs, setJobs] = useState<FileJob[]>([]);
  const [drafts, setDrafts] = useState<LocalDraftItem[]>([]);
  const [loadingDrafts, setLoadingDrafts] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [filter, setFilter] = useState<FilterKey>('all');
  const [globalError, setGlobalError] = useState<string | null>(null);
  const [globalNotice, setGlobalNotice] = useState<string | null>(null);
  const [confirmBulkDelete, setConfirmBulkDelete] = useState(false);
  const [bulkApproving, setBulkApproving] = useState(false);
  const [bulkProgressText, setBulkProgressText] = useState<string | null>(null);

  // PDF önizleme araçları
  const [pdfPreviews, setPdfPreviews] = useState<PdfPreviewItem[]>([]);
  const [activePdfId, setActivePdfId] = useState<string | null>(null);
  const [showPdfPreview, setShowPdfPreview] = useState(false);

  // Toplu kategori / zorluk atama state'i
  const [bulkSubjectSlug, setBulkSubjectSlug] = useState<SubjectSlug | ''>('');
  const [bulkUnitId, setBulkUnitId] = useState('');
  const [bulkTopicId, setBulkTopicId] = useState('');
  const [bulkDifficulty, setBulkDifficulty] = useState<QuestionDifficultyKey | ''>('');

  const uid = firebaseUser?.uid ?? null;

  // Component unmount olduğunda bellekteki Blob URL'lerini temizle
  useEffect(() => {
    const urls = previewUrlsRef.current;
    return () => {
      urls.forEach((url) => URL.revokeObjectURL(url));
    };
  }, []);

  // Bekleyen taslakları Firestore'dan yükle
  useEffect(() => {
    if (!uid) return;
    let active = true;
    listMyImportedDrafts(uid)
      .then((rows) => {
        if (!active) return;
        setDrafts(rows);
        setGlobalError(null);
      })
      .catch(() => {
        if (!active) return;
        setGlobalError('Bekleyen içe aktarma taslakları alınırken bir sorun oluştu.');
      })
      .finally(() => {
        if (active) setLoadingDrafts(false);
      });
    return () => {
      active = false;
    };
  }, [uid]);

  const refreshDrafts = async () => {
    if (!uid) return;
    setLoadingDrafts(true);
    try {
      const rows = await listMyImportedDrafts(uid);
      setDrafts((prev) => {
        const localById = new Map(prev.map((p) => [p.id, p]));
        return rows.map((row) => {
          const prevItem = localById.get(row.id);
          return prevItem?.localImageFile
            ? {
                ...row,
                localImageFile: prevItem.localImageFile,
                localImagePreviewUrl: prevItem.localImagePreviewUrl,
              }
            : row;
        });
      });
      setGlobalError(null);
    } catch {
      setGlobalError('Taslaklar yenilenemedi.');
    } finally {
      setLoadingDrafts(false);
    }
  };

  const trackObjectUrl = (url: string) => {
    previewUrlsRef.current.push(url);
    return url;
  };

  const updateJob = (jobId: string, patch: Partial<FileJob>) => {
    setJobs((prev) => prev.map((j) => (j.id === jobId ? { ...j, ...patch } : j)));
  };

  const handleFilesSelected = async (fileList: FileList | File[]) => {
    if (!firebaseUser) {
      setGlobalError('Dosya yükleyebilmek için lütfen Google öğretmen hesabınızla giriş yapın.');
      return;
    }

    const incoming = Array.from(fileList);
    if (incoming.length === 0) return;

    setGlobalError(null);
    setGlobalNotice(null);

    const validFiles: File[] = [];
    const rejectedMessages: string[] = [];

    for (const file of incoming) {
      const err = validateImportSourceFile(file);
      if (err) {
        rejectedMessages.push(`${file.name}: ${err}`);
      } else {
        validFiles.push(file);
      }
    }

    if (rejectedMessages.length > 0) {
      setGlobalError(rejectedMessages.join(' | '));
    }
    if (validFiles.length === 0) return;

    // PDF önizleme listesine ekle
    const newPdfItems: PdfPreviewItem[] = [];
    for (const file of validFiles) {
      if (file.name.toLowerCase().endsWith('.pdf')) {
        newPdfItems.push({
          id: `pdf-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
          fileName: file.name,
          file,
        });
      }
    }
    if (newPdfItems.length > 0) {
      setPdfPreviews((prev) => [...newPdfItems, ...prev]);
      setActivePdfId(newPdfItems[0].id);
      setShowPdfPreview(true);
    }

    const newJobs: FileJob[] = validFiles.map((file, idx) => ({
      id: `job-${Date.now()}-${idx}`,
      fileName: file.name,
      fileSize: file.size,
      fileType: file.name.toLowerCase().endsWith('.pdf') ? 'pdf' : 'docx',
      status: 'queued',
      progress: 0,
    }));
    setJobs((prev) => [...newJobs, ...prev]);
    setProcessing(true);

    // Mevcut soru bankası + aktif taslaklardan tekrar kontrol listesi oluştur
    const candidatePool: ExistingPromptCandidate[] = [
      ...existingQuestions.map((q) => ({
        id: q.id,
        prompt: q.prompt,
        label: q.topicTitle ? `${q.topicTitle} sorusu` : 'Mevcut soru bankası',
      })),
      ...drafts.map((d) => ({
        id: d.id,
        prompt: d.prompt,
        label: `${d.sourceFileName} (Soru #${d.questionIndex})`,
      })),
    ];

    let totalSaved = 0;

    for (let i = 0; i < validFiles.length; i += 1) {
      const file = validFiles[i];
      const job = newJobs[i];

      try {
        // 1) Kaynak dosyayı sunucu API üzerinden gerçek soru ayrıştırmaya gönder (Storage etkinleştirme gerekmez)
        const sourceStoragePath: string | undefined = undefined;
        updateJob(job.id, {
          status: 'parsing',
          progress: 35,
          message: 'Sorular, tablolar ve matematiksel ifadeler tanınıyor...',
        });

        const idToken = await firebaseUser.getIdToken();
        const formData = new FormData();
        formData.append('file', file);

        const res = await fetch('/api/import/parse', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${idToken}`,
          },
          body: formData,
        });

        const data = await readJsonSafely<ParseApiResponse>(res);
        if (!res.ok) {
          throw new Error(data.error || 'Dosya analiz edilirken hata oluştu.');
        }

        const detected = data.questions ?? [];
        if (detected.length === 0) {
          updateJob(job.id, {
            status: 'done',
            progress: 100,
            detectedCount: 0,
            message: 'Bu dosyada çoktan seçmeli soru tespit edilemedi.',
          });
          continue;
        }

        updateJob(job.id, {
          status: 'saving',
          progress: 85,
          detectedCount: detected.length,
          message: `${detected.length} soru kontrol taslağı olarak kaydediliyor...`,
        });

        const createInputs: ImportedDraftCreateInput[] = [];
        const imageMarkerByIdx: Array<string> = [];

        for (const item of detected) {
          const dup = findDuplicateMatch(item.prompt, candidatePool);
          candidatePool.push({
            id: `batch-${job.id}-${item.questionIndex}`,
            prompt: item.prompt,
            label: `${file.name} (Soru #${item.questionIndex})`,
          });

          createInputs.push({
            sourceFileName: file.name,
            sourceFileType: file.name.toLowerCase().endsWith('.pdf') ? 'pdf' : 'docx',
            ...(sourceStoragePath ? { sourceStoragePath } : {}),
            ...(item.pageNumber ? { pageNumber: item.pageNumber } : {}),
            questionIndex: item.questionIndex,
            isIncomplete: item.isIncomplete,
            ...(item.warningReason ? { warningReason: item.warningReason } : {}),
            isDuplicate: dup.isDuplicate,
            ...(dup.reason ? { duplicateReason: dup.reason } : {}),
            hasVisual: item.hasVisual,
            ...(item.visualDescription ? { visualDescription: item.visualDescription } : {}),
            subjectSlug: item.suggestedSubjectSlug,
            questionType: item.questionType,
            ...(item.questionType === 'next_gen' ? { nextGenSubtype: 'gunluk_yasam' } : {}),
            difficulty: item.suggestedDifficulty,
            prompt: item.prompt,
            optionA: item.optionA,
            optionB: item.optionB,
            optionC: item.optionC,
            optionD: item.optionD,
            correctOption: item.correctOption,
            explanation: item.explanation,
          });
          imageMarkerByIdx.push(item.imageMarker || '');
        }

        const savedRows = await saveImportedDraftsBatch(firebaseUser.uid, createInputs);
        const embeddedMap = data.embeddedImages ?? {};

        const localItems: LocalDraftItem[] = savedRows.map((row, idx) => {
          const marker = imageMarkerByIdx[idx];
          const embedded = marker ? embeddedMap[marker] : undefined;
          if (!embedded) return row;
          const imgFile = dataUrlToFile(embedded.dataUrl, embedded.fileName, embedded.mimeType);
          if (!imgFile) return row;
          const previewUrl = trackObjectUrl(URL.createObjectURL(imgFile));
          return {
            ...row,
            localImageFile: imgFile,
            localImagePreviewUrl: previewUrl,
          };
        });

        setDrafts((prev) => [...localItems, ...prev]);
        totalSaved += localItems.length;

        updateJob(job.id, {
          status: 'done',
          progress: 100,
          detectedCount: localItems.length,
          message: `${localItems.length} soru kontrol ekranına aktarıldı.`,
        });
      } catch (err) {
        updateJob(job.id, {
          status: 'error',
          progress: 100,
          message: err instanceof Error ? err.message : 'Dosya işlenemedi.',
        });
      }
    }

    setProcessing(false);
    if (totalSaved > 0) {
      setGlobalNotice(
        `${totalSaved} soru kontrol ekranına eklendi. Hiçbir soru siz onaylamadan öğrenci ekranında yayımlanmaz.`
      );
    }
  };

  const handleDraftChange = (id: string, patch: Partial<LocalDraftItem>) => {
    setDrafts((prev) => prev.map((d) => (d.id === id ? { ...d, ...patch } : d)));
  };

  const handleSetLocalImage = (id: string, file: File | null) => {
    setDrafts((prev) =>
      prev.map((d) => {
        if (d.id !== id) return d;
        const previewUrl = file ? trackObjectUrl(URL.createObjectURL(file)) : null;
        return {
          ...d,
          localImageFile: file,
          localImagePreviewUrl: previewUrl,
        };
      })
    );
  };

  const handleSaveDraftChanges = async (id: string) => {
    const target = drafts.find((d) => d.id === id);
    if (!target) return;
    handleDraftChange(id, { busy: true, rowError: null });
    let newlyUploadedPath: string | undefined;
    try {
      let nextImageUrl: string | null | undefined = target.imageUrl ?? null;
      let nextImagePath: string | null | undefined = target.imagePath ?? null;

      if (target.localImageFile && firebaseUser) {
        const uploaded = await uploadQuestionImage(firebaseUser.uid, target.localImageFile, undefined, 'private');
        nextImageUrl = uploaded.imageUrl;
        nextImagePath = uploaded.imagePath;
        newlyUploadedPath = uploaded.imagePath;
      }

      await updateImportedDraftInFirestore(id, {
        subjectSlug: target.subjectSlug,
        unitId: target.unitId ?? '',
        topicId: target.topicId ?? '',
        outcomeId: target.outcomeId ?? '',
        questionType: target.questionType,
        nextGenSubtype: target.questionType === 'next_gen' ? target.nextGenSubtype ?? 'gunluk_yasam' : null,
        difficulty: target.difficulty,
        prompt: target.prompt,
        optionA: target.optionA,
        optionB: target.optionB,
        optionC: target.optionC,
        optionD: target.optionD,
        correctOption: target.correctOption,
        explanation: target.explanation,
        isIncomplete: target.isIncomplete,
        hasVisual: target.hasVisual,
        imageUrl: nextImageUrl,
        imagePath: nextImagePath,
      });

      handleDraftChange(id, {
        busy: false,
        imageUrl: nextImageUrl ?? undefined,
        imagePath: nextImagePath ?? undefined,
        localImageFile: null,
        localImagePreviewUrl: null,
      });
      setGlobalNotice(
        newlyUploadedPath
          ? 'Taslak ve görsel veritabanına kaydedildi.'
          : 'Taslak değişiklikleri kaydedildi.'
      );
    } catch (err) {
      if (newlyUploadedPath) {
        await deleteQuestionImage(newlyUploadedPath);
      }
      handleDraftChange(id, {
        busy: false,
        rowError: err instanceof Error && err.message ? err.message : 'Taslak güncellenemedi. Lütfen tekrar deneyin.',
      });
    }
  };

  const approveSingleDraft = async (draft: LocalDraftItem): Promise<boolean> => {
    if (!firebaseUser) {
      setGlobalError('Soruları onaylamak için Google öğretmen hesabınızla giriş yapın.');
      return false;
    }

    if (!draft.prompt.trim() || draft.prompt.trim().length < 10) {
      handleDraftChange(draft.id, { rowError: 'Soru metni en az 10 karakter olmalıdır.' });
      return false;
    }
    if (!draft.optionA.trim() || !draft.optionB.trim() || !draft.optionC.trim() || !draft.optionD.trim()) {
      handleDraftChange(draft.id, { rowError: 'Lütfen A, B, C ve D seçeneklerinin tamamını doldurun.' });
      return false;
    }
    if (!draft.correctOption) {
      handleDraftChange(draft.id, { rowError: 'Lütfen doğru cevap seçeneğini işaretleyin.' });
      return false;
    }
    if (!draft.unitId || !draft.topicId) {
      handleDraftChange(draft.id, { rowError: 'Lütfen ders, ünite ve konu seçimini tamamlayın.' });
      return false;
    }
    if (draft.isIncomplete) {
      handleDraftChange(draft.id, {
        rowError: 'Bu soru "Eksik / kontrol gerekli" olarak işaretli. Onaylamadan önce işareti kaldırın.',
      });
      return false;
    }

    handleDraftChange(draft.id, { busy: true, rowError: null });
    let newlyUploadedPath: string | undefined;

    try {
      let imageUrl: string | undefined = draft.imageUrl;
      let imagePath: string | undefined = draft.imagePath;

      if (draft.localImageFile) {
        const uploaded = await uploadQuestionImage(firebaseUser.uid, draft.localImageFile, undefined, 'public');
        imageUrl = uploaded.imageUrl;
        imagePath = uploaded.imagePath;
        newlyUploadedPath = uploaded.imagePath;
      }

      const subject = subjects.find((s) => s.slug === draft.subjectSlug);
      const unit = subject?.units.find((u) => u.id === draft.unitId);
      const topic = unit?.topics.find((t) => t.id === draft.topicId);
      const outcome = topic?.outcomes?.find((o) => o.id === draft.outcomeId);

      const newQuestionId = await createQuestionInFirestore(firebaseUser, {
        subjectSlug: draft.subjectSlug,
        subjectName: subject?.name,
        unitId: draft.unitId,
        unitTitle: unit?.title,
        topicId: draft.topicId,
        topicTitle: topic?.title,
        ...(outcome ? { outcomeId: outcome.id, outcomeCode: outcome.code, outcomeText: outcome.text } : {}),
        questionType: draft.questionType,
        nextGenSubtype: draft.questionType === 'next_gen' ? draft.nextGenSubtype ?? 'gunluk_yasam' : null,
        difficulty: draft.difficulty,
        visibility: 'public',
        prompt: draft.prompt.trim(),
        optionA: draft.optionA.trim(),
        optionB: draft.optionB.trim(),
        optionC: draft.optionC.trim(),
        optionD: draft.optionD.trim(),
        correctOption: draft.correctOption,
        explanation: draft.explanation.trim(),
        ...(imageUrl ? { imageUrl } : {}),
        ...(imagePath ? { imagePath } : {}),
      });

      await updateImportedDraftInFirestore(draft.id, {
        status: 'approved',
        publishedQuestionId: newQuestionId,
        ...(imageUrl ? { imageUrl } : {}),
        ...(imagePath ? { imagePath } : {}),
      });

      setDrafts((prev) => prev.filter((d) => d.id !== draft.id));
      setSelectedIds((prev) => {
        const next = new Set(prev);
        next.delete(draft.id);
        return next;
      });
      return true;
    } catch (err) {
      if (newlyUploadedPath) {
        await deleteQuestionImage(newlyUploadedPath);
      }
      handleDraftChange(draft.id, {
        busy: false,
        rowError: err instanceof Error ? err.message : 'Soru soru bankasına kaydedilemedi.',
      });
      return false;
    }
  };

  const handleApproveOne = async (id: string) => {
    const target = drafts.find((d) => d.id === id);
    if (!target) return;
    const ok = await approveSingleDraft(target);
    if (ok) {
      setGlobalNotice('Soru onaylandı ve ilgili ders/konu altında soru bankasına kaydedildi.');
      await onApproved();
    }
  };

  const handleDeleteOne = async (id: string) => {
    handleDraftChange(id, { busy: true, rowError: null });
    try {
      await deleteImportedDraftFromFirestore(id);
      setDrafts((prev) => prev.filter((d) => d.id !== id));
      setSelectedIds((prev) => {
        const next = new Set(prev);
        next.delete(id);
        return next;
      });
    } catch {
      handleDraftChange(id, { busy: false, rowError: 'Taslak silinirken hata oluştu.' });
    }
  };

  const handleBulkApplyMeta = () => {
    if (selectedIds.size === 0) return;
    if (!bulkSubjectSlug && !bulkDifficulty && !bulkUnitId && !bulkTopicId) return;

    setDrafts((prev) =>
      prev.map((d) => {
        if (!selectedIds.has(d.id)) return d;
        const nextSubject = bulkSubjectSlug || d.subjectSlug;
        const subjectChanged = Boolean(bulkSubjectSlug && bulkSubjectSlug !== d.subjectSlug);
        return {
          ...d,
          subjectSlug: nextSubject,
          unitId: bulkUnitId ? bulkUnitId : subjectChanged ? '' : d.unitId,
          topicId: bulkTopicId ? bulkTopicId : bulkUnitId || subjectChanged ? '' : d.topicId,
          outcomeId: bulkUnitId || bulkTopicId || subjectChanged ? '' : d.outcomeId,
          difficulty: bulkDifficulty || d.difficulty,
          rowError: null,
        };
      })
    );
    setGlobalNotice(`Seçili ${selectedIds.size} sorunun kategori/zorluk bilgisi güncellendi.`);
  };

  const handleBulkApprove = async () => {
    const targets = drafts.filter((d) => selectedIds.has(d.id));
    if (targets.length === 0) return;
    setBulkApproving(true);
    setGlobalError(null);
    let okCount = 0;
    let failCount = 0;

    for (let i = 0; i < targets.length; i += 1) {
      setBulkProgressText(`${i + 1} / ${targets.length} soru onaylanıyor...`);
      const ok = await approveSingleDraft(targets[i]);
      if (ok) okCount += 1;
      else failCount += 1;
    }

    setBulkApproving(false);
    setBulkProgressText(null);
    if (okCount > 0) {
      await onApproved();
      setGlobalNotice(
        failCount > 0
          ? `${okCount} soru onaylanıp kaydedildi. ${failCount} soruda eksik bilgi bulunduğu için beklemeye alındı.`
          : `${okCount} soru başarıyla onaylandı ve soru bankasına kaydedildi.`
      );
    } else if (failCount > 0) {
      setGlobalError(
        `${failCount} soru onaylanamadı. Kartların üzerindeki eksik alan uyarılarını (ders/ünite/konu, şıklar, doğru cevap) tamamlayın.`
      );
    }
  };

  const handleBulkDelete = async () => {
    const ids = Array.from(selectedIds);
    if (ids.length === 0) return;
    setConfirmBulkDelete(false);
    try {
      await deleteImportedDraftsBatch(ids);
      setDrafts((prev) => prev.filter((d) => !selectedIds.has(d.id)));
      setSelectedIds(new Set());
      setGlobalNotice(`${ids.length} taslak soru silindi.`);
    } catch {
      setGlobalError('Seçili taslaklar silinirken bir sorun oluştu.');
    }
  };

  const isDraftReady = (d: LocalDraftItem) =>
    d.prompt.trim().length >= 10 &&
    Boolean(d.optionA.trim() && d.optionB.trim() && d.optionC.trim() && d.optionD.trim()) &&
    Boolean(d.correctOption) &&
    Boolean(d.unitId && d.topicId) &&
    !d.isIncomplete;

  const counts = useMemo(() => {
    let ready = 0;
    let incomplete = 0;
    let duplicate = 0;
    let visual = 0;
    drafts.forEach((d) => {
      if (isDraftReady(d)) ready += 1;
      if (d.isIncomplete) incomplete += 1;
      if (d.isDuplicate) duplicate += 1;
      if (d.hasVisual) visual += 1;
    });
    return { all: drafts.length, ready, incomplete, duplicate, visual };
  }, [drafts]);

  const filteredDrafts = useMemo(() => {
    return drafts.filter((d) => {
      if (filter === 'ready') return isDraftReady(d);
      if (filter === 'incomplete') return d.isIncomplete;
      if (filter === 'duplicate') return d.isDuplicate;
      if (filter === 'visual') return d.hasVisual;
      return true;
    });
  }, [drafts, filter]);

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const selectAllVisible = () => {
    setSelectedIds(new Set(filteredDrafts.map((d) => d.id)));
  };

  const selectOnlyReady = () => {
    setSelectedIds(new Set(drafts.filter(isDraftReady).map((d) => d.id)));
  };

  const activePdf = pdfPreviews.find((p) => p.id === activePdfId) ?? pdfPreviews[0] ?? null;

  const bulkSubjectObj = subjects.find((s) => s.slug === bulkSubjectSlug);
  const bulkUnits = bulkSubjectObj?.units ?? [];
  const bulkUnitObj = bulkUnits.find((u) => u.id === bulkUnitId);
  const bulkTopics = bulkUnitObj?.topics ?? [];

  if (!firebaseUser) {
    return (
      <div className="p-6 rounded-2xl bg-white border border-slate-200 text-center space-y-3">
        <FileUp className="w-8 h-8 text-[#1D4ED8] mx-auto" aria-hidden="true" />
        <h2 className="font-display text-lg font-bold text-[#0B1F3A]">Google Öğretmen Doğrulaması Gerekli</h2>
        <p className="text-sm text-slate-600 max-w-md mx-auto">
          Word (.docx) ve PDF (.pdf) dosyalarından soru aktarabilmek için lütfen Google öğretmen hesabınızla oturum açın.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Yükleme Kartı */}
      <section className="rounded-2xl bg-white border border-slate-200 p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="font-display text-lg font-bold text-[#0B1F3A]">
              Word (.docx) ve PDF (.pdf) Toplu Soru Aktarma
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 mt-1 max-w-2xl">
              Dosyalarınızdan sorular, A–D seçenekleri, tablolar, kesir/üs/kök ifadeleri ve gömülü görseller otomatik
              olarak çıkarılır. Aktarılan hiçbir soru siz kontrol edip onaylamadan öğrenci ekranında görünmez.
            </p>
          </div>
          <button
            type="button"
            onClick={() => void refreshDrafts()}
            disabled={loadingDrafts}
            className="inline-flex items-center gap-1.5 min-h-[38px] px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-[#0B1F3A] hover:border-[#1D4ED8] hover:text-[#1D4ED8] disabled:opacity-60"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loadingDrafts ? 'animate-spin' : ''}`} aria-hidden="true" />
            <span>Taslakları Yenile</span>
          </button>
        </div>

        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragActive(true);
          }}
          onDragLeave={() => setDragActive(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragActive(false);
            if (e.dataTransfer.files?.length) {
              void handleFilesSelected(e.dataTransfer.files);
            }
          }}
          className={`rounded-2xl border-2 border-dashed p-8 text-center transition-colors ${
            dragActive
              ? 'border-[#1D4ED8] bg-[#EFF4FF]'
              : 'border-slate-300 bg-[#F8FAFD] hover:border-[#1D4ED8]/70'
          }`}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
            multiple
            className="hidden"
            onChange={(e) => {
              if (e.target.files?.length) {
                void handleFilesSelected(e.target.files);
              }
              e.target.value = '';
            }}
          />
          <div className="w-12 h-12 rounded-xl bg-[#0B1F3A] text-white flex items-center justify-center mx-auto mb-3">
            <Upload className="w-6 h-6" aria-hidden="true" />
          </div>
          <p className="text-sm font-semibold text-[#0B1F3A]">
            Word (.docx) veya PDF (.pdf) dosyalarını buraya sürükleyin
          </p>
          <p className="text-xs text-slate-500 mt-1">
            Bilgisayardan veya telefondan birden fazla dosya seçebilirsiniz (dosya başına en fazla 15 MB)
          </p>
          <button
            type="button"
            disabled={processing}
            onClick={() => fileInputRef.current?.click()}
            className="mt-4 inline-flex items-center gap-2 min-h-[44px] px-5 py-2.5 rounded-xl bg-[#1D4ED8] text-white text-sm font-semibold hover:bg-[#0B1F3A] disabled:opacity-60 transition-colors"
          >
            {processing ? (
              <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
            ) : (
              <FileUp className="w-4 h-4" aria-hidden="true" />
            )}
            <span>{processing ? 'Dosyalar İşleniyor...' : 'Dosya Seç'}</span>
          </button>
        </div>

        {/* İlerleme Kuyruğu */}
        {jobs.length > 0 && (
          <div className="space-y-2 pt-2">
            <h3 className="text-xs font-bold text-[#0B1F3A] uppercase tracking-wider">Yükleme ve Analiz Durumu</h3>
            <ul className="space-y-2">
              {jobs.map((job) => (
                <li
                  key={job.id}
                  className="p-3 rounded-xl border border-slate-200 bg-white space-y-1.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div className="flex items-center gap-2 min-w-0">
                      <FileText className="w-4 h-4 text-[#1D4ED8] shrink-0" aria-hidden="true" />
                      <span className="font-semibold text-[#0B1F3A] truncate">{job.fileName}</span>
                      <span className="text-slate-400 shrink-0">({formatFileSize(job.fileSize)})</span>
                    </div>
                    <span
                      className={`font-semibold shrink-0 ${
                        job.status === 'error'
                          ? 'text-red-700'
                          : job.status === 'done'
                          ? 'text-emerald-700'
                          : 'text-[#1D4ED8]'
                      }`}
                    >
                      {job.status === 'done'
                        ? 'Tamamlandı'
                        : job.status === 'error'
                        ? 'Hata'
                        : job.status === 'queued'
                        ? 'Sırada'
                        : `%${job.progress}`}
                    </span>
                  </div>
                  <div className="h-1.5 rounded-full bg-slate-100 overflow-hidden">
                    <div
                      className={`h-full transition-all duration-300 ${
                        job.status === 'error'
                          ? 'bg-red-500'
                          : job.status === 'done'
                          ? 'bg-emerald-500'
                          : 'bg-[#1D4ED8]'
                      }`}
                      style={{ width: `${job.progress}%` }}
                    />
                  </div>
                  {job.message && (
                    <p className={`text-[11px] ${job.status === 'error' ? 'text-red-700' : 'text-slate-600'}`}>
                      {job.message}
                    </p>
                  )}
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>

      {/* Bildirim / Hata */}
      {globalError && (
        <div role="alert" className="p-4 rounded-xl bg-red-50 border border-red-200 text-sm text-red-800 flex items-start justify-between gap-3">
          <span>{globalError}</span>
          <button type="button" onClick={() => setGlobalError(null)} aria-label="Hatayı kapat" className="text-red-700">
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      )}
      {globalNotice && (
        <div role="status" className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-sm text-emerald-900 flex items-start justify-between gap-3">
          <span className="font-medium">{globalNotice}</span>
          <button type="button" onClick={() => setGlobalNotice(null)} aria-label="Bildirimi kapat" className="text-emerald-800">
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      )}

      {/* Orijinal PDF Önizleme (şekil kopyalama ve karşılaştırma için) */}
      {activePdf && (
        <section className="rounded-2xl bg-white border border-slate-200 overflow-hidden">
          <div className="px-4 py-3 bg-[#F8FAFD] border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-[#0B1F3A]">
              <FileText className="w-4 h-4 text-[#1D4ED8]" aria-hidden="true" />
              <span>Kaynak PDF Önizleme</span>
              {pdfPreviews.length > 1 ? (
                <select
                  value={activePdf.id}
                  onChange={(e) => setActivePdfId(e.target.value)}
                  className="px-2 py-1 rounded-md border border-slate-300 bg-white text-xs text-[#0B1F3A]"
                >
                  {pdfPreviews.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.fileName}
                    </option>
                  ))}
                </select>
              ) : (
                <span className="font-normal text-slate-500">({activePdf.fileName})</span>
              )}
            </div>
            <button
              type="button"
              onClick={() => setShowPdfPreview((v) => !v)}
              className="inline-flex items-center gap-1.5 min-h-[34px] px-3 py-1 rounded-lg border border-slate-300 bg-white text-xs font-medium text-[#0B1F3A] hover:border-[#1D4ED8]"
            >
              {showPdfPreview ? <EyeOff className="w-3.5 h-3.5" aria-hidden="true" /> : <Eye className="w-3.5 h-3.5" aria-hidden="true" />}
              <span>{showPdfPreview ? 'Önizlemeyi Gizle' : 'Önizlemeyi Göster'}</span>
            </button>
          </div>
          {showPdfPreview && (
            <div className="p-3 sm:p-4 bg-slate-100">
              <PdfCanvasViewer
                key={activePdf.id}
                file={activePdf.file}
                draftOptions={filteredDrafts.map((d, idx) => ({
                  id: d.id,
                  label: `Soru #${idx + 1} – ${d.prompt.trim().slice(0, 32) || d.sourceFileName}`,
                }))}
                onAttachImageToDraft={(draftId, file) => {
                  handleSetLocalImage(draftId, file);
                  handleDraftChange(draftId, { hasVisual: true, rowError: null });
                  setGlobalNotice('Kırpılan şekil seçilen soru kartına eklendi.');
                }}
              />
            </div>
          )}
        </section>
      )}

      {/* Öğretmen Kontrol ve Toplu İşlem Ekranı */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="font-display text-base font-bold text-[#0B1F3A]">
              Kontrol Bekleyen Sorular ({drafts.length})
            </h3>
            <p className="text-xs text-slate-500">
              Onayladığınız sorular ilgili ders, ünite ve konuya eklenerek soru bankasına kaydedilir.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { key: 'all', label: `Tümü (${counts.all})` },
                { key: 'ready', label: `Onaya Hazır (${counts.ready})` },
                { key: 'incomplete', label: `Eksik / Kontrol (${counts.incomplete})` },
                { key: 'duplicate', label: `Benzer / Tekrar (${counts.duplicate})` },
                { key: 'visual', label: `Görselli (${counts.visual})` },
              ] as Array<{ key: FilterKey; label: string }>
            ).map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setFilter(tab.key)}
                className={`min-h-[34px] px-3 py-1 rounded-lg text-xs font-semibold border transition-colors ${
                  filter === tab.key
                    ? 'bg-[#0B1F3A] text-white border-[#0B1F3A]'
                    : 'bg-white text-slate-700 border-slate-200 hover:border-[#1D4ED8] hover:text-[#1D4ED8]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Toplu Seçim ve Kategori Atama Çubuğu */}
        {drafts.length > 0 && (
          <div className="rounded-2xl bg-white border border-slate-200 p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="font-semibold text-[#0B1F3A]">{selectedIds.size} soru seçili</span>
                <button
                  type="button"
                  onClick={selectAllVisible}
                  className="px-2.5 py-1 rounded-md border border-slate-300 bg-white text-[#0B1F3A] hover:border-[#1D4ED8]"
                >
                  Görünürleri Seç
                </button>
                <button
                  type="button"
                  onClick={selectOnlyReady}
                  className="px-2.5 py-1 rounded-md border border-slate-300 bg-white text-[#0B1F3A] hover:border-[#1D4ED8]"
                >
                  Onaya Hazırları Seç
                </button>
                {selectedIds.size > 0 && (
                  <button
                    type="button"
                    onClick={() => setSelectedIds(new Set())}
                    className="px-2.5 py-1 rounded-md text-slate-600 hover:bg-slate-100"
                  >
                    Seçimi Temizle
                  </button>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {bulkProgressText && (
                  <span className="text-xs font-semibold text-[#1D4ED8] inline-flex items-center gap-1.5">
                    <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                    {bulkProgressText}
                  </span>
                )}

                {confirmBulkDelete ? (
                  <div className="inline-flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => void handleBulkDelete()}
                      className="min-h-[36px] px-3 py-1.5 rounded-lg bg-red-600 text-white text-xs font-semibold hover:bg-red-700"
                    >
                      {selectedIds.size} Soruyu Sil
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmBulkDelete(false)}
                      className="min-h-[36px] px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs font-medium text-slate-600"
                    >
                      Vazgeç
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    disabled={selectedIds.size === 0 || bulkApproving}
                    onClick={() => setConfirmBulkDelete(true)}
                    className="inline-flex items-center gap-1.5 min-h-[36px] px-3 py-1.5 rounded-lg border border-red-200 bg-white text-xs font-semibold text-red-700 hover:bg-red-50 disabled:opacity-50"
                  >
                    <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Seçilenleri Sil</span>
                  </button>
                )}

                <button
                  type="button"
                  disabled={selectedIds.size === 0 || bulkApproving}
                  onClick={() => void handleBulkApprove()}
                  className="inline-flex items-center gap-1.5 min-h-[36px] px-4 py-1.5 rounded-lg bg-[#0B1F3A] text-white text-xs font-semibold hover:bg-[#1D4ED8] disabled:opacity-50 transition-colors"
                >
                  {bulkApproving ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                  ) : (
                    <CheckCheck className="w-3.5 h-3.5" aria-hidden="true" />
                  )}
                  <span>Seçilenleri Onayla ve Kaydet</span>
                </button>
              </div>
            </div>

            {selectedIds.size > 0 && (
              <div className="pt-3 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2 items-end">
                <div>
                  <label htmlFor="bulk-sub" className="block text-[11px] font-semibold text-slate-600 mb-1">
                    Toplu Ders
                  </label>
                  <select
                    id="bulk-sub"
                    value={bulkSubjectSlug}
                    onChange={(e) => {
                      setBulkSubjectSlug(e.target.value as SubjectSlug | '');
                      setBulkUnitId('');
                      setBulkTopicId('');
                    }}
                    className="w-full min-h-[36px] px-2.5 py-1 rounded-lg border border-slate-300 bg-white text-xs text-[#0B1F3A]"
                  >
                    <option value="">Değiştirme</option>
                    {subjects.map((s) => (
                      <option key={s.slug} value={s.slug}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="bulk-unit" className="block text-[11px] font-semibold text-slate-600 mb-1">
                    Toplu Ünite
                  </label>
                  <select
                    id="bulk-unit"
                    value={bulkUnitId}
                    disabled={!bulkSubjectSlug}
                    onChange={(e) => {
                      setBulkUnitId(e.target.value);
                      setBulkTopicId('');
                    }}
                    className="w-full min-h-[36px] px-2.5 py-1 rounded-lg border border-slate-300 bg-white text-xs text-[#0B1F3A] disabled:bg-slate-50"
                  >
                    <option value="">Değiştirme</option>
                    {bulkUnits.map((u) => (
                      <option key={u.id} value={u.id}>
                        {u.order}. {u.title}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="bulk-topic" className="block text-[11px] font-semibold text-slate-600 mb-1">
                    Toplu Konu
                  </label>
                  <select
                    id="bulk-topic"
                    value={bulkTopicId}
                    disabled={!bulkUnitId}
                    onChange={(e) => setBulkTopicId(e.target.value)}
                    className="w-full min-h-[36px] px-2.5 py-1 rounded-lg border border-slate-300 bg-white text-xs text-[#0B1F3A] disabled:bg-slate-50"
                  >
                    <option value="">Değiştirme</option>
                    {bulkTopics.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.title}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="bulk-diff" className="block text-[11px] font-semibold text-slate-600 mb-1">
                    Toplu Zorluk
                  </label>
                  <select
                    id="bulk-diff"
                    value={bulkDifficulty}
                    onChange={(e) => setBulkDifficulty(e.target.value as QuestionDifficultyKey | '')}
                    className="w-full min-h-[36px] px-2.5 py-1 rounded-lg border border-slate-300 bg-white text-xs text-[#0B1F3A]"
                  >
                    <option value="">Değiştirme</option>
                    <option value="easy">Kolay</option>
                    <option value="medium">Orta</option>
                    <option value="hard">Zor</option>
                  </select>
                </div>

                <button
                  type="button"
                  onClick={handleBulkApplyMeta}
                  disabled={!bulkSubjectSlug && !bulkDifficulty && !bulkUnitId && !bulkTopicId}
                  className="min-h-[36px] px-3 py-1.5 rounded-lg bg-[#EFF4FF] border border-[#BFDBFE] text-xs font-semibold text-[#1D4ED8] hover:bg-[#DBEAFE] disabled:opacity-50"
                >
                  Seçilenlere Uygula
                </button>
              </div>
            )}
          </div>
        )}

        {/* Kart Listesi */}
        {loadingDrafts && drafts.length === 0 ? (
          <div className="p-10 rounded-2xl bg-white border border-slate-200 flex items-center justify-center gap-2 text-sm text-slate-600">
            <Loader2 className="w-4 h-4 animate-spin text-[#1D4ED8]" aria-hidden="true" />
            <span>Taslak sorular yükleniyor...</span>
          </div>
        ) : filteredDrafts.length === 0 ? (
          <div className="p-10 rounded-2xl bg-white border border-slate-200 text-center space-y-2">
            {drafts.length === 0 ? (
              <>
                <CheckCircle2 className="w-8 h-8 text-slate-300 mx-auto" aria-hidden="true" />
                <p className="text-sm font-semibold text-[#0B1F3A]">Kontrol bekleyen soru yok</p>
                <p className="text-xs text-slate-500">
                  Yukarıdan Word (.docx) veya PDF (.pdf) dosyası yüklediğinizde sorular burada kontrol kartı olarak listelenir.
                </p>
              </>
            ) : (
              <>
                <AlertTriangle className="w-7 h-7 text-slate-300 mx-auto" aria-hidden="true" />
                <p className="text-sm font-semibold text-[#0B1F3A]">Bu filtreye uyan soru bulunamadı</p>
                <button
                  type="button"
                  onClick={() => setFilter('all')}
                  className="mt-1 px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-semibold text-[#0B1F3A] hover:border-[#1D4ED8]"
                >
                  Tüm Soruları Göster
                </button>
              </>
            )}
          </div>
        ) : (
          <div className="space-y-4">
            {filteredDrafts.map((draft, idx) => (
              <ImportedQuestionCard
                key={draft.id}
                draft={draft}
                indexNumber={idx + 1}
                subjects={subjects}
                selected={selectedIds.has(draft.id)}
                onToggleSelect={toggleSelect}
                onChange={handleDraftChange}
                onSaveDraftChanges={handleSaveDraftChanges}
                onApprove={handleApproveOne}
                onDelete={handleDeleteOne}
                onSetLocalImage={handleSetLocalImage}
              />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
