'use client';

import { useMemo, useState } from 'react';
import {
  CheckCircle2,
  ClipboardList,
  Flag,
  History,
  RotateCcw,
  Sparkles,
  XCircle,
} from 'lucide-react';
import {
  REPORT_STATUS_LABELS,
  type FirestoreQuestion,
  type FirestoreQuestionReport,
  type FirestoreStudentAnswer,
  type FirestoreTestResult,
} from '@/lib/firebase/firestore-service';
import { findSimilarQuestions } from '@/lib/questions/similarity';

type HistoryFilter = 'all' | 'correct' | 'wrong' | 'recommended' | 'tests';

interface StudentQuestionHistoryTabProps {
  questions: FirestoreQuestion[];
  answersByQuestionId: Map<string, FirestoreStudentAnswer>;
  testResults: FirestoreTestResult[];
  myReports: FirestoreQuestionReport[];
  subjectNameMap: Map<string, string>;
  onStartSolving: (title: string, queue: FirestoreQuestion[], startIndex: number) => void;
  onReportQuestion: (question: FirestoreQuestion) => void;
}

const FILTER_OPTIONS: Array<{ key: HistoryFilter; label: string }> = [
  { key: 'all', label: 'Tümü' },
  { key: 'correct', label: 'Doğru' },
  { key: 'wrong', label: 'Yanlış' },
  { key: 'recommended', label: 'Tekrar Önerilenler' },
  { key: 'tests', label: 'Testlerde Çözdüklerim' },
];

const DIFFICULTY_LABELS: Record<string, string> = {
  easy: 'Kolay',
  medium: 'Orta',
  hard: 'Zor',
};

export default function StudentQuestionHistoryTab({
  questions,
  answersByQuestionId,
  testResults,
  myReports,
  subjectNameMap,
  onStartSolving,
  onReportQuestion,
}: StudentQuestionHistoryTabProps) {
  const [filter, setFilter] = useState<HistoryFilter>('all');
  const [subjectFilter, setSubjectFilter] = useState<string>('all');
  const [notice, setNotice] = useState<string | null>(null);

  const testQuestionMeta = useMemo(() => {
    const map = new Map<string, { count: number; testTitles: string[] }>();
    for (const res of testResults) {
      const answeredIds = Object.keys(res.answers ?? {});
      for (const qId of answeredIds) {
        const existing = map.get(qId);
        if (existing) {
          existing.count += 1;
          if (!existing.testTitles.includes(res.testTitle)) {
            existing.testTitles.push(res.testTitle);
          }
        } else {
          map.set(qId, { count: 1, testTitles: [res.testTitle] });
        }
      }
    }
    return map;
  }, [testResults]);

  const latestReportByQuestionId = useMemo(() => {
    const map = new Map<string, FirestoreQuestionReport>();
    for (const rep of myReports) {
      if (!map.has(rep.questionId)) {
        map.set(rep.questionId, rep);
      }
    }
    return map;
  }, [myReports]);

  const historyItems = useMemo(() => {
    const seen = new Set<string>();
    const items: Array<{
      question: FirestoreQuestion;
      answer?: FirestoreStudentAnswer;
      testCount: number;
      lastActivityMs: number;
    }> = [];

    for (const q of questions) {
      const ans = answersByQuestionId.get(q.id);
      const tMeta = testQuestionMeta.get(q.id);
      if (!ans && !tMeta) continue;
      seen.add(q.id);
      items.push({
        question: q,
        answer: ans,
        testCount: tMeta?.count ?? 0,
        lastActivityMs: ans?.updatedAt?.toMillis?.() ?? 0,
      });
    }

    // Keep ordering most-recent first; ensure no duplicate IDs.
    return items
      .filter((item) => {
        if (!seen.has(item.question.id)) return false;
        return true;
      })
      .sort((a, b) => b.lastActivityMs - a.lastActivityMs);
  }, [questions, answersByQuestionId, testQuestionMeta]);

  const counts = useMemo(() => {
    let correct = 0;
    let wrong = 0;
    let recommended = 0;
    let tests = 0;
    for (const item of historyItems) {
      if (item.answer?.isCorrect) correct += 1;
      if (item.answer && !item.answer.isCorrect) wrong += 1;
      if (item.answer && (item.answer.needsReview || !item.answer.isCorrect)) recommended += 1;
      if (item.testCount > 0) tests += 1;
    }
    return { all: historyItems.length, correct, wrong, recommended, tests };
  }, [historyItems]);

  const availableSubjects = useMemo(() => {
    const slugs = new Set<string>();
    for (const item of historyItems) slugs.add(item.question.subjectSlug);
    return Array.from(slugs).map((slug) => ({
      slug,
      name: subjectNameMap.get(slug) ?? slug,
    }));
  }, [historyItems, subjectNameMap]);

  const visibleItems = useMemo(() => {
    return historyItems.filter((item) => {
      if (subjectFilter !== 'all' && item.question.subjectSlug !== subjectFilter) return false;
      if (filter === 'correct') return Boolean(item.answer?.isCorrect);
      if (filter === 'wrong') return Boolean(item.answer && !item.answer.isCorrect);
      if (filter === 'recommended') {
        return Boolean(item.answer && (item.answer.needsReview || !item.answer.isCorrect));
      }
      if (filter === 'tests') return item.testCount > 0;
      return true;
    });
  }, [historyItems, filter, subjectFilter]);

  const handleOpenSimilar = (source: FirestoreQuestion) => {
    setNotice(null);
    const matches = findSimilarQuestions(source, questions, {
      minScore: 0.34,
      maxResults: 12,
      includeSameOutcomeFallback: true,
    });
    if (matches.length === 0) {
      setNotice('Bu soruyla aynı kazanımı veya benzer içeriği paylaşan başka bir soru henüz bulunmuyor.');
      return;
    }
    onStartSolving(
      'Benzer Sorular',
      matches.map((m) => m.question),
      0
    );
  };

  return (
    <div className="space-y-6">
      <div className="p-6 rounded-2xl bg-white border border-slate-200/90 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1">
            <h2 className="font-display text-lg sm:text-xl font-bold text-[#0B1F3A] flex items-center gap-2">
              <History className="w-5 h-5 text-[#1D4ED8]" aria-hidden={true} />
              <span>Soru Geçmişim</span>
            </h2>
            <p className="text-xs sm:text-sm text-slate-500">
              Daha önce karşılaştığınız tüm soruları inceleyin, tekrar çözün, benzer soruları çalışın veya hatalı soruları bildirin.
            </p>
          </div>
          {counts.recommended > 0 && (
            <button
              type="button"
              onClick={() => {
                const queue = historyItems
                  .filter((i) => i.answer && (i.answer.needsReview || !i.answer.isCorrect))
                  .map((i) => i.question);
                if (queue.length > 0) {
                  onStartSolving('Tekrar Önerilen Sorular', queue, 0);
                }
              }}
              className="inline-flex items-center gap-2 min-h-[42px] px-4 py-2 rounded-xl bg-[#0B1F3A] text-white text-xs sm:text-sm font-semibold hover:bg-[#1D4ED8] transition-colors"
            >
              <RotateCcw className="w-4 h-4" aria-hidden={true} />
              <span>Önerilenleri Tekrar Çöz ({counts.recommended})</span>
            </button>
          )}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="p-3.5 rounded-xl bg-[#F8FAFD] border border-slate-200/80">
            <p className="text-[11px] font-semibold text-slate-500">Toplam Karşılaşılan</p>
            <p className="mt-1 font-display text-2xl font-bold text-[#0B1F3A]">{counts.all}</p>
          </div>
          <div className="p-3.5 rounded-xl bg-emerald-50/70 border border-emerald-200/80">
            <p className="text-[11px] font-semibold text-emerald-800">Doğru</p>
            <p className="mt-1 font-display text-2xl font-bold text-emerald-900">{counts.correct}</p>
          </div>
          <div className="p-3.5 rounded-xl bg-red-50/70 border border-red-200/80">
            <p className="text-[11px] font-semibold text-red-800">Tekrar Önerilen</p>
            <p className="mt-1 font-display text-2xl font-bold text-red-900">{counts.recommended}</p>
          </div>
          <div className="p-3.5 rounded-xl bg-[#EFF4FF]/70 border border-blue-200/80">
            <p className="text-[11px] font-semibold text-[#1D4ED8]">Testlerde Çözülen</p>
            <p className="mt-1 font-display text-2xl font-bold text-[#0B1F3A]">{counts.tests}</p>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex flex-wrap gap-2">
            {FILTER_OPTIONS.map((opt) => {
              const active = filter === opt.key;
              return (
                <button
                  key={opt.key}
                  type="button"
                  onClick={() => {
                    setFilter(opt.key);
                    setNotice(null);
                  }}
                  className={`min-h-[36px] px-3.5 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                    active
                      ? 'bg-[#0B1F3A] text-white border-[#0B1F3A]'
                      : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  {opt.label} ({counts[opt.key]})
                </button>
              );
            })}
          </div>

          {availableSubjects.length > 1 && (
            <select
              aria-label="Ders filtresi"
              value={subjectFilter}
              onChange={(e) => setSubjectFilter(e.target.value)}
              className="min-h-[38px] px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-[#0B1F3A] focus:outline-none focus:border-[#1D4ED8]"
            >
              <option value="all">Tüm Dersler</option>
              {availableSubjects.map((s) => (
                <option key={s.slug} value={s.slug}>
                  {s.name}
                </option>
              ))}
            </select>
          )}
        </div>

        {notice && (
          <div
            role="status"
            className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-xs sm:text-sm text-amber-900"
          >
            {notice}
          </div>
        )}
      </div>

      {visibleItems.length === 0 ? (
        <div className="p-10 rounded-2xl bg-white border border-slate-200/90 text-center space-y-2">
          <p className="text-sm font-semibold text-[#0B1F3A]">
            Bu filtrede kayıtlı soru geçmişi bulunmuyor.
          </p>
          <p className="text-xs text-slate-500">
            Soru bankasından veya yayınlanan testlerden soru çözdüğünüzde kayıtlarınız otomatik olarak burada görünür.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {visibleItems.map((item) => {
            const { question: q, answer: ans, testCount } = item;
            const subjectName = subjectNameMap.get(q.subjectSlug) ?? q.subjectSlug;
            const report = latestReportByQuestionId.get(q.id);
            const isWrong = Boolean(ans && !ans.isCorrect);
            const isRecommended = Boolean(ans && (ans.needsReview || !ans.isCorrect));

            return (
              <article
                key={q.id}
                className="p-5 rounded-2xl bg-white border border-slate-200/90 space-y-3.5 hover:border-slate-300 transition-colors"
              >
                <div className="flex flex-wrap items-center gap-2">
                  <span className="px-2.5 py-0.5 rounded-md bg-[#F8FAFD] border border-slate-200 text-[11px] font-semibold text-[#0B1F3A]">
                    {subjectName}
                  </span>
                  {q.topicTitle && (
                    <span className="text-xs text-slate-500">{q.topicTitle}</span>
                  )}
                  <span className="px-2 py-0.5 rounded-md bg-slate-100 text-[11px] font-semibold text-slate-600">
                    {DIFFICULTY_LABELS[q.difficulty] ?? q.difficulty}
                  </span>
                  {ans?.isCorrect && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-50 border border-emerald-200 text-[11px] font-semibold text-emerald-800">
                      <CheckCircle2 className="w-3 h-3" aria-hidden={true} />
                      Doğru
                    </span>
                  )}
                  {isWrong && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-red-50 border border-red-200 text-[11px] font-semibold text-red-800">
                      <XCircle className="w-3 h-3" aria-hidden={true} />
                      Yanlış
                    </span>
                  )}
                  {isRecommended && !isWrong && (
                    <span className="px-2 py-0.5 rounded-md bg-amber-50 border border-amber-200 text-[11px] font-semibold text-amber-800">
                      Tekrar Önerilir
                    </span>
                  )}
                  {ans && (
                    <span className="text-[11px] text-slate-500 font-medium">
                      {ans.attemptCount} deneme{ans.wrongCount > 0 ? ` · ${ans.wrongCount} yanlış` : ''}
                    </span>
                  )}
                  {testCount > 0 && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#EFF4FF] border border-blue-200 text-[11px] font-semibold text-[#1D4ED8]">
                      <ClipboardList className="w-3 h-3" aria-hidden={true} />
                      Testte çözüldü ({testCount})
                    </span>
                  )}
                  {report && (
                    <span className="px-2 py-0.5 rounded-md bg-purple-50 border border-purple-200 text-[11px] font-semibold text-purple-800">
                      Bildirim: {REPORT_STATUS_LABELS[report.status]}
                    </span>
                  )}
                </div>

                <p className="text-sm text-[#0B1F3A] leading-relaxed line-clamp-3 whitespace-pre-wrap">
                  {q.prompt}
                </p>

                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => onStartSolving('Soru Geçmişi Tekrarı', [q], 0)}
                    className="inline-flex items-center gap-1.5 min-h-[36px] px-3.5 py-1.5 rounded-lg bg-[#0B1F3A] text-white text-xs font-semibold hover:bg-[#1D4ED8] transition-colors"
                  >
                    <RotateCcw className="w-3.5 h-3.5" aria-hidden={true} />
                    <span>Tekrar Çöz</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleOpenSimilar(q)}
                    className="inline-flex items-center gap-1.5 min-h-[36px] px-3.5 py-1.5 rounded-lg border border-[#1D4ED8]/30 bg-[#EFF4FF]/60 text-[#1D4ED8] text-xs font-semibold hover:bg-[#EFF4FF] transition-colors"
                  >
                    <Sparkles className="w-3.5 h-3.5" aria-hidden={true} />
                    <span>Benzer Sorular</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onReportQuestion(q)}
                    className="inline-flex items-center gap-1.5 min-h-[36px] px-3.5 py-1.5 rounded-lg border border-slate-200 text-slate-600 text-xs font-semibold hover:border-red-300 hover:text-red-700 hover:bg-red-50 transition-colors ml-auto"
                  >
                    <Flag className="w-3.5 h-3.5" aria-hidden={true} />
                    <span>Yanlış Soru Bildir</span>
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
