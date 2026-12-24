'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Coins,
  Eye,
  EyeOff,
  Loader2,
  Search,
  Send,
  Trash2,
  UserCheck,
  UserX,
  X,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import {
  createTestAssignment,
  deleteTestAssignment,
  listResultsForTeacher,
  listStudentDirectoryForStaff,
  listStudyGroups,
  listTeacherTestAssignments,
  updateTestCreditCostInFirestore,
  updateTestStatusInFirestore,
  type FirestoreStudentDirectoryEntry,
  type FirestoreStudyGroup,
  type FirestoreTestAssignment,
  type FirestoreTestResult,
  type FirestoreTestSheet,
  type TestAssignmentTargetType,
} from '@/lib/firebase/firestore-service';
import { DEFAULT_CLASS_OPTIONS } from '@/lib/data/next-gen';
import { LIMITS } from '@/lib/firebase/schema-constants';

interface TestAssignmentsTabProps {
  firebaseUser: User | null;
  isFirebaseAdmin: boolean;
  tests: FirestoreTestSheet[];
  preselectedTestId?: string | null;
  onChanged?: () => Promise<void>;
}

const TARGET_MODE_LABELS: Record<TestAssignmentTargetType, string> = {
  class: 'Tek Sınıf',
  student: 'Tek Öğrenci',
  group: 'Tek Çalışma Grubu',
  multi: 'Birden Fazla Sınıf / Grup',
  selected: 'Seçili Öğrenciler',
};

export default function TestAssignmentsTab({
  firebaseUser,
  isFirebaseAdmin,
  tests,
  preselectedTestId,
  onChanged,
}: TestAssignmentsTabProps) {
  const [assignments, setAssignments] = useState<FirestoreTestAssignment[]>([]);
  const [students, setStudents] = useState<FirestoreStudentDirectoryEntry[]>([]);
  const [groups, setGroups] = useState<FirestoreStudyGroup[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  // Send form
  const [selectedTestId, setSelectedTestId] = useState<string>(preselectedTestId ?? '');
  const [targetType, setTargetType] = useState<TestAssignmentTargetType>('class');
  const [selectedClasses, setSelectedClasses] = useState<string[]>([]);
  const [selectedGroupIds, setSelectedGroupIds] = useState<string[]>([]);
  const [selectedStudentUids, setSelectedStudentUids] = useState<string[]>([]);
  const [studentSearch, setStudentSearch] = useState('');
  const [startAtStr, setStartAtStr] = useState('');
  const [endAtStr, setEndAtStr] = useState('');
  const [durationStr, setDurationStr] = useState('40');
  const [creditCostStr, setCreditCostStr] = useState('');
  const [allowResultView, setAllowResultView] = useState(true);
  const [note, setNote] = useState('');

  // Tracking modal/panel
  const [trackingAssignment, setTrackingAssignment] = useState<FirestoreTestAssignment | null>(null);
  const [trackingResults, setTrackingResults] = useState<FirestoreTestResult[]>([]);
  const [trackingLoading, setTrackingLoading] = useState(false);
  const [trackingFilter, setTrackingFilter] = useState<'all' | 'solved' | 'unsolved'>('all');

  const uid = firebaseUser?.uid ?? null;

  const loadData = useCallback(async () => {
    if (!uid) return;
    setError(null);
    try {
      const [assignList, studentList, groupList] = await Promise.all([
        listTeacherTestAssignments(uid, isFirebaseAdmin),
        listStudentDirectoryForStaff(isFirebaseAdmin),
        listStudyGroups(),
      ]);
      setAssignments(assignList);
      setStudents(studentList);
      setGroups(groupList);
    } catch {
      setError('Test gönderim verileri yüklenemedi.');
    } finally {
      setLoading(false);
    }
  }, [uid, isFirebaseAdmin]);

  useEffect(() => {
    if (!uid) return;
    let active = true;
    Promise.all([
      listTeacherTestAssignments(uid, isFirebaseAdmin),
      listStudentDirectoryForStaff(isFirebaseAdmin),
      listStudyGroups(),
    ])
      .then(([assignList, studentList, groupList]) => {
        if (!active) return;
        setAssignments(assignList);
        setStudents(studentList);
        setGroups(groupList);
      })
      .catch(() => {
        if (active) setError('Test gönderim verileri yüklenemedi.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [uid, isFirebaseAdmin]);

  const classOptions = useMemo(() => {
    const set = new Set<string>(DEFAULT_CLASS_OPTIONS);
    students.forEach((s) => {
      if (s.className) set.add(s.className);
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b, 'tr'));
  }, [students]);

  const selectedTest = useMemo(
    () => tests.find((t) => t.id === selectedTestId) ?? null,
    [tests, selectedTestId]
  );

  const filteredStudentsForPick = useMemo(() => {
    const q = studentSearch.trim().toLocaleLowerCase('tr');
    return students.filter(
      (s) =>
        !q ||
        s.displayName.toLocaleLowerCase('tr').includes(q) ||
        (s.className ?? '').toLocaleLowerCase('tr').includes(q)
    );
  }, [students, studentSearch]);

  const resolvedRecipients = useMemo(() => {
    const uidSet = new Set<string>();
    if (targetType === 'student' || targetType === 'selected') {
      selectedStudentUids.forEach((id) => uidSet.add(id));
    }
    if (targetType === 'class' || targetType === 'multi') {
      students.forEach((s) => {
        if (s.className && selectedClasses.includes(s.className)) {
          uidSet.add(s.uid);
        }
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

  const toggleClass = (cls: string) => {
    if (targetType === 'class') {
      setSelectedClasses([cls]);
    } else {
      setSelectedClasses((prev) =>
        prev.includes(cls) ? prev.filter((c) => c !== cls) : [...prev, cls]
      );
    }
  };

  const toggleGroup = (gid: string) => {
    if (targetType === 'group') {
      setSelectedGroupIds([gid]);
    } else {
      setSelectedGroupIds((prev) =>
        prev.includes(gid) ? prev.filter((id) => id !== gid) : [...prev, gid]
      );
    }
  };

  const toggleStudent = (sid: string) => {
    if (targetType === 'student') {
      setSelectedStudentUids([sid]);
    } else {
      setSelectedStudentUids((prev) =>
        prev.includes(sid) ? prev.filter((id) => id !== sid) : [...prev, sid]
      );
    }
  };

  const handleSend = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!firebaseUser || busy) return;
    setError(null);
    setNotice(null);

    if (!selectedTest) {
      setError('Lütfen göndermek istediğiniz testi seçin.');
      return;
    }
    if (resolvedRecipients.length === 0) {
      setError('Seçilen hedefe bağlı hiç öğrenci bulunamadı. Lütfen sınıf, grup veya öğrenci seçin.');
      return;
    }

    const startAt = startAtStr ? new Date(startAtStr) : null;
    const endAt = endAtStr ? new Date(endAtStr) : null;
    if (startAt && endAt && endAt.getTime() < startAt.getTime()) {
      setError('Son teslim tarihi başlangıç tarihinden önce olamaz.');
      return;
    }

    const durationMinutes = Math.max(
      LIMITS.TEST_MIN_DURATION,
      Math.min(LIMITS.TEST_MAX_DURATION, Math.round(Number(durationStr) || selectedTest.durationMinutes))
    );
    const creditCost =
      creditCostStr.trim() === ''
        ? null
        : Math.max(0, Math.min(LIMITS.CREDIT_MAX_COST, Math.round(Number(creditCostStr) || 0)));

    const activeGroupNames = groups
      .filter((g) => selectedGroupIds.includes(g.id))
      .map((g) => g.name);

    setBusy(true);
    try {
      // Ensure test is published so students can open & submit it
      if (selectedTest.status !== 'published') {
        await updateTestStatusInFirestore(selectedTest.id, 'published');
      }
      if (creditCost !== null) {
        await updateTestCreditCostInFirestore(selectedTest.id, creditCost);
      }

      await createTestAssignment(firebaseUser, {
        test: selectedTest,
        targetType,
        targetClassNames: targetType === 'class' || targetType === 'multi' ? selectedClasses : [],
        targetGroupIds: targetType === 'group' || targetType === 'multi' ? selectedGroupIds : [],
        targetGroupNames: targetType === 'group' || targetType === 'multi' ? activeGroupNames : [],
        targetStudentUids: resolvedRecipients,
        startAt,
        endAt,
        durationMinutes,
        creditCost,
        allowResultView,
        note,
      });

      setNotice(
        `"${selectedTest.title}" testi ${resolvedRecipients.length} öğrenciye başarıyla gönderildi.`
      );
      setNote('');
      await loadData();
      if (onChanged) await onChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Test gönderilirken bir hata oluştu.');
    } finally {
      setBusy(false);
    }
  };

  const handleOpenTracking = async (assignment: FirestoreTestAssignment) => {
    setTrackingAssignment(assignment);
    setTrackingFilter('all');
    setTrackingLoading(true);
    try {
      const res = await listResultsForTeacher(assignment.testOwnerId, assignment.testId);
      setTrackingResults(res);
    } catch {
      setTrackingResults([]);
    } finally {
      setTrackingLoading(false);
    }
  };

  const handleDeleteAssignment = async (id: string) => {
    setBusy(true);
    try {
      await deleteTestAssignment(id);
      if (trackingAssignment?.id === id) setTrackingAssignment(null);
      await loadData();
    } finally {
      setBusy(false);
    }
  };

  const trackingRows = useMemo(() => {
    if (!trackingAssignment) return [];
    const resultsByStudent = new Map<string, FirestoreTestResult>();
    for (const r of trackingResults) {
      const prev = resultsByStudent.get(r.studentUid);
      const prevMs = prev?.submittedAt?.toMillis?.() ?? 0;
      const curMs = r.submittedAt?.toMillis?.() ?? 0;
      if (!prev || curMs >= prevMs) resultsByStudent.set(r.studentUid, r);
    }
    return trackingAssignment.targetStudentUids.map((suid) => {
      const stu = students.find((s) => s.uid === suid);
      const res = resultsByStudent.get(suid) ?? null;
      return {
        uid: suid,
        displayName: stu?.displayName ?? res?.studentName ?? 'Öğrenci',
        className: stu?.className ?? res?.studentClassName ?? '—',
        solved: Boolean(res),
        result: res,
      };
    });
  }, [trackingAssignment, trackingResults, students]);

  const filteredTrackingRows = useMemo(() => {
    if (trackingFilter === 'solved') return trackingRows.filter((r) => r.solved);
    if (trackingFilter === 'unsolved') return trackingRows.filter((r) => !r.solved);
    return trackingRows;
  }, [trackingRows, trackingFilter]);

  const solvedCount = trackingRows.filter((r) => r.solved).length;

  return (
    <div className="space-y-6">
      <div className="p-6 rounded-2xl bg-white border border-slate-200/90 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <span className="w-10 h-10 rounded-xl bg-[#EFF4FF] text-[#1D4ED8] flex items-center justify-center shrink-0">
            <Send className="w-5 h-5" aria-hidden={true} />
          </span>
          <div>
            <h2 className="font-display text-lg font-bold text-[#0B1F3A]">Test Gönderme ve Takip</h2>
            <p className="text-sm text-slate-500">
              Testlerinizi sınıfa, öğrenciye, çalışma grubuna veya çoklu hedeflere gönderin; çözen ve çözmeyen öğrencileri izleyin.
            </p>
          </div>
        </div>
        <span className="font-mono text-xs font-semibold text-slate-500">
          {assignments.length} Gönderim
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

      {/* Gönderim Formu */}
      <form onSubmit={handleSend} className="p-6 rounded-2xl bg-white border border-slate-200/90 space-y-5">
        <h3 className="font-display text-base font-bold text-[#0B1F3A] pb-3 border-b border-slate-100">
          Yeni Test Gönder
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label htmlFor="assign-test" className="block text-xs font-semibold text-slate-600 mb-1">
              Gönderilecek Test *
            </label>
            <select
              id="assign-test"
              value={selectedTestId}
              onChange={(e) => {
                const id = e.target.value;
                setSelectedTestId(id);
                const found = tests.find((t) => t.id === id);
                if (found) {
                  setDurationStr(String(found.durationMinutes));
                  setCreditCostStr(typeof found.creditCost === 'number' ? String(found.creditCost) : '');
                }
              }}
              className="w-full min-h-[42px] px-3.5 py-2 rounded-xl border border-slate-300 bg-white text-sm text-[#0B1F3A]"
              required
            >
              <option value="">Test seçin...</option>
              {tests.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.title} ({t.questionCount} soru · {t.durationMinutes} dk)
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="assign-target-type" className="block text-xs font-semibold text-slate-600 mb-1">
              Gönderim Hedefi *
            </label>
            <select
              id="assign-target-type"
              value={targetType}
              onChange={(e) => {
                setTargetType(e.target.value as TestAssignmentTargetType);
                setSelectedClasses([]);
                setSelectedGroupIds([]);
                setSelectedStudentUids([]);
              }}
              className="w-full min-h-[42px] px-3.5 py-2 rounded-xl border border-slate-300 bg-white text-sm text-[#0B1F3A]"
            >
              {(Object.keys(TARGET_MODE_LABELS) as TestAssignmentTargetType[]).map((key) => (
                <option key={key} value={key}>{TARGET_MODE_LABELS[key]}</option>
              ))}
            </select>
          </div>
        </div>

        {/* Hedef Seçiciler */}
        <div className="p-4 rounded-xl bg-[#F8FAFD] border border-slate-200 space-y-4">
          {(targetType === 'class' || targetType === 'multi') && (
            <div className="space-y-2">
              <p className="text-xs font-semibold text-[#0B1F3A]">
                {targetType === 'class' ? 'Sınıf Seçin' : 'Sınıfları Seçin (Çoklu)'}
              </p>
              <div className="flex flex-wrap gap-2">
                {classOptions.map((cls) => {
                  const active = selectedClasses.includes(cls);
                  const count = students.filter((s) => s.className === cls).length;
                  return (
                    <button
                      key={cls}
                      type="button"
                      onClick={() => toggleClass(cls)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                        active
                          ? 'bg-[#1D4ED8] text-white border-[#1D4ED8]'
                          : 'bg-white text-slate-700 border-slate-300 hover:border-[#1D4ED8]'
                      }`}
                    >
                      {cls} ({count})
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {(targetType === 'group' || targetType === 'multi') && (
            <div className="space-y-2">
              <p className="text-xs font-semibold text-[#0B1F3A]">
                {targetType === 'group' ? 'Çalışma Grubu Seçin' : 'Çalışma Gruplarını Seçin (Çoklu)'}
              </p>
              {groups.length === 0 ? (
                <p className="text-xs text-slate-500">
                  Henüz çalışma grubu yok. &quot;Çalışma Grupları&quot; sekmesinden oluşturabilirsiniz.
                </p>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {groups.map((g) => {
                    const active = selectedGroupIds.includes(g.id);
                    return (
                      <button
                        key={g.id}
                        type="button"
                        onClick={() => toggleGroup(g.id)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                          active
                            ? 'bg-[#0B1F3A] text-white border-[#0B1F3A]'
                            : 'bg-white text-slate-700 border-slate-300 hover:border-[#0B1F3A]'
                        }`}
                      >
                        {g.name} ({g.memberUids?.length ?? 0})
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {(targetType === 'student' || targetType === 'selected') && (
            <div className="space-y-2">
              <p className="text-xs font-semibold text-[#0B1F3A]">
                {targetType === 'student' ? 'Öğrenci Seçin' : 'Öğrencileri Seçin (Çoklu)'}
              </p>
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" aria-hidden={true} />
                <input
                  type="text"
                  value={studentSearch}
                  onChange={(e) => setStudentSearch(e.target.value)}
                  placeholder="Öğrenci adı veya sınıf ara..."
                  className="w-full min-h-[38px] pl-8 pr-3 py-1.5 rounded-lg border border-slate-300 bg-white text-xs text-[#0B1F3A]"
                />
              </div>
              <div className="max-h-48 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 pt-1">
                {filteredStudentsForPick.map((s) => {
                  const checked = selectedStudentUids.includes(s.uid);
                  return (
                    <button
                      key={s.uid}
                      type="button"
                      onClick={() => toggleStudent(s.uid)}
                      className={`p-2.5 rounded-lg border text-left text-xs transition-colors ${
                        checked
                          ? 'bg-[#EFF4FF] border-[#1D4ED8] text-[#0B1F3A] font-semibold'
                          : 'bg-white border-slate-200 text-slate-700 hover:border-slate-300'
                      }`}
                    >
                      <p className="truncate">{s.displayName}</p>
                      <p className="text-[11px] text-slate-500">{s.className || 'Sınıf yok'}</p>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <p className="text-xs font-semibold text-[#1D4ED8]">
            Seçilen toplam öğrenci sayısı: {resolvedRecipients.length}
          </p>
        </div>

        {/* Tarih, Süre, Kredi ve Sonuç İzni */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div>
            <label htmlFor="assign-start" className="block text-xs font-semibold text-slate-600 mb-1">
              Başlangıç Tarihi
            </label>
            <input
              id="assign-start"
              type="datetime-local"
              value={startAtStr}
              onChange={(e) => setStartAtStr(e.target.value)}
              className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-slate-300 text-xs text-[#0B1F3A]"
            />
          </div>
          <div>
            <label htmlFor="assign-end" className="block text-xs font-semibold text-slate-600 mb-1">
              Son Teslim Tarihi
            </label>
            <input
              id="assign-end"
              type="datetime-local"
              value={endAtStr}
              onChange={(e) => setEndAtStr(e.target.value)}
              className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-slate-300 text-xs text-[#0B1F3A]"
            />
          </div>
          <div>
            <label htmlFor="assign-duration" className="block text-xs font-semibold text-slate-600 mb-1">
              Süre (Dakika)
            </label>
            <input
              id="assign-duration"
              type="number"
              min={LIMITS.TEST_MIN_DURATION}
              max={LIMITS.TEST_MAX_DURATION}
              value={durationStr}
              onChange={(e) => setDurationStr(e.target.value)}
              className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-slate-300 font-mono text-sm text-[#0B1F3A]"
            />
          </div>
          <div>
            <label htmlFor="assign-credit" className="block text-xs font-semibold text-slate-600 mb-1">
              Test Kredi Maliyeti
            </label>
            <input
              id="assign-credit"
              type="number"
              min={0}
              max={LIMITS.CREDIT_MAX_COST}
              value={creditCostStr}
              onChange={(e) => setCreditCostStr(e.target.value)}
              placeholder="Boş = varsayılan"
              className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-slate-300 font-mono text-sm text-[#0B1F3A]"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-center">
          <label className="flex items-center gap-2.5 p-3 rounded-xl bg-[#F8FAFD] border border-slate-200 cursor-pointer">
            <input
              type="checkbox"
              checked={allowResultView}
              onChange={(e) => setAllowResultView(e.target.checked)}
              className="w-4 h-4 accent-[#1D4ED8]"
            />
            <span className="text-xs font-semibold text-[#0B1F3A]">
              Öğrenciler test bittikten sonra sonuçlarını ve doğru cevapları görebilsin
            </span>
          </label>
          <input
            type="text"
            maxLength={LIMITS.ASSIGNMENT_NOTE_MAX}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Öğrencilere kısa not (isteğe bağlı)"
            className="w-full min-h-[42px] px-3.5 py-2 rounded-xl border border-slate-300 text-sm text-[#0B1F3A]"
          />
        </div>

        <button
          type="submit"
          disabled={busy || !firebaseUser}
          className="inline-flex items-center gap-2 min-h-[46px] px-6 py-2.5 rounded-xl bg-[#0B1F3A] text-white text-sm font-semibold hover:bg-[#1D4ED8] disabled:opacity-60"
        >
          {busy ? <Loader2 className="w-4 h-4 animate-spin" aria-hidden={true} /> : <Send className="w-4 h-4" aria-hidden={true} />}
          <span>Testi Gönder ({resolvedRecipients.length} Öğrenci)</span>
        </button>
      </form>

      {/* Takip Paneli */}
      {trackingAssignment && (
        <div className="p-6 rounded-2xl bg-white border-2 border-[#1D4ED8]/30 space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-3 pb-3 border-b border-slate-100">
            <div>
              <h3 className="font-display text-lg font-bold text-[#0B1F3A]">
                Çözüm Takibi — {trackingAssignment.testTitle}
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                {trackingAssignment.targetStudentUids.length} öğrenciye gönderildi ·{' '}
                {solvedCount} çözdü · {trackingAssignment.targetStudentUids.length - solvedCount} henüz çözmedi
              </p>
            </div>
            <button
              type="button"
              onClick={() => setTrackingAssignment(null)}
              className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700"
            >
              Kapat
            </button>
          </div>

          <div className="flex flex-wrap gap-2">
            {(
              [
                ['all', `Tümü (${trackingRows.length})`],
                ['solved', `Çözenler (${solvedCount})`],
                ['unsolved', `Çözmeyenler (${trackingRows.length - solvedCount})`],
              ] as const
            ).map(([k, lbl]) => (
              <button
                key={k}
                type="button"
                onClick={() => setTrackingFilter(k)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold border ${
                  trackingFilter === k
                    ? 'bg-[#0B1F3A] text-white border-[#0B1F3A]'
                    : 'bg-white text-slate-700 border-slate-300'
                }`}
              >
                {lbl}
              </button>
            ))}
          </div>

          {trackingLoading ? (
            <div className="py-6 flex items-center justify-center gap-2 text-sm text-slate-500">
              <Loader2 className="w-4 h-4 animate-spin text-[#1D4ED8]" aria-hidden={true} />
              <span>Sonuçlar kontrol ediliyor...</span>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-xs text-slate-500">
                    <th className="py-2.5 pr-3 font-semibold">Öğrenci</th>
                    <th className="py-2.5 px-3 font-semibold">Sınıf</th>
                    <th className="py-2.5 px-3 font-semibold">Durum</th>
                    <th className="py-2.5 px-3 font-semibold text-center">Puan</th>
                    <th className="py-2.5 pl-3 font-semibold text-right">Tarih</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredTrackingRows.map((row) => (
                    <tr key={row.uid}>
                      <td className="py-2.5 pr-3 font-medium text-[#0B1F3A]">{row.displayName}</td>
                      <td className="py-2.5 px-3 text-xs text-slate-600">{row.className}</td>
                      <td className="py-2.5 px-3">
                        {row.solved ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-50 border border-emerald-200 text-emerald-800 text-[11px] font-semibold">
                            <UserCheck className="w-3 h-3" aria-hidden={true} />
                            Çözdü
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-amber-50 border border-amber-200 text-amber-800 text-[11px] font-semibold">
                            <UserX className="w-3 h-3" aria-hidden={true} />
                            Çözmedi
                          </span>
                        )}
                      </td>
                      <td className="py-2.5 px-3 text-center font-mono text-xs font-bold text-[#1D4ED8]">
                        {row.result ? `%${row.result.scorePercent}` : '—'}
                      </td>
                      <td className="py-2.5 pl-3 text-right text-xs text-slate-500 whitespace-nowrap">
                        {row.result?.submittedAt?.toDate
                          ? row.result.submittedAt.toDate().toLocaleString('tr-TR')
                          : '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Gönderilmiş Testler Listesi */}
      <div className="p-6 rounded-2xl bg-white border border-slate-200/90 space-y-4">
        <h3 className="font-display text-base font-bold text-[#0B1F3A]">Gönderilen Testler</h3>
        {loading ? (
          <div className="py-8 flex items-center justify-center gap-2 text-sm text-slate-500">
            <Loader2 className="w-4 h-4 animate-spin text-[#1D4ED8]" aria-hidden={true} />
            <span>Gönderimler yükleniyor...</span>
          </div>
        ) : assignments.length === 0 ? (
          <div className="p-8 rounded-xl border border-dashed border-slate-200 text-center text-sm text-slate-500">
            Henüz gönderilmiş bir test bulunmuyor.
          </div>
        ) : (
          <div className="space-y-3">
            {assignments.map((a) => (
              <div
                key={a.id}
                className="p-4 sm:p-5 rounded-2xl bg-[#F8FAFD] border border-slate-200 flex flex-col md:flex-row md:items-center justify-between gap-4"
              >
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="px-2 py-0.5 rounded bg-blue-50 border border-blue-200 text-[#1D4ED8] font-semibold">
                      {TARGET_MODE_LABELS[a.targetType] ?? a.targetType}
                    </span>
                    <span className="px-2 py-0.5 rounded bg-white border border-slate-200 font-mono text-slate-700">
                      {a.targetStudentUids.length} öğrenci
                    </span>
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-white border border-slate-200 text-slate-600">
                      <Clock className="w-3 h-3" aria-hidden={true} />
                      {a.durationMinutes} dk
                    </span>
                    {typeof a.creditCost === 'number' && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-amber-50 border border-amber-200 text-amber-800 font-semibold">
                        <Coins className="w-3 h-3" aria-hidden={true} />
                        {a.creditCost} kredi
                      </span>
                    )}
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-white border border-slate-200 text-slate-600">
                      {a.allowResultView ? (
                        <>
                          <Eye className="w-3 h-3 text-emerald-700" aria-hidden={true} />
                          Sonuç açık
                        </>
                      ) : (
                        <>
                          <EyeOff className="w-3 h-3 text-slate-500" aria-hidden={true} />
                          Sonuç gizli
                        </>
                      )}
                    </span>
                  </div>
                  <h4 className="font-display text-base font-bold text-[#0B1F3A]">{a.testTitle}</h4>
                  <p className="text-xs text-slate-500">
                    {a.targetClassNames.length > 0 && `Sınıflar: ${a.targetClassNames.join(', ')} · `}
                    {a.targetGroupNames.length > 0 && `Gruplar: ${a.targetGroupNames.join(', ')} · `}
                    {a.endAt?.toDate
                      ? `Son teslim: ${a.endAt.toDate().toLocaleString('tr-TR')}`
                      : 'Son teslim tarihi yok'}
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => void handleOpenTracking(a)}
                    className="inline-flex items-center gap-1.5 min-h-[38px] px-3.5 py-1.5 rounded-xl bg-[#0B1F3A] text-white text-xs font-semibold hover:bg-[#1D4ED8]"
                  >
                    <UserCheck className="w-3.5 h-3.5" aria-hidden={true} />
                    <span>Kim Çözdü?</span>
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void handleDeleteAssignment(a.id)}
                    aria-label="Gönderimi sil"
                    className="p-2 rounded-lg text-slate-500 hover:text-red-700 hover:bg-red-50"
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
