'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Loader2,
  Sparkles,
  XCircle,
} from 'lucide-react';
import {
  listDemoQuestions,
  listDemoTopics,
  type AnswerOptionKey,
  type FirestoreDemoQuestion,
  type FirestoreDemoTopic,
} from '@/lib/firebase/firestore-service';
import { NEXT_GEN_SUBTYPE_SHORT_LABELS } from '@/lib/data/next-gen';
import { QuestionImage } from '@/components/ui/QuestionImage';

const DIFF_LABELS: Record<string, { label: string; className: string }> = {
  easy: { label: 'Kolay', className: 'bg-emerald-50 text-emerald-800 border-emerald-200' },
  medium: { label: 'Orta', className: 'bg-blue-50 text-[#1D4ED8] border-blue-200' },
  hard: { label: 'Zor', className: 'bg-amber-50 text-amber-800 border-amber-200' },
};

export default function DemoSection() {
  const [tab, setTab] = useState<'questions' | 'topics'>('questions');
  const [questions, setQuestions] = useState<FirestoreDemoQuestion[]>([]);
  const [topics, setTopics] = useState<FirestoreDemoTopic[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selected, setSelected] = useState<AnswerOptionKey | null>(null);
  const [checked, setChecked] = useState(false);

  useEffect(() => {
    let active = true;
    Promise.all([listDemoQuestions(), listDemoTopics()])
      .then(([dQs, dTopics]) => {
        if (!active) return;
        setQuestions(dQs);
        setTopics(dTopics);
      })
      .catch(() => {
        if (!active) return;
        setQuestions([]);
        setTopics([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const safeIndex = questions.length > 0 ? Math.min(currentIndex, questions.length - 1) : 0;
  const activeQ = questions[safeIndex] ?? null;

  const moveTo = (idx: number) => {
    setCurrentIndex(idx);
    setSelected(null);
    setChecked(false);
  };

  return (
    <section
      id="demo"
      aria-labelledby="demo-heading"
      className="py-16 sm:py-20 bg-white border-y border-slate-200/80"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#1D4ED8]">
              <Sparkles className="w-4 h-4" aria-hidden="true" />
              <span>Ücretsiz Önizleme</span>
            </div>
            <h2 id="demo-heading" className="font-display text-2xl sm:text-3xl font-bold text-[#0B1F3A]">
              Sistemi Demo Olarak Deneyin
            </h2>
            <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
              Yöneticinin seçtiği sınırlı sayıda 7. sınıf soru ve konuları giriş yapmadan inceleyebilir, örnek soruyu çözüp ayrıntılı çözümü görebilirsiniz.
            </p>
          </div>

          <div role="tablist" aria-label="Demo sekmesi" className="inline-flex p-1 rounded-xl bg-slate-100 self-start">
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'questions'}
              onClick={() => setTab('questions')}
              className={`min-h-[40px] px-4 rounded-lg text-xs sm:text-sm font-semibold transition-colors ${
                tab === 'questions' ? 'bg-white text-[#0B1F3A] shadow-xs' : 'text-slate-600 hover:text-[#0B1F3A]'
              }`}
            >
              Demo Sorular ({questions.length})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'topics'}
              onClick={() => setTab('topics')}
              className={`min-h-[40px] px-4 rounded-lg text-xs sm:text-sm font-semibold transition-colors ${
                tab === 'topics' ? 'bg-white text-[#0B1F3A] shadow-xs' : 'text-slate-600 hover:text-[#0B1F3A]'
              }`}
            >
              Demo Konular ({topics.length})
            </button>
          </div>
        </div>

        {loading ? (
          <div className="rounded-2xl bg-[#F8FAFD] border border-slate-200 p-12 flex items-center justify-center gap-2 text-sm text-slate-500">
            <Loader2 className="w-5 h-5 animate-spin text-[#1D4ED8]" aria-hidden="true" />
            <span>Demo içerikler yükleniyor...</span>
          </div>
        ) : tab === 'questions' ? (
          !activeQ ? (
            <div className="rounded-2xl bg-[#F8FAFD] border border-slate-200 p-10 text-center space-y-3">
              <p className="font-display text-base font-bold text-[#0B1F3A]">
                Henüz yayında demo sorusu bulunmuyor
              </p>
              <p className="text-sm text-slate-600 max-w-lg mx-auto">
                Yönetici panelindeki <strong>Demo İçerik Yönetimi</strong> sekmesinden yayınlanan sorular bu alanda ziyaretçilere gösterilir.
              </p>
            </div>
          ) : (
            <article className="rounded-2xl bg-[#F8FAFD] border border-slate-200 p-6 sm:p-8 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-slate-200/80">
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="font-bold text-[#0B1F3A]">
                    {activeQ.subjectName || activeQ.subjectSlug}
                  </span>
                  {activeQ.topicTitle && (
                    <>
                      <span className="text-slate-300">·</span>
                      <span className="text-slate-600">{activeQ.topicTitle}</span>
                    </>
                  )}
                  {activeQ.questionType === 'next_gen' && activeQ.nextGenSubtype && (
                    <span className="px-2 py-0.5 rounded bg-indigo-50 border border-indigo-200 text-indigo-800 font-semibold">
                      {NEXT_GEN_SUBTYPE_SHORT_LABELS[activeQ.nextGenSubtype]}
                    </span>
                  )}
                  <span
                    className={`px-2 py-0.5 rounded border font-semibold ${
                      DIFF_LABELS[activeQ.difficulty]?.className ?? 'bg-slate-100 text-slate-700 border-slate-200'
                    }`}
                  >
                    {DIFF_LABELS[activeQ.difficulty]?.label ?? activeQ.difficulty}
                  </span>
                </div>
                <span className="font-mono text-xs text-slate-500">
                  Demo {safeIndex + 1} / {questions.length}
                </span>
              </div>

              {activeQ.imageUrl && (
                <div className="rounded-xl border border-slate-200 bg-white p-3 flex justify-center">
                  <QuestionImage
                    src={activeQ.imageUrl}
                    alt="Demo soru görseli"
                    className="max-h-72 w-auto object-contain rounded-lg"
                  />
                </div>
              )}

              <p className="text-[15px] text-[#0B1F3A] leading-relaxed whitespace-pre-wrap">{activeQ.prompt}</p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3" role="radiogroup" aria-label="Demo soru seçenekleri">
                {(
                  [
                    ['A', activeQ.optionA],
                    ['B', activeQ.optionB],
                    ['C', activeQ.optionC],
                    ['D', activeQ.optionD],
                  ] as const
                ).map(([key, text]) => {
                  const isSel = selected === key;
                  const isRight = key === activeQ.correctOption;
                  let style = 'bg-white border-slate-200 text-slate-800 hover:border-[#1D4ED8]';
                  if (!checked && isSel) {
                    style = 'bg-blue-50 border-[#1D4ED8] text-[#0B1F3A] ring-1 ring-[#1D4ED8]';
                  } else if (checked && isRight) {
                    style = 'bg-emerald-50 border-emerald-500 text-emerald-950 font-medium';
                  } else if (checked && isSel && !isRight) {
                    style = 'bg-red-50 border-red-400 text-red-900';
                  }

                  return (
                    <button
                      key={key}
                      type="button"
                      role="radio"
                      aria-checked={isSel}
                      disabled={checked}
                      onClick={() => setSelected(key)}
                      className={`text-left px-4 py-3 rounded-xl border text-sm transition-colors ${style} disabled:cursor-default`}
                    >
                      <span className="font-mono font-bold mr-2">{key})</span>
                      {text}
                    </button>
                  );
                })}
              </div>

              {!checked ? (
                <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                  <span className="text-xs text-slate-500">Doğru cevap siz kontrol etmeden gösterilmez.</span>
                  <button
                    type="button"
                    disabled={!selected}
                    onClick={() => setChecked(true)}
                    className="inline-flex items-center gap-2 min-h-[42px] px-5 py-2 rounded-xl bg-[#0B1F3A] text-white text-sm font-semibold hover:bg-[#1D4ED8] disabled:opacity-50"
                  >
                    <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                    <span>Cevabı Kontrol Et</span>
                  </button>
                </div>
              ) : (
                <div className="space-y-3 pt-2 border-t border-slate-200/80">
                  <div
                    role="status"
                    className={`p-3.5 rounded-xl border flex items-center gap-2 text-sm font-semibold ${
                      selected === activeQ.correctOption
                        ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                        : 'bg-red-50 border-red-200 text-red-900'
                    }`}
                  >
                    {selected === activeQ.correctOption ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" aria-hidden="true" />
                    ) : (
                      <XCircle className="w-4 h-4 text-red-600 shrink-0" aria-hidden="true" />
                    )}
                    <span>
                      {selected === activeQ.correctOption ? 'Doğru cevap!' : 'Yanlış cevap.'} Doğru şık: {activeQ.correctOption}
                    </span>
                  </div>
                  {activeQ.explanation && (
                    <div className="p-4 rounded-xl bg-white border border-slate-200 text-sm text-slate-700 leading-relaxed whitespace-pre-wrap">
                      <p className="text-xs font-bold text-[#0B1F3A] mb-1">Ayrıntılı Çözüm</p>
                      {activeQ.explanation}
                    </div>
                  )}
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-200/80">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={safeIndex === 0}
                    onClick={() => moveTo(Math.max(0, safeIndex - 1))}
                    className="inline-flex items-center gap-1 min-h-[38px] px-3.5 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-[#0B1F3A] disabled:opacity-40"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Önceki</span>
                  </button>
                  <button
                    type="button"
                    disabled={safeIndex >= questions.length - 1}
                    onClick={() => moveTo(Math.min(questions.length - 1, safeIndex + 1))}
                    className="inline-flex items-center gap-1 min-h-[38px] px-3.5 py-1.5 rounded-lg bg-[#0B1F3A] text-white text-xs font-semibold disabled:opacity-40"
                  >
                    <span>Sonraki</span>
                    <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </div>

                <Link
                  href="/ogrenci-girisi"
                  className="text-xs sm:text-sm font-semibold text-[#1D4ED8] hover:underline"
                >
                  Tüm sorular için öğrenci hesabı oluştur →
                </Link>
              </div>
            </article>
          )
        ) : topics.length === 0 ? (
          <div className="rounded-2xl bg-[#F8FAFD] border border-slate-200 p-10 text-center space-y-2">
            <p className="font-display text-base font-bold text-[#0B1F3A]">
              Henüz yayında demo konusu bulunmuyor
            </p>
            <p className="text-sm text-slate-600">
              Yönetici panelinden seçilen örnek konular burada listelenir.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {topics.map((topic) => (
              <div
                key={topic.id}
                className="rounded-2xl bg-[#F8FAFD] border border-slate-200 p-5 space-y-2"
              >
                <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[#1D4ED8]">
                  <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{topic.subjectName || topic.subjectSlug}</span>
                </div>
                <h3 className="font-display text-base font-bold text-[#0B1F3A]">{topic.title}</h3>
                {topic.unitTitle && <p className="text-xs text-slate-500">{topic.unitTitle}</p>}
                {topic.description && (
                  <p className="text-xs text-slate-600 leading-relaxed line-clamp-3">{topic.description}</p>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
