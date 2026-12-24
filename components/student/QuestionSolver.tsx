'use client';

import { useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Coins,
  Flag,
  Loader2,
  RotateCcw,
  Shuffle,
  Sparkles,
  XCircle,
  ZoomIn,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import type {
  AnswerOptionKey,
  FirestoreCreditSettings,
  FirestoreQuestion,
  FirestoreStudentAnswer,
} from '@/lib/firebase/firestore-service';
import { recordStudentAnswer } from '@/lib/firebase/firestore-service';
import { consumeCreditOnServer } from '@/lib/credits/consume-client';
import { QuestionImage } from '@/components/ui/QuestionImage';
import { findSimilarQuestions } from '@/lib/questions/similarity';

interface QuestionSolverProps {
  uid: string;
  sessionTitle: string;
  questions: FirestoreQuestion[];
  allQuestions?: FirestoreQuestion[];
  initialIndex?: number;
  subjectNameMap: Map<string, string>;
  onAnswerSaved: (answer: FirestoreStudentAnswer) => void;
  onExit: () => void;
  onPickRandom?: () => void;
  onRetryWrong?: (wrongQuestions: FirestoreQuestion[]) => void;
  onReportQuestion?: (question: FirestoreQuestion) => void;
  onStartSimilar?: (title: string, similarQuestions: FirestoreQuestion[]) => void;
  firebaseUser?: User | null;
  creditSettings?: FirestoreCreditSettings;
  creditBalance?: number;
  onCreditConsumed?: (balance: number, totalUsed?: number, totalGranted?: number) => void;
  onInsufficientCredits?: (message: string) => void;
}

const DIFFICULTY_META: Record<string, { label: string; className: string }> = {
  easy: { label: 'KOLAY', className: 'text-emerald-800 bg-emerald-50 border border-emerald-200' },
  medium: { label: 'ORTA', className: 'text-[#1D4ED8] bg-blue-50 border border-blue-200' },
  hard: { label: 'ZOR', className: 'text-amber-800 bg-amber-50 border border-amber-200' },
};

const TYPE_LABELS: Record<string, string> = {
  topic_based: 'Konu Bazlı',
  next_gen: 'Yeni Nesil LGS',
};

export default function QuestionSolver({
  uid,
  sessionTitle,
  questions,
  allQuestions,
  initialIndex = 0,
  subjectNameMap,
  onAnswerSaved,
  onExit,
  onPickRandom,
  onRetryWrong,
  onReportQuestion,
  onStartSimilar,
  firebaseUser,
  creditSettings,
  creditBalance,
  onCreditConsumed,
  onInsufficientCredits,
}: QuestionSolverProps) {
  const [currentIndex, setCurrentIndex] = useState(
    Math.min(Math.max(0, initialIndex), Math.max(0, questions.length - 1))
  );
  const [selectedOption, setSelectedOption] = useState<AnswerOptionKey | null>(null);
  const [checked, setChecked] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [imageExpanded, setImageExpanded] = useState(false);
  const [finished, setFinished] = useState(false);
  const [sessionResults, setSessionResults] = useState<
    Record<string, { selected: AnswerOptionKey; isCorrect: boolean }>
  >({});

  const question = questions[currentIndex];

  if (!question || questions.length === 0) {
    return (
      <div className="p-8 rounded-2xl bg-white border border-slate-200 text-center space-y-4">
        <p className="text-sm text-slate-600">Çözülecek soru bulunamadı.</p>
        <button
          type="button"
          onClick={onExit}
          className="min-h-[42px] px-5 py-2 rounded-xl bg-[#0B1F3A] text-white text-sm font-semibold hover:bg-[#1D4ED8]"
        >
          Listeye Dön
        </button>
      </div>
    );
  }

  const isQuestionChargeActive = Boolean(
    creditSettings?.enabled &&
      creditSettings?.questionChargingEnabled &&
      creditSettings.questionCreditCost > 0
  );

  const handleCheckAnswer = async () => {
    if (!selectedOption || checked || saving) return;
    setSaveError(null);
    const isCorrect = selectedOption === question.correctOption;

    setSaving(true);
    try {
      if (firebaseUser && isQuestionChargeActive) {
        const creditRes = await consumeCreditOnServer(firebaseUser, 'question', question.id);
        if (!creditRes.ok) {
          setSaveError(creditRes.message);
          if (creditRes.code === 'INSUFFICIENT_CREDITS') {
            onInsufficientCredits?.(creditRes.message);
          }
          return;
        }
        if (creditRes.charged) {
          onCreditConsumed?.(creditRes.balance, creditRes.totalUsed, creditRes.totalGranted);
        }
      }

      try {
        const saved = await recordStudentAnswer(uid, question, selectedOption);
        onAnswerSaved(saved);
      } catch {
        setSaveError(
          'Cevabınız kontrol edildi ancak veritabanına kaydedilirken bir sorun oluştu. Bağlantınızı kontrol edin.'
        );
      }

      setChecked(true);
      setSessionResults((prev) => ({
        ...prev,
        [question.id]: { selected: selectedOption, isCorrect },
      }));
    } catch {
      setSaveError('İşlem sırasında bir bağlantı hatası oluştu. Lütfen tekrar deneyin.');
    } finally {
      setSaving(false);
    }
  };

  const handleNext = () => {
    if (currentIndex + 1 >= questions.length) {
      setFinished(true);
      return;
    }
    setCurrentIndex((prev) => prev + 1);
    setSelectedOption(null);
    setChecked(false);
    setSaveError(null);
    setImageExpanded(false);
  };

  if (finished) {
    const entries = Object.values(sessionResults);
    const correctCount = entries.filter((e) => e.isCorrect).length;
    const wrongQuestions = questions.filter(
      (q) => sessionResults[q.id] && !sessionResults[q.id].isCorrect
    );
    const totalAnswered = entries.length;
    const successRate = totalAnswered > 0 ? Math.round((correctCount / totalAnswered) * 100) : 0;

    return (
      <div className="max-w-2xl mx-auto p-6 sm:p-8 rounded-2xl bg-white border border-slate-200 space-y-6">
        <div className="text-center space-y-2">
          <div className="w-14 h-14 rounded-2xl bg-[#EFF4FF] text-[#1D4ED8] flex items-center justify-center mx-auto">
            <CheckCircle2 className="w-7 h-7" aria-hidden="true" />
          </div>
          <h2 className="font-display text-2xl font-bold text-[#0B1F3A]">Çözüm Oturumu Tamamlandı</h2>
          <p className="text-sm text-slate-600">{sessionTitle}</p>
        </div>

        <div className="grid grid-cols-3 gap-3">
          <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-center">
            <p className="text-xs font-semibold text-emerald-800">Doğru</p>
            <p className="mt-1 font-display text-2xl font-bold text-emerald-900">{correctCount}</p>
          </div>
          <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-center">
            <p className="text-xs font-semibold text-red-800">Yanlış</p>
            <p className="mt-1 font-display text-2xl font-bold text-red-900">{wrongQuestions.length}</p>
          </div>
          <div className="p-4 rounded-xl bg-[#F8FAFD] border border-slate-200 text-center">
            <p className="text-xs font-semibold text-slate-600">Başarı</p>
            <p className="mt-1 font-display text-2xl font-bold text-[#0B1F3A]">%{successRate}</p>
          </div>
        </div>

        {wrongQuestions.length > 0 && (
          <p className="text-xs sm:text-sm text-slate-600 bg-amber-50 border border-amber-200 rounded-xl px-4 py-3 leading-relaxed">
            Yanlış yaptığın <strong>{wrongQuestions.length}</strong> soru <strong>Yanlış Defteri</strong>ne kaydedildi. İstediğin zaman tekrar çözebilirsin.
          </p>
        )}

        <div className="flex flex-wrap items-center justify-center gap-3">
          {wrongQuestions.length > 0 && onRetryWrong && (
            <button
              type="button"
              onClick={() => onRetryWrong(wrongQuestions)}
              className="inline-flex items-center gap-2 min-h-[44px] px-5 py-2.5 rounded-xl bg-[#1D4ED8] text-white text-sm font-semibold hover:bg-[#0B1F3A]"
            >
              <RotateCcw className="w-4 h-4" aria-hidden="true" />
              <span>Yanlışları Tekrar Çöz</span>
            </button>
          )}
          {onPickRandom && (
            <button
              type="button"
              onClick={onPickRandom}
              className="inline-flex items-center gap-2 min-h-[44px] px-5 py-2.5 rounded-xl border border-slate-300 text-sm font-semibold text-[#0B1F3A] hover:bg-slate-50"
            >
              <Shuffle className="w-4 h-4" aria-hidden="true" />
              <span>Rastgele Soru Çöz</span>
            </button>
          )}
          <button
            type="button"
            onClick={onExit}
            className="inline-flex items-center gap-2 min-h-[44px] px-5 py-2.5 rounded-xl bg-[#0B1F3A] text-white text-sm font-semibold hover:bg-[#1D4ED8]"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>Soru Bankasına Dön</span>
          </button>
        </div>
      </div>
    );
  }

  const diffMeta = DIFFICULTY_META[question.difficulty] ?? {
    label: question.difficulty.toUpperCase(),
    className: 'text-slate-700 bg-slate-100 border border-slate-200',
  };
  const subjectName = subjectNameMap.get(question.subjectSlug) ?? question.subjectName ?? question.subjectSlug;
  const isCorrectAnswer = checked && selectedOption === question.correctOption;
  const progressPercent = Math.round(((currentIndex + (checked ? 1 : 0)) / questions.length) * 100);

  const options: Array<[AnswerOptionKey, string]> = [
    ['A', question.optionA],
    ['B', question.optionB],
    ['C', question.optionC],
    ['D', question.optionD],
  ];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onExit}
          className="inline-flex items-center gap-1.5 min-h-[40px] px-3 py-2 rounded-lg text-sm font-semibold text-slate-700 hover:bg-white border border-transparent hover:border-slate-200"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>Listeye Dön</span>
        </button>

        <div className="flex items-center gap-3">
          {onPickRandom && (
            <button
              type="button"
              onClick={onPickRandom}
              className="inline-flex items-center gap-1.5 min-h-[38px] px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-xs sm:text-sm font-semibold text-[#0B1F3A] hover:border-[#1D4ED8] hover:text-[#1D4ED8]"
            >
              <Shuffle className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Rastgele</span>
            </button>
          )}
          <span className="font-mono text-xs sm:text-sm font-semibold text-[#0B1F3A] bg-white border border-slate-200 px-3 py-1.5 rounded-lg">
            Soru {currentIndex + 1} / {questions.length}
          </span>
        </div>
      </div>

      <div className="h-1.5 w-full rounded-full bg-slate-200 overflow-hidden" aria-hidden="true">
        <div
          className="h-full bg-[#1D4ED8] transition-all duration-300"
          style={{ width: `${progressPercent}%` }}
        />
      </div>

      <article className="p-5 sm:p-8 rounded-2xl bg-white border border-slate-200/90 space-y-6">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className={`px-2.5 py-1 rounded font-bold tracking-wide text-[11px] ${diffMeta.className}`}>
            {diffMeta.label}
          </span>
          <span className="px-2.5 py-1 rounded bg-slate-100 text-slate-700 font-medium">
            {TYPE_LABELS[question.questionType] ?? question.questionType}
          </span>
          <span className="font-semibold text-[#0B1F3A]">{subjectName}</span>
          {question.unitTitle && <span className="text-slate-500">· {question.unitTitle}</span>}
          {question.topicTitle && <span className="text-slate-500">· {question.topicTitle}</span>}
        </div>

        {checked && (question.outcomeCode || question.outcomeText) && (
          <div className="p-3 rounded-xl bg-[#F8FAFD] border border-slate-200/80 text-xs leading-relaxed">
            <span className="font-semibold text-[#0B1F3A] mr-2">Kazanım:</span>
            {question.outcomeCode && (
              <span className="font-mono font-semibold text-[#1D4ED8] mr-2">{question.outcomeCode}</span>
            )}
            <span className="text-slate-600">{question.outcomeText || ''}</span>
          </div>
        )}

        {question.imageUrl && (
          <button
            type="button"
            onClick={() => setImageExpanded((prev) => !prev)}
            aria-label={imageExpanded ? 'Görseli küçült' : 'Görseli büyüt'}
            className="relative w-full rounded-xl border border-slate-200 bg-[#F8FAFD] p-3 flex items-center justify-center hover:border-[#1D4ED8]/60 transition-colors"
          >
            <QuestionImage
              src={question.imageUrl}
              alt="Soru görseli"
              className={`${imageExpanded ? 'max-h-[70vh]' : 'max-h-72 sm:max-h-80'} w-auto object-contain rounded-lg transition-all`}
            />
            <span className="absolute bottom-3 right-3 inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-[#0B1F3A]/85 text-white text-[11px] font-medium">
              <ZoomIn className="w-3 h-3" aria-hidden="true" />
              <span>{imageExpanded ? 'Küçült' : 'Büyüt'}</span>
            </span>
          </button>
        )}

        <div>
          <p className="text-[16px] sm:text-[17px] text-[#0B1F3A] leading-relaxed whitespace-pre-wrap font-medium">
            {question.prompt}
          </p>
        </div>

        <div role="radiogroup" aria-label="Cevap seçenekleri" className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {options.map(([key, text]) => {
            const isSelected = selectedOption === key;
            const isThisCorrect = checked && key === question.correctOption;
            const isThisWrongSelected = checked && isSelected && key !== question.correctOption;

            let optionClasses =
              'border-slate-200 bg-[#F8FAFD] text-[#0B1F3A] hover:border-[#1D4ED8] hover:bg-[#EFF4FF]/50';
            if (!checked && isSelected) {
              optionClasses = 'border-[#1D4ED8] bg-[#EFF4FF] text-[#0B1F3A] ring-2 ring-[#1D4ED8]/20';
            } else if (isThisCorrect) {
              optionClasses = 'border-emerald-500 bg-emerald-50 text-emerald-950';
            } else if (isThisWrongSelected) {
              optionClasses = 'border-red-500 bg-red-50 text-red-950';
            } else if (checked) {
              optionClasses = 'border-slate-200 bg-slate-50 text-slate-500 opacity-75';
            }

            return (
              <button
                key={key}
                type="button"
                role="radio"
                aria-checked={isSelected}
                disabled={checked || saving}
                onClick={() => setSelectedOption(key)}
                className={`min-h-[56px] p-4 rounded-xl border text-left flex items-start gap-3 transition-colors ${optionClasses}`}
              >
                <span
                  className={`w-7 h-7 rounded-lg font-mono text-sm font-bold flex items-center justify-center shrink-0 ${
                    isThisCorrect
                      ? 'bg-emerald-600 text-white'
                      : isThisWrongSelected
                        ? 'bg-red-600 text-white'
                        : !checked && isSelected
                          ? 'bg-[#1D4ED8] text-white'
                          : 'bg-white border border-slate-300 text-[#0B1F3A]'
                  }`}
                >
                  {key}
                </span>
                <span className="flex-1 text-sm sm:text-[15px] leading-relaxed whitespace-pre-wrap pt-0.5">
                  {text}
                </span>
                {isThisCorrect && (
                  <CheckCircle2 className="w-5 h-5 text-emerald-700 shrink-0 mt-1" aria-hidden="true" />
                )}
                {isThisWrongSelected && (
                  <XCircle className="w-5 h-5 text-red-600 shrink-0 mt-1" aria-hidden="true" />
                )}
              </button>
            );
          })}
        </div>

        {saveError && (
          <div role="alert" className="flex items-start gap-2.5 text-sm text-amber-900 bg-amber-50 border border-amber-200 rounded-xl px-4 py-3">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-amber-700" aria-hidden="true" />
            <span>{saveError}</span>
          </div>
        )}

        {checked && (
          <div
            role="status"
            className={`p-5 rounded-2xl border space-y-3 ${
              isCorrectAnswer
                ? 'bg-emerald-50 border-emerald-200'
                : 'bg-red-50 border-red-200'
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                {isCorrectAnswer ? (
                  <CheckCircle2 className="w-5 h-5 text-emerald-700 shrink-0" aria-hidden="true" />
                ) : (
                  <XCircle className="w-5 h-5 text-red-700 shrink-0" aria-hidden="true" />
                )}
                <p className={`text-sm sm:text-base font-bold ${isCorrectAnswer ? 'text-emerald-900' : 'text-red-900'}`}>
                  {isCorrectAnswer
                    ? 'Tebrikler, doğru cevap!'
                    : `Yanlış cevap. Doğru cevap: ${question.correctOption}`}
                </p>
              </div>
              {!isCorrectAnswer && (
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-semibold text-red-800">
                    Yanlış Defteri&apos;ne eklendi
                  </span>
                  {onStartSimilar && (() => {
                    const pool = allQuestions && allQuestions.length > 0 ? allQuestions : questions;
                    const similarMatches = findSimilarQuestions(question, pool, {
                      minScore: 0.34,
                      maxResults: 10,
                      includeSameOutcomeFallback: true,
                    });
                    if (similarMatches.length === 0) return null;
                    return (
                      <button
                        type="button"
                        onClick={() =>
                          onStartSimilar(
                            `Benzer Sorular · ${question.topicTitle || subjectName}`,
                            similarMatches.map((m) => m.question)
                          )
                        }
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-red-200 text-xs font-semibold text-[#1D4ED8] hover:bg-[#EFF4FF] transition-colors"
                      >
                        <Sparkles className="w-3.5 h-3.5" aria-hidden={true} />
                        <span>Benzer Soruları Çalış ({similarMatches.length})</span>
                      </button>
                    );
                  })()}
                </div>
              )}
            </div>

            <div className="p-4 rounded-xl bg-white/90 border border-slate-200/80 space-y-1.5">
              <p className="text-xs font-bold uppercase tracking-wide text-[#0B1F3A]">
                Ayrıntılı Çözüm
              </p>
              <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-wrap">
                {question.explanation || 'Bu soru için öğretmen tarafından ayrıntılı çözüm girilmemiş.'}
              </p>
              {question.solutionImageUrl && (
                <div className="pt-2">
                  <div className="rounded-lg overflow-hidden bg-white border border-slate-200 flex items-center justify-center p-2">
                    <QuestionImage
                      src={question.solutionImageUrl}
                      alt="Çözüm şeması"
                      className="max-h-[300px] w-auto object-contain rounded"
                    />
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        <div className="pt-2 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3">
            <p className="text-xs text-slate-500">
              {!checked
                ? selectedOption
                  ? `Seçiminiz: ${selectedOption} — kontrol etmek için butona tıklayın.`
                  : 'Devam etmek için bir seçenek işaretleyin.'
                : `Ekleyen: ${question.ownerName}`}
            </p>
            {onReportQuestion && (
              <button
                type="button"
                onClick={() => onReportQuestion(question)}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-600 hover:border-red-300 hover:text-red-700 hover:bg-red-50 transition-colors"
              >
                <Flag className="w-3.5 h-3.5" aria-hidden={true} />
                <span>Yanlış Soru Bildir</span>
              </button>
            )}
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 ml-auto">
            {!checked && isQuestionChargeActive && (
              <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-amber-800 bg-amber-50 border border-amber-200 px-2.5 py-1.5 rounded-lg whitespace-nowrap">
                <Coins className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>
                  {creditSettings?.questionCreditCost} kredi
                  {typeof creditBalance === 'number' ? ` · Kalan: ${creditBalance}` : ''}
                </span>
              </span>
            )}
            {!checked ? (
              <button
                type="button"
                disabled={!selectedOption || saving}
                onClick={() => void handleCheckAnswer()}
                className="inline-flex items-center justify-center gap-2 min-h-[46px] px-6 py-2.5 rounded-xl bg-[#0B1F3A] text-white text-sm font-semibold hover:bg-[#1D4ED8] disabled:opacity-50 transition-colors"
              >
                {saving && <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />}
                <span>Cevabı Kontrol Et</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={handleNext}
                className="inline-flex items-center gap-2 min-h-[46px] px-6 py-2.5 rounded-xl bg-[#1D4ED8] text-white text-sm font-semibold hover:bg-[#0B1F3A] transition-colors"
              >
                <span>{currentIndex + 1 >= questions.length ? 'Sonucu Gör' : 'Sonraki Soru'}</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
            )}
          </div>
        </div>
      </article>
    </div>
  );
}
