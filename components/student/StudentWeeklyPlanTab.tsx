'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  CalendarDays,
  CheckCircle2,
  Clock,
  Loader2,
  Play,
  Sparkles,
} from 'lucide-react';
import {
  getStudentWeeklyPlanProgress,
  saveStudentWeeklyPlanProgress,
  WEEK_DAYS,
  type FirestoreQuestion,
  type FirestoreStudentAnswer,
  type FirestoreWeeklyPlan,
  type WeeklyPlanItemStatus,
} from '@/lib/firebase/firestore-service';

interface StudentWeeklyPlanTabProps {
  uid: string;
  displayName: string;
  className?: string;
  plans: FirestoreWeeklyPlan[];
  allQuestions: FirestoreQuestion[];
  answersByQuestionId: Map<string, FirestoreStudentAnswer>;
  onStartQuestions: (title: string, questions: FirestoreQuestion[]) => void;
}

const STATUS_META: Record<
  WeeklyPlanItemStatus,
  { label: string; activeClass: string; idleClass: string }
> = {
  done: {
    label: 'Yapıldı',
    activeClass: 'bg-emerald-700 text-white border-emerald-700',
    idleClass: 'bg-white text-slate-600 border-slate-200 hover:border-emerald-400',
  },
  partial: {
    label: 'Eksik Kaldı',
    activeClass: 'bg-amber-600 text-white border-amber-600',
    idleClass: 'bg-white text-slate-600 border-slate-200 hover:border-amber-400',
  },
  not_done: {
    label: 'Yapılmadı',
    activeClass: 'bg-slate-700 text-white border-slate-700',
    idleClass: 'bg-white text-slate-600 border-slate-200 hover:border-slate-400',
  },
};

export default function StudentWeeklyPlanTab({
  uid,
  displayName,
  className,
  plans,
  allQuestions,
  answersByQuestionId,
  onStartQuestions,
}: StudentWeeklyPlanTabProps) {
  const [selectedPlanId, setSelectedPlanId] = useState<string>(plans[0]?.id ?? '');
  const [statuses, setStatuses] = useState<Record<string, WeeklyPlanItemStatus>>({});
  const [loading, setLoading] = useState(false);
  const [savingId, setSavingId] = useState<string | null>(null);

  const activePlan = useMemo(
    () => plans.find((p) => p.id === selectedPlanId) ?? plans[0] ?? null,
    [plans, selectedPlanId]
  );

  useEffect(() => {
    if (!activePlan) return;
    let active = true;
    getStudentWeeklyPlanProgress(activePlan.id, uid)
      .then((prog) => {
        if (!active) return;
        setStatuses(prog?.itemStatuses ?? {});
      })
      .catch(() => {
        if (active) setStatuses({});
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [activePlan, uid]);

  const handleSetStatus = async (itemId: string, nextStatus: WeeklyPlanItemStatus) => {
    if (!activePlan || savingId) return;
    const nextMap = { ...statuses, [itemId]: nextStatus };
    setStatuses(nextMap);
    setSavingId(itemId);
    try {
      await saveStudentWeeklyPlanProgress(
        activePlan.id,
        { uid, displayName, className },
        nextMap
      );
    } finally {
      setSavingId(null);
    }
  };

  const summary = useMemo(() => {
    if (!activePlan || activePlan.items.length === 0) {
      return { total: 0, done: 0, partial: 0, notDone: 0, completionPct: 0, successPct: 0, totalMin: 0 };
    }
    let done = 0;
    let partial = 0;
    let notDone = 0;
    let totalMin = 0;
    let answeredInPlan = 0;
    let correctInPlan = 0;

    for (const it of activePlan.items) {
      totalMin += it.durationMinutes || 0;
      const st = statuses[it.id] ?? 'not_done';
      if (st === 'done') done++;
      else if (st === 'partial') partial++;
      else notDone++;

      for (const qid of it.questionIds ?? []) {
        const ans = answersByQuestionId.get(qid);
        if (ans) {
          answeredInPlan++;
          if (ans.isCorrect) correctInPlan++;
        }
      }
    }

    const total = activePlan.items.length;
    const completionPct = Math.round(((done + partial * 0.5) / total) * 100);
    const successPct =
      answeredInPlan > 0 ? Math.round((correctInPlan / answeredInPlan) * 100) : completionPct;
    return { total, done, partial, notDone, completionPct, successPct, totalMin };
  }, [activePlan, statuses, answersByQuestionId]);

  if (plans.length === 0) {
    return (
      <div className="p-10 rounded-2xl bg-white border border-slate-200/90 text-center space-y-2">
        <div className="w-12 h-12 rounded-xl bg-[#EFF4FF] text-[#1D4ED8] flex items-center justify-center mx-auto">
          <CalendarDays className="w-6 h-6" aria-hidden={true} />
        </div>
        <h2 className="font-display text-lg font-bold text-[#0B1F3A]">
          Henüz Atanmış Haftalık Programınız Yok
        </h2>
        <p className="text-sm text-slate-600">
          Öğretmeniniz size bir haftalık çalışma planı gönderdiğinde burada görüntülenecektir.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Üst Başlık ve Plan Seçici */}
      <div className="p-6 rounded-2xl bg-white border border-slate-200/90 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-xl font-bold text-[#0B1F3A]">
            {activePlan?.title}
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            Hafta Başlangıcı: <span className="font-mono">{activePlan?.weekStart}</span> ·{' '}
            {activePlan?.ownerName}
          </p>
          {activePlan?.description && (
            <p className="text-xs text-slate-600 mt-1">{activePlan.description}</p>
          )}
        </div>
        {plans.length > 1 && (
          <select
            value={activePlan?.id ?? ''}
            onChange={(e) => {
              setSelectedPlanId(e.target.value);
              setLoading(true);
            }}
            aria-label="Haftalık plan seç"
            className="min-h-[40px] px-3 py-2 rounded-xl border border-slate-300 bg-white text-sm text-[#0B1F3A]"
          >
            {plans.map((p) => (
              <option key={p.id} value={p.id}>
                {p.title} ({p.weekStart})
              </option>
            ))}
          </select>
        )}
      </div>

      {/* Haftalık Başarı & Tamamlanma KPI */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="p-5 rounded-2xl bg-[#EFF4FF] border border-[#BFDBFE]">
          <p className="text-xs font-semibold text-[#1D4ED8]">Haftalık Tamamlanma</p>
          <p className="mt-1 font-display text-3xl font-bold text-[#0B1F3A] tabular-nums">
            %{summary.completionPct}
          </p>
          <div className="mt-2 h-1.5 w-full rounded-full bg-blue-100 overflow-hidden">
            <div
              className="h-full bg-[#1D4ED8] transition-all"
              style={{ width: `${summary.completionPct}%` }}
            />
          </div>
        </div>
        <div className="p-5 rounded-2xl bg-white border border-slate-200/90">
          <p className="text-xs font-semibold text-slate-500">Haftalık Başarı</p>
          <p className="mt-1 font-display text-3xl font-bold text-emerald-700 tabular-nums">
            %{summary.successPct}
          </p>
        </div>
        <div className="p-5 rounded-2xl bg-white border border-slate-200/90">
          <p className="text-xs font-semibold text-slate-500">Yapıldı / Eksik / Yapılmadı</p>
          <p className="mt-1 font-display text-xl font-bold text-[#0B1F3A] tabular-nums">
            <span className="text-emerald-700">{summary.done}</span> /{' '}
            <span className="text-amber-600">{summary.partial}</span> /{' '}
            <span className="text-slate-500">{summary.notDone}</span>
          </p>
        </div>
        <div className="p-5 rounded-2xl bg-white border border-slate-200/90">
          <p className="text-xs font-semibold text-slate-500">Toplam Plan Süresi</p>
          <p className="mt-1 font-display text-2xl font-bold text-[#0B1F3A] tabular-nums">
            {summary.totalMin} dk
          </p>
        </div>
      </div>

      {loading && (
        <div className="py-4 flex items-center justify-center gap-2 text-xs text-slate-500">
          <Loader2 className="w-4 h-4 animate-spin text-[#1D4ED8]" aria-hidden={true} />
          <span>İlerlemeniz yükleniyor...</span>
        </div>
      )}

      {/* Haftalık Takvim Tablosu */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-7 gap-3">
        {WEEK_DAYS.map((day) => {
          const dayItems = (activePlan?.items ?? []).filter((it) => it.day === day.key);
          const dayMinutes = dayItems.reduce((acc, it) => acc + (it.durationMinutes || 0), 0);
          return (
            <div
              key={day.key}
              className="rounded-2xl bg-white border border-slate-200/90 p-3 flex flex-col gap-2.5 min-h-[200px]"
            >
              <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                <h3 className="font-display text-sm font-bold text-[#0B1F3A]">{day.label}</h3>
                <span className="font-mono text-[10px] font-semibold text-slate-500">
                  {dayMinutes} dk
                </span>
              </div>

              {dayItems.length === 0 ? (
                <p className="text-[11px] text-slate-400 italic py-4 text-center">
                  Dinlenme / serbest gün
                </p>
              ) : (
                <div className="space-y-2.5">
                  {dayItems.map((it) => {
                    const currentStatus = statuses[it.id] ?? 'not_done';
                    const attachedQs = (it.questionIds ?? [])
                      .map((qid) => allQuestions.find((q) => q.id === qid))
                      .filter((q): q is FirestoreQuestion => Boolean(q));

                    return (
                      <div
                        key={it.id}
                        className={`p-3 rounded-xl border space-y-2 ${
                          currentStatus === 'done'
                            ? 'bg-emerald-50/60 border-emerald-200'
                            : currentStatus === 'partial'
                              ? 'bg-amber-50/60 border-amber-200'
                              : 'bg-[#F8FAFD] border-slate-200'
                        }`}
                      >
                        <div className="space-y-0.5">
                          <div className="flex items-center justify-between gap-1 text-[11px]">
                            <span className="font-bold text-[#1D4ED8] flex items-center gap-1">
                              {it.isAutoReview && <Sparkles className="w-3 h-3 shrink-0" aria-hidden={true} />}
                              {it.subjectName}
                            </span>
                            {currentStatus === 'done' && (
                              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700 shrink-0" aria-hidden={true} />
                            )}
                          </div>
                          <p className="text-xs font-bold text-[#0B1F3A] leading-snug">
                            {it.topicTitle}
                          </p>
                          {it.outcomeCode && (
                            <p className="font-mono text-[10px] text-slate-500">{it.outcomeCode}</p>
                          )}
                          <p className="inline-flex items-center gap-1 text-[10px] text-slate-500 font-mono">
                            <Clock className="w-3 h-3" aria-hidden={true} />
                            {it.recommendedTime ? `${it.recommendedTime} · ` : ''}{it.durationMinutes} dk
                          </p>
                          {it.note && (
                            <p className="text-[11px] text-slate-600 leading-snug">{it.note}</p>
                          )}
                        </div>

                        {attachedQs.length > 0 && (
                          <button
                            type="button"
                            onClick={() =>
                              onStartQuestions(`${it.subjectName} · ${it.topicTitle}`, attachedQs)
                            }
                            className="w-full inline-flex items-center justify-center gap-1 py-1.5 rounded-lg bg-[#0B1F3A] text-white text-[11px] font-semibold hover:bg-[#1D4ED8]"
                          >
                            <Play className="w-3 h-3" aria-hidden={true} />
                            <span>Soruları Çöz ({attachedQs.length})</span>
                          </button>
                        )}

                        <div className="grid grid-cols-3 gap-1">
                          {(['done', 'partial', 'not_done'] as WeeklyPlanItemStatus[]).map((st) => {
                            const meta = STATUS_META[st];
                            const active = currentStatus === st;
                            return (
                              <button
                                key={st}
                                type="button"
                                disabled={savingId === it.id}
                                onClick={() => void handleSetStatus(it.id, st)}
                                className={`py-1 px-1 rounded text-[10px] font-semibold border transition-colors ${
                                  active ? meta.activeClass : meta.idleClass
                                }`}
                              >
                                {meta.label === 'Eksik Kaldı' ? 'Eksik' : meta.label}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
