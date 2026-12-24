'use client';

import { useRef, useState } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  ClipboardPaste,
  CopyCheck,
  FileImage,
  Loader2,
  Shapes,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import type {
  AnswerOptionKey,
  FirestoreImportedQuestionDraft,
  QuestionDifficultyKey,
  QuestionTypeKey,
} from '@/lib/firebase/firestore-service';
import { validateQuestionImageFile } from '@/lib/firebase/storage-service';
import { QuestionImage } from '@/components/ui/QuestionImage';
import { NEXT_GEN_SUBTYPES, type NextGenSubtype } from '@/lib/data/next-gen';
import type { Subject, SubjectSlug } from '@/lib/types';
import ShapeCanvasBuilder from './ShapeCanvasBuilder';

export interface LocalDraftItem extends FirestoreImportedQuestionDraft {
  /** Yerel bellekten (DOCX çıkarımı, yapıştırma, dosya veya şekil aracı) eklenen görsel */
  localImageFile?: File | null;
  localImagePreviewUrl?: string | null;
  /** Kaydetme/onaylama sırasında kart bazında hata */
  rowError?: string | null;
  /** Kart bazında işlem durumu */
  busy?: boolean;
}

export interface ImportedQuestionCardProps {
  draft: LocalDraftItem;
  indexNumber: number;
  subjects: Subject[];
  selected: boolean;
  onToggleSelect: (id: string) => void;
  onChange: (id: string, patch: Partial<LocalDraftItem>) => void;
  onSaveDraftChanges: (id: string) => Promise<void>;
  onApprove: (id: string) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
  onSetLocalImage: (id: string, file: File | null) => void;
}

const DIFFICULTY_OPTIONS: Array<{ value: QuestionDifficultyKey; label: string }> = [
  { value: 'easy', label: 'Kolay' },
  { value: 'medium', label: 'Orta' },
  { value: 'hard', label: 'Zor' },
];

const OPTION_KEYS: AnswerOptionKey[] = ['A', 'B', 'C', 'D'];

export default function ImportedQuestionCard({
  draft,
  indexNumber,
  subjects,
  selected,
  onToggleSelect,
  onChange,
  onSaveDraftChanges,
  onApprove,
  onDelete,
  onSetLocalImage,
}: ImportedQuestionCardProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [showShapeBuilder, setShowShapeBuilder] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [imageNotice, setImageNotice] = useState<string | null>(null);
  const [imageError, setImageError] = useState<string | null>(null);
  const [savingEdits, setSavingEdits] = useState(false);
  const [dirty, setDirty] = useState(false);

  const selectedSubject = subjects.find((s) => s.slug === draft.subjectSlug) ?? subjects[0];
  const units = selectedSubject?.units ?? [];
  const selectedUnit = units.find((u) => u.id === draft.unitId);
  const topics = selectedUnit?.topics ?? [];
  const selectedTopic = topics.find((t) => t.id === draft.topicId);
  const outcomes = selectedTopic?.outcomes ?? [];

  const activeImageSrc = draft.localImagePreviewUrl || draft.imageUrl || null;

  const missingChecklist: string[] = [];
  if (!draft.prompt.trim() || draft.prompt.trim().length < 10) missingChecklist.push('Soru metni');
  if (!draft.optionA.trim() || !draft.optionB.trim() || !draft.optionC.trim() || !draft.optionD.trim()) {
    missingChecklist.push('Seçenekler (A–D)');
  }
  if (!draft.correctOption) missingChecklist.push('Doğru cevap');
  if (!draft.unitId || !draft.topicId) missingChecklist.push('Ünite / Konu');

  const isReadyToApprove = missingChecklist.length === 0 && !draft.isIncomplete;

  const updateField = (patch: Partial<LocalDraftItem>) => {
    setDirty(true);
    onChange(draft.id, { ...patch, rowError: null });
  };

  const applyImageFile = (file: File, sourceLabel: string) => {
    const err = validateQuestionImageFile(file);
    if (err) {
      setImageError(err);
      setImageNotice(null);
      return;
    }
    setImageError(null);
    setImageNotice(sourceLabel);
    onSetLocalImage(draft.id, file);
    onChange(draft.id, { hasVisual: true, rowError: null });
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    applyImageFile(file, `"${file.name}" eklendi. Onayladığınızda güvenli olarak yüklenecektir.`);
  };

  const handleCardPaste = (e: React.ClipboardEvent<HTMLElement>) => {
    const items = e.clipboardData?.items;
    if (!items) return;
    for (let i = 0; i < items.length; i += 1) {
      const item = items[i];
      if (item.type === 'image/png' || item.type === 'image/jpeg' || item.type === 'image/webp') {
        const blob = item.getAsFile();
        if (!blob) continue;
        e.preventDefault();
        const ext = item.type === 'image/png' ? 'png' : item.type === 'image/webp' ? 'webp' : 'jpg';
        const file = new File([blob], `yapistirilan-sekil-${Date.now()}.${ext}`, {
          type: item.type,
        });
        applyImageFile(file, 'Panodan şekil/görsel yapıştırıldı.');
        return;
      }
    }
  };

  const handleClearImage = () => {
    onSetLocalImage(draft.id, null);
    updateField({ imageUrl: undefined, imagePath: undefined });
    setImageNotice(null);
    setImageError(null);
  };

  const handleSaveEdits = async () => {
    setSavingEdits(true);
    try {
      await onSaveDraftChanges(draft.id);
      setDirty(false);
    } finally {
      setSavingEdits(false);
    }
  };

  const handleSubjectChange = (nextSlug: SubjectSlug) => {
    updateField({
      subjectSlug: nextSlug,
      unitId: '',
      topicId: '',
      outcomeId: '',
    });
  };

  const handleUnitChange = (nextUnitId: string) => {
    updateField({
      unitId: nextUnitId,
      topicId: '',
      outcomeId: '',
    });
  };

  const handleTopicChange = (nextTopicId: string) => {
    updateField({
      topicId: nextTopicId,
      outcomeId: '',
    });
  };

  const getOptionValue = (key: AnswerOptionKey): string => {
    if (key === 'A') return draft.optionA;
    if (key === 'B') return draft.optionB;
    if (key === 'C') return draft.optionC;
    return draft.optionD;
  };

  const setOptionValue = (key: AnswerOptionKey, val: string) => {
    if (key === 'A') updateField({ optionA: val });
    else if (key === 'B') updateField({ optionB: val });
    else if (key === 'C') updateField({ optionC: val });
    else updateField({ optionD: val });
  };

  return (
    <article
      onPaste={handleCardPaste}
      tabIndex={-1}
      className={`rounded-2xl bg-white border transition-colors ${
        selected
          ? 'border-[#1D4ED8] ring-2 ring-[#1D4ED8]/15'
          : draft.isIncomplete
          ? 'border-amber-300'
          : draft.isDuplicate
          ? 'border-orange-300'
          : 'border-slate-200'
      }`}
    >
      {/* Üst Başlık ve Durum Şeridi */}
      <div className="px-4 sm:px-5 py-3.5 border-b border-slate-100 bg-[#F8FAFD] rounded-t-2xl flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <label className="inline-flex items-center gap-2 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={selected}
              onChange={() => onToggleSelect(draft.id)}
              disabled={draft.busy}
              className="w-4 h-4 rounded border-slate-300 text-[#1D4ED8] focus:ring-[#1D4ED8]"
            />
            <span className="text-sm font-bold text-[#0B1F3A] whitespace-nowrap">
              Soru #{indexNumber}
            </span>
          </label>
          <span className="text-xs text-slate-500 truncate max-w-[220px]" title={draft.sourceFileName}>
            {draft.sourceFileName}
            {draft.pageNumber ? ` • Sayfa ${draft.pageNumber}` : ''}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {draft.isIncomplete && (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-semibold bg-amber-100 text-amber-900 border border-amber-200">
              <AlertTriangle className="w-3 h-3" aria-hidden="true" />
              Eksik / Kontrol Gerekli
            </span>
          )}
          {draft.isDuplicate && (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-semibold bg-orange-100 text-orange-900 border border-orange-200">
              <CopyCheck className="w-3 h-3" aria-hidden="true" />
              Benzer / Tekrar
            </span>
          )}
          {draft.hasVisual && (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-semibold bg-[#EFF4FF] text-[#1D4ED8] border border-[#BFDBFE]">
              <FileImage className="w-3 h-3" aria-hidden="true" />
              Görselli
            </span>
          )}
          {isReadyToApprove && (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-semibold bg-emerald-100 text-emerald-900 border border-emerald-200">
              <CheckCircle2 className="w-3 h-3" aria-hidden="true" />
              Onaya Hazır
            </span>
          )}
        </div>
      </div>

      <div className="p-4 sm:p-5 space-y-5">
        {/* Uyarı kutuları */}
        {(draft.warningReason || draft.duplicateReason || draft.rowError) && (
          <div className="space-y-2">
            {draft.rowError && (
              <div role="alert" className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-800 font-medium">
                {draft.rowError}
              </div>
            )}
            {draft.warningReason && draft.isIncomplete && (
              <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900">
                <strong className="font-semibold">Tespit Notu:</strong> {draft.warningReason}
              </div>
            )}
            {draft.duplicateReason && draft.isDuplicate && (
              <div className="p-3 rounded-xl bg-orange-50 border border-orange-200 text-xs text-orange-900">
                <strong className="font-semibold">Tekrar Uyarısı:</strong> {draft.duplicateReason}
              </div>
            )}
          </div>
        )}

        {/* Ders / Ünite / Konu / Kazanım / Zorluk / Tür */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          <div>
            <label htmlFor={`imp-sub-${draft.id}`} className="block text-[11px] font-semibold text-slate-600 mb-1">
              Ders <span className="text-red-600">*</span>
            </label>
            <select
              id={`imp-sub-${draft.id}`}
              value={draft.subjectSlug}
              onChange={(e) => handleSubjectChange(e.target.value as SubjectSlug)}
              className="w-full min-h-[40px] px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-xs text-[#0B1F3A] focus:outline-none focus:border-[#1D4ED8]"
            >
              {subjects.map((s) => (
                <option key={s.slug} value={s.slug}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor={`imp-unit-${draft.id}`} className="block text-[11px] font-semibold text-slate-600 mb-1">
              Ünite / Tema <span className="text-red-600">*</span>
            </label>
            <select
              id={`imp-unit-${draft.id}`}
              value={draft.unitId ?? ''}
              onChange={(e) => handleUnitChange(e.target.value)}
              className="w-full min-h-[40px] px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-xs text-[#0B1F3A] focus:outline-none focus:border-[#1D4ED8]"
            >
              <option value="">Ünite seçin...</option>
              {units.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.order}. {u.title}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor={`imp-topic-${draft.id}`} className="block text-[11px] font-semibold text-slate-600 mb-1">
              Konu <span className="text-red-600">*</span>
            </label>
            <select
              id={`imp-topic-${draft.id}`}
              value={draft.topicId ?? ''}
              onChange={(e) => handleTopicChange(e.target.value)}
              disabled={!draft.unitId}
              className="w-full min-h-[40px] px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-xs text-[#0B1F3A] focus:outline-none focus:border-[#1D4ED8] disabled:bg-slate-50 disabled:text-slate-400"
            >
              <option value="">{draft.unitId ? 'Konu seçin...' : 'Önce ünite seçin'}</option>
              {topics.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.title}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor={`imp-outcome-${draft.id}`} className="block text-[11px] font-semibold text-slate-600 mb-1">
              Kazanım (İsteğe Bağlı)
            </label>
            <select
              id={`imp-outcome-${draft.id}`}
              value={draft.outcomeId ?? ''}
              onChange={(e) => updateField({ outcomeId: e.target.value })}
              disabled={!draft.topicId || outcomes.length === 0}
              className="w-full min-h-[40px] px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-xs text-[#0B1F3A] focus:outline-none focus:border-[#1D4ED8] disabled:bg-slate-50 disabled:text-slate-400"
            >
              <option value="">
                {!draft.topicId ? 'Önce konu seçin' : outcomes.length === 0 ? 'Kayıtlı kazanım yok' : 'Kazanım seçin...'}
              </option>
              {outcomes.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.code} – {o.text.slice(0, 70)}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor={`imp-diff-${draft.id}`} className="block text-[11px] font-semibold text-slate-600 mb-1">
              Zorluk Seviyesi
            </label>
            <select
              id={`imp-diff-${draft.id}`}
              value={draft.difficulty}
              onChange={(e) => updateField({ difficulty: e.target.value as QuestionDifficultyKey })}
              className="w-full min-h-[40px] px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-xs text-[#0B1F3A] focus:outline-none focus:border-[#1D4ED8]"
            >
              {DIFFICULTY_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor={`imp-type-${draft.id}`} className="block text-[11px] font-semibold text-slate-600 mb-1">
              Soru Türü
            </label>
            <select
              id={`imp-type-${draft.id}`}
              value={draft.questionType}
              onChange={(e) => {
                const nextType = e.target.value as QuestionTypeKey;
                updateField({
                  questionType: nextType,
                  nextGenSubtype: nextType === 'next_gen' ? draft.nextGenSubtype ?? 'gunluk_yasam' : undefined,
                });
              }}
              className="w-full min-h-[40px] px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-xs text-[#0B1F3A] focus:outline-none focus:border-[#1D4ED8]"
            >
              <option value="topic_based">Konu Bazlı</option>
              <option value="next_gen">Yeni Nesil LGS</option>
            </select>
          </div>
        </div>

        {draft.questionType === 'next_gen' && (
          <div className="max-w-sm">
            <label htmlFor={`imp-subtype-${draft.id}`} className="block text-[11px] font-semibold text-slate-600 mb-1">
              Yeni Nesil Soru Alt Türü
            </label>
            <select
              id={`imp-subtype-${draft.id}`}
              value={draft.nextGenSubtype ?? 'gunluk_yasam'}
              onChange={(e) => updateField({ nextGenSubtype: e.target.value as NextGenSubtype })}
              className="w-full min-h-[40px] px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-xs text-[#0B1F3A] focus:outline-none focus:border-[#1D4ED8]"
            >
              {NEXT_GEN_SUBTYPES.map((st) => (
                <option key={st.value} value={st.value}>
                  {st.label}
                </option>
              ))}
            </select>
          </div>
        )}

        {/* Soru Metni */}
        <div>
          <label htmlFor={`imp-prompt-${draft.id}`} className="block text-[11px] font-semibold text-slate-600 mb-1">
            Soru Metni (Tablo, Kesir, Üs, Kök ve Semboller Korunur) <span className="text-red-600">*</span>
          </label>
          <textarea
            id={`imp-prompt-${draft.id}`}
            rows={4}
            value={draft.prompt}
            onChange={(e) => updateField({ prompt: e.target.value })}
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-sm text-[#0B1F3A] leading-relaxed focus:outline-none focus:border-[#1D4ED8]"
          />
        </div>

        {/* Görsel / Şekil Alanı */}
        <div className="rounded-xl border border-slate-200 bg-[#F8FAFD] p-3.5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#0B1F3A]">
              <FileImage className="w-4 h-4 text-[#1D4ED8]" aria-hidden="true" />
              <span>Soru Görseli / Şekil</span>
              {draft.visualDescription && !activeImageSrc && (
                <span className="font-normal text-slate-500">({draft.visualDescription})</span>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <input
                ref={fileInputRef}
                type="file"
                accept=".png,.jpg,.jpeg,image/png,image/jpeg"
                className="hidden"
                onChange={handleFileChange}
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 min-h-[34px] px-3 py-1 rounded-lg bg-white border border-slate-300 text-xs font-medium text-[#0B1F3A] hover:border-[#1D4ED8] hover:text-[#1D4ED8]"
              >
                <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Dosya Seç</span>
              </button>
              <button
                type="button"
                onClick={() => setShowShapeBuilder((v) => !v)}
                className="inline-flex items-center gap-1.5 min-h-[34px] px-3 py-1 rounded-lg bg-white border border-slate-300 text-xs font-medium text-[#0B1F3A] hover:border-[#1D4ED8] hover:text-[#1D4ED8]"
              >
                <Shapes className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{showShapeBuilder ? 'Şekil Aracını Gizle' : 'Şekil Çiz'}</span>
              </button>
              {activeImageSrc && (
                <button
                  type="button"
                  onClick={handleClearImage}
                  className="inline-flex items-center gap-1 min-h-[34px] px-2.5 py-1 rounded-lg bg-white border border-red-200 text-xs font-medium text-red-700 hover:bg-red-50"
                >
                  <X className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Kaldır</span>
                </button>
              )}
            </div>
          </div>

          <p className="text-[11px] text-slate-500 flex items-center gap-1.5">
            <ClipboardPaste className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>
              PDF önizlemesinden ekran görüntüsü / şekil kopyaladıysanız bu kartın içine tıklayıp{' '}
              <kbd className="px-1 py-0.5 rounded bg-white border border-slate-300 font-mono text-[10px]">Ctrl+V</kbd>{' '}
              ile yapıştırabilirsiniz.
            </span>
          </p>

          {imageError && <p className="text-xs text-red-700 font-medium">{imageError}</p>}
          {imageNotice && <p className="text-xs text-emerald-800 font-medium">{imageNotice}</p>}

          {activeImageSrc && (
            <div className="bg-white rounded-lg border border-slate-200 p-2 flex justify-center">
              <QuestionImage
                src={activeImageSrc}
                alt={`Soru ${indexNumber} görseli`}
                className="max-h-56 w-auto object-contain rounded"
              />
            </div>
          )}

          {showShapeBuilder && (
            <ShapeCanvasBuilder
              onInsertImage={(file) => {
                applyImageFile(file, 'Oluşturulan şekil soruya eklendi.');
              }}
              onClose={() => setShowShapeBuilder(false)}
            />
          )}
        </div>

        {/* Seçenekler (A, B, C, D) + Doğru Cevap */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-semibold text-slate-600">
              Seçenekler ve Doğru Cevap <span className="text-red-600">*</span>
            </span>
            {!draft.correctOption && (
              <span className="text-[11px] font-semibold text-amber-800">
                Onaylamadan önce doğru şıkkı işaretleyin
              </span>
            )}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {OPTION_KEYS.map((key) => {
              const isCorrect = draft.correctOption === key;
              return (
                <div
                  key={key}
                  className={`flex items-center gap-2 p-2 rounded-xl border transition-colors ${
                    isCorrect
                      ? 'border-emerald-500 bg-emerald-50/70'
                      : 'border-slate-200 bg-white'
                  }`}
                >
                  <label
                    className="inline-flex items-center justify-center w-8 h-8 rounded-lg cursor-pointer shrink-0 select-none"
                    title={`${key} şıkkını doğru cevap yap`}
                  >
                    <input
                      type="radio"
                      name={`correct-${draft.id}`}
                      checked={isCorrect}
                      onChange={() => updateField({ correctOption: key })}
                      className="sr-only"
                    />
                    <span
                      className={`w-7 h-7 rounded-lg flex items-center justify-center text-xs font-bold border transition-colors ${
                        isCorrect
                          ? 'bg-emerald-600 border-emerald-600 text-white'
                          : 'bg-slate-50 border-slate-300 text-[#0B1F3A] hover:border-[#1D4ED8]'
                      }`}
                    >
                      {key}
                    </span>
                  </label>
                  <input
                    type="text"
                    value={getOptionValue(key)}
                    onChange={(e) => setOptionValue(key, e.target.value)}
                    placeholder={`${key} şıkkı metni`}
                    aria-label={`${key} seçeneği`}
                    className="flex-1 min-w-0 px-2.5 py-1.5 rounded-lg border border-transparent bg-transparent text-xs sm:text-sm text-[#0B1F3A] focus:outline-none focus:bg-white focus:border-[#1D4ED8]"
                  />
                </div>
              );
            })}
          </div>
        </div>

        {/* Çözüm Açıklaması */}
        <div>
          <label htmlFor={`imp-exp-${draft.id}`} className="block text-[11px] font-semibold text-slate-600 mb-1">
            Çözüm / Açıklama (İsteğe Bağlı)
          </label>
          <textarea
            id={`imp-exp-${draft.id}`}
            rows={2}
            value={draft.explanation}
            onChange={(e) => updateField({ explanation: e.target.value })}
            placeholder="Öğrencinin çözüm sonrasında göreceği açıklama..."
            className="w-full px-3.5 py-2 rounded-xl border border-slate-300 bg-white text-xs sm:text-sm text-[#0B1F3A] focus:outline-none focus:border-[#1D4ED8]"
          />
        </div>

        {/* Alt Aksiyon Çubuğu */}
        <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-4">
            <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={draft.isIncomplete}
                onChange={(e) => updateField({ isIncomplete: e.target.checked })}
                className="w-4 h-4 rounded border-slate-300 text-amber-600 focus:ring-amber-500"
              />
              <span>Eksik / kontrol gerekli olarak işaretle</span>
            </label>
            {missingChecklist.length > 0 && (
              <span className="text-[11px] text-amber-800">
                Eksik: {missingChecklist.join(', ')}
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {dirty && (
              <button
                type="button"
                disabled={savingEdits || draft.busy}
                onClick={() => void handleSaveEdits()}
                className="inline-flex items-center gap-1.5 min-h-[38px] px-3.5 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-[#0B1F3A] hover:border-[#1D4ED8] hover:text-[#1D4ED8] disabled:opacity-60"
              >
                {savingEdits ? <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" /> : null}
                <span>Taslağı Güncelle</span>
              </button>
            )}

            {confirmDelete ? (
              <div className="inline-flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={draft.busy}
                  onClick={() => {
                    setConfirmDelete(false);
                    void onDelete(draft.id);
                  }}
                  className="inline-flex items-center gap-1 min-h-[38px] px-3 py-1.5 rounded-lg bg-red-600 text-white text-xs font-semibold hover:bg-red-700 disabled:opacity-60"
                >
                  <span>Evet, Sil</span>
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmDelete(false)}
                  className="min-h-[38px] px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs font-medium text-slate-600 hover:bg-slate-50"
                >
                  Vazgeç
                </button>
              </div>
            ) : (
              <button
                type="button"
                disabled={draft.busy}
                onClick={() => setConfirmDelete(true)}
                className="inline-flex items-center gap-1.5 min-h-[38px] px-3 py-1.5 rounded-lg border border-red-200 bg-white text-xs font-semibold text-red-700 hover:bg-red-50 disabled:opacity-60"
              >
                <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Sil</span>
              </button>
            )}

            <button
              type="button"
              disabled={draft.busy || !isReadyToApprove}
              onClick={() => void onApprove(draft.id)}
              title={
                !isReadyToApprove
                  ? 'Eksik alanları tamamlayıp kontrol işaretini kaldırın'
                  : 'Soruyu soru bankasına kaydet ve yayımla'
              }
              className="inline-flex items-center gap-1.5 min-h-[38px] px-4 py-1.5 rounded-lg bg-[#0B1F3A] text-white text-xs font-semibold hover:bg-[#1D4ED8] disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              {draft.busy ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
              ) : (
                <Check className="w-3.5 h-3.5" aria-hidden="true" />
              )}
              <span>Onayla ve Kaydet</span>
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}
