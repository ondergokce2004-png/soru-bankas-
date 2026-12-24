'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  Loader2,
  Lock,
  RotateCcw,
  Sparkles,
  XCircle,
} from 'lucide-react';
import { useFirebase } from '@/components/providers/FirebaseProvider';
import { QuestionImage } from '@/components/ui/QuestionImage';
import {
  listDemoQuestions,
  listPublicQuestions,
  recordStudentAnswer,
  type AnswerOptionKey,
  type FirestoreDemoQuestion,
  type FirestoreQuestion,
  type QuestionDifficultyKey,
} from '@/lib/firebase/firestore-service';
import {
  NEXT_GEN_SUBTYPES,
  NEXT_GEN_SUBTYPE_LABELS,
  NEXT_GEN_SUBTYPE_SHORT_LABELS,
  type NextGenSubtype,
} from '@/lib/data/next-gen';
import type { Subject, SubjectSlug } from '@/lib/types';

interface NextGenBankClientProps {
  subjects: Subject[];
  initialSubtype?: NextGenSubtype | 'all';
}

type UnifiedQuestion = {
  id: string;
  subjectSlug: SubjectSlug;
  subjectName?: string;
  unitId?: string;
  unitTitle?: string;
  topicId?: string;
  topicTitle?: string;
  outcomeCode?: string;
  nextGenSubtype?: NextGenSubtype;
  difficulty: QuestionDifficultyKey;
  prompt: string;
  optionA: string;
  optionB: string;
  optionC: string;
  optionD: string;
  correctOption: AnswerOptionKey;
  explanation: string;
  imageUrl?: string;
  raw?: FirestoreQuestion;
};

const DIFF_META: Record<QuestionDifficultyKey, { label: string; className: string }> = {
  easy: { label: 'Kolay', className: 'text-emerald-800 bg-emerald-50 border-emerald-200' },
  medium: { label: 'Orta', className: 'text-[#1D4ED8] bg-blue-50 border-blue-200' },
  hard: { label: 'Zor', className: 'text-amber-800 bg-amber-50 border-amber-200' },
};

export default function NextGenBankClient({ subjects, initialSubtype = 'all' }: NextGenBankClientProps) {
  const {
    user,
    authReady,
    isStudent,
    hasTeacherAccess,
    isStudentAccessActive,
    isStudentFullyRestricted,
    studentPermissions,
  } = useFirebase();

  const canUseLivePool = Boolean(
    hasTeacherAccess ||
      (isStudent && isStudentAccessActive && !isStudentFullyRestricted && studentPermissions.canUseNextGen)
  );

  const [items, setItems] = useState<UnifiedQuestion[]>([]);
  const [sourceMode, setSourceMode] = useState<'live' | 'demo'>('demo');
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [subjectFilter, setSubjectFilter] = useState<'all' | SubjectSlug>('all');
  const [subtypeFilter, setSubtypeFilter] = useState<'all' | NextGenSubtype>(initialSubtype);
  const [difficultyFilter, setDifficultyFilter] = useState<'all' | QuestionDifficultyKey>('all');

  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState<AnswerOptionKey | null>(null);
  const [checked, setChecked] = useState(false);
  const [savingAnswer, setSavingAnswer] = useState(false);

  useEffect(() => {
    if (!authReady) return;
    let active = true;

    const load = async () => {
      try {
        if (canUseLivePool) {
          const publicQs = await listPublicQuestions();
          if (!active) return;
          const nextGen = publicQs
            .filter((q) => q.questionType === 'next_gen')
            .map((q): UnifiedQuestion => ({
              id: q.id,
              subjectSlug: q.subjectSlug,
              subjectName: q.subjectName,
              unitId: q.unitId,
              unitTitle: q.unitTitle,
              topicId: q.topicId,
              topicTitle: q.topicTitle,
              outcomeCode: q.outcomeCode,
              nextGenSubtype: q.nextGenSubtype,
              difficulty: q.difficulty,
              prompt: q.prompt,
              optionA: q.optionA,
              optionB: q.optionB,
              optionC: q.optionC,
              optionD: q.optionD,
              correctOption: q.correctOption,
              explanation: q.explanation,
              imageUrl: q.imageUrl,
              raw: q,
            }));
          setItems(nextGen);
          setSourceMode('live');
          setLoadError(null);
        } else {
          const demoQs: FirestoreDemoQuestion[] = await listDemoQuestions();
          if (!active) return;
          const nextGen = demoQs
            .filter((q) => q.questionType === 'next_gen')
            .map((q): UnifiedQuestion => ({
              id: q.id,
              subjectSlug: q.subjectSlug,
              subjectName: q.subjectName,
              unitId: q.unitId,
              unitTitle: q.unitTitle,
              topicId: q.topicId,
              topicTitle: q.topicTitle,
              outcomeCode: q.outcomeCode,
              nextGenSubtype: q.nextGenSubtype,
              difficulty: q.difficulty,
              prompt: q.prompt,
              optionA: q.optionA,
              optionB: q.optionB,
              optionC: q.optionC,
              optionD: q.optionD,
              correctOption: q.correctOption,
              explanation: q.explanation,
              imageUrl: q.imageUrl,
            }));
          setItems(nextGen);
          setSourceMode('demo');
          setLoadError(null);
        }
      } catch {
        if (!active) return;
        setLoadError('Yeni nesil sorular yüklenirken bağlantı sorunu oluştu.');
      } finally {
        if (active) setLoading(false);
      }
    };

    void load();
    return () => {
      active = false;
    };
  }, [authReady, canUseLivePool]);

  const filtered = useMemo(() => {
    return items.filter((item) => {
      if (subjectFilter !== 'all' && item.subjectSlug !== subjectFilter) return false;
      if (subtypeFilter !== 'all' && item.nextGenSubtype !== subtypeFilter) return false;
      if (difficultyFilter !== 'all' && item.difficulty !== difficultyFilter) return false;
      return true;
    });
  }, [items, subjectFilter, subtypeFilter, difficultyFilter]);

  const safeIndex = filtered.length > 0 ? Math.min(currentIndex, filtered.length - 1) : 0;
  const activeQuestion = filtered[safeIndex] ?? null;

  const resetSolverState = (nextIndex: number) => {
    setCurrentIndex(nextIndex);
    setSelectedOption(null);
    setChecked(false);
  };

  const handleCheck = async () => {
    if (!activeQuestion || !selectedOption) return;
    setChecked(true);
    if (isStudent && user && activeQuestion.raw && sourceMode === 'live') {
      setSavingAnswer(true);
      try {
        await recordStudentAnswer(user.uid, activeQuestion.raw, selectedOption);
      } catch {
        // Non-fatal
      } finally {
        setSavingAnswer(false);
      }
    }
  };

  const getSubjectName = (slug: SubjectSlug, fallback?: string) =>
    fallback || subjects.find((s) => s.slug === slug)?.name || slug;

  return (
    <div className="space-y-6">
      {/* Kaynak bilgilendirme */}
      <div
        className={`rounded-2xl border p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
          sourceMode === 'live'
            ? 'bg-emerald-50/70 border-emerald-200 text-emerald-950'
            : 'bg-[#EFF4FF] border-blue-200 text-[#0B1F3A]'
        }`}
      >
        <div className="flex items-start gap-2.5 text-sm">
          {sourceMode === 'live' ? (
            <Sparkles className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" aria-hidden="true" />
          ) : (
            <Lock className="w-5 h-5 text-[#1D4ED8] shrink-0 mt-0.5" aria-hidden="true" />
          )}
          <div>
            <p className="font-bold">
              {sourceMode === 'live'
                ? 'Canlı Yeni Nesil Soru Havuzu Aktif'
                : 'Sınırlı Demo Önizlemesi'}
            </p>
            <p className="text-xs opacity-85 mt-0.5">
              {sourceMode === 'live'
                ? 'Öğretmenlerin eklediği tüm paylaşıma açık 7. sınıf beceri temelli sorulara erişiyorsunuz.'
                : 'Şu anda yöneticinin yayınladığı sınırlı demo soruları görüntüleniyor. Tüm soru havuzu için giriş yapın ve kullanım kodunuzu etkinleştirin.'}
            </p>
          </div>
        </div>
        {sourceMode === 'demo' && (
          <div className="flex items-center gap-2 shrink-0">
            <Link
              href="/ogrenci-girisi"
              className="inline-flex items-center justify-center min-h-[38px] px-4 py-1.5 rounded-lg bg-[#0B1F3A] text-white text-xs font-semibold hover:bg-[#1D4ED8] transition-colors"
            >
              Öğrenci Girişi
            </Link>
            <Link
              href="/ogretmen-girisi"
              className="inline-flex items-center justify-center min-h-[38px] px-4 py-1.5 rounded-lg border border-slate-300 bg-white text-[#0B1F3A] text-xs font-semibold hover:border-[#1D4ED8] transition-colors"
            >
              Öğretmen Girişi
            </Link>
          </div>
        )}
      </div>

      {/* Filtreler */}
      <div className="rounded-2xl bg-white border border-slate-200/90 p-5 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div className="relative">
            <label htmlFor="ng-subject" className="block text-xs font-semibold text-slate-500 mb-1">
              Ders
            </label>
            <select
              id="ng-subject"
              value={subjectFilter}
              onChange={(e) => {
                setSubjectFilter(e.target.value as 'all' | SubjectSlug);
                resetSolverState(0);
              }}
              className="w-full appearance-none min-h-[42px] pl-3 pr-8 py-2 rounded-lg border border-slate-300 bg-white text-sm text-[#0B1F3A] focus:outline-none focus:border-[#1D4ED8]"
            >
              <option value="all">Tüm Dersler (5 Ders)</option>
              {subjects.map((s) => (
                <option key={s.slug} value={s.slug}>
                  {s.name}
                </option>
              ))}
            </select>
            <ChevronDown className="w-4 h-4 text-slate-400 pointer-events-none absolute right-2.5 bottom-3" aria-hidden="true" />
          </div>

          <div className="relative">
            <label htmlFor="ng-subtype" className="block text-xs font-semibold text-slate-500 mb-1">
              Yeni Nesil Beceri Türü
            </label>
            <select
              id="ng-subtype"
              value={subtypeFilter}
              onChange={(e) => {
                setSubtypeFilter(e.target.value as 'all' | NextGenSubtype);
                resetSolverState(0);
              }}
              className="w-full appearance-none min-h-[42px] pl-3 pr-8 py-2 rounded-lg border border-slate-300 bg-white text-sm text-[#0B1F3A] focus:outline-none focus:border-[#1D4ED8]"
            >
              <option value="all">Tüm Beceri Türleri (9 Tür)</option>
              {NEXT_GEN_SUBTYPES.map((st) => (
                <option key={st.value} value={st.value}>
                  {st.label}
                </option>
              ))}
            </select>
            <ChevronDown className="w-4 h-4 text-slate-400 pointer-events-none absolute right-2.5 bottom-3" aria-hidden="true" />
          </div>

          <div className="relative">
            <label htmlFor="ng-diff" className="block text-xs font-semibold text-slate-500 mb-1">
              Zorluk Seviyesi
            </label>
            <select
              id="ng-diff"
              value={difficultyFilter}
              onChange={(e) => {
                setDifficultyFilter(e.target.value as 'all' | QuestionDifficultyKey);
                resetSolverState(0);
              }}
              className="w-full appearance-none min-h-[42px] pl-3 pr-8 py-2 rounded-lg border border-slate-300 bg-white text-sm text-[#0B1F3A] focus:outline-none focus:border-[#1D4ED8]"
            >
              <option value="all">Tüm Zorluklar</option>
              <option value="easy">Kolay</option>
              <option value="medium">Orta</option>
              <option value="hard">Zor</option>
            </select>
            <ChevronDown className="w-4 h-4 text-slate-400 pointer-events-none absolute right-2.5 bottom-3" aria-hidden="true" />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 pt-1">
          <span className="font-mono tabular-nums">
            {filtered.length} soru listeleniyor
          </span>
          {(subjectFilter !== 'all' || subtypeFilter !== 'all' || difficultyFilter !== 'all') && (
            <button
              type="button"
              onClick={() => {
                setSubjectFilter('all');
                setSubtypeFilter('all');
                setDifficultyFilter('all');
                resetSolverState(0);
              }}
              className="inline-flex items-center gap-1 font-semibold text-[#1D4ED8] hover:text-[#0B1F3A]"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Filtreleri Sıfırla</span>
            </button>
          )}
        </div>
      </div>

      {/* İçerik */}
      {loading ? (
        <div className="rounded-2xl bg-white border border-slate-200/90 p-12 flex items-center justify-center gap-2 text-sm text-slate-500">
          <Loader2 className="w-5 h-5 animate-spin text-[#1D4ED8]" aria-hidden="true" />
          <span>Yeni nesil sorular yükleniyor...</span>
        </div>
      ) : loadError ? (
        <div className="rounded-2xl bg-red-50 border border-red-200 p-6 flex items-center gap-2.5 text-sm text-red-700">
          <AlertCircle className="w-5 h-5 shrink-0" aria-hidden="true" />
          <span>{loadError}</span>
        </div>
      ) : !activeQuestion ? (
        <div className="rounded-2xl bg-white border border-slate-200/90 p-10 text-center space-y-2">
          <p className="font-display text-base font-bold text-[#0B1F3A]">
            Bu filtrelerde henüz yeni nesil soru bulunmuyor
          </p>
          <p className="text-sm text-slate-500">
            {sourceMode === 'live'
              ? 'Farklı bir ders, beceri türü veya zorluk seviyesi seçebilir ya da öğretmen panelinden yeni nesil soru ekleyebilirsiniz.'
              : 'Yönetici henüz bu kategori için demo sorusu yayınlamamış. Farklı filtreleri deneyebilirsiniz.'}
          </p>
        </div>
      ) : (
        <article className="rounded-2xl bg-white border border-slate-200/90 p-6 sm:p-8 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="font-bold text-[#0B1F3A]">
                {getSubjectName(activeQuestion.subjectSlug, activeQuestion.subjectName)}
              </span>
              {activeQuestion.topicTitle && (
                <>
                  <span className="text-slate-300">·</span>
                  <span className="text-slate-600">{activeQuestion.topicTitle}</span>
                </>
              )}
              {activeQuestion.nextGenSubtype && (
                <span className="px-2 py-0.5 rounded bg-indigo-50 border border-indigo-200 text-indigo-800 font-semibold">
                  {NEXT_GEN_SUBTYPE_SHORT_LABELS[activeQuestion.nextGenSubtype]}
                </span>
              )}
              <span
                className={`px-2 py-0.5 rounded border font-semibold ${DIFF_META[activeQuestion.difficulty].className}`}
              >
                {DIFF_META[activeQuestion.difficulty].label}
              </span>
              {activeQuestion.outcomeCode && (
                <span className="font-mono text-[11px] text-[#1D4ED8] font-semibold">
                  {activeQuestion.outcomeCode}
                </span>
              )}
            </div>
            <span className="font-mono text-xs font-semibold text-slate-500 tabular-nums">
              Soru {safeIndex + 1} / {filtered.length}
            </span>
          </div>

          {activeQuestion.nextGenSubtype && (
            <p className="text-xs text-indigo-700 font-medium">
              Beceri Türü: {NEXT_GEN_SUBTYPE_LABELS[activeQuestion.nextGenSubtype]}
            </p>
          )}

          {activeQuestion.imageUrl && (
            <div className="rounded-xl border border-slate-200 bg-[#F8FAFD] p-3 flex justify-center">
              <QuestionImage
                src={activeQuestion.imageUrl}
                alt="Soru görseli"
                className="max-h-80 w-auto object-contain rounded-lg"
              />
            </div>
          )}

          <p className="text-[15px] sm:text-base text-[#0B1F3A] leading-relaxed whitespace-pre-wrap">
            {activeQuestion.prompt}
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3" role="radiogroup" aria-label="Soru seçenekleri">
            {(
              [
                ['A', activeQuestion.optionA],
                ['B', activeQuestion.optionB],
                ['C', activeQuestion.optionC],
                ['D', activeQuestion.optionD],
              ] as const
            ).map(([key, text]) => {
              const isSelected = selectedOption === key;
              const isCorrectChoice = key === activeQuestion.correctOption;

              let style = 'bg-[#F8FAFD] border-slate-200 text-slate-800 hover:border-[#1D4ED8]';
              if (!checked && isSelected) {
                style = 'bg-blue-50 border-[#1D4ED8] text-[#0B1F3A] ring-1 ring-[#1D4ED8]';
              } else if (checked && isCorrectChoice) {
                style = 'bg-emerald-50 border-emerald-500 text-emerald-950 font-medium';
              } else if (checked && isSelected && !isCorrectChoice) {
                style = 'bg-red-50 border-red-400 text-red-900';
              }

              return (
                <button
                  key={key}
                  type="button"
                  role="radio"
                  aria-checked={isSelected}
                  disabled={checked}
                  onClick={() => setSelectedOption(key)}
                  className={`text-left px-4 py-3 rounded-xl border text-sm transition-colors ${style} disabled:cursor-default`}
                >
                  <span className="font-mono font-bold mr-2">{key})</span>
                  <span>{text}</span>
                </button>
              );
            })}
          </div>

          {!checked ? (
            <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
              <p className="text-xs text-slate-500">
                Cevabınızı işaretleyip kontrol edin. Doğru cevap önceden gösterilmez.
              </p>
              <button
                type="button"
                disabled={!selectedOption}
                onClick={() => void handleCheck()}
                className="inline-flex items-center gap-2 min-h-[44px] px-6 py-2.5 rounded-xl bg-[#0B1F3A] text-white text-sm font-semibold hover:bg-[#1D4ED8] disabled:opacity-50 transition-colors"
              >
                <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                <span>Cevabı Kontrol Et</span>
              </button>
            </div>
          ) : (
            <div className="space-y-4 pt-2 border-t border-slate-100">
              <div
                role="status"
                className={`p-4 rounded-xl border flex items-start gap-2.5 text-sm ${
                  selectedOption === activeQuestion.correctOption
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-950'
                    : 'bg-red-50 border-red-200 text-red-900'
                }`}
              >
                {selectedOption === activeQuestion.correctOption ? (
                  <CheckCircle2 className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" aria-hidden="true" />
                ) : (
                  <XCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" aria-hidden="true" />
                )}
                <div className="space-y-1">
                  <p className="font-bold">
                    {selectedOption === activeQuestion.correctOption ? 'Tebrikler, doğru cevap!' : 'Yanlış cevap.'}{' '}
                    Doğru şık: {activeQuestion.correctOption}
                  </p>
                  {savingAnswer && <p className="text-xs opacity-75">Cevabınız kaydediliyor...</p>}
                  {sourceMode === 'live' && isStudent && !savingAnswer && (
                    <p className="text-xs opacity-80">
                      {selectedOption === activeQuestion.correctOption
                        ? 'Sonucunuz öğrenci hesabınıza kaydedildi.'
                        : 'Soru Yanlış Defterinize eklendi; daha sonra tekrar çözebilirsiniz.'}
                    </p>
                  )}
                </div>
              </div>

              {activeQuestion.explanation && (
                <div className="p-4 rounded-xl bg-[#F8FAFD] border border-slate-200/80 text-sm text-slate-700 leading-relaxed whitespace-pre-wrap">
                  <p className="text-xs font-bold text-[#0B1F3A] mb-1">Ayrıntılı Çözüm</p>
                  {activeQuestion.explanation}
                </div>
              )}
            </div>
          )}

          <div className="flex items-center justify-between pt-3 border-t border-slate-100">
            <button
              type="button"
              disabled={safeIndex === 0}
              onClick={() => resetSolverState(Math.max(0, safeIndex - 1))}
              className="inline-flex items-center gap-1.5 min-h-[40px] px-4 py-2 rounded-lg border border-slate-300 text-xs sm:text-sm font-semibold text-[#0B1F3A] hover:border-[#1D4ED8] disabled:opacity-40"
            >
              <ArrowLeft className="w-4 h-4" aria-hidden="true" />
              <span>Önceki Soru</span>
            </button>

            <button
              type="button"
              disabled={safeIndex >= filtered.length - 1}
              onClick={() => resetSolverState(Math.min(filtered.length - 1, safeIndex + 1))}
              className="inline-flex items-center gap-1.5 min-h-[40px] px-4 py-2 rounded-lg bg-[#0B1F3A] text-white text-xs sm:text-sm font-semibold hover:bg-[#1D4ED8] disabled:opacity-40"
            >
              <span>Sonraki Soru</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </article>
      )}
    </div>
  );
}
