'use client';

import { useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Eye,
  Pencil,
  RotateCcw,
  Search,
  Trash2,
  X,
  ZoomIn,
} from 'lucide-react';
import { deleteQuestionFromFirestore, type FirestoreQuestion } from '@/lib/firebase/firestore-service';
import { deleteQuestionImage } from '@/lib/firebase/storage-service';
import { QuestionImage } from '@/components/ui/QuestionImage';
import { getTopicsByUnit, getUnitsBySubject } from '@/lib/services/curriculum-repository';
import {
  NEXT_GEN_SUBTYPES,
  NEXT_GEN_SUBTYPE_SHORT_LABELS,
  type NextGenSubtype,
} from '@/lib/data/next-gen';
import type { Subject, SubjectSlug } from '@/lib/types';
import QuestionViewModal from './QuestionViewModal';
import DeleteQuestionModal from './DeleteQuestionModal';

interface QuestionsListTabProps {
  mode: 'mine' | 'bank';
  subjects: Subject[];
  questions: FirestoreQuestion[];
  allQuestions?: FirestoreQuestion[];
  currentUid: string | null;
  isAdmin: boolean;
  defaultTypeFilter?: 'all' | 'topic_based' | 'next_gen';
  canEdit?: boolean;
  canDelete?: boolean;
  onEdit: (question: FirestoreQuestion) => void;
  onChanged: () => Promise<void>;
}

const DIFFICULTY_META: Record<string, { label: string; className: string }> = {
  easy: { label: 'KOLAY', className: 'text-emerald-800 bg-emerald-50 border border-emerald-200/80' },
  medium: { label: 'ORTA', className: 'text-[#1D4ED8] bg-blue-50 border border-blue-200/80' },
  hard: { label: 'ZOR', className: 'text-amber-800 bg-amber-50 border border-amber-200/80' },
};

const TYPE_LABELS: Record<string, string> = { topic_based: 'Konu Bazlı', next_gen: 'Yeni Nesil LGS' };

export default function QuestionsListTab({
  mode,
  subjects,
  questions,
  allQuestions,
  currentUid,
  isAdmin,
  defaultTypeFilter = 'all',
  canEdit = true,
  canDelete = true,
  onEdit,
  onChanged,
}: QuestionsListTabProps) {
  const [subjectFilter, setSubjectFilter] = useState<'all' | SubjectSlug>('all');
  const [unitFilter, setUnitFilter] = useState<string>('all');
  const [topicFilter, setTopicFilter] = useState<string>('all');
  const [difficultyFilter, setDifficultyFilter] = useState<string>('all');
  const [typeFilter, setTypeFilter] = useState<'all' | 'topic_based' | 'next_gen'>(defaultTypeFilter);
  const [subtypeFilter, setSubtypeFilter] = useState<'all' | NextGenSubtype>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const [viewingQuestion, setViewingQuestion] = useState<FirestoreQuestion | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<FirestoreQuestion | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [expandedSolutions, setExpandedSolutions] = useState<Record<string, boolean>>({});
  const [zoomedImageUrl, setZoomedImageUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ tone: 'success' | 'warning'; text: string } | null>(null);

  const availableUnits = useMemo(() => {
    if (subjectFilter === 'all') return [];
    return getUnitsBySubject(subjects, subjectFilter);
  }, [subjects, subjectFilter]);

  const activeUnitFilter =
    subjectFilter !== 'all' && availableUnits.some((u) => u.id === unitFilter) ? unitFilter : 'all';

  const availableTopics = useMemo(() => {
    if (subjectFilter === 'all' || activeUnitFilter === 'all') return [];
    return getTopicsByUnit(subjects, subjectFilter, activeUnitFilter);
  }, [subjects, subjectFilter, activeUnitFilter]);

  const activeTopicFilter =
    subjectFilter !== 'all' && activeUnitFilter !== 'all' && availableTopics.some((t) => t.id === topicFilter)
      ? topicFilter
      : 'all';

  const hasActiveFilters =
    subjectFilter !== 'all' ||
    activeUnitFilter !== 'all' ||
    activeTopicFilter !== 'all' ||
    difficultyFilter !== 'all' ||
    typeFilter !== defaultTypeFilter ||
    subtypeFilter !== 'all' ||
    searchQuery.trim().length > 0;

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLocaleLowerCase('tr-TR');
    return questions.filter((item) => {
      if (subjectFilter !== 'all' && item.subjectSlug !== subjectFilter) return false;
      if (activeUnitFilter !== 'all' && item.unitId !== activeUnitFilter) return false;
      if (activeTopicFilter !== 'all' && item.topicId !== activeTopicFilter) return false;
      if (difficultyFilter !== 'all' && item.difficulty !== difficultyFilter) return false;
      if (typeFilter !== 'all' && item.questionType !== typeFilter) return false;
      if (subtypeFilter !== 'all' && item.nextGenSubtype !== subtypeFilter) return false;
      if (q) {
        const haystack = [
          item.prompt,
          item.optionA,
          item.optionB,
          item.optionC,
          item.optionD,
          item.explanation,
          item.subjectName ?? '',
          item.unitTitle ?? '',
          item.topicTitle ?? '',
          item.outcomeCode ?? '',
          item.outcomeText ?? '',
        ]
          .join(' ')
          .toLocaleLowerCase('tr-TR');
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
  }, [questions, subjectFilter, activeUnitFilter, activeTopicFilter, difficultyFilter, typeFilter, subtypeFilter, searchQuery]);

  const canManageQuestion = (q: FirestoreQuestion) =>
    isAdmin || (Boolean(currentUid) && q.ownerId === currentUid);
  const canEditQuestion = (q: FirestoreQuestion) => canManageQuestion(q) && (isAdmin || canEdit);
  const canDeleteQuestion = (q: FirestoreQuestion) => canManageQuestion(q) && (isAdmin || canDelete);

  const getSubjectName = (q: FirestoreQuestion) =>
    q.subjectName || subjects.find((s) => s.slug === q.subjectSlug)?.name || q.subjectSlug;

  const getUnitName = (q: FirestoreQuestion) =>
    q.unitTitle ||
    subjects.find((s) => s.slug === q.subjectSlug)?.units.find((u) => u.id === q.unitId)?.title ||
    '';

  const getTopicName = (q: FirestoreQuestion) =>
    q.topicTitle ||
    subjects
      .find((s) => s.slug === q.subjectSlug)
      ?.units.find((u) => u.id === q.unitId)
      ?.topics.find((t) => t.id === q.topicId)?.title ||
    q.topicId;

  const handleSubjectFilterChange = (next: 'all' | SubjectSlug) => {
    setSubjectFilter(next);
    setUnitFilter('all');
    setTopicFilter('all');
  };

  const handleUnitFilterChange = (next: string) => {
    setUnitFilter(next);
    setTopicFilter('all');
  };

  const resetFilters = () => {
    setSubjectFilter('all');
    setUnitFilter('all');
    setTopicFilter('all');
    setDifficultyFilter('all');
    setTypeFilter(defaultTypeFilter);
    setSubtypeFilter('all');
    setSearchQuery('');
  };

  const toggleSolution = (id: string) => {
    setExpandedSolutions((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleConfirmDelete = async (question: FirestoreQuestion) => {
    setError(null);
    setFeedback(null);

    if (!canDeleteQuestion(question)) {
      setDeleteTarget(null);
      setError('Bu soruyu silme yetkiniz bulunmuyor.');
      return;
    }

    setDeleting(true);
    try {
      await deleteQuestionFromFirestore(question.id);

      let storageMessage = '';
      let tone: 'success' | 'warning' = 'success';
      if (question.imagePath) {
        const referencePool = allQuestions ?? questions;
        const stillUsedElsewhere = referencePool.some(
          (other) => other.id !== question.id && other.imagePath === question.imagePath
        );
        if (!stillUsedElsewhere) {
          const storageResult = await deleteQuestionImage(question.imagePath);
          if (storageResult === 'deleted' || storageResult === 'missing') {
            storageMessage = ' ve bağlı görsel';
          } else if (storageResult === 'failed') {
            tone = 'warning';
            storageMessage =
              ' (Not: Bağlı görsel temizlenemedi; yönetici yetkisini kontrol edin.)';
          }
        }
      }

      setDeleteTarget(null);
      if (viewingQuestion?.id === question.id) {
        setViewingQuestion(null);
      }

      setFeedback({
        tone,
        text:
          tone === 'warning'
            ? `Soru veritabanından silindi.${storageMessage}`
            : `Soru${storageMessage} kalıcı olarak silindi.`,
      });
      await onChanged();
    } catch {
      setDeleteTarget(null);
      setError('Soru silinemedi. Yalnızca kendi eklediğiniz soruları silebilirsiniz veya bağlantı izninizi kontrol edin.');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="p-5 sm:p-6 rounded-2xl bg-white border border-slate-200/90 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-lg font-bold text-[#0B1F3A]">
              {mode === 'mine' ? 'Sorularım' : 'Ortak Soru Bankası'}
            </h2>
            <p className="text-sm text-slate-500">
              {mode === 'mine'
                ? 'Yalnızca sizin eklediğiniz sorular listelenir; görüntüleyebilir, düzenleyebilir ve silebilirsiniz.'
                : 'Paylaşıma açık tüm sorular görüntülenir. Düzenleme ve silme yalnızca soru sahibine açıktır.'}
            </p>
          </div>
          <span className="font-mono text-xs font-semibold text-slate-500 tabular-nums shrink-0">
            {filtered.length} / {questions.length} soru
          </span>
        </div>

        {/* Arama kutusu */}
        <div className="relative pt-1">
          <Search
            className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 mt-0.5 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Soru metni, şıklar, çözüm, konu veya kazanım kodu ara..."
            className="w-full min-h-[44px] pl-10 pr-4 py-2 rounded-lg border border-slate-300 text-sm text-[#0B1F3A] focus:outline-none focus:border-[#1D4ED8]"
          />
        </div>

        {/* Ders, Ünite, Konu, Zorluk filtreleri */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="relative">
            <select
              aria-label="Derse göre filtrele"
              value={subjectFilter}
              onChange={(e) => handleSubjectFilterChange(e.target.value as 'all' | SubjectSlug)}
              className="w-full appearance-none min-h-[42px] pl-3 pr-8 py-2 rounded-lg border border-slate-300 bg-white text-sm text-[#0B1F3A] focus:outline-none focus:border-[#1D4ED8]"
            >
              <option value="all">Tüm Dersler</option>
              {subjects.map((subject) => (
                <option key={subject.slug} value={subject.slug}>
                  {subject.name}
                </option>
              ))}
            </select>
            <ChevronDown className="w-4 h-4 text-slate-400 pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2" aria-hidden="true" />
          </div>

          <div className="relative">
            <select
              aria-label="Üniteye göre filtrele"
              value={activeUnitFilter}
              disabled={subjectFilter === 'all'}
              onChange={(e) => handleUnitFilterChange(e.target.value)}
              className="w-full appearance-none min-h-[42px] pl-3 pr-8 py-2 rounded-lg border border-slate-300 bg-white text-sm text-[#0B1F3A] focus:outline-none focus:border-[#1D4ED8] disabled:bg-slate-50 disabled:text-slate-400"
            >
              <option value="all">{subjectFilter === 'all' ? 'Önce ders seçin' : 'Tüm Üniteler / Temalar'}</option>
              {availableUnits.map((unit) => (
                <option key={unit.id} value={unit.id}>
                  {unit.order}. {unit.title}
                </option>
              ))}
            </select>
            <ChevronDown className="w-4 h-4 text-slate-400 pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2" aria-hidden="true" />
          </div>

          <div className="relative">
            <select
              aria-label="Konuya göre filtrele"
              value={activeTopicFilter}
              disabled={activeUnitFilter === 'all'}
              onChange={(e) => setTopicFilter(e.target.value)}
              className="w-full appearance-none min-h-[42px] pl-3 pr-8 py-2 rounded-lg border border-slate-300 bg-white text-sm text-[#0B1F3A] focus:outline-none focus:border-[#1D4ED8] disabled:bg-slate-50 disabled:text-slate-400"
            >
              <option value="all">{activeUnitFilter === 'all' ? 'Önce ünite seçin' : 'Tüm Konular'}</option>
              {availableTopics.map((topic) => (
                <option key={topic.id} value={topic.id}>
                  {topic.title}
                </option>
              ))}
            </select>
            <ChevronDown className="w-4 h-4 text-slate-400 pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2" aria-hidden="true" />
          </div>

          <div className="relative">
            <select
              aria-label="Zorluğa göre filtrele"
              value={difficultyFilter}
              onChange={(e) => setDifficultyFilter(e.target.value)}
              className="w-full appearance-none min-h-[42px] pl-3 pr-8 py-2 rounded-lg border border-slate-300 bg-white text-sm text-[#0B1F3A] focus:outline-none focus:border-[#1D4ED8]"
            >
              <option value="all">Tüm Zorluklar</option>
              <option value="easy">Kolay</option>
              <option value="medium">Orta</option>
              <option value="hard">Zor</option>
            </select>
            <ChevronDown className="w-4 h-4 text-slate-400 pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2" aria-hidden="true" />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="relative">
            <select
              aria-label="Soru türüne göre filtrele"
              value={typeFilter}
              onChange={(e) => {
                const next = e.target.value as 'all' | 'topic_based' | 'next_gen';
                setTypeFilter(next);
                if (next !== 'next_gen') setSubtypeFilter('all');
              }}
              className="w-full appearance-none min-h-[42px] pl-3 pr-8 py-2 rounded-lg border border-slate-300 bg-white text-sm text-[#0B1F3A] focus:outline-none focus:border-[#1D4ED8]"
            >
              <option value="all">Tüm Soru Türleri</option>
              <option value="topic_based">Konu Bazlı</option>
              <option value="next_gen">Yeni Nesil LGS</option>
            </select>
            <ChevronDown className="w-4 h-4 text-slate-400 pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2" aria-hidden="true" />
          </div>

          <div className="relative">
            <select
              aria-label="Yeni nesil beceri türüne göre filtrele"
              value={subtypeFilter}
              disabled={typeFilter === 'topic_based'}
              onChange={(e) => setSubtypeFilter(e.target.value as 'all' | NextGenSubtype)}
              className="w-full appearance-none min-h-[42px] pl-3 pr-8 py-2 rounded-lg border border-slate-300 bg-white text-sm text-[#0B1F3A] focus:outline-none focus:border-[#1D4ED8] disabled:bg-slate-50 disabled:text-slate-400"
            >
              <option value="all">Tüm Yeni Nesil Beceri Türleri</option>
              {NEXT_GEN_SUBTYPES.map((st) => (
                <option key={st.value} value={st.value}>
                  {st.label}
                </option>
              ))}
            </select>
            <ChevronDown className="w-4 h-4 text-slate-400 pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2" aria-hidden="true" />
          </div>
        </div>

        {hasActiveFilters && (
          <div className="flex justify-end">
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1D4ED8] hover:text-[#0B1F3A]"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Filtreleri Temizle</span>
            </button>
          </div>
        )}

        {error && (
          <div
            role="alert"
            className="flex items-start gap-2 text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg px-3.5 py-2.5"
          >
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}

        {feedback && (
          <div
            role="status"
            className={`flex items-start justify-between gap-2 text-sm rounded-lg px-3.5 py-2.5 border ${
              feedback.tone === 'warning'
                ? 'text-amber-900 bg-amber-50 border-amber-200'
                : 'text-emerald-900 bg-emerald-50 border-emerald-200'
            }`}
          >
            <div className="flex items-start gap-2">
              {feedback.tone === 'warning' ? (
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-amber-700" aria-hidden="true" />
              ) : (
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-700" aria-hidden="true" />
              )}
              <span>{feedback.text}</span>
            </div>
            <button
              type="button"
              onClick={() => setFeedback(null)}
              aria-label="Bildirimi kapat"
              className="text-current opacity-70 hover:opacity-100"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        )}
      </div>

      {filtered.length === 0 ? (
        <div className="p-10 rounded-2xl bg-white border border-slate-200/90 text-center space-y-2">
          <p className="font-display text-base font-bold text-[#0B1F3A]">Gösterilecek soru bulunamadı</p>
          <p className="text-sm text-slate-500">
            {hasActiveFilters
              ? 'Seçtiğiniz filtrelere uygun soru yok. Filtreleri temizleyerek tekrar deneyin.'
              : mode === 'mine'
              ? 'Yeni Soru Ekle menüsünden ilk sorunuzu oluşturabilirsiniz.'
              : 'Henüz paylaşıma açık soru eklenmemiş.'}
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((q) => {
            const canManage = canManageQuestion(q);
            const diffMeta = DIFFICULTY_META[q.difficulty] ?? {
              label: q.difficulty.toUpperCase(),
              className: 'text-slate-700 bg-slate-100 border border-slate-200',
            };
            const unitName = getUnitName(q);
            const topicName = getTopicName(q);
            const subjectName = getSubjectName(q);
            const isSolutionOpen = Boolean(expandedSolutions[q.id]);

            return (
              <article key={q.id} className="p-6 rounded-2xl bg-white border border-slate-200/90 space-y-4">
                <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-3">
                  <div className="space-y-1.5 min-w-0">
                    <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-slate-500">
                      <span className="font-bold text-[#0B1F3A]">{subjectName}</span>
                      {unitName && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>{unitName}</span>
                        </>
                      )}
                      <span aria-hidden="true">·</span>
                      <span className="text-slate-700">{topicName}</span>
                      <span aria-hidden="true">·</span>
                      <span>{TYPE_LABELS[q.questionType] ?? q.questionType}</span>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className={`inline-block px-2 py-0.5 rounded font-bold tracking-wide text-[11px] ${diffMeta.className}`}>
                        {diffMeta.label}
                      </span>
                      {q.questionType === 'next_gen' && q.nextGenSubtype && (
                        <span className="inline-block px-2 py-0.5 rounded font-semibold text-[11px] text-indigo-800 bg-indigo-50 border border-indigo-200/80">
                          {NEXT_GEN_SUBTYPE_SHORT_LABELS[q.nextGenSubtype]}
                        </span>
                      )}
                      {q.outcomeCode && (
                        <span className="font-mono text-[11px] font-semibold text-[#1D4ED8]">{q.outcomeCode}</span>
                      )}
                      {q.outcomeText && <span className="text-slate-500 truncate max-w-xl">{q.outcomeText}</span>}
                    </div>
                  </div>

                  {/* Aksiyon butonları: Görüntüle, Düzenle, Sil */}
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => setViewingQuestion(q)}
                      className="inline-flex items-center gap-1.5 min-h-[36px] px-3 py-1.5 rounded-lg text-xs font-semibold text-[#0B1F3A] border border-slate-300 bg-white hover:border-[#1D4ED8] hover:text-[#1D4ED8] transition-colors"
                    >
                      <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Görüntüle</span>
                    </button>

                    {canEditQuestion(q) && (
                      <button
                        type="button"
                        onClick={() => onEdit(q)}
                        className="inline-flex items-center gap-1.5 min-h-[36px] px-3 py-1.5 rounded-lg text-xs font-semibold text-white bg-[#0B1F3A] hover:bg-[#1D4ED8] transition-colors"
                      >
                        <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Düzenle</span>
                      </button>
                    )}

                    {canDeleteQuestion(q) && (
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(q)}
                        className="inline-flex items-center gap-1.5 min-h-[36px] px-3 py-1.5 rounded-lg text-xs font-semibold text-red-700 border border-red-200 bg-white hover:bg-red-50 transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Sil</span>
                      </button>
                    )}
                  </div>
                </div>

                {q.imageUrl && (
                  <button
                    type="button"
                    onClick={() => setZoomedImageUrl(q.imageUrl ?? null)}
                    className="group relative inline-flex items-center justify-center rounded-xl border border-slate-200 bg-[#F8FAFD] p-2 overflow-hidden max-w-full hover:border-[#1D4ED8]/60 transition-colors"
                    aria-label="Soru görselini büyüt"
                  >
                    <QuestionImage
                      src={q.imageUrl}
                      alt="Soru görseli"
                      className="max-h-56 w-auto object-contain rounded-lg"
                    />
                    <span className="absolute bottom-2 right-2 inline-flex items-center gap-1 px-2 py-1 rounded-md bg-[#0B1F3A]/85 text-white text-[11px] font-medium opacity-90 group-hover:opacity-100">
                      <ZoomIn className="w-3 h-3" aria-hidden="true" />
                      <span>Büyüt</span>
                    </span>
                  </button>
                )}

                <p className="text-[15px] text-[#0B1F3A] leading-relaxed whitespace-pre-wrap">{q.prompt}</p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-sm">
                  {(
                    [
                      ['A', q.optionA],
                      ['B', q.optionB],
                      ['C', q.optionC],
                      ['D', q.optionD],
                    ] as const
                  ).map(([key, text]) => (
                    <div
                      key={key}
                      className={`px-3.5 py-2.5 rounded-lg border text-sm ${
                        q.correctOption === key
                          ? 'bg-emerald-50 border-emerald-200 text-emerald-900 font-medium'
                          : 'bg-[#F8FAFD] border-slate-200/80 text-slate-700'
                      }`}
                    >
                      <span className="font-mono font-semibold mr-2">{key})</span>
                      {text}
                    </div>
                  ))}
                </div>

                <div className="pt-3 border-t border-slate-100 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                    <div className="flex flex-wrap items-center gap-3">
                      <span className="font-semibold text-emerald-800">Doğru Cevap: {q.correctOption}</span>
                      {q.explanation && (
                        <button
                          type="button"
                          onClick={() => toggleSolution(q.id)}
                          className="inline-flex items-center gap-1 font-semibold text-[#1D4ED8] hover:text-[#0B1F3A]"
                        >
                          <span>{isSolutionOpen ? 'Çözümü Gizle' : 'Ayrıntılı Çözümü Göster'}</span>
                          {isSolutionOpen ? (
                            <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
                          ) : (
                            <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
                          )}
                        </button>
                      )}
                    </div>
                    <span>Ekleyen: {q.ownerName}</span>
                  </div>

                  {isSolutionOpen && q.explanation && (
                    <div className="p-3.5 rounded-xl bg-[#F8FAFD] border border-slate-200/80 text-sm text-slate-700 leading-relaxed whitespace-pre-wrap">
                      <p className="text-xs font-bold text-[#0B1F3A] mb-1">Ayrıntılı Çözüm</p>
                      {q.explanation}
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Görüntüle penceresi */}
      <QuestionViewModal
        question={viewingQuestion}
        subjectName={viewingQuestion ? getSubjectName(viewingQuestion) : ''}
        unitName={viewingQuestion ? getUnitName(viewingQuestion) : ''}
        topicName={viewingQuestion ? getTopicName(viewingQuestion) : ''}
        canManage={viewingQuestion ? canEditQuestion(viewingQuestion) && canDeleteQuestion(viewingQuestion) : false}
        onClose={() => setViewingQuestion(null)}
        onEdit={onEdit}
        onRequestDelete={(q) => setDeleteTarget(q)}
      />

      {/* Silme onay penceresi */}
      <DeleteQuestionModal
        question={deleteTarget}
        subjectName={deleteTarget ? getSubjectName(deleteTarget) : ''}
        topicName={deleteTarget ? getTopicName(deleteTarget) : ''}
        deleting={deleting}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={(q) => void handleConfirmDelete(q)}
      />

      {/* Görsel büyütme penceresi */}
      {zoomedImageUrl && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Soru görseli ön izleme"
          className="fixed inset-0 z-50 bg-slate-900/80 flex items-center justify-center p-4"
          onClick={() => setZoomedImageUrl(null)}
        >
          <div
            className="relative max-w-4xl max-h-[90vh] bg-white rounded-2xl p-3 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setZoomedImageUrl(null)}
              aria-label="Görseli kapat"
              className="absolute -top-3 -right-3 w-9 h-9 rounded-full bg-[#0B1F3A] text-white flex items-center justify-center shadow-lg hover:bg-[#1D4ED8]"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
            <QuestionImage
              src={zoomedImageUrl}
              alt="Büyütülmüş soru görseli"
              className="max-h-[82vh] w-auto object-contain rounded-xl"
            />
          </div>
        </div>
      )}
    </div>
  );
}
