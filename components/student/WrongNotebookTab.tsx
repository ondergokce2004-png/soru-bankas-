'use client';

import { useMemo, useState } from 'react';
import {
  AlertCircle,
  BookX,
  CheckCircle2,
  CopyCheck,
  RotateCcw,
} from 'lucide-react';
import type {
  FirestoreQuestion,
  FirestoreStudentAnswer,
} from '@/lib/firebase/firestore-service';
import { findSimilarQuestions } from '@/lib/questions/similarity';

type NotebookFilter = 'review' | 'all_wrong';

interface WrongNotebookTabProps {
  questions: FirestoreQuestion[];
  answersByQuestionId: Map<string, FirestoreStudentAnswer>;
  subjectNameMap: Map<string, string>;
  onStartSolving: (title: string, queue: FirestoreQuestion[], startIndex?: number) => void;
}

const DIFFICULTY_META: Record<string, { label: string; className: string }> = {
  easy: { label: 'KOLAY', className: 'text-emerald-800 bg-emerald-50 border border-emerald-200' },
  medium: { label: 'ORTA', className: 'text-[#1D4ED8] bg-blue-50 border border-blue-200' },
  hard: { label: 'ZOR', className: 'text-amber-800 bg-amber-50 border border-amber-200' },
};

export default function WrongNotebookTab({
  questions,
  answersByQuestionId,
  subjectNameMap,
  onStartSolving,
}: WrongNotebookTabProps) {
  const [filter, setFilter] = useState<NotebookFilter>('review');
  const [twinNotice, setTwinNotice] = useState<string | null>(null);

  const items = useMemo(() => {
    return questions
      .map((question) => ({
        question,
        answer: answersByQuestionId.get(question.id),
      }))
      .filter((entry): entry is { question: FirestoreQuestion; answer: FirestoreStudentAnswer } => {
        if (!entry.answer) return false;
        if (filter === 'review') return entry.answer.needsReview;
        return entry.answer.wrongCount > 0;
      });
  }, [questions, answersByQuestionId, filter]);

  const needsReviewCount = useMemo(() => {
    let count = 0;
    questions.forEach((q) => {
      if (answersByQuestionId.get(q.id)?.needsReview) count += 1;
    });
    return count;
  }, [questions, answersByQuestionId]);

  const allWrongCount = useMemo(() => {
    let count = 0;
    questions.forEach((q) => {
      if ((answersByQuestionId.get(q.id)?.wrongCount ?? 0) > 0) count += 1;
    });
    return count;
  }, [questions, answersByQuestionId]);

  const handleOpenSimilarQuestions = (source: FirestoreQuestion) => {
    setTwinNotice(null);
    const matches = findSimilarQuestions(source, questions, {
      minScore: 0.34,
      maxResults: 12,
      includeSameOutcomeFallback: true,
    });

    if (matches.length === 0) {
      setTwinNotice(
        'Bu konu veya kazanım için öğretmenler tarafından eklenmiş başka bir benzer (ikiz) soru henüz bulunmuyor.'
      );
      return;
    }

    onStartSolving(
      `Benzer / İkiz Sorular · ${source.topicTitle || subjectNameMap.get(source.subjectSlug) || ''}`,
      matches.map((m) => m.question),
      0
    );
  };

  return (
    <div className="space-y-5">
      <div className="p-5 sm:p-6 rounded-2xl bg-white border border-slate-200/90 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <h2 className="font-display text-xl font-bold text-[#0B1F3A]">Yanlış Defteri</h2>
          <p className="text-sm text-slate-600 leading-relaxed">
            Yanlış cevapladığın sorular burada toplanır. Doğru çözdüğünde &quot;Tekrar Bekleyenler&quot; listesinden çıkar; aynı konudaki benzer soruları da çözerek pekiştirebilirsin.
          </p>
        </div>
        {items.length > 0 && (
          <button
            type="button"
            onClick={() =>
              onStartSolving(
                filter === 'review' ? 'Yanlış Defteri · Tekrar' : 'Yanlış Defteri · Geçmiş',
                items.map((i) => i.question),
                0
              )
            }
            className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2.5 rounded-xl bg-[#1D4ED8] text-white text-sm font-semibold hover:bg-[#0B1F3A] whitespace-nowrap shrink-0"
          >
            <RotateCcw className="w-4 h-4" aria-hidden="true" />
            <span>Tümünü Tekrar Çöz</span>
          </button>
        )}
      </div>

      <div role="tablist" aria-label="Yanlış defteri filtresi" className="inline-flex p-1 rounded-xl bg-slate-200/70">
        <button
          type="button"
          role="tab"
          aria-selected={filter === 'review'}
          onClick={() => {
            setFilter('review');
            setTwinNotice(null);
          }}
          className={`min-h-[38px] px-4 text-xs sm:text-sm font-semibold rounded-lg transition-colors whitespace-nowrap ${
            filter === 'review' ? 'bg-white text-[#0B1F3A] shadow-xs' : 'text-slate-600 hover:text-[#0B1F3A]'
          }`}
        >
          Tekrar Bekleyenler ({needsReviewCount})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={filter === 'all_wrong'}
          onClick={() => {
            setFilter('all_wrong');
            setTwinNotice(null);
          }}
          className={`min-h-[38px] px-4 text-xs sm:text-sm font-semibold rounded-lg transition-colors whitespace-nowrap ${
            filter === 'all_wrong' ? 'bg-white text-[#0B1F3A] shadow-xs' : 'text-slate-600 hover:text-[#0B1F3A]'
          }`}
        >
          Tüm Yanlış Geçmişi ({allWrongCount})
        </button>
      </div>

      {twinNotice && (
        <div role="status" className="flex items-start gap-2.5 text-sm text-[#0B1F3A] bg-[#EFF4FF] border border-[#BFDBFE] rounded-xl px-4 py-3">
          <AlertCircle className="w-4 h-4 text-[#1D4ED8] shrink-0 mt-0.5" aria-hidden="true" />
          <span>{twinNotice}</span>
        </div>
      )}

      {items.length === 0 ? (
        <div className="p-10 rounded-2xl bg-white border border-slate-200/90 text-center space-y-2">
          <div className="w-12 h-12 rounded-xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto">
            <BookX className="w-6 h-6" aria-hidden="true" />
          </div>
          <p className="text-sm font-semibold text-[#0B1F3A]">
            {filter === 'review'
              ? 'Harika! Tekrar bekleyen yanlış sorun yok.'
              : 'Henüz yanlış cevapladığın bir soru bulunmuyor.'}
          </p>
          <p className="text-xs text-slate-500">
            Soru Bankası üzerinden yeni sorular çözdükçe yanlışların otomatik olarak buraya eklenir.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {items.map(({ question, answer }, idx) => {
            const diff = DIFFICULTY_META[question.difficulty] ?? {
              label: question.difficulty.toUpperCase(),
              className: 'text-slate-700 bg-slate-100 border border-slate-200',
            };
            const subjectLabel =
              subjectNameMap.get(question.subjectSlug) ?? question.subjectName ?? question.subjectSlug;

            return (
              <article
                key={question.id}
                className="p-5 rounded-2xl bg-white border border-slate-200/90 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
              >
                <div className="min-w-0 space-y-2">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className={`px-2 py-0.5 rounded font-bold text-[11px] ${diff.className}`}>
                      {diff.label}
                    </span>
                    <span className="font-semibold text-[#0B1F3A]">{subjectLabel}</span>
                    {question.topicTitle && <span className="text-slate-500">· {question.topicTitle}</span>}
                    {answer.needsReview ? (
                      <span className="text-red-700 font-semibold">
                        Tekrar gerekli ({answer.wrongCount} yanlış)
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-emerald-700 font-semibold">
                        <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Son denemede doğru</span>
                      </span>
                    )}
                  </div>
                  <p className="text-sm text-slate-800 line-clamp-2 leading-relaxed">{question.prompt}</p>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleOpenSimilarQuestions(question)}
                    className="inline-flex items-center justify-center gap-1.5 min-h-[40px] px-3.5 py-2 rounded-lg border border-slate-300 text-xs sm:text-sm font-semibold text-[#0B1F3A] hover:border-[#1D4ED8] hover:text-[#1D4ED8] whitespace-nowrap"
                  >
                    <CopyCheck className="w-4 h-4" aria-hidden="true" />
                    <span>İkiz / Benzer Sorular</span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onStartSolving(
                        'Yanlış Defteri · Tekrar',
                        items.map((i) => i.question),
                        idx
                      )
                    }
                    className="inline-flex items-center justify-center gap-1.5 min-h-[40px] px-4 py-2 rounded-lg bg-[#0B1F3A] text-white text-xs sm:text-sm font-semibold hover:bg-[#1D4ED8] whitespace-nowrap"
                  >
                    <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Tekrar Çöz</span>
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
