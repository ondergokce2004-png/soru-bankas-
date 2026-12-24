'use client';

import { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Circle,
  Play,
  Shuffle,
  Sparkles,
  XCircle,
} from 'lucide-react';
import type {
  FirestoreQuestion,
  FirestoreStudentAnswer,
  QuestionDifficultyKey,
} from '@/lib/firebase/firestore-service';
import {
  NEXT_GEN_SUBTYPES,
  NEXT_GEN_SUBTYPE_SHORT_LABELS,
  type NextGenSubtype,
} from '@/lib/data/next-gen';
import { buildCorrectlySolvedSimilarMap } from '@/lib/questions/similarity';
import type { Subject } from '@/lib/types';

type DifficultyFilter = 'all' | QuestionDifficultyKey;
type TypeFilter = 'all' | 'topic_based' | 'next_gen';
type SolvedStatusFilter = 'all' | 'unsolved' | 'solved' | 'correct' | 'wrong';

const SOLVED_STATUS_OPTIONS: Array<{ key: SolvedStatusFilter; label: string }> = [
  { key: 'all', label: 'Tüm Durumlar' },
  { key: 'unsolved', label: 'Çözülmediklerim' },
  { key: 'solved', label: 'Daha Önce Çözdüklerim' },
  { key: 'correct', label: 'Doğru Çözdüklerim' },
  { key: 'wrong', label: 'Yanlış Çözdüklerim' },
];

interface StudentQuestionBankProps {
  subjects: Subject[];
  questions: FirestoreQuestion[];
  answersByQuestionId: Map<string, FirestoreStudentAnswer>;
  initialSubjectSlug?: string;
  defaultTypeFilter?: TypeFilter;
  allowNextGen?: boolean;
  onStartSolving: (title: string, queue: FirestoreQuestion[], startIndex?: number) => void;
  onStartRandom: (pool: FirestoreQuestion[], title: string) => void;
}

const DIFFICULTY_OPTIONS: Array<{ key: DifficultyFilter; label: string }> = [
  { key: 'all', label: 'Tüm Sorular' },
  { key: 'easy', label: 'Kolay' },
  { key: 'medium', label: 'Orta' },
  { key: 'hard', label: 'Zor' },
];

const DIFFICULTY_BADGE: Record<string, { label: string; className: string }> = {
  easy: { label: 'KOLAY', className: 'text-emerald-800 bg-emerald-50 border border-emerald-200' },
  medium: { label: 'ORTA', className: 'text-[#1D4ED8] bg-blue-50 border border-blue-200' },
  hard: { label: 'ZOR', className: 'text-amber-800 bg-amber-50 border border-amber-200' },
};

export default function StudentQuestionBank({
  subjects,
  questions,
  answersByQuestionId,
  initialSubjectSlug = '',
  defaultTypeFilter = 'all',
  allowNextGen = true,
  onStartSolving,
  onStartRandom,
}: StudentQuestionBankProps) {
  const [selectedSubjectSlug, setSelectedSubjectSlug] = useState(initialSubjectSlug);
  const [selectedUnitId, setSelectedUnitId] = useState('');
  const [selectedTopicId, setSelectedTopicId] = useState('');
  const [difficultyFilter, setDifficultyFilter] = useState<DifficultyFilter>('all');
  const [typeFilter, setTypeFilter] = useState<TypeFilter>(
    allowNextGen ? defaultTypeFilter : 'topic_based'
  );
  const [subtypeFilter, setSubtypeFilter] = useState<'all' | NextGenSubtype>('all');
  const [statusFilter, setStatusFilter] = useState<SolvedStatusFilter>('all');
  const [hideCorrectlySolvedSimilar, setHideCorrectlySolvedSimilar] = useState(true);

  const selectedSubject = useMemo(
    () => subjects.find((s) => s.slug === selectedSubjectSlug) ?? null,
    [subjects, selectedSubjectSlug]
  );

  const units = useMemo(() => selectedSubject?.units ?? [], [selectedSubject]);

  const selectedUnit = useMemo(
    () => units.find((u) => u.id === selectedUnitId) ?? null,
    [units, selectedUnitId]
  );

  const topics = useMemo(() => selectedUnit?.topics ?? [], [selectedUnit]);

  const subjectNameMap = useMemo(
    () => new Map(subjects.map((s) => [s.slug, s.name])),
    [subjects]
  );

  const countBySubject = useMemo(() => {
    const map = new Map<string, number>();
    questions.forEach((q) => map.set(q.subjectSlug, (map.get(q.subjectSlug) ?? 0) + 1));
    return map;
  }, [questions]);

  const similarSolvedMap = useMemo(
    () => buildCorrectlySolvedSimilarMap(questions, answersByQuestionId, 0.58),
    [questions, answersByQuestionId]
  );

  const hiddenSimilarCount = useMemo(() => {
    if (!hideCorrectlySolvedSimilar || statusFilter === 'solved' || statusFilter === 'correct') {
      return 0;
    }
    let count = 0;
    for (const q of questions) {
      if (!allowNextGen && q.questionType === 'next_gen') continue;
      if (selectedSubjectSlug && q.subjectSlug !== selectedSubjectSlug) continue;
      if (selectedUnitId && q.unitId !== selectedUnitId) continue;
      if (selectedTopicId && q.topicId !== selectedTopicId) continue;
      if (difficultyFilter !== 'all' && q.difficulty !== difficultyFilter) continue;
      if (typeFilter !== 'all' && q.questionType !== typeFilter) continue;
      if (subtypeFilter !== 'all' && q.nextGenSubtype !== subtypeFilter) continue;
      if (!answersByQuestionId.has(q.id) && similarSolvedMap.has(q.id)) count += 1;
    }
    return count;
  }, [
    questions,
    answersByQuestionId,
    similarSolvedMap,
    hideCorrectlySolvedSimilar,
    statusFilter,
    allowNextGen,
    selectedSubjectSlug,
    selectedUnitId,
    selectedTopicId,
    difficultyFilter,
    typeFilter,
    subtypeFilter,
  ]);

  const filteredQuestions = useMemo(() => {
    return questions.filter((q) => {
      if (!allowNextGen && q.questionType === 'next_gen') return false;
      if (selectedSubjectSlug && q.subjectSlug !== selectedSubjectSlug) return false;
      if (selectedUnitId && q.unitId !== selectedUnitId) return false;
      if (selectedTopicId && q.topicId !== selectedTopicId) return false;
      if (difficultyFilter !== 'all' && q.difficulty !== difficultyFilter) return false;
      if (typeFilter !== 'all' && q.questionType !== typeFilter) return false;
      if (subtypeFilter !== 'all' && q.nextGenSubtype !== subtypeFilter) return false;

      const ans = answersByQuestionId.get(q.id);
      if (statusFilter === 'unsolved' && ans) return false;
      if (statusFilter === 'solved' && !ans) return false;
      if (statusFilter === 'correct' && !ans?.isCorrect) return false;
      if (statusFilter === 'wrong' && (!ans || ans.isCorrect)) return false;

      if (
        hideCorrectlySolvedSimilar &&
        statusFilter !== 'solved' &&
        statusFilter !== 'correct' &&
        !ans &&
        similarSolvedMap.has(q.id)
      ) {
        return false;
      }

      return true;
    });
  }, [
    questions,
    allowNextGen,
    selectedSubjectSlug,
    selectedUnitId,
    selectedTopicId,
    difficultyFilter,
    typeFilter,
    subtypeFilter,
    answersByQuestionId,
    statusFilter,
    hideCorrectlySolvedSimilar,
    similarSolvedMap,
  ]);

  const handleSubjectChange = (slug: string) => {
    setSelectedSubjectSlug(slug);
    setSelectedUnitId('');
    setSelectedTopicId('');
  };

  const handleUnitChange = (unitId: string) => {
    setSelectedUnitId(unitId);
    setSelectedTopicId('');
  };

  const buildSessionTitle = () => {
    const parts: string[] = [];
    if (selectedSubject) parts.push(selectedSubject.name);
    if (selectedUnit) parts.push(selectedUnit.title);
    const topic = topics.find((t) => t.id === selectedTopicId);
    if (topic) parts.push(topic.title);
    if (difficultyFilter !== 'all') {
      const label = DIFFICULTY_OPTIONS.find((d) => d.key === difficultyFilter)?.label;
      if (label) parts.push(label);
    }
    return parts.length > 0 ? parts.join(' · ') : 'Genel Soru Havuzu';
  };

  const randomPool = filteredQuestions.length > 0 ? filteredQuestions : questions;

  return (
    <div className="space-y-5">
      <section className="p-5 rounded-2xl bg-white border border-slate-200/90 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-base font-bold text-[#0B1F3A]">1. Ders Seç</h2>
            <p className="text-xs text-slate-500">Önce çalışmak istediğin dersi, ardından ünite ve konuyu seç.</p>
          </div>
          <button
            type="button"
            disabled={questions.length === 0}
            onClick={() => onStartRandom(randomPool, `Rastgele · ${buildSessionTitle()}`)}
            className="inline-flex items-center gap-2 min-h-[40px] px-4 py-2 rounded-xl bg-[#1D4ED8] text-white text-xs sm:text-sm font-semibold hover:bg-[#0B1F3A] disabled:opacity-50 transition-colors whitespace-nowrap"
          >
            <Shuffle className="w-4 h-4" aria-hidden="true" />
            <span>Rastgele Soru Seç</span>
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
          <button
            type="button"
            onClick={() => handleSubjectChange('')}
            className={`p-3 rounded-xl border text-left transition-colors ${
              selectedSubjectSlug === ''
                ? 'border-[#1D4ED8] bg-[#EFF4FF] text-[#0B1F3A]'
                : 'border-slate-200 bg-[#F8FAFD] text-slate-700 hover:border-slate-300'
            }`}
          >
            <p className="text-xs font-bold truncate">Tüm Dersler</p>
            <p className="mt-0.5 text-[11px] text-slate-500">{questions.length} soru</p>
          </button>
          {subjects.map((subject) => {
            const active = selectedSubjectSlug === subject.slug;
            return (
              <button
                key={subject.slug}
                type="button"
                onClick={() => handleSubjectChange(subject.slug)}
                className={`p-3 rounded-xl border text-left transition-colors ${
                  active
                    ? 'border-[#1D4ED8] bg-[#EFF4FF] text-[#0B1F3A]'
                    : 'border-slate-200 bg-[#F8FAFD] text-slate-700 hover:border-slate-300'
                }`}
              >
                <p className="text-xs font-bold truncate">{subject.shortName}</p>
                <p className="mt-0.5 text-[11px] text-slate-500">
                  {countBySubject.get(subject.slug) ?? 0} soru
                </p>
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
          <div>
            <label htmlFor="student-unit-select" className="block text-xs font-semibold text-[#0B1F3A] mb-1.5">
              2. Ünite / Tema
            </label>
            <select
              id="student-unit-select"
              value={selectedUnitId}
              disabled={!selectedSubject}
              onChange={(e) => handleUnitChange(e.target.value)}
              className="w-full min-h-[42px] px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm text-[#0B1F3A] disabled:bg-slate-100 disabled:text-slate-400 focus:outline-none focus:border-[#1D4ED8]"
            >
              <option value="">{selectedSubject ? 'Tüm Üniteler' : 'Önce ders seçin'}</option>
              {units.map((unit) => (
                <option key={unit.id} value={unit.id}>
                  {unit.order}. {unit.title}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="student-topic-select" className="block text-xs font-semibold text-[#0B1F3A] mb-1.5">
              3. Konu
            </label>
            <select
              id="student-topic-select"
              value={selectedTopicId}
              disabled={!selectedUnit}
              onChange={(e) => setSelectedTopicId(e.target.value)}
              className="w-full min-h-[42px] px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm text-[#0B1F3A] disabled:bg-slate-100 disabled:text-slate-400 focus:outline-none focus:border-[#1D4ED8]"
            >
              <option value="">{selectedUnit ? 'Tüm Konular' : 'Önce ünite seçin'}</option>
              {topics.map((topic) => (
                <option key={topic.id} value={topic.id}>
                  {topic.title}
                </option>
              ))}
            </select>
          </div>
        </div>

        {allowNextGen && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <label htmlFor="student-type-select" className="block text-xs font-semibold text-[#0B1F3A] mb-1.5">
                4. Soru Türü
              </label>
              <select
                id="student-type-select"
                value={typeFilter}
                onChange={(e) => {
                  const next = e.target.value as TypeFilter;
                  setTypeFilter(next);
                  if (next !== 'next_gen') setSubtypeFilter('all');
                }}
                className="w-full min-h-[42px] px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm text-[#0B1F3A] focus:outline-none focus:border-[#1D4ED8]"
              >
                <option value="all">Tüm Soru Türleri</option>
                <option value="topic_based">Konu Bazlı Sorular</option>
                <option value="next_gen">Yeni Nesil LGS Soruları</option>
              </select>
            </div>
            <div>
              <label htmlFor="student-subtype-select" className="block text-xs font-semibold text-[#0B1F3A] mb-1.5">
                5. Yeni Nesil Beceri Türü
              </label>
              <select
                id="student-subtype-select"
                value={subtypeFilter}
                disabled={typeFilter === 'topic_based'}
                onChange={(e) => setSubtypeFilter(e.target.value as 'all' | NextGenSubtype)}
                className="w-full min-h-[42px] px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm text-[#0B1F3A] disabled:bg-slate-100 disabled:text-slate-400 focus:outline-none focus:border-[#1D4ED8]"
              >
                <option value="all">Tüm Beceri Türleri (9 Tür)</option>
                {NEXT_GEN_SUBTYPES.map((st) => (
                  <option key={st.value} value={st.value}>
                    {st.label}
                  </option>
                ))}
              </select>
            </div>
          </div>
        )}

        <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
          <div role="tablist" aria-label="Zorluk seviyesi filtresi" className="inline-flex p-1 rounded-xl bg-slate-100">
            {DIFFICULTY_OPTIONS.map((opt) => {
              const active = difficultyFilter === opt.key;
              return (
                <button
                  key={opt.key}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setDifficultyFilter(opt.key)}
                  className={`min-h-[36px] px-3.5 text-xs sm:text-sm font-semibold rounded-lg transition-colors whitespace-nowrap ${
                    active ? 'bg-white text-[#0B1F3A] shadow-xs' : 'text-slate-600 hover:text-[#0B1F3A]'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <select
              aria-label="Çözüm durumu filtresi"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as SolvedStatusFilter)}
              className="min-h-[38px] px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-[#0B1F3A] focus:outline-none focus:border-[#1D4ED8]"
            >
              {SOLVED_STATUS_OPTIONS.map((opt) => (
                <option key={opt.key} value={opt.key}>
                  {opt.label}
                </option>
              ))}
            </select>

            <span className="text-xs font-medium text-slate-600">
              {filteredQuestions.length} soru bulundu
            </span>
            {filteredQuestions.length > 0 && (
              <button
                type="button"
                onClick={() => onStartSolving(buildSessionTitle(), filteredQuestions, 0)}
                className="inline-flex items-center gap-1.5 min-h-[38px] px-4 py-1.5 rounded-lg bg-[#0B1F3A] text-white text-xs sm:text-sm font-semibold hover:bg-[#1D4ED8] transition-colors whitespace-nowrap"
              >
                <Play className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Sırayla Çöz</span>
              </button>
            )}
          </div>
        </div>

        <label className="inline-flex items-center gap-2 text-xs text-slate-600 cursor-pointer pt-1">
          <input
            type="checkbox"
            checked={hideCorrectlySolvedSimilar}
            onChange={(e) => setHideCorrectlySolvedSimilar(e.target.checked)}
            className="accent-[#1D4ED8] w-4 h-4 rounded"
          />
          <span>
            Benzer bir soruyu doğru çözdüklerimi varsayılan olarak gizle
            {hiddenSimilarCount > 0 ? ` (${hiddenSimilarCount} benzer soru gizlendi)` : ''}
          </span>
        </label>
      </section>

      {filteredQuestions.length === 0 ? (
        <div className="p-10 rounded-2xl bg-white border border-slate-200/90 text-center space-y-2">
          <p className="text-sm font-semibold text-[#0B1F3A]">
            {questions.length === 0
              ? 'Henüz öğretmenler tarafından paylaşılan açık soru bulunmuyor.'
              : 'Seçilen ders, ünite, konu veya zorluk seviyesine uygun soru bulunamadı.'}
          </p>
          {questions.length > 0 && (
            <p className="text-xs text-slate-500">
              Farklı bir konu/zorluk seçebilir veya &quot;Rastgele Soru Seç&quot; ile genel havuzdan soru çözebilirsin.
            </p>
          )}
        </div>
      ) : (
        <div className="space-y-3">
          {filteredQuestions.map((q, idx) => {
            const diff = DIFFICULTY_BADGE[q.difficulty] ?? {
              label: q.difficulty.toUpperCase(),
              className: 'text-slate-700 bg-slate-100 border border-slate-200',
            };
            const answer = answersByQuestionId.get(q.id);
            const subjectLabel = subjectNameMap.get(q.subjectSlug) ?? q.subjectName ?? q.subjectSlug;

            return (
              <article
                key={q.id}
                className="p-5 rounded-2xl bg-white border border-slate-200/90 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:border-[#1D4ED8]/50 transition-colors"
              >
                <div className="min-w-0 space-y-2">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className={`px-2 py-0.5 rounded font-bold text-[11px] ${diff.className}`}>
                      {diff.label}
                    </span>
                    {q.questionType === 'next_gen' && q.nextGenSubtype && (
                      <span className="px-2 py-0.5 rounded font-semibold text-[11px] text-indigo-800 bg-indigo-50 border border-indigo-200">
                        {NEXT_GEN_SUBTYPE_SHORT_LABELS[q.nextGenSubtype]}
                      </span>
                    )}
                    <span className="font-semibold text-[#0B1F3A]">{subjectLabel}</span>
                    {q.topicTitle && <span className="text-slate-500">· {q.topicTitle}</span>}
                    {answer ? (
                      answer.isCorrect ? (
                        <span className="inline-flex items-center gap-1 text-emerald-700 font-semibold">
                          <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Doğru çözüldü</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-red-700 font-semibold">
                          <XCircle className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Yanlış ({answer.wrongCount} kez) · Tekrar önerilir</span>
                        </span>
                      )
                    ) : (
                      <span className="inline-flex items-center gap-1 text-slate-400">
                        <Circle className="w-3 h-3" aria-hidden="true" />
                        <span>Çözülmedi</span>
                      </span>
                    )}
                    {!answer && similarSolvedMap.has(q.id) && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-blue-50 border border-blue-200 text-[11px] font-semibold text-[#1D4ED8]">
                        <Sparkles className="w-3 h-3" aria-hidden={true} />
                        <span>Benzeri doğru çözüldü</span>
                      </span>
                    )}
                  </div>
                  <p className="text-sm text-slate-800 line-clamp-2 leading-relaxed">{q.prompt}</p>
                </div>
                <button
                  type="button"
                  onClick={() => onStartSolving(buildSessionTitle(), filteredQuestions, idx)}
                  className="inline-flex items-center justify-center gap-1.5 min-h-[40px] px-4 py-2 rounded-lg bg-[#0B1F3A] text-white text-xs sm:text-sm font-semibold hover:bg-[#1D4ED8] whitespace-nowrap shrink-0"
                >
                  <Play className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{answer ? 'Tekrar Çöz' : 'Soruyu Çöz'}</span>
                </button>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
