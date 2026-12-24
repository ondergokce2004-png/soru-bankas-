'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  BarChart3,
  CalendarDays,
  Check,
  CheckCircle2,
  Clock,
  GripVertical,
  Loader2,
  Pencil,
  Plus,
  Send,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import {
  createWeeklyPlan,
  deleteWeeklyPlan,
  listAllTestResultsForAdmin,
  listStudentAnswers,
  listStudentDirectoryForStaff,
  listStudyGroups,
  listTeacherWeeklyPlans,
  listWeeklyPlanProgressForTeacher,
  updateWeeklyPlan,
  WEEK_DAYS,
  type FirestoreQuestion,
  type FirestoreStudentDirectoryEntry,
  type FirestoreStudyGroup,
  type FirestoreTestSheet,
  type FirestoreWeeklyPlan,
  type FirestoreWeeklyPlanProgress,
  type WeekDayKey,
  type WeeklyPlanItem,
  type WeeklyPlanTargetType,
} from '@/lib/firebase/firestore-service';
import { listMyTestResults } from '@/lib/firebase/firestore-service';
import {
  generateAutoReviewPlan,
  type AutoReviewRecommendation,
} from '@/lib/study-plan/auto-review';
import { DEFAULT_CLASS_OPTIONS } from '@/lib/data/next-gen';
import { LIMITS } from '@/lib/firebase/schema-constants';
import type { Subject } from '@/lib/types';

interface WeeklyPlanTabProps {
  firebaseUser: User | null;
  isFirebaseAdmin: boolean;
  subjects: Subject[];
  allQuestions: FirestoreQuestion[];
  tests: FirestoreTestSheet[];
}

function getThisMondayIso(): string {
  const now = new Date();
  const day = now.getDay(); // 0=Sun, 1=Mon
  const diff = day === 0 ? -6 : 1 - day;
  const mon = new Date(now);
  mon.setDate(now.getDate() + diff);
  const offset = mon.getTimezoneOffset() * 60000;
  return new Date(mon.getTime() - offset).toISOString().slice(0, 10);
}

const TARGET_LABELS: Record<WeeklyPlanTargetType, string> = {
  student: 'Tek Öğrenci',
  class: 'Sınıf',
  group: 'Çalışma Grubu',
  multi: 'Çoklu Sınıf / Grup',
};

export default function WeeklyPlanTab({
  firebaseUser,
  isFirebaseAdmin,
  subjects,
  allQuestions,
}: WeeklyPlanTabProps) {
  const [plans, setPlans] = useState<FirestoreWeeklyPlan[]>([]);
  const [students, setStudents] = useState<FirestoreStudentDirectoryEntry[]>([]);
  const [groups, setGroups] = useState<FirestoreStudyGroup[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  // Plan editor state
  const [editingPlanId, setEditingPlanId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [weekStart, setWeekStart] = useState(getThisMondayIso);
  const [dailyDurationMinutes, setDailyDurationMinutes] = useState(90);
  const [targetType, setTargetType] = useState<WeeklyPlanTargetType>('student');
  const [selectedClasses, setSelectedClasses] = useState<string[]>([]);
  const [selectedGroupIds, setSelectedGroupIds] = useState<string[]>([]);
  const [selectedStudentUids, setSelectedStudentUids] = useState<string[]>([]);
  const [items, setItems] = useState<WeeklyPlanItem[]>([]);

  // Quick manual item creator
  const [draftDay, setDraftDay] = useState<WeekDayKey>('mon');
  const [draftSubjectSlug, setDraftSubjectSlug] = useState(subjects[0]?.slug ?? 'matematik');
  const [draftTopicTitle, setDraftTopicTitle] = useState('');
  const [draftOutcomeCode, setDraftOutcomeCode] = useState('');
  const [draftDuration, setDraftDuration] = useState(30);
  const [draftTime, setDraftTime] = useState('17:00');
  const [draftNote, setDraftNote] = useState('');
  const [draftQuestionIds, setDraftQuestionIds] = useState<string[]>([]);

  // Drag state
  const [draggingItemId, setDraggingItemId] = useState<string | null>(null);
  const [overDay, setOverDay] = useState<WeekDayKey | null>(null);

  // Auto-review analyzer state
  const [analyzeStudentUid, setAnalyzeStudentUid] = useState('');
  const [analyzing, setAnalyzing] = useState(false);
  const [recommendation, setRecommendation] = useState<AutoReviewRecommendation | null>(null);
  const [draftReviewItems, setDraftReviewItems] = useState<WeeklyPlanItem[]>([]);

  // Progress viewer
  const [progressPlan, setProgressPlan] = useState<FirestoreWeeklyPlan | null>(null);
  const [progressList, setProgressList] = useState<FirestoreWeeklyPlanProgress[]>([]);
  const [progressLoading, setProgressLoading] = useState(false);

  const uid = firebaseUser?.uid ?? null;

  const subjectNameMap = useMemo(() => {
    const map = new Map<string, string>();
    subjects.forEach((s) => map.set(s.slug, s.name));
    return map;
  }, [subjects]);

  const classOptions = useMemo(() => {
    const set = new Set<string>(DEFAULT_CLASS_OPTIONS);
    students.forEach((s) => {
      if (s.className) set.add(s.className);
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b, 'tr'));
  }, [students]);

  const selectedSubjectObj = useMemo(
    () => subjects.find((s) => s.slug === draftSubjectSlug) ?? subjects[0],
    [subjects, draftSubjectSlug]
  );

  const subjectTopics = useMemo(
    () => selectedSubjectObj?.topics ?? [],
    [selectedSubjectObj]
  );

  const subjectQuestions = useMemo(
    () => allQuestions.filter((q) => q.subjectSlug === draftSubjectSlug).slice(0, 40),
    [allQuestions, draftSubjectSlug]
  );

  const loadData = useCallback(async () => {
    if (!uid) return;
    setError(null);
    try {
      const [planList, studentList, groupList] = await Promise.all([
        listTeacherWeeklyPlans(uid, isFirebaseAdmin),
        listStudentDirectoryForStaff(isFirebaseAdmin),
        listStudyGroups(),
      ]);
      setPlans(planList);
      setStudents(studentList);
      setGroups(groupList);
    } catch {
      setError('Haftalık plan verileri yüklenemedi.');
    } finally {
      setLoading(false);
    }
  }, [uid, isFirebaseAdmin]);

  useEffect(() => {
    if (!uid) return;
    let active = true;
    Promise.all([
      listTeacherWeeklyPlans(uid, isFirebaseAdmin),
      listStudentDirectoryForStaff(isFirebaseAdmin),
      listStudyGroups(),
    ])
      .then(([planList, studentList, groupList]) => {
        if (!active) return;
        setPlans(planList);
        setStudents(studentList);
        setGroups(groupList);
      })
      .catch(() => {
        if (active) setError('Haftalık plan verileri yüklenemedi.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [uid, isFirebaseAdmin]);

  const resolvedRecipients = useMemo(() => {
    const uidSet = new Set<string>();
    if (targetType === 'student') {
      selectedStudentUids.forEach((id) => uidSet.add(id));
    }
    if (targetType === 'class' || targetType === 'multi') {
      students.forEach((s) => {
        if (s.className && selectedClasses.includes(s.className)) uidSet.add(s.uid);
      });
    }
    if (targetType === 'group' || targetType === 'multi') {
      groups.forEach((g) => {
        if (selectedGroupIds.includes(g.id)) {
          (g.memberUids ?? []).forEach((id) => uidSet.add(id));
        }
      });
    }
    return Array.from(uidSet);
  }, [targetType, selectedClasses, selectedGroupIds, selectedStudentUids, students, groups]);

  const dailyTotals = useMemo(() => {
    const map: Record<WeekDayKey, number> = {
      mon: 0,
      tue: 0,
      wed: 0,
      thu: 0,
      fri: 0,
      sat: 0,
      sun: 0,
    };
    for (const item of items) {
      map[item.day] = (map[item.day] ?? 0) + (item.durationMinutes || 0);
    }
    return map;
  }, [items]);

  const handleAddManualItem = () => {
    if (!draftTopicTitle.trim()) {
      setError('Çalışma konusu girin veya listeden seçin.');
      return;
    }
    setError(null);
    const sName = subjectNameMap.get(draftSubjectSlug) ?? draftSubjectSlug;
    const newItem: WeeklyPlanItem = {
      id: `item-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
      day: draftDay,
      subjectSlug: draftSubjectSlug,
      subjectName: sName,
      topicTitle: draftTopicTitle.trim(),
      outcomeCode: draftOutcomeCode.trim() || undefined,
      questionIds: [...draftQuestionIds],
      durationMinutes: Math.max(5, Math.min(240, Math.round(draftDuration || 30))),
      recommendedTime: draftTime || undefined,
      note: draftNote.trim() || undefined,
    };
    setItems((prev) => [...prev, newItem]);
    setDraftTopicTitle('');
    setDraftOutcomeCode('');
    setDraftNote('');
    setDraftQuestionIds([]);
  };

  const handleMoveItemToDay = (itemId: string, day: WeekDayKey) => {
    setItems((prev) => prev.map((it) => (it.id === itemId ? { ...it, day } : it)));
  };

  const handleRemoveItem = (itemId: string) => {
    setItems((prev) => prev.filter((it) => it.id !== itemId));
  };

  const handleAnalyzeStudent = async () => {
    const targetStuUid = analyzeStudentUid || (targetType === 'student' ? selectedStudentUids[0] : '');
    if (!targetStuUid) {
      setError('Otomatik tekrar analizi için önce bir öğrenci seçin.');
      return;
    }
    setError(null);
    setAnalyzing(true);
    try {
      const [stuAnswers, stuResults] = await Promise.all([
        listStudentAnswers(targetStuUid).catch(() => []),
        listMyTestResults(targetStuUid).catch(() =>
          isFirebaseAdmin ? listAllTestResultsForAdmin().then((all) => all.filter((r) => r.studentUid === targetStuUid)).catch(() => []) : Promise.resolve([])
        ),
      ]);
      const rec = generateAutoReviewPlan({
        answers: stuAnswers,
        testResults: stuResults,
        allQuestions,
        subjectNameMap,
        existingItems: items,
        dailyDurationMinutes,
      });
      setRecommendation(rec);
      setDraftReviewItems(rec.suggestedItems);
      if (rec.suggestedItems.length === 0) {
        setNotice('Bu öğrenci için yeni tekrar gerektiren yanlış soru tespit edilmedi.');
      }
    } catch {
      setError('Öğrenci verileri analiz edilirken bir hata oluştu.');
    } finally {
      setAnalyzing(false);
    }
  };

  const approveReviewItem = (item: WeeklyPlanItem) => {
    setItems((prev) => [...prev, { ...item, approved: true }]);
    setDraftReviewItems((prev) => prev.filter((i) => i.id !== item.id));
  };

  const approveAllReviewItems = () => {
    if (draftReviewItems.length === 0) return;
    setItems((prev) => [...prev, ...draftReviewItems.map((i) => ({ ...i, approved: true }))]);
    setDraftReviewItems([]);
    setNotice('Önerilen tüm tekrar çalışmaları haftalık programa eklendi.');
  };

  const resetForm = () => {
    setEditingPlanId(null);
    setTitle('');
    setDescription('');
    setWeekStart(getThisMondayIso());
    setDailyDurationMinutes(90);
    setTargetType('student');
    setSelectedClasses([]);
    setSelectedGroupIds([]);
    setSelectedStudentUids([]);
    setItems([]);
    setRecommendation(null);
    setDraftReviewItems([]);
  };

  const handleEditPlan = (plan: FirestoreWeeklyPlan) => {
    setEditingPlanId(plan.id);
    setTitle(plan.title);
    setDescription(plan.description ?? '');
    setWeekStart(plan.weekStart);
    setDailyDurationMinutes(plan.dailyDurationMinutes);
    setTargetType(plan.targetType);
    setSelectedClasses(plan.targetClassNames ?? []);
    setSelectedGroupIds(plan.targetGroupIds ?? []);
    setSelectedStudentUids(plan.targetStudentUids ?? []);
    setItems(plan.items ?? []);
    setRecommendation(null);
    setDraftReviewItems([]);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSavePlan = async (status: 'draft' | 'published') => {
    if (!firebaseUser || busy) return;
    setError(null);
    setNotice(null);

    if (title.trim().length < LIMITS.WEEKLY_PLAN_TITLE_MIN) {
      setError('Lütfen plan başlığını girin (en az 2 karakter).');
      return;
    }
    if (status === 'published' && resolvedRecipients.length === 0) {
      setError('Planı göndermek için en az bir öğrenci, sınıf veya grup seçmelisiniz.');
      return;
    }
    if (items.length === 0) {
      setError('Programa en az bir çalışma maddesi ekleyin.');
      return;
    }

    const activeGroupNames = groups
      .filter((g) => selectedGroupIds.includes(g.id))
      .map((g) => g.name);

    const payload = {
      title: title.trim(),
      description: description.trim(),
      weekStart,
      targetType,
      targetClassNames: targetType === 'class' || targetType === 'multi' ? selectedClasses : [],
      targetGroupIds: targetType === 'group' || targetType === 'multi' ? selectedGroupIds : [],
      targetGroupNames: targetType === 'group' || targetType === 'multi' ? activeGroupNames : [],
      targetStudentUids: resolvedRecipients,
      dailyDurationMinutes,
      items,
      status,
    };

    setBusy(true);
    try {
      if (editingPlanId) {
        await updateWeeklyPlan(editingPlanId, payload);
        setNotice(
          status === 'published'
            ? `"${title.trim()}" planı güncellendi ve ${resolvedRecipients.length} öğrenciye yeniden gönderildi.`
            : `"${title.trim()}" taslağı güncellendi.`
        );
      } else {
        await createWeeklyPlan(firebaseUser, payload);
        setNotice(
          status === 'published'
            ? `"${title.trim()}" planı ${resolvedRecipients.length} öğrenciye gönderildi.`
            : `"${title.trim()}" taslak olarak kaydedildi.`
        );
      }
      resetForm();
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Plan kaydedilemedi.');
    } finally {
      setBusy(false);
    }
  };

  const handleOpenProgress = async (plan: FirestoreWeeklyPlan) => {
    setProgressPlan(plan);
    setProgressLoading(true);
    try {
      const list = await listWeeklyPlanProgressForTeacher(plan.id);
      setProgressList(list);
    } catch {
      setProgressList([]);
    } finally {
      setProgressLoading(false);
    }
  };

  const handleDeletePlan = async (planId: string) => {
    setBusy(true);
    try {
      await deleteWeeklyPlan(planId);
      if (editingPlanId === planId) resetForm();
      if (progressPlan?.id === planId) setProgressPlan(null);
      await loadData();
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="p-6 rounded-2xl bg-white border border-slate-200/90 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <span className="w-10 h-10 rounded-xl bg-[#EFF4FF] text-[#1D4ED8] flex items-center justify-center shrink-0">
            <CalendarDays className="w-5 h-5" aria-hidden={true} />
          </span>
          <div>
            <h2 className="font-display text-lg font-bold text-[#0B1F3A]">
              Haftalık Çalışma Planı ve Otomatik Tekrar
            </h2>
            <p className="text-sm text-slate-500">
              Konu ve soruları sürükle-bırak ile günlere yerleştirin, öğrencinin yanlışlarını analiz edip otomatik tekrar önerileri ekleyin.
            </p>
          </div>
        </div>
        <span className="font-mono text-xs font-semibold text-slate-500">
          {plans.length} Plan
        </span>
      </div>

      {error && (
        <div role="alert" className="p-4 rounded-xl bg-red-50 border border-red-200 text-sm text-red-700 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" aria-hidden={true} />
          <span>{error}</span>
        </div>
      )}
      {notice && (
        <div role="status" className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-sm text-emerald-900 flex items-center justify-between gap-2">
          <span className="flex items-center gap-2 font-medium">
            <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" aria-hidden={true} />
            {notice}
          </span>
          <button type="button" onClick={() => setNotice(null)} aria-label="Kapat">
            <X className="w-4 h-4" aria-hidden={true} />
          </button>
        </div>
      )}

      {/* Plan Oluşturma / Düzenleme */}
      <div className="p-6 rounded-2xl bg-white border border-slate-200/90 space-y-5">
        <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100">
          <h3 className="font-display text-base font-bold text-[#0B1F3A]">
            {editingPlanId ? 'Haftalık Planı Düzenle' : 'Yeni Haftalık Çalışma Planı'}
          </h3>
          {editingPlanId && (
            <button
              type="button"
              onClick={resetForm}
              className="text-xs font-semibold text-slate-600 hover:text-[#0B1F3A]"
            >
              Yeni Plan Modu
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="md:col-span-2">
            <label htmlFor="wp-title" className="block text-xs font-semibold text-slate-600 mb-1">
              Plan Başlığı *
            </label>
            <input
              id="wp-title"
              type="text"
              maxLength={LIMITS.WEEKLY_PLAN_TITLE_MAX}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Örn: 7. Sınıf Haftalık LGS Tekrar Planı"
              className="w-full min-h-[42px] px-3.5 py-2 rounded-xl border border-slate-300 text-sm text-[#0B1F3A]"
            />
          </div>
          <div>
            <label htmlFor="wp-week" className="block text-xs font-semibold text-slate-600 mb-1">
              Hafta Başlangıcı (Pazartesi)
            </label>
            <input
              id="wp-week"
              type="date"
              value={weekStart}
              onChange={(e) => setWeekStart(e.target.value)}
              className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-slate-300 text-sm text-[#0B1F3A]"
            />
          </div>
          <div>
            <label htmlFor="wp-daily-cap" className="block text-xs font-semibold text-slate-600 mb-1">
              Günlük Hedef Süre (dk)
            </label>
            <input
              id="wp-daily-cap"
              type="number"
              min={LIMITS.WEEKLY_PLAN_MIN_DAILY_MIN}
              max={LIMITS.WEEKLY_PLAN_MAX_DAILY_MIN}
              value={dailyDurationMinutes}
              onChange={(e) => setDailyDurationMinutes(Math.max(15, Number(e.target.value) || 60))}
              className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-slate-300 font-mono text-sm text-[#0B1F3A]"
            />
          </div>
        </div>

        <input
          type="text"
          maxLength={LIMITS.WEEKLY_PLAN_DESC_MAX}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Plan açıklaması veya öğrencilere öneri notu (isteğe bağlı)"
          className="w-full min-h-[40px] px-3.5 py-2 rounded-xl border border-slate-300 text-xs sm:text-sm text-[#0B1F3A]"
        />

        {/* Hedef Seçimi */}
        <div className="p-4 rounded-xl bg-[#F8FAFD] border border-slate-200 space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold text-[#0B1F3A] mr-2">Kimlere Gönderilecek:</span>
            {(Object.keys(TARGET_LABELS) as WeeklyPlanTargetType[]).map((k) => (
              <button
                key={k}
                type="button"
                onClick={() => {
                  setTargetType(k);
                  setSelectedClasses([]);
                  setSelectedGroupIds([]);
                  setSelectedStudentUids([]);
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold border ${
                  targetType === k
                    ? 'bg-[#0B1F3A] text-white border-[#0B1F3A]'
                    : 'bg-white text-slate-700 border-slate-300'
                }`}
              >
                {TARGET_LABELS[k]}
              </button>
            ))}
          </div>

          {targetType === 'student' && (
            <select
              value={selectedStudentUids[0] ?? ''}
              onChange={(e) => {
                const v = e.target.value;
                setSelectedStudentUids(v ? [v] : []);
                if (v) setAnalyzeStudentUid(v);
              }}
              className="w-full max-w-md min-h-[40px] px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm text-[#0B1F3A]"
            >
              <option value="">Öğrenci seçin...</option>
              {students.map((s) => (
                <option key={s.uid} value={s.uid}>
                  {s.displayName} {s.className ? `(${s.className})` : ''}
                </option>
              ))}
            </select>
          )}

          {(targetType === 'class' || targetType === 'multi') && (
            <div className="flex flex-wrap gap-2">
              {classOptions.map((cls) => {
                const active = selectedClasses.includes(cls);
                return (
                  <button
                    key={cls}
                    type="button"
                    onClick={() =>
                      setSelectedClasses((prev) =>
                        targetType === 'class'
                          ? [cls]
                          : prev.includes(cls)
                            ? prev.filter((c) => c !== cls)
                            : [...prev, cls]
                      )
                    }
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold border ${
                      active
                        ? 'bg-[#1D4ED8] text-white border-[#1D4ED8]'
                        : 'bg-white text-slate-700 border-slate-300'
                    }`}
                  >
                    {cls}
                  </button>
                );
              })}
            </div>
          )}

          {(targetType === 'group' || targetType === 'multi') && (
            <div className="flex flex-wrap gap-2">
              {groups.length === 0 ? (
                <span className="text-xs text-slate-500">Henüz çalışma grubu yok.</span>
              ) : (
                groups.map((g) => {
                  const active = selectedGroupIds.includes(g.id);
                  return (
                    <button
                      key={g.id}
                      type="button"
                      onClick={() =>
                        setSelectedGroupIds((prev) =>
                          targetType === 'group'
                            ? [g.id]
                            : prev.includes(g.id)
                              ? prev.filter((id) => id !== g.id)
                              : [...prev, g.id]
                        )
                      }
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold border ${
                        active
                          ? 'bg-[#0B1F3A] text-white border-[#0B1F3A]'
                          : 'bg-white text-slate-700 border-slate-300'
                      }`}
                    >
                      {g.name} ({g.memberUids?.length ?? 0})
                    </button>
                  );
                })
              )}
            </div>
          )}

          <p className="text-xs font-semibold text-[#1D4ED8]">
            Alıcı öğrenci sayısı: {resolvedRecipients.length}
          </p>
        </div>

        {/* Otomatik Tekrar Analizi */}
        <div className="p-4 sm:p-5 rounded-2xl bg-[#EFF4FF] border border-[#BFDBFE] space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-2.5">
              <Sparkles className="w-5 h-5 text-[#1D4ED8] shrink-0 mt-0.5" aria-hidden={true} />
              <div>
                <h4 className="font-display text-sm font-bold text-[#0B1F3A]">
                  Otomatik Tekrar Sistemi
                </h4>
                <p className="text-xs text-slate-600 mt-0.5">
                  Öğrencinin test sonuçlarını ve yanlışlarını analiz ederek günlük yoğunluğu aşmadan dengeli tekrar saatleri önerir.
                </p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <select
                value={analyzeStudentUid}
                onChange={(e) => setAnalyzeStudentUid(e.target.value)}
                aria-label="Analiz edilecek öğrenci"
                className="min-h-[38px] px-3 py-1.5 rounded-lg border border-blue-200 bg-white text-xs text-[#0B1F3A]"
              >
                <option value="">Öğrenci seçin...</option>
                {students.map((s) => (
                  <option key={s.uid} value={s.uid}>
                    {s.displayName} {s.className ? `(${s.className})` : ''}
                  </option>
                ))}
              </select>
              <button
                type="button"
                disabled={analyzing}
                onClick={() => void handleAnalyzeStudent()}
                className="inline-flex items-center gap-1.5 min-h-[38px] px-4 py-1.5 rounded-lg bg-[#1D4ED8] text-white text-xs font-semibold hover:bg-[#0B1F3A] disabled:opacity-60 whitespace-nowrap"
              >
                {analyzing ? <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden={true} /> : <Sparkles className="w-3.5 h-3.5" aria-hidden={true} />}
                <span>Analiz Et ve Öner</span>
              </button>
            </div>
          </div>

          {recommendation && (
            <div className="space-y-3 pt-2 border-t border-blue-200/70">
              {recommendation.overloadedWarning && (
                <div className="p-3 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-900 flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0 text-amber-700" aria-hidden={true} />
                  <span>
                    Bazı günlerde hedef çalışma süresi dolduğu için öneriler en az yoğun günlere dengelendi. İsterseniz gün veya süreleri düzenleyebilirsiniz.
                  </span>
                </div>
              )}

              {recommendation.weakSubjects.length > 0 && (
                <div className="flex flex-wrap gap-2 text-xs">
                  <span className="font-semibold text-[#0B1F3A]">Zayıf Dersler:</span>
                  {recommendation.weakSubjects.map((ws) => (
                    <span
                      key={ws.subjectSlug}
                      className="px-2 py-0.5 rounded bg-white border border-red-200 text-red-700 font-semibold"
                    >
                      {ws.subjectName} ({ws.wrongCount} yanlış · %{ws.errorRate})
                    </span>
                  ))}
                </div>
              )}

              {draftReviewItems.length > 0 && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-bold text-[#0B1F3A]">
                      Onay Bekleyen Tekrar Önerileri ({draftReviewItems.length})
                    </p>
                    <button
                      type="button"
                      onClick={approveAllReviewItems}
                      className="inline-flex items-center gap-1 px-3 py-1 rounded-lg bg-emerald-700 text-white text-xs font-semibold hover:bg-emerald-800"
                    >
                      <Check className="w-3.5 h-3.5" aria-hidden={true} />
                      <span>Tümünü Onayla ve Ekle</span>
                    </button>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                    {draftReviewItems.map((sug) => (
                      <div
                        key={sug.id}
                        className="p-3 rounded-xl bg-white border border-blue-200 space-y-2 text-xs"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <p className="font-bold text-[#0B1F3A]">
                              {sug.subjectName} · {sug.topicTitle}
                            </p>
                            {sug.outcomeCode && (
                              <p className="font-mono text-[11px] text-[#1D4ED8]">{sug.outcomeCode}</p>
                            )}
                          </div>
                          <span className="px-1.5 py-0.5 rounded bg-blue-50 text-[#1D4ED8] font-mono text-[11px] shrink-0">
                            {sug.durationMinutes} dk
                          </span>
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                          <select
                            value={sug.day}
                            onChange={(e) =>
                              setDraftReviewItems((prev) =>
                                prev.map((x) =>
                                  x.id === sug.id ? { ...x, day: e.target.value as WeekDayKey } : x
                                )
                              )
                            }
                            className="px-2 py-1 rounded border border-slate-300 bg-white text-[11px]"
                          >
                            {WEEK_DAYS.map((d) => (
                              <option key={d.key} value={d.key}>{d.label}</option>
                            ))}
                          </select>
                          <input
                            type="text"
                            value={sug.recommendedTime ?? ''}
                            onChange={(e) =>
                              setDraftReviewItems((prev) =>
                                prev.map((x) =>
                                  x.id === sug.id ? { ...x, recommendedTime: e.target.value } : x
                                )
                              )
                            }
                            placeholder="17:00"
                            className="w-16 px-2 py-1 rounded border border-slate-300 font-mono text-[11px]"
                          />
                          <div className="ml-auto flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => approveReviewItem(sug)}
                              className="px-2.5 py-1 rounded-lg bg-emerald-700 text-white font-semibold text-[11px]"
                            >
                              Onayla
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setDraftReviewItems((prev) => prev.filter((x) => x.id !== sug.id))
                              }
                              className="px-2 py-1 rounded-lg text-slate-500 hover:bg-slate-100 text-[11px]"
                            >
                              Kaldır
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Manuel Çalışma Maddesi Ekleme */}
        <div className="p-4 rounded-xl bg-[#F8FAFD] border border-slate-200 space-y-3">
          <p className="text-xs font-bold text-[#0B1F3A]">Programa Ders / Konu / Kazanım / Soru Ekle</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-2.5">
            <select
              value={draftDay}
              onChange={(e) => setDraftDay(e.target.value as WeekDayKey)}
              className="min-h-[38px] px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-xs"
            >
              {WEEK_DAYS.map((d) => (
                <option key={d.key} value={d.key}>{d.label}</option>
              ))}
            </select>
            <select
              value={draftSubjectSlug}
              onChange={(e) => {
                setDraftSubjectSlug(e.target.value);
                setDraftQuestionIds([]);
              }}
              className="min-h-[38px] px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-xs"
            >
              {subjects.map((s) => (
                <option key={s.slug} value={s.slug}>{s.name}</option>
              ))}
            </select>
            <input
              type="text"
              list="wp-topic-suggestions"
              value={draftTopicTitle}
              onChange={(e) => setDraftTopicTitle(e.target.value)}
              placeholder="Konu adı yazın veya seçin"
              className="lg:col-span-2 min-h-[38px] px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-xs"
            />
            <datalist id="wp-topic-suggestions">
              {subjectTopics.map((t) => (
                <option key={t.id} value={t.title} />
              ))}
            </datalist>
            <input
              type="text"
              value={draftOutcomeCode}
              onChange={(e) => setDraftOutcomeCode(e.target.value)}
              placeholder="Kazanım kodu (ops.)"
              className="min-h-[38px] px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-xs"
            />
            <div className="flex gap-1.5">
              <input
                type="number"
                min={5}
                max={240}
                value={draftDuration}
                onChange={(e) => setDraftDuration(Number(e.target.value) || 30)}
                title="Süre (dk)"
                className="w-16 min-h-[38px] px-2 py-1.5 rounded-lg border border-slate-300 bg-white font-mono text-xs"
              />
              <input
                type="text"
                value={draftTime}
                onChange={(e) => setDraftTime(e.target.value)}
                placeholder="17:00"
                title="Önerilen saat"
                className="flex-1 min-h-[38px] px-2 py-1.5 rounded-lg border border-slate-300 bg-white font-mono text-xs"
              />
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-2">
            <input
              type="text"
              value={draftNote}
              onChange={(e) => setDraftNote(e.target.value)}
              placeholder="Çalışma notu (örn: Konuyu özetle ve 15 soru çöz)"
              className="flex-1 min-h-[38px] px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-xs"
            />
            <button
              type="button"
              onClick={handleAddManualItem}
              className="inline-flex items-center justify-center gap-1.5 min-h-[38px] px-4 py-1.5 rounded-lg bg-[#0B1F3A] text-white text-xs font-semibold hover:bg-[#1D4ED8] shrink-0"
            >
              <Plus className="w-3.5 h-3.5" aria-hidden={true} />
              <span>Programa Ekle</span>
            </button>
          </div>

          {subjectQuestions.length > 0 && (
            <details className="text-xs text-slate-600">
              <summary className="cursor-pointer font-semibold text-[#1D4ED8] hover:underline">
                Bu maddeye soru ekle ({draftQuestionIds.length} soru seçili)
              </summary>
              <div className="mt-2 max-h-36 overflow-y-auto space-y-1 bg-white border border-slate-200 rounded-lg p-2">
                {subjectQuestions.map((q) => {
                  const checked = draftQuestionIds.includes(q.id);
                  return (
                    <label key={q.id} className="flex items-start gap-2 cursor-pointer py-1 border-b border-slate-100 last:border-b-0">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() =>
                          setDraftQuestionIds((prev) =>
                            prev.includes(q.id) ? prev.filter((id) => id !== q.id) : [...prev, q.id]
                          )
                        }
                        className="mt-0.5 accent-[#1D4ED8]"
                      />
                      <span className="line-clamp-1">{q.prompt}</span>
                    </label>
                  );
                })}
              </div>
            </details>
          )}
        </div>

        {/* Haftalık Sürükle-Bırak Takvim */}
        <div className="space-y-2">
          <p className="text-xs text-slate-500">
            Çalışma kartlarını sürükleyerek günler arasında taşıyabilir veya kart üzerindeki gün menüsünü kullanabilirsiniz.
          </p>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-7 gap-2.5">
            {WEEK_DAYS.map((day) => {
              const dayItems = items.filter((it) => it.day === day.key);
              const totalMin = dailyTotals[day.key] ?? 0;
              const isOverloaded = totalMin > dailyDurationMinutes;
              return (
                <div
                  key={day.key}
                  onDragOver={(e) => {
                    e.preventDefault();
                    setOverDay(day.key);
                  }}
                  onDragLeave={() => setOverDay((prev) => (prev === day.key ? null : prev))}
                  onDrop={(e) => {
                    e.preventDefault();
                    const id = e.dataTransfer.getData('text/plain') || draggingItemId;
                    setOverDay(null);
                    setDraggingItemId(null);
                    if (id) handleMoveItemToDay(id, day.key);
                  }}
                  className={`min-h-[200px] p-2.5 rounded-xl border-2 flex flex-col gap-2 transition-colors ${
                    overDay === day.key
                      ? 'border-[#1D4ED8] bg-[#EFF4FF]/70 border-dashed'
                      : isOverloaded
                        ? 'border-amber-300 bg-amber-50/40'
                        : 'border-slate-200 bg-[#F8FAFD]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1 pb-1.5 border-b border-slate-200/80">
                    <span className="font-display text-xs font-bold text-[#0B1F3A]">{day.short}</span>
                    <span
                      className={`font-mono text-[10px] font-bold px-1.5 py-0.5 rounded ${
                        isOverloaded
                          ? 'bg-amber-100 text-amber-800'
                          : 'bg-white text-slate-600 border border-slate-200'
                      }`}
                    >
                      {totalMin}/{dailyDurationMinutes}dk
                    </span>
                  </div>

                  <div className="flex-1 space-y-1.5">
                    {dayItems.map((it) => (
                      <div
                        key={it.id}
                        draggable
                        onDragStart={(e) => {
                          setDraggingItemId(it.id);
                          e.dataTransfer.setData('text/plain', it.id);
                        }}
                        onDragEnd={() => {
                          setDraggingItemId(null);
                          setOverDay(null);
                        }}
                        className={`p-2 rounded-lg bg-white border text-[11px] space-y-1 cursor-grab active:cursor-grabbing ${
                          it.isAutoReview ? 'border-blue-300' : 'border-slate-200'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-1">
                          <span className="font-bold text-[#1D4ED8] flex items-center gap-0.5 truncate">
                            <GripVertical className="w-3 h-3 text-slate-400 shrink-0" aria-hidden={true} />
                            {it.subjectName}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleRemoveItem(it.id)}
                            aria-label="Maddeyi kaldır"
                            className="text-slate-400 hover:text-red-600 shrink-0"
                          >
                            <X className="w-3 h-3" aria-hidden={true} />
                          </button>
                        </div>
                        <p className="font-semibold text-[#0B1F3A] leading-snug line-clamp-2">
                          {it.topicTitle}
                        </p>
                        <p className="text-[10px] text-slate-500 font-mono">
                          {it.recommendedTime ? `${it.recommendedTime} · ` : ''}{it.durationMinutes} dk
                          {it.questionIds.length > 0 ? ` · ${it.questionIds.length} soru` : ''}
                        </p>
                        <select
                          value={it.day}
                          aria-label="Günü değiştir"
                          onChange={(e) => handleMoveItemToDay(it.id, e.target.value as WeekDayKey)}
                          className="w-full px-1 py-0.5 rounded border border-slate-200 bg-slate-50 text-[10px] text-slate-600"
                        >
                          {WEEK_DAYS.map((d) => (
                            <option key={d.key} value={d.key}>{d.label}</option>
                          ))}
                        </select>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 pt-2">
          <button
            type="button"
            disabled={busy || !firebaseUser}
            onClick={() => void handleSavePlan('published')}
            className="inline-flex items-center gap-2 min-h-[44px] px-5 py-2.5 rounded-xl bg-[#0B1F3A] text-white text-sm font-semibold hover:bg-[#1D4ED8] disabled:opacity-60"
          >
            {busy ? <Loader2 className="w-4 h-4 animate-spin" aria-hidden={true} /> : <Send className="w-4 h-4" aria-hidden={true} />}
            <span>{editingPlanId ? 'Güncelle ve Yeniden Gönder' : 'Planı Gönder'}</span>
          </button>
          <button
            type="button"
            disabled={busy || !firebaseUser}
            onClick={() => void handleSavePlan('draft')}
            className="min-h-[44px] px-4 py-2 rounded-xl border border-slate-300 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60"
          >
            Taslak Olarak Kaydet
          </button>
        </div>
      </div>

      {/* İlerleme İzleme Paneli */}
      {progressPlan && (
        <div className="p-6 rounded-2xl bg-white border-2 border-[#1D4ED8]/30 space-y-4">
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100">
            <div>
              <h3 className="font-display text-base font-bold text-[#0B1F3A]">
                Öğrenci İlerleme Takibi — {progressPlan.title}
              </h3>
              <p className="text-xs text-slate-500">
                Toplam {progressPlan.items.length} çalışma maddesi · {progressPlan.targetStudentUids.length} öğrenci
              </p>
            </div>
            <button
              type="button"
              onClick={() => setProgressPlan(null)}
              className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-semibold"
            >
              Kapat
            </button>
          </div>
          {progressLoading ? (
            <div className="py-6 flex items-center justify-center gap-2 text-xs text-slate-500">
              <Loader2 className="w-4 h-4 animate-spin text-[#1D4ED8]" aria-hidden={true} />
              <span>İlerleme verileri yükleniyor...</span>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-xs text-slate-500">
                    <th className="py-2 pr-3 font-semibold">Öğrenci</th>
                    <th className="py-2 px-3 font-semibold text-center">Yapıldı</th>
                    <th className="py-2 px-3 font-semibold text-center">Eksik Kaldı</th>
                    <th className="py-2 px-3 font-semibold text-center">Yapılmadı</th>
                    <th className="py-2 pl-3 font-semibold text-right">Tamamlanma</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {progressPlan.targetStudentUids.map((suid) => {
                    const stu = students.find((s) => s.uid === suid);
                    const prog = progressList.find((p) => p.studentUid === suid);
                    const total = Math.max(1, progressPlan.items.length);
                    let done = 0;
                    let partial = 0;
                    let notDone = 0;
                    progressPlan.items.forEach((it) => {
                      const st = prog?.itemStatuses?.[it.id] ?? 'not_done';
                      if (st === 'done') done++;
                      else if (st === 'partial') partial++;
                      else notDone++;
                    });
                    const pct = Math.round(((done + partial * 0.5) / total) * 100);
                    return (
                      <tr key={suid}>
                        <td className="py-2.5 pr-3 font-medium text-[#0B1F3A]">
                          {stu?.displayName ?? prog?.studentName ?? 'Öğrenci'}
                          {stu?.className && (
                            <span className="ml-2 text-xs text-slate-400">{stu.className}</span>
                          )}
                        </td>
                        <td className="py-2.5 px-3 text-center font-mono text-xs text-emerald-700 font-semibold">{done}</td>
                        <td className="py-2.5 px-3 text-center font-mono text-xs text-amber-700 font-semibold">{partial}</td>
                        <td className="py-2.5 px-3 text-center font-mono text-xs text-slate-500">{notDone}</td>
                        <td className="py-2.5 pl-3 text-right font-mono text-xs font-bold text-[#1D4ED8]">%{pct}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Kayıtlı Haftalık Planlar */}
      <div className="p-6 rounded-2xl bg-white border border-slate-200/90 space-y-4">
        <h3 className="font-display text-base font-bold text-[#0B1F3A]">Kayıtlı Haftalık Planlar</h3>
        {loading ? (
          <div className="py-8 flex items-center justify-center gap-2 text-sm text-slate-500">
            <Loader2 className="w-4 h-4 animate-spin text-[#1D4ED8]" aria-hidden={true} />
            <span>Planlar yükleniyor...</span>
          </div>
        ) : plans.length === 0 ? (
          <div className="p-8 rounded-xl border border-dashed border-slate-200 text-center text-sm text-slate-500">
            Henüz oluşturulmuş bir haftalık çalışma planı bulunmuyor.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {plans.map((p) => (
              <div
                key={p.id}
                className="p-5 rounded-2xl bg-[#F8FAFD] border border-slate-200 flex flex-col gap-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-1.5 text-[11px] mb-1">
                      <span
                        className={`px-2 py-0.5 rounded font-semibold ${
                          p.status === 'published'
                            ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                            : 'bg-slate-200 text-slate-700'
                        }`}
                      >
                        {p.status === 'published' ? 'Gönderildi' : 'Taslak'}
                      </span>
                      <span className="font-mono text-slate-500">{p.weekStart}</span>
                    </div>
                    <h4 className="font-display text-base font-bold text-[#0B1F3A]">{p.title}</h4>
                  </div>
                  <span className="font-mono text-xs font-semibold text-slate-600 shrink-0">
                    {p.items.length} madde
                  </span>
                </div>
                <p className="text-xs text-slate-500 flex items-center gap-2">
                  <Clock className="w-3.5 h-3.5" aria-hidden={true} />
                  <span>Günlük hedef: {p.dailyDurationMinutes} dk · {p.targetStudentUids.length} öğrenci</span>
                </p>
                <div className="mt-auto pt-3 border-t border-slate-200/80 flex flex-wrap items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => void handleOpenProgress(p)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#EFF4FF] border border-[#BFDBFE] text-xs font-semibold text-[#1D4ED8]"
                  >
                    <BarChart3 className="w-3.5 h-3.5" aria-hidden={true} />
                    <span>İlerleme</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleEditPlan(p)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-white border border-slate-300 text-xs font-semibold text-[#0B1F3A]"
                  >
                    <Pencil className="w-3.5 h-3.5" aria-hidden={true} />
                    <span>Düzenle / Gönder</span>
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void handleDeletePlan(p.id)}
                    aria-label="Planı sil"
                    className="p-1.5 rounded-lg text-slate-500 hover:text-red-700 hover:bg-red-50"
                  >
                    <Trash2 className="w-4 h-4" aria-hidden={true} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
