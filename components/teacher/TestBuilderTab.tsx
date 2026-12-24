'use client';

import { useMemo, useState } from 'react';
import {
  AlertCircle,
  CalendarClock,
  Check,
  CheckCircle2,
  Copy,
  Filter,
  Loader2,
  Plus,
  Search,
  Shuffle,
  Sparkles,
  Trash2,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import {
  createTestInFirestore,
  type CreatedTestResult,
  type FirestoreQuestion,
  type QuestionDifficultyKey,
  type QuestionTypeKey,
  type TestDifficultyFilterKey,
  type TestSelectionModeKey,
  type TestStatusKey,
} from '@/lib/firebase/firestore-service';
import { LIMITS } from '@/lib/firebase/schema-constants';
import { findSimilarPairsInSelection } from '@/lib/questions/similarity';
import type { Subject, SubjectSlug } from '@/lib/types';

export interface UsedQuestionInfo {
  usedCount: number;
  testTitles: string[];
}

interface TestBuilderTabProps {
  subjects: Subject[];
  availableQuestions: FirestoreQuestion[];
  usedQuestionMap?: Map<string, UsedQuestionInfo>;
  firebaseUser: User | null;
  onCreated: (created: CreatedTestResult) => Promise<void>;
}

const DIFFICULTY_META: Record<QuestionDifficultyKey, { label: string; className: string }> = {
  easy: { label: 'Kolay', className: 'bg-emerald-50 text-emerald-800 border-emerald-200' },
  medium: { label: 'Orta', className: 'bg-blue-50 text-[#1D4ED8] border-blue-200' },
  hard: { label: 'Zor', className: 'bg-amber-50 text-amber-800 border-amber-200' },
};

function shuffleArray<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export default function TestBuilderTab({
  subjects,
  availableQuestions,
  usedQuestionMap,
  firebaseUser,
  onCreated,
}: TestBuilderTabProps) {
  // Temel test bilgileri
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [subjectSlug, setSubjectSlug] = useState<SubjectSlug | 'karma'>('karma');
  const [unitId, setUnitId] = useState('');
  const [topicId, setTopicId] = useState('');
  const [outcomeId, setOutcomeId] = useState('');
  const [difficultyFilter, setDifficultyFilter] = useState<TestDifficultyFilterKey>('all');
  const [typeFilter, setTypeFilter] = useState<'all' | QuestionTypeKey>('all');
  const [durationMinutes, setDurationMinutes] = useState<number>(40);
  const [creditCostStr, setCreditCostStr] = useState<string>('');
  const [status, setStatus] = useState<TestStatusKey>('published');
  const [targetCount, setTargetCount] = useState<number>(10);

  // Tarih aralığı
  const [startAtStr, setStartAtStr] = useState('');
  const [endAtStr, setEndAtStr] = useState('');

  // Soru seçim modu ve otomatik dağılım
  const [selectionMode, setSelectionMode] = useState<TestSelectionModeKey>('manual');
  const [easyCount, setEasyCount] = useState<number>(3);
  const [mediumCount, setMediumCount] = useState<number>(4);
  const [hardCount, setHardCount] = useState<number>(3);
  const [onlyPublic, setOnlyPublic] = useState<boolean>(true);
  const [excludeUsedInTests, setExcludeUsedInTests] = useState<boolean>(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [autoWarning, setAutoWarning] = useState<string | null>(null);

  // Durum bildirimleri
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [createdResult, setCreatedResult] = useState<CreatedTestResult | null>(null);
  const [copied, setCopied] = useState(false);

  const selectedSubject = useMemo(
    () => (subjectSlug === 'karma' ? null : subjects.find((s) => s.slug === subjectSlug) ?? null),
    [subjects, subjectSlug]
  );

  const unitOptions = useMemo(() => selectedSubject?.units ?? [], [selectedSubject]);

  const selectedUnit = useMemo(
    () => (unitId ? unitOptions.find((u) => u.id === unitId) ?? null : null),
    [unitOptions, unitId]
  );

  const topicOptions = useMemo(() => selectedUnit?.topics ?? [], [selectedUnit]);

  const selectedTopic = useMemo(
    () => (topicId ? topicOptions.find((t) => t.id === topicId) ?? null : null),
    [topicOptions, topicId]
  );

  const outcomeOptions = useMemo(() => selectedTopic?.outcomes ?? [], [selectedTopic]);

  const selectedOutcome = useMemo(
    () => (outcomeId ? outcomeOptions.find((o) => o.id === outcomeId) ?? null : null),
    [outcomeOptions, outcomeId]
  );

  // Kapsama göre filtrelenmiş havuz (otomatik seçim buradan alır)
  const scopePool = useMemo(() => {
    return availableQuestions.filter((q) => {
      if (onlyPublic && q.visibility !== 'public') return false;
      if (excludeUsedInTests && usedQuestionMap?.has(q.id)) return false;
      if (subjectSlug !== 'karma' && q.subjectSlug !== subjectSlug) return false;
      if (unitId && q.unitId !== unitId) return false;
      if (topicId && q.topicId !== topicId) return false;
      if (outcomeId && q.outcomeId !== outcomeId) return false;
      if (typeFilter !== 'all' && q.questionType !== typeFilter) return false;
      return true;
    });
  }, [availableQuestions, onlyPublic, excludeUsedInTests, usedQuestionMap, subjectSlug, unitId, topicId, outcomeId, typeFilter]);

  const excludedUsedCount = useMemo(() => {
    if (!excludeUsedInTests || !usedQuestionMap || usedQuestionMap.size === 0) return 0;
    let count = 0;
    for (const q of availableQuestions) {
      if (onlyPublic && q.visibility !== 'public') continue;
      if (subjectSlug !== 'karma' && q.subjectSlug !== subjectSlug) continue;
      if (unitId && q.unitId !== unitId) continue;
      if (topicId && q.topicId !== topicId) continue;
      if (outcomeId && q.outcomeId !== outcomeId) continue;
      if (typeFilter !== 'all' && q.questionType !== typeFilter) continue;
      if (usedQuestionMap.has(q.id)) count += 1;
    }
    return count;
  }, [availableQuestions, onlyPublic, excludeUsedInTests, usedQuestionMap, subjectSlug, unitId, topicId, outcomeId, typeFilter]);

  const poolDifficultyStats = useMemo(() => {
    let easy = 0;
    let medium = 0;
    let hard = 0;
    scopePool.forEach((q) => {
      if (q.difficulty === 'easy') easy += 1;
      else if (q.difficulty === 'medium') medium += 1;
      else if (q.difficulty === 'hard') hard += 1;
    });
    return { easy, medium, hard, total: scopePool.length };
  }, [scopePool]);

  const visibleQuestions = useMemo(() => {
    const normalizedSearch = searchTerm.trim().toLocaleLowerCase('tr-TR');
    return scopePool.filter((q) => {
      if (difficultyFilter !== 'all' && q.difficulty !== difficultyFilter) return false;
      if (!normalizedSearch) return true;
      return (
        q.prompt.toLocaleLowerCase('tr-TR').includes(normalizedSearch) ||
        (q.topicTitle ?? '').toLocaleLowerCase('tr-TR').includes(normalizedSearch) ||
        (q.outcomeCode ?? '').toLocaleLowerCase('tr-TR').includes(normalizedSearch)
      );
    });
  }, [scopePool, difficultyFilter, searchTerm]);

  const selectedQuestions = useMemo(() => {
    const byId = new Map(availableQuestions.map((q) => [q.id, q]));
    return selectedIds
      .map((id) => byId.get(id))
      .filter((q): q is FirestoreQuestion => Boolean(q));
  }, [availableQuestions, selectedIds]);

  const selectedDifficultyStats = useMemo(() => {
    let easy = 0;
    let medium = 0;
    let hard = 0;
    let privateCount = 0;
    selectedQuestions.forEach((q) => {
      if (q.difficulty === 'easy') easy += 1;
      else if (q.difficulty === 'medium') medium += 1;
      else if (q.difficulty === 'hard') hard += 1;
      if (q.visibility === 'private') privateCount += 1;
    });
    return { easy, medium, hard, privateCount };
  }, [selectedQuestions]);

  const similarPairWarnings = useMemo(
    () => findSimilarPairsInSelection(selectedQuestions, 0.56),
    [selectedQuestions]
  );

  const handleSubjectChange = (nextSlug: SubjectSlug | 'karma') => {
    setSubjectSlug(nextSlug);
    setUnitId('');
    setTopicId('');
    setOutcomeId('');
  };

  const handleUnitChange = (nextUnitId: string) => {
    setUnitId(nextUnitId);
    setTopicId('');
    setOutcomeId('');
  };

  const handleTopicChange = (nextTopicId: string) => {
    setTopicId(nextTopicId);
    setOutcomeId('');
  };

  const toggleQuestion = (id: string) => {
    setAutoWarning(null);
    setSelectedIds((prev) => {
      if (prev.includes(id)) return prev.filter((item) => item !== id);
      if (prev.length >= LIMITS.TEST_MAX_QUESTIONS) return prev;
      return [...prev, id];
    });
    if (selectionMode === 'auto') {
      setSelectionMode('mixed');
    }
  };

  const handleAutoPick = () => {
    setError(null);
    setAutoWarning(null);

    const reqEasy = Math.max(0, Math.round(easyCount));
    const reqMedium = Math.max(0, Math.round(mediumCount));
    const reqHard = Math.max(0, Math.round(hardCount));
    const totalReq = reqEasy + reqMedium + reqHard;

    if (totalReq === 0) {
      setAutoWarning('Otomatik seçim için en az 1 kolay, orta veya zor soru sayısı girin.');
      return;
    }
    if (totalReq > LIMITS.TEST_MAX_QUESTIONS) {
      setAutoWarning(`Tek bir testte en fazla ${LIMITS.TEST_MAX_QUESTIONS} soru bulunabilir.`);
      return;
    }

    const easyPool = shuffleArray(scopePool.filter((q) => q.difficulty === 'easy'));
    const mediumPool = shuffleArray(scopePool.filter((q) => q.difficulty === 'medium'));
    const hardPool = shuffleArray(scopePool.filter((q) => q.difficulty === 'hard'));

    const chosenEasy = easyPool.slice(0, reqEasy);
    const chosenMedium = mediumPool.slice(0, reqMedium);
    const chosenHard = hardPool.slice(0, reqHard);

    const picked = [...chosenEasy, ...chosenMedium, ...chosenHard];
    setSelectedIds(picked.map((q) => q.id));
    setTargetCount(picked.length || totalReq);
    setSelectionMode('auto');

    const warnings: string[] = [];
    if (chosenEasy.length < reqEasy) warnings.push(`Kolay: ${chosenEasy.length}/${reqEasy}`);
    if (chosenMedium.length < reqMedium) warnings.push(`Orta: ${chosenMedium.length}/${reqMedium}`);
    if (chosenHard.length < reqHard) warnings.push(`Zor: ${chosenHard.length}/${reqHard}`);

    if (picked.length === 0) {
      setAutoWarning('Seçtiğiniz filtrelere uygun soru bulunamadı. Ders/ünite/konu filtrelerini genişletin.');
    } else if (warnings.length > 0) {
      setAutoWarning(
        `Havuzda yeterli soru olmadığı için mevcut olan ${picked.length} soru seçildi (${warnings.join(', ')}).`
      );
    }
  };

  const handleCopyCode = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setCreatedResult(null);

    if (!firebaseUser) {
      setError('Test kaydetmek için önce Google hesabınızla bağlanın.');
      return;
    }
    if (title.trim().length < LIMITS.TEST_TITLE_MIN) {
      setError(`Test adı en az ${LIMITS.TEST_TITLE_MIN} karakter olmalıdır.`);
      return;
    }
    if (selectedIds.length === 0) {
      setError('Teste en az 1 soru seçmelisiniz (manuel veya otomatik seçim kullanabilirsiniz).');
      return;
    }

    const startAt = startAtStr ? new Date(startAtStr) : null;
    const endAt = endAtStr ? new Date(endAtStr) : null;
    if (startAt && Number.isNaN(startAt.getTime())) {
      setError('Geçerli bir başlangıç tarihi girin.');
      return;
    }
    if (endAt && Number.isNaN(endAt.getTime())) {
      setError('Geçerli bir bitiş tarihi girin.');
      return;
    }
    if (startAt && endAt && endAt.getTime() < startAt.getTime()) {
      setError('Bitiş tarihi başlangıç tarihinden önce olamaz.');
      return;
    }

    setSubmitting(true);
    try {
      const created = await createTestInFirestore(firebaseUser, {
        title: title.trim(),
        description: description.trim(),
        subjectSlug,
        unitId: unitId || undefined,
        unitTitle: selectedUnit?.title || undefined,
        topicId: topicId || undefined,
        topicTitle: selectedTopic?.title || undefined,
        outcomeId: outcomeId || undefined,
        outcomeCode: selectedOutcome?.code || undefined,
        difficultyFilter,
        selectionMode,
        easyCount: selectedDifficultyStats.easy,
        mediumCount: selectedDifficultyStats.medium,
        hardCount: selectedDifficultyStats.hard,
        startAt,
        endAt,
        durationMinutes,
        creditCost:
          creditCostStr.trim() === ''
            ? null
            : Math.max(0, Math.min(LIMITS.CREDIT_MAX_COST, Math.round(Number(creditCostStr) || 0))),
        status,
        questionIds: selectedIds,
      });

      setCreatedResult(created);
      setTitle('');
      setDescription('');
      setSelectedIds([]);
      setStartAtStr('');
      setEndAtStr('');
      setCreditCostStr('');
      setAutoWarning(null);
      await onCreated(created);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Test kaydedilirken bir hata oluştu.');
    } finally {
      setSubmitting(false);
    }
  };

  const requestedAutoTotal =
    Math.max(0, Math.round(easyCount)) +
    Math.max(0, Math.round(mediumCount)) +
    Math.max(0, Math.round(hardCount));

  return (
    <form onSubmit={handleSubmit} className="space-y-6" noValidate>
      {/* 1. Test bilgileri ve müfredat kapsamı */}
      <div className="p-6 sm:p-8 rounded-2xl bg-white border border-slate-200/90 space-y-6">
        <div className="pb-4 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-xl font-bold text-[#0B1F3A]">Test Oluştur</h2>
            <p className="mt-1 text-sm text-slate-500">
              Ders, ünite, konu, kazanım ve zorluk belirleyip manuel veya otomatik soru seçerek paylaşılabilir test hazırlayın.
            </p>
          </div>
          <span className="font-mono text-xs font-semibold text-[#1D4ED8] bg-blue-50 border border-blue-200 px-3 py-1.5 rounded-lg shrink-0">
            Seçili: {selectedIds.length} / {Math.min(Math.max(1, targetCount), LIMITS.TEST_MAX_QUESTIONS)} (Maks {LIMITS.TEST_MAX_QUESTIONS})
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label htmlFor="test-title" className="block text-xs font-semibold text-slate-600 mb-1.5">
              Test Adı *
            </label>
            <input
              id="test-title"
              type="text"
              maxLength={LIMITS.TEST_TITLE_MAX}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Örn: 7. Sınıf Rasyonel Sayılar Tarama Testi"
              className="w-full min-h-[44px] px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm text-[#0B1F3A] focus:outline-none focus:border-[#1D4ED8]"
            />
          </div>
          <div>
            <label htmlFor="test-desc" className="block text-xs font-semibold text-slate-600 mb-1.5">
              Açıklama (İsteğe bağlı)
            </label>
            <input
              id="test-desc"
              type="text"
              maxLength={LIMITS.TEST_DESC_MAX}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Öğrenciler için kısa yönerge"
              className="w-full min-h-[44px] px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm text-[#0B1F3A] focus:outline-none focus:border-[#1D4ED8]"
            />
          </div>
        </div>

        {/* Ders -> Ünite -> Konu -> Kazanım */}
        <div className="p-4 rounded-xl bg-[#F8FAFD] border border-slate-200/80 space-y-4">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-600">
            <Filter className="w-3.5 h-3.5 text-[#1D4ED8]" aria-hidden="true" />
            <span>Müfredat Kapsamı ve Soru Filtresi</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div>
              <label htmlFor="test-subject" className="block text-xs font-medium text-slate-600 mb-1">
                Ders
              </label>
              <select
                id="test-subject"
                value={subjectSlug}
                onChange={(e) => handleSubjectChange(e.target.value as SubjectSlug | 'karma')}
                className="w-full min-h-[42px] px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm text-[#0B1F3A]"
              >
                <option value="karma">Karma (Tüm Dersler)</option>
                {subjects.map((subject) => (
                  <option key={subject.slug} value={subject.slug}>
                    {subject.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="test-unit" className="block text-xs font-medium text-slate-600 mb-1">
                Ünite
              </label>
              <select
                id="test-unit"
                disabled={!selectedSubject}
                value={unitId}
                onChange={(e) => handleUnitChange(e.target.value)}
                className="w-full min-h-[42px] px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm text-[#0B1F3A] disabled:bg-slate-100 disabled:text-slate-400"
              >
                <option value="">Tüm Üniteler</option>
                {unitOptions.map((unit) => (
                  <option key={unit.id} value={unit.id}>
                    {unit.order}. {unit.title}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="test-topic" className="block text-xs font-medium text-slate-600 mb-1">
                Konu
              </label>
              <select
                id="test-topic"
                disabled={!selectedUnit}
                value={topicId}
                onChange={(e) => handleTopicChange(e.target.value)}
                className="w-full min-h-[42px] px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm text-[#0B1F3A] disabled:bg-slate-100 disabled:text-slate-400"
              >
                <option value="">Tüm Konular</option>
                {topicOptions.map((topic) => (
                  <option key={topic.id} value={topic.id}>
                    {topic.title}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="test-outcome" className="block text-xs font-medium text-slate-600 mb-1">
                Kazanım
              </label>
              <select
                id="test-outcome"
                disabled={!selectedTopic}
                value={outcomeId}
                onChange={(e) => setOutcomeId(e.target.value)}
                className="w-full min-h-[42px] px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm text-[#0B1F3A] disabled:bg-slate-100 disabled:text-slate-400"
              >
                <option value="">Tüm Kazanımlar</option>
                {outcomeOptions.map((outcome) => (
                  <option key={outcome.id} value={outcome.id}>
                    {outcome.code} — {outcome.text}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label htmlFor="test-difficulty" className="block text-xs font-medium text-slate-600 mb-1">
                Zorluk Seviyesi (Liste Filtresi)
              </label>
              <select
                id="test-difficulty"
                value={difficultyFilter}
                onChange={(e) => setDifficultyFilter(e.target.value as TestDifficultyFilterKey)}
                className="w-full min-h-[42px] px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm text-[#0B1F3A]"
              >
                <option value="all">Tüm Zorluklar</option>
                <option value="easy">Kolay</option>
                <option value="medium">Orta</option>
                <option value="hard">Zor</option>
              </select>
            </div>
            <div>
              <label htmlFor="test-type" className="block text-xs font-medium text-slate-600 mb-1">
                Soru Türü
              </label>
              <select
                id="test-type"
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value as 'all' | QuestionTypeKey)}
                className="w-full min-h-[42px] px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm text-[#0B1F3A]"
              >
                <option value="all">Tümü (Konu Bazlı + Yeni Nesil)</option>
                <option value="topic_based">Konu Bazlı</option>
                <option value="next_gen">Yeni Nesil LGS</option>
              </select>
            </div>
            <label className="flex items-center gap-2.5 self-end min-h-[42px] px-3 rounded-lg border border-slate-200 bg-white cursor-pointer text-xs font-medium text-[#0B1F3A]">
              <input
                type="checkbox"
                checked={onlyPublic}
                onChange={(e) => setOnlyPublic(e.target.checked)}
                className="w-4 h-4 accent-[#1D4ED8]"
              />
              <span>Yalnızca öğrencilere açık sorular</span>
            </label>
          </div>
        </div>

        {/* Süre, soru sayısı, yayın durumu, tarih aralığı */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <div>
            <label htmlFor="test-duration" className="block text-xs font-semibold text-slate-600 mb-1.5">
              Süre (Dakika)
            </label>
            <input
              id="test-duration"
              type="number"
              min={LIMITS.TEST_MIN_DURATION}
              max={LIMITS.TEST_MAX_DURATION}
              value={durationMinutes}
              onChange={(e) => setDurationMinutes(Number(e.target.value) || 40)}
              className="w-full min-h-[42px] px-3 py-2 rounded-lg border border-slate-300 font-mono text-sm text-[#0B1F3A] tabular-nums"
            />
          </div>
          <div>
            <label htmlFor="test-target-count" className="block text-xs font-semibold text-slate-600 mb-1.5">
              Hedef Soru Sayısı
            </label>
            <input
              id="test-target-count"
              type="number"
              min={1}
              max={LIMITS.TEST_MAX_QUESTIONS}
              value={targetCount}
              onChange={(e) =>
                setTargetCount(Math.max(1, Math.min(LIMITS.TEST_MAX_QUESTIONS, Number(e.target.value) || 10)))
              }
              className="w-full min-h-[42px] px-3 py-2 rounded-lg border border-slate-300 font-mono text-sm text-[#0B1F3A] tabular-nums"
            />
          </div>
          <div>
            <label htmlFor="test-status" className="block text-xs font-semibold text-slate-600 mb-1.5">
              Yayın Durumu
            </label>
            <select
              id="test-status"
              value={status}
              onChange={(e) => setStatus(e.target.value as TestStatusKey)}
              className="w-full min-h-[42px] px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm text-[#0B1F3A]"
            >
              <option value="published">Yayında (Kodla Açılır)</option>
              <option value="draft">Taslak (Gizli)</option>
            </select>
          </div>
          <div>
            <label htmlFor="test-start-at" className="block text-xs font-semibold text-slate-600 mb-1.5">
              <span className="inline-flex items-center gap-1">
                <CalendarClock className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
                Başlangıç Tarihi
              </span>
            </label>
            <input
              id="test-start-at"
              type="datetime-local"
              value={startAtStr}
              onChange={(e) => setStartAtStr(e.target.value)}
              className="w-full min-h-[42px] px-2.5 py-2 rounded-lg border border-slate-300 text-xs text-[#0B1F3A]"
            />
          </div>
          <div>
            <label htmlFor="test-end-at" className="block text-xs font-semibold text-slate-600 mb-1.5">
              <span className="inline-flex items-center gap-1">
                <CalendarClock className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
                Bitiş Tarihi
              </span>
            </label>
            <input
              id="test-end-at"
              type="datetime-local"
              value={endAtStr}
              onChange={(e) => setEndAtStr(e.target.value)}
              className="w-full min-h-[42px] px-2.5 py-2 rounded-lg border border-slate-300 text-xs text-[#0B1F3A]"
            />
          </div>
          <div>
            <label htmlFor="test-credit-cost-input" className="block text-xs font-semibold text-slate-600 mb-1.5">
              Test Kredi Maliyeti (İsteğe Bağlı)
            </label>
            <input
              id="test-credit-cost-input"
              type="number"
              min={0}
              max={LIMITS.CREDIT_MAX_COST}
              value={creditCostStr}
              onChange={(e) => setCreditCostStr(e.target.value)}
              placeholder="Varsayılanı kullan"
              className="w-full min-h-[42px] px-3 py-2 rounded-lg border border-slate-300 font-mono text-xs text-[#0B1F3A]"
            />
          </div>
        </div>

        {/* Uyarılar & Kaydet */}
        {selectedDifficultyStats.privateCount > 0 && (
          <p className="text-xs text-amber-900 bg-amber-50 border border-amber-200 rounded-lg px-3.5 py-2">
            Uyarı: Seçiminizde öğrencilere kapalı (taslak/özel) {selectedDifficultyStats.privateCount} soru bulunuyor. Öğrenciler testi çözerken yalnızca &quot;Öğrencilere Açık&quot; soruları görebilir.
          </p>
        )}

        {error && (
          <p
            role="alert"
            className="flex items-center gap-2 text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg px-3.5 py-2.5"
          >
            <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{error}</span>
          </p>
        )}

        {createdResult && (
          <div
            role="status"
            className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
          >
            <div className="flex items-start gap-2.5 text-sm text-emerald-900">
              <CheckCircle2 className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" aria-hidden="true" />
              <div>
                <p className="font-bold">Test başarıyla kaydedildi!</p>
                <p className="text-xs text-emerald-800 mt-0.5">
                  Benzersiz Paylaşım Kodu:{' '}
                  <strong className="font-mono text-sm tracking-wider">{createdResult.shareCode}</strong>
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => void handleCopyCode(createdResult.shareCode)}
              className="inline-flex items-center justify-center gap-1.5 min-h-[38px] px-3.5 py-1.5 rounded-lg bg-emerald-700 text-white text-xs font-semibold hover:bg-emerald-800 shrink-0"
            >
              {copied ? <Check className="w-3.5 h-3.5" aria-hidden="true" /> : <Copy className="w-3.5 h-3.5" aria-hidden="true" />}
              <span>{copied ? 'Kopyalandı' : 'Kodu Kopyala'}</span>
            </button>
          </div>
        )}

        <div className="pt-4 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600">
            <span className="font-mono font-semibold text-[#0B1F3A] tabular-nums">
              Seçili: {selectedIds.length} soru
            </span>
            <span className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-800 border border-emerald-200">
              Kolay: {selectedDifficultyStats.easy}
            </span>
            <span className="px-2 py-0.5 rounded bg-blue-50 text-[#1D4ED8] border border-blue-200">
              Orta: {selectedDifficultyStats.medium}
            </span>
            <span className="px-2 py-0.5 rounded bg-amber-50 text-amber-800 border border-amber-200">
              Zor: {selectedDifficultyStats.hard}
            </span>
            {selectedIds.length > 0 && (
              <button
                type="button"
                onClick={() => setSelectedIds([])}
                className="inline-flex items-center gap-1 text-red-700 hover:underline ml-1"
              >
                <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Seçimi Temizle</span>
              </button>
            )}
          </div>
          <button
            type="submit"
            disabled={submitting}
            className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2.5 rounded-xl bg-[#0B1F3A] text-white text-sm font-semibold hover:bg-[#1D4ED8] disabled:opacity-60 shrink-0"
          >
            {submitting ? <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" /> : <Plus className="w-4 h-4" aria-hidden="true" />}
            <span>Testi Kaydet ve Kod Oluştur</span>
          </button>
        </div>
      </div>

      {/* 2. Otomatik Soru Seçim Modülü */}
      <div className="p-6 rounded-2xl bg-white border border-slate-200/90 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h3 className="font-display text-base font-bold text-[#0B1F3A] flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[#1D4ED8]" aria-hidden="true" />
              <span>Otomatik Soru Seçimi</span>
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Yukarıdaki ders/ünite/konu/kazanım havuzundan zorluk sayılarına göre rastgele soru seçin.
            </p>
          </div>
          <div className="flex flex-wrap gap-1.5 text-[11px] font-mono">
            <span className="px-2 py-1 rounded bg-slate-100 text-slate-700">
              Havuz: {poolDifficultyStats.total}
            </span>
            <span className="px-2 py-1 rounded bg-emerald-50 text-emerald-800 border border-emerald-200">
              Kolay: {poolDifficultyStats.easy}
            </span>
            <span className="px-2 py-1 rounded bg-blue-50 text-[#1D4ED8] border border-blue-200">
              Orta: {poolDifficultyStats.medium}
            </span>
            <span className="px-2 py-1 rounded bg-amber-50 text-amber-800 border border-amber-200">
              Zor: {poolDifficultyStats.hard}
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 items-end">
          <div>
            <label htmlFor="auto-easy" className="block text-xs font-medium text-emerald-800 mb-1">
              Kolay Soru Sayısı
            </label>
            <input
              id="auto-easy"
              type="number"
              min={0}
              max={LIMITS.TEST_MAX_QUESTIONS}
              value={easyCount}
              onChange={(e) => setEasyCount(Math.max(0, Number(e.target.value) || 0))}
              className="w-full min-h-[42px] px-3 py-2 rounded-lg border border-emerald-300 font-mono text-sm text-[#0B1F3A] tabular-nums"
            />
          </div>
          <div>
            <label htmlFor="auto-medium" className="block text-xs font-medium text-[#1D4ED8] mb-1">
              Orta Soru Sayısı
            </label>
            <input
              id="auto-medium"
              type="number"
              min={0}
              max={LIMITS.TEST_MAX_QUESTIONS}
              value={mediumCount}
              onChange={(e) => setMediumCount(Math.max(0, Number(e.target.value) || 0))}
              className="w-full min-h-[42px] px-3 py-2 rounded-lg border border-blue-300 font-mono text-sm text-[#0B1F3A] tabular-nums"
            />
          </div>
          <div>
            <label htmlFor="auto-hard" className="block text-xs font-medium text-amber-800 mb-1">
              Zor Soru Sayısı
            </label>
            <input
              id="auto-hard"
              type="number"
              min={0}
              max={LIMITS.TEST_MAX_QUESTIONS}
              value={hardCount}
              onChange={(e) => setHardCount(Math.max(0, Number(e.target.value) || 0))}
              className="w-full min-h-[42px] px-3 py-2 rounded-lg border border-amber-300 font-mono text-sm text-[#0B1F3A] tabular-nums"
            />
          </div>
          <button
            type="button"
            onClick={handleAutoPick}
            className="inline-flex items-center justify-center gap-2 min-h-[42px] px-4 py-2 rounded-xl bg-[#1D4ED8] text-white text-sm font-semibold hover:bg-[#0B1F3A]"
          >
            <Shuffle className="w-4 h-4" aria-hidden="true" />
            <span>Otomatik Seç ({requestedAutoTotal})</span>
          </button>
        </div>

        {autoWarning && (
          <p role="status" className="text-xs text-amber-900 bg-amber-50 border border-amber-200 rounded-lg px-3.5 py-2">
            {autoWarning}
          </p>
        )}
      </div>

      {/* 3. Manuel Soru Havuzu */}
      <div className="p-6 rounded-2xl bg-white border border-slate-200/90 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="font-display text-base font-bold text-[#0B1F3A]">Manuel Soru Seçimi</h3>
            <p className="text-xs text-slate-500 mt-0.5">
              İstediğiniz soruları tek tek işaretleyebilir veya otomatik seçimi düzenleyebilirsiniz ({visibleQuestions.length} soru listeleniyor).
            </p>
          </div>
          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Soru, konu veya kazanım ara..."
              className="w-full min-h-[40px] pl-9 pr-3 py-1.5 rounded-lg border border-slate-300 text-xs text-[#0B1F3A] focus:outline-none focus:border-[#1D4ED8]"
            />
          </div>
        </div>

        <label className="inline-flex items-center gap-2 text-xs text-slate-700 bg-[#F8FAFD] border border-slate-200 rounded-xl px-3.5 py-2.5 cursor-pointer">
          <input
            type="checkbox"
            checked={excludeUsedInTests}
            onChange={(e) => setExcludeUsedInTests(e.target.checked)}
            className="accent-[#1D4ED8] w-4 h-4 rounded"
          />
          <span className="font-medium">
            Daha önce testlerde kullanılan soruları varsayılan olarak hariç tut
            {excludedUsedCount > 0 ? ` (${excludedUsedCount} kullanılmış soru gizlendi)` : ''}
          </span>
        </label>

        {similarPairWarnings.length > 0 && (
          <div
            role="status"
            className="flex items-start gap-2.5 text-xs text-amber-950 bg-amber-50 border border-amber-200 rounded-xl px-4 py-3"
          >
            <AlertCircle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" aria-hidden={true} />
            <div className="space-y-0.5">
              <p className="font-semibold">
                Seçilen sorular arasında birbirine çok benzeyen {similarPairWarnings.length} soru çifti tespit edildi.
              </p>
              <p className="text-amber-800">
                Testin ölçme çeşitliliğini artırmak için aynı kazanımdaki çok benzer sorulardan birini çıkarabilirsiniz.
              </p>
            </div>
          </div>
        )}

        {visibleQuestions.length === 0 ? (
          <p className="py-6 text-sm text-slate-500 text-center">
            Bu filtrelere uygun seçilebilecek soru bulunmuyor.
          </p>
        ) : (
          <ul className="divide-y divide-slate-100 max-h-[460px] overflow-y-auto">
            {visibleQuestions.map((q) => {
              const checked = selectedIds.includes(q.id);
              const diff = DIFFICULTY_META[q.difficulty] ?? DIFFICULTY_META.medium;
              return (
                <li key={q.id}>
                  <label
                    className={`py-3.5 px-3 flex items-start gap-3 cursor-pointer rounded-lg transition-colors ${
                      checked ? 'bg-blue-50/60' : 'hover:bg-slate-50'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleQuestion(q.id)}
                      className="mt-1 w-4 h-4 accent-[#1D4ED8] shrink-0"
                    />
                    <div className="min-w-0 flex-1 space-y-1.5">
                      <p className="text-sm text-[#0B1F3A] line-clamp-2">{q.prompt}</p>
                      <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                        <span className="text-slate-600 font-medium">
                          {subjects.find((s) => s.slug === q.subjectSlug)?.shortName ?? q.subjectSlug}
                        </span>
                        {q.topicTitle && <span className="text-slate-400">· {q.topicTitle}</span>}
                        {q.outcomeCode && (
                          <span className="font-mono text-slate-500">({q.outcomeCode})</span>
                        )}
                        <span className={`px-1.5 py-0.5 rounded border font-medium ${diff.className}`}>
                          {diff.label}
                        </span>
                        {q.questionType === 'next_gen' && (
                          <span className="px-1.5 py-0.5 rounded bg-indigo-50 text-indigo-800 border border-indigo-200 font-medium">
                            Yeni Nesil
                          </span>
                        )}
                        {q.visibility === 'private' && (
                          <span className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 border border-slate-200">
                            Özel
                          </span>
                        )}
                        {(() => {
                          const usage = usedQuestionMap?.get(q.id);
                          if (!usage) return null;
                          return (
                            <span className="px-1.5 py-0.5 rounded bg-amber-50 text-amber-900 border border-amber-200 font-medium">
                              Testte kullanıldı ({usage.usedCount} kez)
                            </span>
                          );
                        })()}
                      </div>
                    </div>
                  </label>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </form>
  );
}
