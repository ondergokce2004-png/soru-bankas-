'use client';

import { useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Clock,
  Flag,
  Loader2,
  Send,
  XCircle,
} from 'lucide-react';
import {
  recordStudentAnswer,
  saveTestResult,
  type AnswerOptionKey,
  type FirestoreQuestion,
  type FirestoreStudentAnswer,
  type FirestoreTestResult,
  type FirestoreTestSheet,
} from '@/lib/firebase/firestore-service';
import { Timestamp } from 'firebase/firestore';
import { QuestionImage } from '@/components/ui/QuestionImage';

interface TestAttemptSolverProps {
  uid: string;
  studentName: string;
  studentClassName?: string;
  test: FirestoreTestSheet;
  questions: FirestoreQuestion[];
  subjectNameMap: Map<string, string>;
  onAnswerSynced: (saved: FirestoreStudentAnswer) => void;
  onResultSaved: (result: FirestoreTestResult) => void;
  onExit: () => void;
  onReportQuestion?: (question: FirestoreQuestion) => void;
  allowResultView?: boolean;
}

function formatClock(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export default function TestAttemptSolver({
  uid,
  studentName,
  studentClassName,
  test,
  questions,
  subjectNameMap,
  onAnswerSynced,
  onResultSaved,
  onExit,
  onReportQuestion,
  allowResultView = true,
}: TestAttemptSolverProps) {
  const totalSeconds = Math.max(60, Math.round(test.durationMinutes * 60));
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selections, setSelections] = useState<Record<string, AnswerOptionKey>>({});
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [confirmFinish, setConfirmFinish] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submittedResult, setSubmittedResult] = useState<FirestoreTestResult | null>(null);

  useEffect(() => {
    if (submittedResult) return;
    const interval = window.setInterval(() => {
      setElapsedSeconds((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(interval);
  }, [submittedResult]);

  const question = questions[currentIndex];
  const remainingSeconds = Math.max(0, totalSeconds - elapsedSeconds);
  const answeredCount = questions.filter((q) => Boolean(selections[q.id])).length;
  const blankCountPreview = questions.length - answeredCount;

  const handleSelectOption = (questionId: string, option: AnswerOptionKey) => {
    if (submittedResult) return;
    setConfirmFinish(false);
    setSelections((prev) => {
      if (prev[questionId] === option) {
        const next = { ...prev };
        delete next[questionId];
        return next;
      }
      return { ...prev, [questionId]: option };
    });
  };

  const handleFinishTest = async () => {
    if (submitting || submittedResult) return;
    setSubmitError(null);
    setSubmitting(true);

    let correctCount = 0;
    let wrongCount = 0;
    let blankCount = 0;

    questions.forEach((q) => {
      const selected = selections[q.id];
      if (!selected) blankCount += 1;
      else if (selected === q.correctOption) correctCount += 1;
      else wrongCount += 1;
    });

    const totalQuestions = questions.length;
    const scorePercent = totalQuestions > 0 ? Math.round((correctCount / totalQuestions) * 100) : 0;

    try {
      const resultId = await saveTestResult(uid, {
        testId: test.id,
        testOwnerId: test.ownerId,
        testTitle: test.title,
        shareCode: test.shareCode,
        studentName: studentName || 'Öğrenci',
        studentClassName,
        totalQuestions,
        correctCount,
        wrongCount,
        blankCount,
        scorePercent,
        durationSeconds: elapsedSeconds,
        answers: selections,
      });

      // Yanlış Defteri ve istatistiklerle senkronize et
      await Promise.allSettled(
        questions.map(async (q) => {
          const opt = selections[q.id];
          if (!opt) return;
          const savedAnswer = await recordStudentAnswer(uid, q, opt);
          onAnswerSynced(savedAnswer);
        })
      );

      const savedRecord: FirestoreTestResult = {
        id: resultId,
        testId: test.id,
        testOwnerId: test.ownerId,
        testTitle: test.title,
        shareCode: test.shareCode,
        studentUid: uid,
        studentName: studentName || 'Öğrenci',
        studentClassName,
        totalQuestions,
        correctCount,
        wrongCount,
        blankCount,
        scorePercent,
        durationSeconds: elapsedSeconds,
        answers: { ...selections },
        submittedAt: Timestamp.now(),
      };

      setSubmittedResult(savedRecord);
      onResultSaved(savedRecord);
    } catch {
      setSubmitError('Test sonucu kaydedilirken bir sorun oluştu. Lütfen internet bağlantınızı kontrol edip tekrar deneyin.');
    } finally {
      setSubmitting(false);
    }
  };

  if (questions.length === 0) {
    return (
      <div className="p-8 rounded-2xl bg-white border border-slate-200 text-center space-y-4">
        <p className="text-sm text-slate-600">Bu testte çözülebilir açık soru bulunamadı.</p>
        <button
          type="button"
          onClick={onExit}
          className="min-h-[42px] px-5 py-2 rounded-xl bg-[#0B1F3A] text-white text-sm font-semibold hover:bg-[#1D4ED8]"
        >
          Testlere Dön
        </button>
      </div>
    );
  }

  if (submittedResult) {
    if (!allowResultView) {
      return (
        <div className="p-8 sm:p-10 rounded-2xl bg-white border border-slate-200/90 text-center space-y-5 max-w-xl mx-auto">
          <div className="w-14 h-14 rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center mx-auto">
            <CheckCircle2 className="w-7 h-7" aria-hidden={true} />
          </div>
          <div className="space-y-2">
            <p className="text-xs font-semibold uppercase tracking-wider text-emerald-700">
              Test Gönderildi
            </p>
            <h2 className="font-display text-2xl font-bold text-[#0B1F3A]">{test.title}</h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              Testiniz başarıyla tamamlandı ve öğretmeninizle paylaşıldı. Öğretmeniniz sonuç görüntüleme iznini açtığında puanınız ve cevap incelemeniz görüntülenecektir.
            </p>
          </div>
          <p className="text-xs text-slate-500">
            Geçen süre: <strong className="font-mono">{formatClock(submittedResult.durationSeconds)}</strong>
          </p>
          <button
            type="button"
            onClick={onExit}
            className="inline-flex items-center justify-center gap-2 min-h-[44px] px-6 py-2.5 rounded-xl bg-[#0B1F3A] text-white text-sm font-semibold hover:bg-[#1D4ED8]"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden={true} />
            <span>Testlere Dön</span>
          </button>
        </div>
      );
    }

    return (
      <div className="space-y-6">
        <div className="p-6 sm:p-8 rounded-2xl bg-white border border-slate-200/90 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-100">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-emerald-700">
                Test Tamamlandı ve Kaydedildi
              </p>
              <h2 className="mt-1 font-display text-2xl font-bold text-[#0B1F3A]">{test.title}</h2>
              {test.shareCode && (
                <p className="mt-1 text-xs font-mono text-slate-500">Kod: {test.shareCode}</p>
              )}
            </div>
            <button
              type="button"
              onClick={onExit}
              className="inline-flex items-center justify-center gap-2 min-h-[42px] px-5 py-2 rounded-xl bg-[#0B1F3A] text-white text-sm font-semibold hover:bg-[#1D4ED8] shrink-0"
            >
              <ArrowLeft className="w-4 h-4" aria-hidden="true" />
              <span>Testlere Dön</span>
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="p-4 rounded-xl bg-blue-50 border border-blue-200 text-center">
              <p className="text-xs font-semibold text-[#1D4ED8]">Başarı Puanı</p>
              <p className="mt-1 font-display text-3xl font-bold text-[#0B1F3A]">
                %{submittedResult.scorePercent}
              </p>
            </div>
            <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-center">
              <p className="text-xs font-semibold text-emerald-800">Doğru</p>
              <p className="mt-1 font-display text-3xl font-bold text-emerald-700">
                {submittedResult.correctCount}
              </p>
            </div>
            <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-center">
              <p className="text-xs font-semibold text-red-800">Yanlış</p>
              <p className="mt-1 font-display text-3xl font-bold text-red-700">
                {submittedResult.wrongCount}
              </p>
            </div>
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-center">
              <p className="text-xs font-semibold text-slate-600">Boş</p>
              <p className="mt-1 font-display text-3xl font-bold text-slate-700">
                {submittedResult.blankCount}
              </p>
            </div>
          </div>

          <p className="text-xs text-slate-500">
            Süre: <strong className="font-mono">{formatClock(submittedResult.durationSeconds)}</strong> · Yanlış yaptığınız sorular otomatik olarak Yanlış Defteri&apos;ne eklendi.
          </p>
        </div>

        <div className="p-6 rounded-2xl bg-white border border-slate-200/90 space-y-5">
          <h3 className="font-display text-lg font-bold text-[#0B1F3A]">Soru İncelemesi</h3>
          <ol className="space-y-5">
            {questions.map((q, idx) => {
              const selected = submittedResult.answers[q.id];
              const isCorrect = selected === q.correctOption;
              const isBlank = !selected;
              return (
                <li key={q.id} className="pb-5 border-b border-slate-100 last:border-b-0 space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <p className="text-sm sm:text-[15px] text-[#0B1F3A]">
                      <span className="font-mono font-bold mr-2">{idx + 1}.</span>
                      {q.prompt}
                    </p>
                    <span
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded text-xs font-semibold shrink-0 ${
                        isBlank
                          ? 'bg-slate-100 text-slate-600'
                          : isCorrect
                            ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                            : 'bg-red-50 text-red-700 border border-red-200'
                      }`}
                    >
                      {isCorrect ? (
                        <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                      ) : !isBlank ? (
                        <XCircle className="w-3.5 h-3.5" aria-hidden="true" />
                      ) : null}
                      <span>{isBlank ? 'Boş' : isCorrect ? 'Doğru' : 'Yanlış'}</span>
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-3 text-xs pl-5">
                    <span>
                      Senin Cevabın: <strong className="font-mono">{selected ?? '—'}</strong>
                    </span>
                    <span className="text-emerald-800">
                      Doğru Cevap: <strong className="font-mono">{q.correctOption}</strong>
                    </span>
                    {onReportQuestion && (
                      <button
                        type="button"
                        onClick={() => onReportQuestion(q)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-slate-200 text-slate-600 font-semibold hover:border-red-300 hover:text-red-700 hover:bg-red-50 transition-colors ml-auto"
                      >
                        <Flag className="w-3 h-3" aria-hidden={true} />
                        <span>Yanlış Soru Bildir</span>
                      </button>
                    )}
                  </div>
                  {(q.explanation || q.solutionImageUrl) && (
                    <div className="ml-5 p-3 rounded-lg bg-[#F8FAFD] border border-slate-200 text-xs text-slate-700 leading-relaxed space-y-2">
                      {q.explanation && (
                        <p className="whitespace-pre-wrap">
                          <strong>Çözüm:</strong> {q.explanation}
                        </p>
                      )}
                      {q.solutionImageUrl && (
                        <div className="rounded-lg overflow-hidden bg-white border border-slate-200 flex items-center justify-center p-2">
                          <QuestionImage
                            src={q.solutionImageUrl}
                            alt="Çözüm şeması"
                            className="max-h-[260px] w-auto object-contain rounded"
                          />
                        </div>
                      )}
                    </div>
                  )}
                </li>
              );
            })}
          </ol>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Üst Bilgi ve Sayaç */}
      <div className="p-4 sm:p-5 rounded-2xl bg-white border border-slate-200/90 flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <button
              type="button"
              onClick={onExit}
              className="inline-flex items-center gap-1 font-semibold text-[#1D4ED8] hover:underline"
            >
              <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Testten Çık</span>
            </button>
            {test.shareCode && <span className="font-mono">· {test.shareCode}</span>}
          </div>
          <h2 className="mt-1 font-display text-lg font-bold text-[#0B1F3A] truncate">{test.title}</h2>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <span
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-mono text-sm font-bold border ${
              remainingSeconds <= 120
                ? 'bg-red-50 text-red-700 border-red-200'
                : 'bg-[#F8FAFD] text-[#0B1F3A] border-slate-200'
            }`}
          >
            <Clock className="w-4 h-4" aria-hidden="true" />
            <span>{formatClock(remainingSeconds)}</span>
          </span>
          <span className="font-mono text-xs font-semibold text-slate-600 tabular-nums">
            {answeredCount} / {questions.length} cevaplı
          </span>
        </div>
      </div>

      {/* Soru Numaratörü */}
      <div className="p-4 rounded-2xl bg-white border border-slate-200/90 flex flex-wrap gap-2">
        {questions.map((q, idx) => {
          const isCurrent = idx === currentIndex;
          const isAnswered = Boolean(selections[q.id]);
          return (
            <button
              key={q.id}
              type="button"
              onClick={() => setCurrentIndex(idx)}
              className={`w-9 h-9 rounded-lg font-mono text-xs font-bold border transition-colors ${
                isCurrent
                  ? 'bg-[#0B1F3A] text-white border-[#0B1F3A]'
                  : isAnswered
                    ? 'bg-[#1D4ED8] text-white border-[#1D4ED8]'
                    : 'bg-white text-slate-600 border-slate-300 hover:border-[#1D4ED8]'
              }`}
            >
              {idx + 1}
            </button>
          );
        })}
      </div>

      {/* Aktif Soru */}
      {question && (
        <div className="p-6 sm:p-8 rounded-2xl bg-white border border-slate-200/90 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
            <span className="font-semibold text-[#1D4ED8]">
              Soru {currentIndex + 1} / {questions.length} ·{' '}
              {subjectNameMap.get(question.subjectSlug) ?? question.subjectSlug}
            </span>
            <div className="flex items-center gap-3">
              {question.topicTitle && <span>{question.topicTitle}</span>}
              {onReportQuestion && (
                <button
                  type="button"
                  onClick={() => onReportQuestion(question)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-slate-200 text-slate-600 font-semibold hover:border-red-300 hover:text-red-700 hover:bg-red-50 transition-colors"
                >
                  <Flag className="w-3 h-3" aria-hidden={true} />
                  <span>Yanlış Soru Bildir</span>
                </button>
              )}
            </div>
          </div>

          <p className="text-base sm:text-[17px] text-[#0B1F3A] leading-relaxed whitespace-pre-line">
            {question.prompt}
          </p>

          {question.imageUrl && (
            <div className="rounded-xl overflow-hidden border border-slate-200 bg-slate-50 max-w-xl">
              <QuestionImage
                src={question.imageUrl}
                alt="Soru görseli"
                className="w-full h-auto max-h-[340px] object-contain"
              />
            </div>
          )}

          <div className="grid grid-cols-1 gap-2.5">
            {(['A', 'B', 'C', 'D'] as const).map((opt) => {
              const optionText =
                opt === 'A'
                  ? question.optionA
                  : opt === 'B'
                    ? question.optionB
                    : opt === 'C'
                      ? question.optionC
                      : question.optionD;
              const selected = selections[question.id] === opt;
              return (
                <button
                  key={opt}
                  type="button"
                  onClick={() => handleSelectOption(question.id, opt)}
                  className={`w-full p-4 rounded-xl border text-left flex items-start gap-3 transition-colors ${
                    selected
                      ? 'border-[#1D4ED8] bg-blue-50 text-[#0B1F3A]'
                      : 'border-slate-200 hover:border-[#1D4ED8] bg-white text-slate-800'
                  }`}
                >
                  <span
                    className={`w-7 h-7 rounded-lg flex items-center justify-center font-mono text-xs font-bold shrink-0 ${
                      selected ? 'bg-[#1D4ED8] text-white' : 'bg-slate-100 text-slate-700'
                    }`}
                  >
                    {opt}
                  </span>
                  <span className="text-sm sm:text-[15px] leading-relaxed">{optionText}</span>
                </button>
              );
            })}
          </div>

          {submitError && (
            <p
              role="alert"
              className="flex items-center gap-2 text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg px-3.5 py-2.5"
            >
              <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{submitError}</span>
            </p>
          )}

          {confirmFinish && (
            <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <p className="text-xs sm:text-sm text-amber-950">
                {blankCountPreview > 0
                  ? `${blankCountPreview} soruyu boş bıraktınız. Testi yine de bitirip sonucu kaydetmek istiyor musunuz?`
                  : 'Tüm soruları cevapladınız. Testi bitirip sonucu kaydetmek istiyor musunuz?'}
              </p>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => void handleFinishTest()}
                  className="inline-flex items-center gap-1.5 min-h-[38px] px-4 py-1.5 rounded-lg bg-emerald-700 text-white text-xs font-semibold hover:bg-emerald-800 disabled:opacity-60"
                >
                  {submitting && <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />}
                  <span>Evet, Kaydet</span>
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmFinish(false)}
                  className="px-3 py-1.5 text-xs font-medium text-slate-700 hover:underline"
                >
                  Vazgeç
                </button>
              </div>
            </div>
          )}

          <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              disabled={currentIndex === 0}
              onClick={() => setCurrentIndex((prev) => Math.max(0, prev - 1))}
              className="inline-flex items-center gap-1.5 min-h-[42px] px-4 py-2 rounded-xl border border-slate-300 text-sm font-semibold text-[#0B1F3A] hover:bg-slate-50 disabled:opacity-40"
            >
              <ArrowLeft className="w-4 h-4" aria-hidden="true" />
              <span>Önceki</span>
            </button>

            <div className="flex items-center gap-2">
              {currentIndex < questions.length - 1 && (
                <button
                  type="button"
                  onClick={() => setCurrentIndex((prev) => Math.min(questions.length - 1, prev + 1))}
                  className="inline-flex items-center gap-1.5 min-h-[42px] px-4 py-2 rounded-xl bg-[#1D4ED8] text-white text-sm font-semibold hover:bg-[#0B1F3A]"
                >
                  <span>Sonraki</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </button>
              )}
              <button
                type="button"
                disabled={submitting}
                onClick={() => setConfirmFinish(true)}
                className="inline-flex items-center gap-1.5 min-h-[42px] px-4 py-2 rounded-xl bg-emerald-700 text-white text-sm font-semibold hover:bg-emerald-800 disabled:opacity-60"
              >
                <Send className="w-4 h-4" aria-hidden="true" />
                <span>Testi Bitir</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
