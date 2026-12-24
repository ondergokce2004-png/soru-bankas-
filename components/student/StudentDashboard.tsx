'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  AlertCircle,
  BarChart3,
  BookOpen,
  BookX,
  CalendarDays,
  CheckCircle2,
  ClipboardList,
  Coins,
  Database,
  GraduationCap,
  History,
  KeyRound,
  LayoutDashboard,
  Loader2,
  Lock,
  LogOut,
  Mail,
  Menu,
  ShieldAlert,
  Shuffle,
  Sparkles,
  UserCircle2,
  X,
} from 'lucide-react';
import { useFirebase } from '@/components/providers/FirebaseProvider';
import { SUBJECTS } from '@/lib/data/subjects';
import { DEFAULT_CLASS_OPTIONS } from '@/lib/data/next-gen';
import { normalizeCurriculumTitle } from '@/lib/data/curriculum/builder';
import {
  DEFAULT_CREDIT_SETTINGS,
  getCreditSettings,
  getCreditWallet,
  getTestByShareCode,
  getTestScheduleStatus,
  listCustomTopicsFromFirestore,
  listMyCreditLedger,
  listMyQuestionReports,
  listMyTestResults,
  listPublicQuestions,
  listPublishedTests,
  listStudentAnswers,
  listStudentTestAssignments,
  listStudentWeeklyPlans,
  redeemAccessCodeForStudent,
  updateStudentProfile,
  upsertStudentDirectoryEntry,
  type FirestoreCreditLedgerEntry,
  type FirestoreCreditSettings,
  type FirestoreCreditWallet,
  type FirestoreCustomTopic,
  type FirestoreQuestion,
  type FirestoreQuestionReport,
  type FirestoreStudentAnswer,
  type FirestoreTestAssignment,
  type FirestoreTestResult,
  type FirestoreTestSheet,
  type FirestoreWeeklyPlan,
} from '@/lib/firebase/firestore-service';
import { consumeCreditOnServer } from '@/lib/credits/consume-client';
import { sendStudentPasswordReset, mapAuthErrorMessage } from '@/lib/firebase/student-auth-service';
import { LIMITS } from '@/lib/firebase/schema-constants';
import { buildCorrectlySolvedSimilarMap } from '@/lib/questions/similarity';
import type { Subject, Topic } from '@/lib/types';
import StudentQuestionBank from './StudentQuestionBank';
import QuestionSolver from './QuestionSolver';
import TestAttemptSolver from './TestAttemptSolver';
import WrongNotebookTab from './WrongNotebookTab';
import StudentAnalyticsTab from './StudentAnalyticsTab';
import StudentQuestionHistoryTab from './StudentQuestionHistoryTab';
import StudentCreditsTab from './StudentCreditsTab';
import StudentWeeklyPlanTab from './StudentWeeklyPlanTab';
import ReportQuestionModal from './ReportQuestionModal';

type StudentTab =
  | 'genel-bakis'
  | 'basari-analizi'
  | 'dersler'
  | 'soru-bankasi'
  | 'yeni-nesil'
  | 'soru-gecmisim'
  | 'yanlis-defteri'
  | 'testler'
  | 'haftalik-plan'
  | 'kredilerim'
  | 'profil';

interface SolverSession {
  key: string;
  title: string;
  questions: FirestoreQuestion[];
  initialIndex: number;
  returnTab: StudentTab;
}

const MENU_ITEMS: Array<{
  key: StudentTab;
  label: string;
  icon: React.ComponentType<{ className?: string; 'aria-hidden'?: boolean }>;
}> = [
  { key: 'genel-bakis', label: 'Genel Bakış', icon: LayoutDashboard },
  { key: 'basari-analizi', label: 'Başarı Analizi', icon: BarChart3 },
  { key: 'dersler', label: 'Dersler', icon: BookOpen },
  { key: 'soru-bankasi', label: 'Soru Bankası', icon: Database },
  { key: 'yeni-nesil', label: 'Yeni Nesil Sorular', icon: Sparkles },
  { key: 'soru-gecmisim', label: 'Soru Geçmişim', icon: History },
  { key: 'yanlis-defteri', label: 'Yanlış Defteri', icon: BookX },
  { key: 'testler', label: 'Yayınlanan Testler', icon: ClipboardList },
  { key: 'haftalik-plan', label: 'Haftalık Programım', icon: CalendarDays },
  { key: 'kredilerim', label: 'Kredilerim', icon: Coins },
  { key: 'profil', label: 'Hesap Bilgilerim', icon: UserCircle2 },
];

const SUBJECT_NAME_MAP = new Map<string, string>([
  ...SUBJECTS.map((s) => [s.slug, s.name] as [string, string]),
  ['karma', 'Karma LGS Denemesi'],
]);

function pickRandomQuestion(
  pool: FirestoreQuestion[],
  answersByQuestionId: Map<string, FirestoreStudentAnswer>
): FirestoreQuestion | null {
  if (pool.length === 0) return null;
  const similarSolvedMap = buildCorrectlySolvedSimilarMap(pool, answersByQuestionId, 0.58);
  const unsolvedFresh = pool.filter(
    (q) => !answersByQuestionId.has(q.id) && !similarSolvedMap.has(q.id)
  );
  const unsolved = pool.filter((q) => !answersByQuestionId.has(q.id));
  const needsReview = pool.filter((q) => {
    const ans = answersByQuestionId.get(q.id);
    return Boolean(ans && (ans.needsReview || !ans.isCorrect));
  });
  const candidatePool =
    unsolvedFresh.length > 0
      ? unsolvedFresh
      : needsReview.length > 0
        ? needsReview
        : unsolved.length > 0
          ? unsolved
          : pool;
  const idx = Math.floor(Math.random() * candidatePool.length);
  return candidatePool[idx] ?? pool[0];
}

export default function StudentDashboard() {
  const router = useRouter();
  const {
    user,
    userProfile,
    authReady,
    isStudent,
    hasTeacherAccess,
    studentPermissions,
    isStudentRestrictionActive,
    isStudentFullyRestricted,
    isStudentAccessActive,
    studentAccessExpired,
    refreshProfile,
    signOutAll,
  } = useFirebase();

  const [activeTab, setActiveTab] = useState<StudentTab>('genel-bakis');
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const [questions, setQuestions] = useState<FirestoreQuestion[]>([]);
  const [tests, setTests] = useState<FirestoreTestSheet[]>([]);
  const [assignedTests, setAssignedTests] = useState<FirestoreTestAssignment[]>([]);
  const [weeklyPlans, setWeeklyPlans] = useState<FirestoreWeeklyPlan[]>([]);
  const [testResults, setTestResults] = useState<FirestoreTestResult[]>([]);
  const [customTopics, setCustomTopics] = useState<FirestoreCustomTopic[]>([]);
  const [answers, setAnswers] = useState<FirestoreStudentAnswer[]>([]);
  const [myReports, setMyReports] = useState<FirestoreQuestionReport[]>([]);
  const [reportingQuestion, setReportingQuestion] = useState<FirestoreQuestion | null>(null);
  const [creditSettings, setCreditSettings] = useState<FirestoreCreditSettings>({
    ...DEFAULT_CREDIT_SETTINGS,
  });
  const [creditWallet, setCreditWallet] = useState<FirestoreCreditWallet>({
    uid: '',
    totalGranted: 0,
    totalUsed: 0,
    balance: 0,
  });
  const [creditLedger, setCreditLedger] = useState<FirestoreCreditLedgerEntry[]>([]);
  const [creditWarning, setCreditWarning] = useState<string | null>(null);
  const [startingTestId, setStartingTestId] = useState<string | null>(null);
  const [dataLoading, setDataLoading] = useState(false);
  const [dataError, setDataError] = useState<string | null>(null);
  const [nowMs, setNowMs] = useState<number>(0);

  const [bankInitialSubject, setBankInitialSubject] = useState('');
  const [bankSessionKey, setBankSessionKey] = useState(0);
  const [solverSession, setSolverSession] = useState<SolverSession | null>(null);
  const [activeTestAttempt, setActiveTestAttempt] = useState<{
    key: string;
    test: FirestoreTestSheet;
    questions: FirestoreQuestion[];
    allowResultView?: boolean;
  } | null>(null);

  // Test kodu ile giriş state
  const [testCodeInput, setTestCodeInput] = useState('');
  const [testCodeBusy, setTestCodeBusy] = useState(false);
  const [testCodeError, setTestCodeError] = useState<string | null>(null);

  // Kullanım kodu state
  const [accessCodeInput, setAccessCodeInput] = useState('');
  const [accessCodeBusy, setAccessCodeBusy] = useState(false);
  const [accessCodeError, setAccessCodeError] = useState<string | null>(null);
  const [accessCodeSuccess, setAccessCodeSuccess] = useState<string | null>(null);

  const [profileDraft, setProfileDraft] = useState<{
    firstName: string;
    lastName: string;
    schoolName: string;
    className: string;
  } | null>(null);
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileMessage, setProfileMessage] = useState<string | null>(null);
  const [profileError, setProfileError] = useState<string | null>(null);
  const [resetLoading, setResetLoading] = useState(false);

  const uid = user?.uid ?? null;
  const fallbackParts = (user?.displayName ?? '').trim().split(/\s+/).filter(Boolean);
  const firstName = profileDraft?.firstName ?? (userProfile?.firstName || fallbackParts[0] || '');
  const lastName = profileDraft?.lastName ?? (userProfile?.lastName || fallbackParts.slice(1).join(' ') || '');
  const schoolName = profileDraft?.schoolName ?? (userProfile?.schoolName || '');
  const className = profileDraft?.className ?? (userProfile?.className || '');

  useEffect(() => {
    const timer = window.setTimeout(() => setNowMs(Date.now()), 0);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!authReady || !uid || (isStudent && (!isStudentAccessActive || isStudentFullyRestricted))) return;
    let active = true;
    Promise.all([
      listPublicQuestions(),
      listPublishedTests(),
      listCustomTopicsFromFirestore(),
      listStudentAnswers(uid),
      listMyTestResults(uid),
      listMyQuestionReports(uid).catch(() => []),
      getCreditSettings().catch(() => ({ ...DEFAULT_CREDIT_SETTINGS })),
      getCreditWallet(uid).catch(() => ({
        uid,
        totalGranted: 0,
        totalUsed: 0,
        balance: 0,
      })),
      listMyCreditLedger(uid).catch(() => []),
      listStudentTestAssignments(uid).catch(() => []),
      listStudentWeeklyPlans(uid).catch(() => []),
    ])
      .then(([qs, ts, topics, studentAnswers, myResults, reports, cSettings, cWallet, cLedger, assigned, plans]) => {
        if (!active) return;
        setQuestions(qs);
        setTests(ts);
        setCustomTopics(topics);
        setAnswers(studentAnswers);
        setTestResults(myResults);
        setMyReports(reports);
        setCreditSettings(cSettings);
        setCreditWallet(cWallet);
        setCreditLedger(cLedger);
        setAssignedTests(assigned);
        setWeeklyPlans(plans);
        setDataError(null);
      })
      .catch(() => {
        if (!active) return;
        setDataError('Sorular ve testler yüklenirken bir sorun oluştu. Lütfen sayfayı yenileyin.');
      })
      .finally(() => {
        if (active) setDataLoading(false);
      });
    return () => {
      active = false;
    };
  }, [authReady, uid, isStudent, isStudentAccessActive, isStudentFullyRestricted]);

  // Öğretmenlerin çalışma grubu, test ve haftalık plan ataması yapabilmesi için kişisel veri içermeyen rehber kaydı
  useEffect(() => {
    if (!authReady || !uid || !isStudent || !userProfile) return;
    const label =
      userProfile.displayName ||
      [userProfile.firstName, userProfile.lastName].filter(Boolean).join(' ').trim() ||
      user?.displayName ||
      'Öğrenci';
    upsertStudentDirectoryEntry({
      uid,
      displayName: label,
      className: userProfile.className || '',
      schoolName: userProfile.schoolName || '',
    }).catch(() => {});
  }, [authReady, uid, isStudent, userProfile, user?.displayName]);

  const mergedSubjects: Subject[] = useMemo(() => {
    return SUBJECTS.map((subject) => {
      const units = subject.units.map((unit) => {
        const seenTopics = new Set(unit.topics.map((t) => normalizeCurriculumTitle(t.title)));
        const extraTopics: Topic[] = customTopics
          .filter(
            (t) =>
              t.subjectSlug === subject.slug &&
              t.unitId === unit.id &&
              !seenTopics.has(normalizeCurriculumTitle(t.title))
          )
          .map((t, idx) => ({
            id: t.id,
            subjectSlug: t.subjectSlug,
            unitId: t.unitId,
            order: unit.topics.length + idx + 1,
            title: t.title,
            description: t.description,
            source: 'custom' as const,
            outcomes: [],
          }));
        return { ...unit, topics: [...unit.topics, ...extraTopics] };
      });
      const topics = units.flatMap((u) => u.topics);
      return {
        ...subject,
        units,
        topics,
        unitCount: units.length,
        topicCount: topics.length,
      };
    });
  }, [customTopics]);

  const answersByQuestionId = useMemo(() => {
    const map = new Map<string, FirestoreStudentAnswer>();
    answers.forEach((a) => map.set(a.questionId, a));
    return map;
  }, [answers]);

  const stats = useMemo(() => {
    const validIds = new Set(questions.map((q) => q.id));
    let solved = 0;
    let correct = 0;
    let wrongPending = 0;
    answers.forEach((a) => {
      if (!validIds.has(a.questionId)) return;
      solved += 1;
      if (a.isCorrect) correct += 1;
      if (a.needsReview) wrongPending += 1;
    });
    return { solved, correct, wrongPending };
  }, [questions, answers]);

  const subjectCounts = useMemo(() => {
    const map = new Map<string, number>();
    questions.forEach((q) => {
      map.set(q.subjectSlug, (map.get(q.subjectSlug) ?? 0) + 1);
    });
    return map;
  }, [questions]);

  const handleAnswerSaved = useCallback((saved: FirestoreStudentAnswer) => {
    setAnswers((prev) => {
      const next = prev.filter((item) => item.questionId !== saved.questionId);
      next.push(saved);
      return next;
    });
  }, []);

  const handleTestResultSaved = useCallback((saved: FirestoreTestResult) => {
    setTestResults((prev) => [saved, ...prev.filter((item) => item.id !== saved.id)]);
  }, []);

  const refreshCredits = useCallback(async () => {
    if (!uid) return;
    const [cSettings, cWallet, cLedger] = await Promise.all([
      getCreditSettings().catch(() => ({ ...DEFAULT_CREDIT_SETTINGS })),
      getCreditWallet(uid).catch(() => ({
        uid,
        totalGranted: 0,
        totalUsed: 0,
        balance: 0,
      })),
      listMyCreditLedger(uid).catch(() => []),
    ]);
    setCreditSettings(cSettings);
    setCreditWallet(cWallet);
    setCreditLedger(cLedger);
  }, [uid]);

  const handleCreditConsumed = useCallback(
    (balance: number, totalUsed?: number, totalGranted?: number) => {
      setCreditWallet((prev) => ({
        ...prev,
        uid: uid ?? prev.uid,
        balance,
        totalUsed: typeof totalUsed === 'number' ? totalUsed : prev.totalUsed,
        totalGranted: typeof totalGranted === 'number' ? totalGranted : prev.totalGranted,
      }));
      if (uid) {
        listMyCreditLedger(uid)
          .then(setCreditLedger)
          .catch(() => {});
      }
    },
    [uid]
  );

  const handleStartTestAttempt = useCallback(
    async (
      test: FirestoreTestSheet,
      overrides?: { durationMinutes?: number; allowResultView?: boolean; creditCost?: number }
    ) => {
      if (startingTestId) return;
      const testQuestions = test.questionIds
        .map((id) => questions.find((q) => q.id === id))
        .filter((q): q is FirestoreQuestion => Boolean(q));
      if (testQuestions.length === 0) {
        setTestCodeError('Bu testte erişilebilir açık soru bulunamadı.');
        return;
      }
      setTestCodeError(null);
      setCreditWarning(null);

      if (user && creditSettings.enabled && creditSettings.testChargingEnabled) {
        setStartingTestId(test.id);
        try {
          const res = await consumeCreditOnServer(user, 'test', test.id);
          if (!res.ok) {
            setCreditWarning(res.message);
            setTestCodeError(res.message);
            return;
          }
          if (res.charged) {
            handleCreditConsumed(res.balance, res.totalUsed, res.totalGranted);
          }
        } catch {
          const msg = 'Kredi kontrolü sırasında bir bağlantı hatası oluştu. Lütfen tekrar deneyin.';
          setCreditWarning(msg);
          setTestCodeError(msg);
          return;
        } finally {
          setStartingTestId(null);
        }
      }

      const effectiveTest: FirestoreTestSheet = {
        ...test,
        durationMinutes:
          typeof overrides?.durationMinutes === 'number' && overrides.durationMinutes > 0
            ? overrides.durationMinutes
            : test.durationMinutes,
        creditCost:
          typeof overrides?.creditCost === 'number' ? overrides.creditCost : test.creditCost,
      };

      setSolverSession(null);
      setActiveTestAttempt({
        key: `test-${test.id}-${Date.now()}`,
        test: effectiveTest,
        questions: testQuestions,
        allowResultView: overrides?.allowResultView ?? true,
      });
    },
    [questions, startingTestId, user, creditSettings.enabled, creditSettings.testChargingEnabled, handleCreditConsumed]
  );

  const assignmentAllowResultMap = useMemo(() => {
    const map = new Map<string, boolean>();
    assignedTests.forEach((a) => {
      if (!map.has(a.testId)) {
        map.set(a.testId, a.allowResultView !== false);
      }
    });
    return map;
  }, [assignedTests]);

  const solvedTestIds = useMemo(() => {
    return new Set(testResults.map((r) => r.testId));
  }, [testResults]);

  const handleOpenTestByCode = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setTestCodeError(null);
    setCreditWarning(null);
    if (!testCodeInput.trim()) {
      setTestCodeError('Lütfen öğretmeninizin paylaştığı test kodunu girin.');
      return;
    }
    setTestCodeBusy(true);
    try {
      const foundTest = await getTestByShareCode(testCodeInput);
      const testQuestions = foundTest.questionIds
        .map((id) => questions.find((q) => q.id === id))
        .filter((q): q is FirestoreQuestion => Boolean(q));
      if (testQuestions.length === 0) {
        setTestCodeError('Bu testteki sorular henüz öğrencilere açık değil veya silinmiş.');
        return;
      }

      if (user && creditSettings.enabled && creditSettings.testChargingEnabled) {
        const res = await consumeCreditOnServer(user, 'test', foundTest.id);
        if (!res.ok) {
          setCreditWarning(res.message);
          setTestCodeError(res.message);
          return;
        }
        if (res.charged) {
          handleCreditConsumed(res.balance, res.totalUsed, res.totalGranted);
        }
      }

      setTestCodeInput('');
      setSolverSession(null);
      setActiveTestAttempt({
        key: `code-${foundTest.id}-${Date.now()}`,
        test: foundTest,
        questions: testQuestions,
      });
    } catch (err) {
      setTestCodeError(err instanceof Error ? err.message : 'Test açılamadı. Kodu kontrol edip tekrar deneyin.');
    } finally {
      setTestCodeBusy(false);
    }
  };

  const handleStartSolving = useCallback(
    (title: string, queue: FirestoreQuestion[], startIndex = 0, returnTab?: StudentTab) => {
      if (queue.length === 0) return;
      setSolverSession({
        key: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        title,
        questions: queue,
        initialIndex: startIndex,
        returnTab: returnTab ?? activeTab,
      });
    },
    [activeTab]
  );

  const handleStartRandom = useCallback(
    (pool: FirestoreQuestion[], title: string, returnTab?: StudentTab) => {
      const chosen = pickRandomQuestion(pool, answersByQuestionId);
      if (!chosen) return;
      setSolverSession({
        key: `rnd-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        title,
        questions: [chosen],
        initialIndex: 0,
        returnTab: returnTab ?? activeTab,
      });
    },
    [answersByQuestionId, activeTab]
  );

  const openBankWithSubject = (slug: string) => {
    setSolverSession(null);
    setBankInitialSubject(slug);
    setBankSessionKey((prev) => prev + 1);
    setActiveTab('soru-bankasi');
  };

  const handleSaveProfile = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!uid) return;
    setProfileError(null);
    setProfileMessage(null);

    if (firstName.trim().length < 2) {
      setProfileError('Ad alanı en az 2 karakter olmalıdır.');
      return;
    }
    if (lastName.trim().length < 2) {
      setProfileError('Soyad alanı en az 2 karakter olmalıdır.');
      return;
    }

    setProfileSaving(true);
    try {
      await updateStudentProfile(uid, firstName, lastName, schoolName, className);
      await refreshProfile();
      setProfileDraft(null);
      setProfileMessage('Hesap bilgileriniz güncellendi.');
    } catch {
      setProfileError('Bilgiler kaydedilemedi. Lütfen tekrar deneyin.');
    } finally {
      setProfileSaving(false);
    }
  };

  const handleRedeemCode = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!uid) return;
    setAccessCodeError(null);
    setAccessCodeSuccess(null);
    if (!accessCodeInput.trim()) {
      setAccessCodeError('Lütfen yöneticinizin verdiği kullanım kodunu girin.');
      return;
    }
    setAccessCodeBusy(true);
    try {
      await redeemAccessCodeForStudent(uid, user?.email, accessCodeInput);
      setAccessCodeInput('');
      setAccessCodeSuccess('Kullanım kodunuz doğrulandı! Öğrenci paneli açılıyor...');
      await refreshProfile();
    } catch (err) {
      setAccessCodeError(err instanceof Error ? err.message : 'Kullanım kodu doğrulanamadı.');
    } finally {
      setAccessCodeBusy(false);
    }
  };

  const handleSendResetEmail = async () => {
    if (!user?.email) return;
    setProfileError(null);
    setProfileMessage(null);
    setResetLoading(true);
    try {
      await sendStudentPasswordReset(user.email);
      setProfileMessage('Şifre sıfırlama bağlantısı e-posta adresinize gönderildi.');
    } catch (err) {
      setProfileError(mapAuthErrorMessage(err));
    } finally {
      setResetLoading(false);
    }
  };

  if (!authReady) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F6F8FC]">
        <div className="flex items-center gap-3 text-sm font-medium text-[#0B1F3A]">
          <Loader2 className="w-5 h-5 animate-spin text-[#1D4ED8]" aria-hidden="true" />
          <span>Öğrenci paneli hazırlanıyor...</span>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6 bg-[#F6F8FC]">
        <div className="max-w-md w-full p-8 rounded-2xl bg-white border border-slate-200 text-center space-y-5">
          <div className="w-12 h-12 rounded-xl bg-[#1D4ED8] text-white flex items-center justify-center mx-auto">
            <GraduationCap className="w-6 h-6" aria-hidden="true" />
          </div>
          <h1 className="font-display text-2xl font-bold text-[#0B1F3A]">Öğrenci Girişi Gerekli</h1>
          <p className="text-sm text-slate-600 leading-relaxed">
            Öğrenci paneline erişmek için e-posta ve şifrenizle giriş yapın veya yeni hesap oluşturun.
          </p>
          <div className="flex flex-col gap-2.5">
            <Link
              href="/ogrenci-girisi"
              className="inline-flex items-center justify-center min-h-[46px] px-5 py-2.5 rounded-xl bg-[#0B1F3A] text-white text-sm font-semibold hover:bg-[#1D4ED8]"
            >
              Öğrenci Girişi / Kayıt Ol
            </Link>
            <Link
              href="/"
              className="inline-flex items-center justify-center min-h-[42px] px-5 py-2 rounded-xl text-sm font-medium text-slate-600 hover:bg-slate-100"
            >
              Ana Sayfaya Dön
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (!isStudent && hasTeacherAccess) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6 bg-[#F6F8FC]">
        <div className="max-w-md w-full p-8 rounded-2xl bg-white border border-slate-200 text-center space-y-5">
          <div className="w-12 h-12 rounded-xl bg-[#0B1F3A] text-white flex items-center justify-center mx-auto">
            <GraduationCap className="w-6 h-6" aria-hidden="true" />
          </div>
          <h1 className="font-display text-2xl font-bold text-[#0B1F3A]">Öğretmen Hesabıyla Oturum Açtınız</h1>
          <p className="text-sm text-slate-600 leading-relaxed">
            Bu alan öğrenci hesapları içindir. Öğretmen yönetim panelinden devam edebilirsiniz.
          </p>
          <div className="flex flex-col gap-2.5">
            <Link
              href="/ogretmen-paneli"
              className="inline-flex items-center justify-center min-h-[46px] px-5 py-2.5 rounded-xl bg-[#0B1F3A] text-white text-sm font-semibold hover:bg-[#1D4ED8]"
            >
              Öğretmen Paneline Git
            </Link>
            <Link
              href="/"
              className="inline-flex items-center justify-center min-h-[42px] px-5 py-2 rounded-xl text-sm font-medium text-slate-600 hover:bg-slate-100"
            >
              Ana Sayfaya Dön
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (isStudent && !isStudentAccessActive) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6 bg-[#F6F8FC]">
        <div className="max-w-md w-full p-8 rounded-2xl bg-white border border-slate-200 space-y-5">
          <div className={`w-12 h-12 rounded-xl text-white flex items-center justify-center mx-auto ${studentAccessExpired ? 'bg-red-600' : 'bg-[#1D4ED8]'}`}>
            <KeyRound className="w-6 h-6" aria-hidden="true" />
          </div>
          <div className="text-center space-y-2">
            <h1 className="font-display text-2xl font-bold text-[#0B1F3A]">
              {studentAccessExpired ? 'Kullanım Kodunuzun Süresi Doldu' : 'Kullanım Kodu Gerekli'}
            </h1>
            <p className="text-sm text-slate-600 leading-relaxed">
              {studentAccessExpired
                ? 'Mevcut kullanım kodunuzun geçerlilik süresi sona erdi. Sisteme devam edebilmek için yöneticinizden yeni bir kullanım kodu alıp aşağıya girin.'
                : 'Sistemi kullanabilmek için yöneticinizin size verdiği kullanım kodunu bir kez girmeniz gerekir. Doğru kod girildikten sonra süresi dolana kadar tekrar sorulmaz.'}
            </p>
          </div>

          {accessCodeError && (
            <div role="alert" className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{accessCodeError}</span>
            </div>
          )}
          {accessCodeSuccess && (
            <div role="status" className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-700" aria-hidden="true" />
              <span>{accessCodeSuccess}</span>
            </div>
          )}

          <form onSubmit={handleRedeemCode} className="space-y-3">
            <div>
              <label htmlFor="access-code-input" className="block text-xs font-semibold text-slate-600 mb-1.5">
                Kullanım Kodu
              </label>
              <input
                id="access-code-input"
                type="text"
                autoComplete="off"
                value={accessCodeInput}
                onChange={(e) => setAccessCodeInput(e.target.value.toUpperCase())}
                placeholder="LGS7-XXXX-XXXX"
                className="w-full min-h-[46px] px-4 py-2.5 rounded-xl border border-slate-300 font-mono text-sm uppercase tracking-wider text-center text-[#0B1F3A] focus:outline-none focus:border-[#1D4ED8]"
              />
            </div>
            <button
              type="submit"
              disabled={accessCodeBusy}
              className="w-full min-h-[46px] px-5 py-2.5 rounded-xl bg-[#0B1F3A] text-white text-sm font-semibold hover:bg-[#1D4ED8] disabled:opacity-60 flex items-center justify-center gap-2"
            >
              {accessCodeBusy && <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />}
              <span>Kodu Doğrula ve Giriş Yap</span>
            </button>
          </form>

          <div className="flex items-center justify-between pt-3 border-t border-slate-100 text-xs">
            <Link href="/" className="text-slate-600 hover:text-[#0B1F3A]">
              Ana Sayfaya Dön
            </Link>
            <button
              type="button"
              onClick={() => void signOutAll().then(() => router.push('/'))}
              className="font-semibold text-red-700 hover:underline"
            >
              Çıkış Yap
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (isStudent && isStudentFullyRestricted) {
    const startText = userProfile?.restrictionStart?.toDate
      ? userProfile.restrictionStart.toDate().toLocaleDateString('tr-TR')
      : null;
    const endText = userProfile?.restrictionEnd?.toDate
      ? userProfile.restrictionEnd.toDate().toLocaleDateString('tr-TR')
      : null;

    return (
      <div className="min-h-screen flex items-center justify-center p-6 bg-[#F6F8FC]">
        <div className="max-w-md w-full p-8 rounded-2xl bg-white border border-slate-200 text-center space-y-5">
          <div className="w-12 h-12 rounded-xl bg-red-600 text-white flex items-center justify-center mx-auto">
            <Lock className="w-6 h-6" aria-hidden="true" />
          </div>
          <h1 className="font-display text-2xl font-bold text-[#0B1F3A]">Hesabınız Geçici Olarak Kısıtlandı</h1>
          <p className="text-sm text-slate-600 leading-relaxed">
            Yönetici tarafından belirlenen tarih aralığında öğrenci paneline erişiminiz kısıtlanmıştır.
          </p>
          {(startText || endText) && (
            <p className="text-xs font-semibold text-red-800 bg-red-50 border border-red-200 rounded-lg px-3.5 py-2">
              Kısıtlama Tarihleri: {startText ?? '—'} / {endText ?? '—'}
            </p>
          )}
          {userProfile?.restrictionReason && (
            <p className="text-xs text-slate-600">Gerekçe: {userProfile.restrictionReason}</p>
          )}
          <div className="flex flex-col gap-2.5">
            <button
              type="button"
              onClick={() => void signOutAll().then(() => router.push('/'))}
              className="inline-flex items-center justify-center min-h-[46px] px-5 py-2.5 rounded-xl bg-[#0B1F3A] text-white text-sm font-semibold hover:bg-[#1D4ED8]"
            >
              Çıkış Yap
            </button>
            <Link href="/" className="inline-flex items-center justify-center min-h-[42px] px-5 py-2 rounded-xl text-sm font-medium text-slate-600 hover:bg-slate-100">
              Ana Sayfaya Dön
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const visibleMenuItems = MENU_ITEMS.filter((item) => {
    if (item.key === 'dersler' && !studentPermissions.canViewSubjects) return false;
    if (item.key === 'soru-bankasi' && !studentPermissions.canUseQuestionBank) return false;
    if (item.key === 'yeni-nesil' && !studentPermissions.canUseNextGen) return false;
    if (item.key === 'yanlis-defteri' && !studentPermissions.canUseWrongNotebook) return false;
    if (item.key === 'testler' && !studentPermissions.canViewTests) return false;
    return true;
  });

  const displayName = userProfile?.displayName || user.displayName || user.email?.split('@')[0] || 'Öğrenci';
  const activeTitle = activeTestAttempt
    ? activeTestAttempt.test.title
    : solverSession
      ? solverSession.title
      : MENU_ITEMS.find((item) => item.key === activeTab)?.label ?? 'Genel Bakış';

  const sidebarContent = (
    <div className="h-full flex flex-col bg-[#0B1F3A] text-slate-100">
      <div className="px-6 py-5 border-b border-[#18355E] flex items-center justify-between gap-2">
        <Link href="/" className="font-display text-[17px] font-bold tracking-tight text-white whitespace-nowrap">
          7. Sınıf LGS
        </Link>
        <button
          type="button"
          onClick={() => setSidebarOpen(false)}
          aria-label="Menüyü kapat"
          className="lg:hidden w-9 h-9 rounded-lg flex items-center justify-center text-slate-300 hover:bg-white/10"
        >
          <X className="w-5 h-5" aria-hidden="true" />
        </button>
      </div>

      <nav aria-label="Öğrenci Panel Menüsü" className="flex-1 px-3 py-5 space-y-1 overflow-y-auto">
        {visibleMenuItems.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.key && !solverSession;
          const showWrongCount = item.key === 'yanlis-defteri' && stats.wrongPending > 0;
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => {
                setSolverSession(null);
                setActiveTestAttempt(null);
                setActiveTab(item.key);
                setSidebarOpen(false);
              }}
              className={`w-full min-h-[44px] px-3.5 py-2.5 rounded-xl flex items-center justify-between gap-3 text-sm font-medium transition-colors text-left ${
                active ? 'bg-[#1D4ED8] text-white' : 'text-slate-300 hover:text-white hover:bg-white/10'
              }`}
            >
              <span className="flex items-center gap-3 min-w-0">
                <Icon className="w-4 h-4 shrink-0" aria-hidden={true} />
                <span className="truncate">{item.label}</span>
              </span>
              {showWrongCount && (
                <span className="font-mono text-[11px] font-bold px-1.5 py-0.5 rounded bg-red-500/90 text-white shrink-0">
                  {stats.wrongPending}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      <div className="px-3 py-4 border-t border-[#18355E] space-y-3">
        <div className="px-3 py-2 text-xs text-slate-300 truncate">
          <p className="font-semibold text-white truncate">{displayName}</p>
          <p className="text-slate-400 truncate">Öğrenci Hesabı</p>
        </div>
        <button
          type="button"
          onClick={() => void signOutAll().then(() => router.push('/'))}
          className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl flex items-center gap-3 text-sm font-medium text-slate-200 hover:text-white hover:bg-red-500/20"
        >
          <LogOut className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>Çıkış Yap</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#F6F8FC] text-[#0B1F3A]">
      <aside className="hidden lg:block fixed inset-y-0 left-0 w-[260px] z-40">{sidebarContent}</aside>

      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="w-[268px] max-w-[82vw] h-full shadow-xl">{sidebarContent}</div>
          <button
            type="button"
            aria-label="Menüyü kapat"
            onClick={() => setSidebarOpen(false)}
            className="flex-1 bg-slate-900/45"
          />
        </div>
      )}

      <div className="flex-1 lg:pl-[260px] min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 h-16 bg-white/95 backdrop-blur-md border-b border-slate-200/90 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Menüyü aç"
              className="lg:hidden inline-flex items-center justify-center w-10 h-10 rounded-lg text-[#0B1F3A] hover:bg-slate-100"
            >
              <Menu className="w-5 h-5" aria-hidden="true" />
            </button>
            <h1 className="font-display text-lg font-bold text-[#0B1F3A] truncate">{activeTitle}</h1>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            {dataLoading && <Loader2 className="w-4 h-4 animate-spin text-[#1D4ED8]" aria-hidden="true" />}
            <Link href="/" className="text-xs sm:text-sm font-medium text-slate-600 hover:text-[#1D4ED8] whitespace-nowrap">
              Ana Sayfa
            </Link>
          </div>
        </header>

        <div className="flex-1 p-4 sm:p-6 lg:p-8 max-w-6xl w-full mx-auto space-y-6">
          {isStudentRestrictionActive && !isStudentFullyRestricted && (
            <div role="status" className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-xs sm:text-sm text-amber-950 flex items-start gap-2.5">
              <ShieldAlert className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" aria-hidden="true" />
              <div>
                <p className="font-bold">Tarih Aralıklı Kısıtlama Uyarısı</p>
                <p className="mt-0.5 text-amber-900">
                  {userProfile?.restrictionReason || 'Yöneticiniz belirli modüllerde kısıtlama tanımlamış olabilir.'}
                </p>
              </div>
            </div>
          )}

          {dataError && (
            <div role="alert" className="p-4 rounded-xl bg-red-50 border border-red-200 text-sm text-red-700 flex items-center gap-2.5">
              <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{dataError}</span>
            </div>
          )}

          {creditWarning && (
            <div
              role="alert"
              className="p-4 rounded-xl bg-amber-50 border border-amber-300 text-sm text-amber-950 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div className="flex items-start gap-2.5">
                <Coins className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <p className="font-bold">Kredi Uyarısı</p>
                  <p className="mt-0.5 text-amber-900">{creditWarning}</p>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    setCreditWarning(null);
                    setSolverSession(null);
                    setActiveTestAttempt(null);
                    setActiveTab('kredilerim');
                  }}
                  className="px-3 py-1.5 rounded-lg bg-[#0B1F3A] text-white text-xs font-semibold hover:bg-[#1D4ED8] whitespace-nowrap"
                >
                  Kredilerim
                </button>
                <button
                  type="button"
                  onClick={() => setCreditWarning(null)}
                  aria-label="Uyarıyı kapat"
                  className="p-1.5 rounded-lg text-amber-800 hover:bg-amber-100"
                >
                  <X className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            </div>
          )}

          {activeTestAttempt ? (
            <TestAttemptSolver
              key={activeTestAttempt.key}
              uid={user.uid}
              studentName={displayName}
              studentClassName={userProfile?.className}
              test={activeTestAttempt.test}
              questions={activeTestAttempt.questions}
              subjectNameMap={SUBJECT_NAME_MAP}
              onAnswerSynced={handleAnswerSaved}
              onResultSaved={handleTestResultSaved}
              onReportQuestion={(q) => setReportingQuestion(q)}
              allowResultView={activeTestAttempt.allowResultView ?? true}
              onExit={() => {
                setActiveTestAttempt(null);
                setActiveTab('testler');
              }}
            />
          ) : solverSession ? (
            <QuestionSolver
              key={solverSession.key}
              uid={user.uid}
              sessionTitle={solverSession.title}
              questions={solverSession.questions}
              allQuestions={questions}
              initialIndex={solverSession.initialIndex}
              subjectNameMap={SUBJECT_NAME_MAP}
              onAnswerSaved={handleAnswerSaved}
              onReportQuestion={(q) => setReportingQuestion(q)}
              onStartSimilar={(title, similarQs) =>
                handleStartSolving(title, similarQs, 0, solverSession.returnTab)
              }
              onExit={() => {
                const target = solverSession.returnTab;
                setSolverSession(null);
                setActiveTab(target);
              }}
              onPickRandom={() => handleStartRandom(questions, 'Rastgele Soru Havuzu', 'soru-bankasi')}
              onRetryWrong={(wrongQs) =>
                handleStartSolving('Yanlışlar · Tekrar Çözüm', wrongQs, 0, 'yanlis-defteri')
              }
              firebaseUser={user}
              creditSettings={creditSettings}
              creditBalance={creditWallet.balance}
              onCreditConsumed={handleCreditConsumed}
              onInsufficientCredits={(msg) => setCreditWarning(msg)}
            />
          ) : (
            <>
              {activeTab === 'genel-bakis' && (
                <div className="space-y-6">
                  <div className="p-6 sm:p-8 rounded-2xl bg-white border border-slate-200/90 flex flex-col md:flex-row md:items-center justify-between gap-5">
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wider text-[#1D4ED8]">Hoş Geldin</p>
                      <h2 className="mt-1 font-display text-2xl sm:text-3xl font-bold text-[#0B1F3A]">
                        {displayName}
                      </h2>
                      <p className="mt-2 text-sm text-slate-600 max-w-2xl leading-relaxed">
                        Ders, ünite ve konu seçerek soruları tek tek çözebilir, ayrıntılı çözümleri inceleyebilir ve yanlış yaptığın soruları Yanlış Defteri&apos;nden tekrar edebilirsin.
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-2.5 shrink-0">
                      <button
                        type="button"
                        disabled={questions.length === 0}
                        onClick={() => handleStartRandom(questions, 'Rastgele Soru Havuzu', 'soru-bankasi')}
                        className="inline-flex items-center gap-2 min-h-[44px] px-5 py-2.5 rounded-xl bg-[#1D4ED8] text-white text-sm font-semibold hover:bg-[#0B1F3A] disabled:opacity-50 whitespace-nowrap"
                      >
                        <Shuffle className="w-4 h-4" aria-hidden="true" />
                        <span>Rastgele Soru Çöz</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => openBankWithSubject('')}
                        className="inline-flex items-center gap-2 min-h-[44px] px-5 py-2.5 rounded-xl bg-[#0B1F3A] text-white text-sm font-semibold hover:bg-[#1D4ED8] whitespace-nowrap"
                      >
                        <Database className="w-4 h-4" aria-hidden="true" />
                        <span>Soru Bankası</span>
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    <div className="p-5 rounded-2xl bg-white border border-slate-200/90">
                      <p className="text-xs font-semibold text-slate-500">Açık Soru Havuzu</p>
                      <p className="mt-2 font-display text-3xl font-bold text-[#0B1F3A]">{questions.length}</p>
                    </div>
                    <div className="p-5 rounded-2xl bg-white border border-slate-200/90">
                      <p className="text-xs font-semibold text-slate-500">Çözdüğüm Soru</p>
                      <p className="mt-2 font-display text-3xl font-bold text-[#1D4ED8]">{stats.solved}</p>
                    </div>
                    <div className="p-5 rounded-2xl bg-white border border-slate-200/90">
                      <p className="text-xs font-semibold text-slate-500">Doğru Cevap</p>
                      <p className="mt-2 font-display text-3xl font-bold text-emerald-700">{stats.correct}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setActiveTab('yanlis-defteri')}
                      className="p-5 rounded-2xl bg-white border border-slate-200/90 hover:border-red-300 text-left transition-colors"
                    >
                      <p className="text-xs font-semibold text-slate-500">Yanlış Defteri</p>
                      <p className="mt-2 font-display text-3xl font-bold text-red-700">{stats.wrongPending}</p>
                    </button>
                  </div>

                  {creditSettings.enabled && (
                    <button
                      type="button"
                      onClick={() => setActiveTab('kredilerim')}
                      className="w-full p-5 rounded-2xl bg-[#EFF4FF] border border-[#BFDBFE] hover:border-[#1D4ED8] flex flex-wrap items-center justify-between gap-4 text-left transition-colors"
                    >
                      <div className="flex items-center gap-3">
                        <span className="w-10 h-10 rounded-xl bg-[#1D4ED8] text-white flex items-center justify-center shrink-0">
                          <Coins className="w-5 h-5" aria-hidden="true" />
                        </span>
                        <div>
                          <p className="text-xs font-semibold uppercase tracking-wide text-[#1D4ED8]">
                            Kalan Kredi Bakiyesi
                          </p>
                          <p className="text-xs text-slate-600 mt-0.5">
                            Toplam {creditWallet.totalGranted} · Kullanılan {creditWallet.totalUsed}
                          </p>
                        </div>
                      </div>
                      <p className="font-display text-3xl font-bold text-[#0B1F3A] tabular-nums">
                        {creditWallet.balance}
                      </p>
                    </button>
                  )}

                  <div className="p-6 rounded-2xl bg-white border border-slate-200/90 space-y-4">
                    <div className="flex items-center justify-between gap-3">
                      <h3 className="font-display text-lg font-bold text-[#0B1F3A]">Derslere Göre Soru Dağılımı</h3>
                      <button
                        type="button"
                        onClick={() => openBankWithSubject('')}
                        className="text-xs sm:text-sm font-semibold text-[#1D4ED8] hover:text-[#0B1F3A]"
                      >
                        Tüm Sorular
                      </button>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                      {mergedSubjects.map((subject) => (
                        <button
                          key={subject.slug}
                          type="button"
                          onClick={() => openBankWithSubject(subject.slug)}
                          className="p-4 rounded-xl border border-slate-200 hover:border-[#1D4ED8] bg-[#F8FAFD] text-left transition-colors"
                        >
                          <p className="font-semibold text-sm text-[#0B1F3A]">{subject.name}</p>
                          <p className="mt-1 text-xs text-slate-600">
                            {subjectCounts.get(subject.slug) ?? 0} açık soru · {subject.unitCount} ünite
                          </p>
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {activeTab === 'basari-analizi' && (
                <StudentAnalyticsTab
                  subjects={mergedSubjects}
                  questions={questions}
                  answers={answers}
                  testResults={testResults}
                  onStartSolving={(title, queue, startIdx) =>
                    handleStartSolving(title, queue, startIdx, 'basari-analizi')
                  }
                  onGoToQuestionBank={() => openBankWithSubject('')}
                />
              )}

              {activeTab === 'dersler' && studentPermissions.canViewSubjects && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {mergedSubjects.map((subject) => (
                    <div
                      key={subject.slug}
                      className="p-6 rounded-2xl bg-white border border-slate-200/90 flex flex-col justify-between gap-4"
                    >
                      <div>
                        <h2 className="font-display text-lg font-bold text-[#0B1F3A]">{subject.name}</h2>
                        <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">{subject.summary}</p>
                        <p className="mt-3 text-xs font-medium text-slate-500">
                          {subject.unitCount} ünite · {subject.topicCount} konu · {subjectCounts.get(subject.slug) ?? 0} soru
                        </p>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => openBankWithSubject(subject.slug)}
                          className="min-h-[40px] px-4 py-2 rounded-lg bg-[#0B1F3A] text-white text-xs sm:text-sm font-semibold hover:bg-[#1D4ED8]"
                        >
                          Soru Çözmeye Başla
                        </button>
                        <Link
                          href={`/soru-bankasi/${subject.slug}`}
                          className="min-h-[40px] inline-flex items-center px-4 py-2 rounded-lg border border-slate-300 text-xs sm:text-sm font-semibold text-[#0B1F3A] hover:bg-slate-50"
                        >
                          Müfredat Sayfası
                        </Link>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {activeTab === 'soru-bankasi' && studentPermissions.canUseQuestionBank && (
                <StudentQuestionBank
                  key={`${bankInitialSubject}-${bankSessionKey}`}
                  subjects={mergedSubjects}
                  questions={questions}
                  answersByQuestionId={answersByQuestionId}
                  initialSubjectSlug={bankInitialSubject}
                  allowNextGen={studentPermissions.canUseNextGen}
                  onStartSolving={(title, queue, startIdx) =>
                    handleStartSolving(title, queue, startIdx, 'soru-bankasi')
                  }
                  onStartRandom={(pool, title) => handleStartRandom(pool, title, 'soru-bankasi')}
                />
              )}

              {activeTab === 'yeni-nesil' && studentPermissions.canUseNextGen && (
                <StudentQuestionBank
                  key={`ng-${bankInitialSubject}-${bankSessionKey}`}
                  subjects={mergedSubjects}
                  questions={questions}
                  answersByQuestionId={answersByQuestionId}
                  initialSubjectSlug={bankInitialSubject}
                  defaultTypeFilter="next_gen"
                  allowNextGen
                  onStartSolving={(title, queue, startIdx) =>
                    handleStartSolving(title, queue, startIdx, 'yeni-nesil')
                  }
                  onStartRandom={(pool, title) => handleStartRandom(pool, title, 'yeni-nesil')}
                />
              )}

              {activeTab === 'soru-gecmisim' && (
                <StudentQuestionHistoryTab
                  questions={questions}
                  answersByQuestionId={answersByQuestionId}
                  testResults={testResults}
                  myReports={myReports}
                  subjectNameMap={SUBJECT_NAME_MAP}
                  onStartSolving={(title, queue, startIdx) =>
                    handleStartSolving(title, queue, startIdx, 'soru-gecmisim')
                  }
                  onReportQuestion={(q) => setReportingQuestion(q)}
                />
              )}

              {activeTab === 'yanlis-defteri' && studentPermissions.canUseWrongNotebook && (
                <WrongNotebookTab
                  questions={questions}
                  answersByQuestionId={answersByQuestionId}
                  subjectNameMap={SUBJECT_NAME_MAP}
                  onStartSolving={(title, queue, startIdx) =>
                    handleStartSolving(title, queue, startIdx, 'yanlis-defteri')
                  }
                />
              )}

              {activeTab === 'testler' && studentPermissions.canViewTests && (
                <div className="space-y-6">
                  {/* Test Kodu ile Giriş */}
                  <div className="p-6 rounded-2xl bg-white border border-slate-200/90 space-y-4">
                    <div>
                      <h2 className="font-display text-lg font-bold text-[#0B1F3A] flex items-center gap-2">
                        <KeyRound className="w-4 h-4 text-[#1D4ED8]" aria-hidden="true" />
                        <span>Test Kodu ile Teste Gir</span>
                      </h2>
                      <p className="mt-1 text-xs sm:text-sm text-slate-500">
                        Öğretmeninizin paylaştığı benzersiz test kodunu (örn: TST-ABCD-1234) girerek size açılan testi hemen çözün.
                      </p>
                    </div>
                    <form onSubmit={handleOpenTestByCode} className="flex flex-col sm:flex-row gap-2.5">
                      <input
                        type="text"
                        autoComplete="off"
                        value={testCodeInput}
                        onChange={(e) => setTestCodeInput(e.target.value.toUpperCase())}
                        placeholder="TST-XXXX-XXXX"
                        className="flex-1 min-h-[44px] px-4 py-2 rounded-xl border border-slate-300 font-mono text-sm uppercase tracking-wider text-[#0B1F3A] focus:outline-none focus:border-[#1D4ED8]"
                      />
                      <button
                        type="submit"
                        disabled={testCodeBusy}
                        className="inline-flex items-center justify-center gap-2 min-h-[44px] px-6 py-2 rounded-xl bg-[#1D4ED8] text-white text-sm font-semibold hover:bg-[#0B1F3A] disabled:opacity-60 whitespace-nowrap"
                      >
                        {testCodeBusy && <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />}
                        <span>Testi Aç</span>
                      </button>
                    </form>
                    {testCodeError && (
                      <p role="alert" className="flex items-center gap-2 text-xs sm:text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg px-3.5 py-2">
                        <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                        <span>{testCodeError}</span>
                      </p>
                    )}
                  </div>

                  {/* Bana Atanan Testler */}
                  {assignedTests.length > 0 && (
                    <div className="space-y-3">
                      <h3 className="font-display text-base font-bold text-[#0B1F3A]">
                        Bana Atanan Testler ({assignedTests.length})
                      </h3>
                      {assignedTests.map((assignment) => {
                        const matchedTest = tests.find((t) => t.id === assignment.testId);
                        const startMs = assignment.startAt?.toMillis?.() ?? 0;
                        const endMs = assignment.endAt?.toMillis?.() ?? 0;
                        const isUpcoming = startMs > 0 && nowMs > 0 && nowMs < startMs;
                        const isExpired = endMs > 0 && nowMs > 0 && nowMs > endMs;
                        const isSolved = solvedTestIds.has(assignment.testId);
                        const effectiveCost =
                          typeof assignment.creditCost === 'number'
                            ? assignment.creditCost
                            : typeof matchedTest?.creditCost === 'number'
                              ? matchedTest.creditCost
                              : creditSettings.testCreditCost;
                        const availableCount = matchedTest
                          ? matchedTest.questionIds.filter((id) => questions.some((q) => q.id === id)).length
                          : 0;
                        const canStart = Boolean(matchedTest) && !isUpcoming && !isExpired && availableCount > 0;

                        return (
                          <article
                            key={assignment.id}
                            className="p-5 sm:p-6 rounded-2xl bg-[#F8FAFD] border-2 border-blue-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                          >
                            <div className="space-y-1.5">
                              <div className="flex flex-wrap items-center gap-2 text-xs">
                                <span className="px-2 py-0.5 rounded bg-[#1D4ED8] text-white font-semibold">
                                  Atanan Test
                                </span>
                                {isSolved && (
                                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-50 text-emerald-800 border border-emerald-200 font-semibold">
                                    <CheckCircle2 className="w-3 h-3" aria-hidden={true} />
                                    <span>Çözüldü</span>
                                  </span>
                                )}
                                {isUpcoming && (
                                  <span className="px-2 py-0.5 rounded bg-amber-50 text-amber-800 border border-amber-200 font-semibold">
                                    Henüz Başlamadı
                                  </span>
                                )}
                                {isExpired && (
                                  <span className="px-2 py-0.5 rounded bg-red-50 text-red-700 border border-red-200 font-semibold">
                                    Süresi Doldu
                                  </span>
                                )}
                                {assignment.allowResultView === false && (
                                  <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-600 border border-slate-200 font-semibold">
                                    Sonuç Gizli
                                  </span>
                                )}
                                {creditSettings.enabled && creditSettings.testChargingEnabled && (
                                  <span
                                    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded font-semibold ${
                                      effectiveCost > 0
                                        ? 'bg-amber-50 text-amber-800 border border-amber-200'
                                        : 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                                    }`}
                                  >
                                    <Coins className="w-3 h-3" aria-hidden={true} />
                                    <span>{effectiveCost > 0 ? `${effectiveCost} Kredi` : 'Ücretsiz'}</span>
                                  </span>
                                )}
                              </div>
                              <h2 className="font-display text-lg font-bold text-[#0B1F3A]">
                                {assignment.testTitle}
                              </h2>
                              {assignment.note && (
                                <p className="text-sm text-slate-600 leading-relaxed">{assignment.note}</p>
                              )}
                              <p className="text-xs text-slate-500">
                                {assignment.durationMinutes} dakika · {assignment.assignedByName}
                                {assignment.startAt?.toDate && ` · Başlangıç: ${assignment.startAt.toDate().toLocaleString('tr-TR')}`}
                                {assignment.endAt?.toDate && ` · Son Teslim: ${assignment.endAt.toDate().toLocaleString('tr-TR')}`}
                              </p>
                            </div>
                            <button
                              type="button"
                              disabled={!canStart || startingTestId === assignment.testId}
                              onClick={() => {
                                if (!matchedTest) return;
                                void handleStartTestAttempt(matchedTest, {
                                  durationMinutes: assignment.durationMinutes,
                                  allowResultView: assignment.allowResultView,
                                  creditCost: assignment.creditCost,
                                });
                              }}
                              className="inline-flex items-center justify-center gap-2 min-h-[42px] px-5 py-2 rounded-xl bg-[#1D4ED8] text-white text-sm font-semibold hover:bg-[#0B1F3A] disabled:opacity-45 whitespace-nowrap shrink-0"
                            >
                              {startingTestId === assignment.testId && (
                                <Loader2 className="w-4 h-4 animate-spin" aria-hidden={true} />
                              )}
                              <span>
                                {!matchedTest
                                  ? 'Test Erişilemez'
                                  : isUpcoming
                                    ? 'Henüz Başlamadı'
                                    : isExpired
                                      ? 'Süresi Doldu'
                                      : isSolved
                                        ? 'Tekrar Çöz'
                                        : 'Testi Çöz'}
                              </span>
                            </button>
                          </article>
                        );
                      })}
                    </div>
                  )}

                  {/* Yayınlanan Testler */}
                  <div className="space-y-3">
                    <h3 className="font-display text-base font-bold text-[#0B1F3A]">Yayınlanan Testler</h3>
                    {tests.length === 0 ? (
                      <div className="p-10 rounded-2xl bg-white border border-slate-200/90 text-center text-sm text-slate-600">
                        Henüz yayınlanmış bir test bulunmuyor.
                      </div>
                    ) : (
                      tests.map((test) => {
                        const scheduleStatus = getTestScheduleStatus(test, nowMs);
                        const hasSchedule = Boolean(test.startAt || test.endAt);
                        const canStart = scheduleStatus === 'active';
                        const startText = test.startAt?.toDate ? test.startAt.toDate().toLocaleString('tr-TR') : null;
                        const endText = test.endAt?.toDate ? test.endAt.toDate().toLocaleString('tr-TR') : null;
                        const testQuestionsCount = test.questionIds.filter((id) =>
                          questions.some((q) => q.id === id)
                        ).length;

                        return (
                          <article
                            key={test.id}
                            className="p-5 sm:p-6 rounded-2xl bg-white border border-slate-200/90 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                          >
                            <div className="space-y-1.5">
                              <div className="flex flex-wrap items-center gap-2 text-xs">
                                <span className="font-semibold text-[#1D4ED8]">
                                  {SUBJECT_NAME_MAP.get(test.subjectSlug) ?? test.subjectSlug}
                                </span>
                                {test.shareCode && (
                                  <span className="font-mono px-1.5 py-0.5 rounded bg-slate-100 text-slate-700 border border-slate-200">
                                    {test.shareCode}
                                  </span>
                                )}
                                {hasSchedule && (
                                  <span
                                    className={`px-1.5 py-0.5 rounded font-semibold ${
                                      scheduleStatus === 'active'
                                        ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                                        : scheduleStatus === 'upcoming'
                                          ? 'bg-amber-50 text-amber-800 border border-amber-200'
                                          : 'bg-red-50 text-red-700 border border-red-200'
                                    }`}
                                  >
                                    {scheduleStatus === 'active'
                                      ? 'Açık'
                                      : scheduleStatus === 'upcoming'
                                        ? 'Henüz Başlamadı'
                                        : 'Süresi Doldu'}
                                  </span>
                                )}
                                {creditSettings.enabled &&
                                  creditSettings.testChargingEnabled &&
                                  (() => {
                                    const cost =
                                      typeof test.creditCost === 'number'
                                        ? test.creditCost
                                        : creditSettings.testCreditCost;
                                    return (
                                      <span
                                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded font-semibold ${
                                          cost > 0
                                            ? 'bg-amber-50 text-amber-800 border border-amber-200'
                                            : 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                                        }`}
                                      >
                                        <Coins className="w-3 h-3" aria-hidden="true" />
                                        <span>{cost > 0 ? `${cost} Kredi` : 'Ücretsiz'}</span>
                                      </span>
                                    );
                                  })()}
                              </div>
                              <h2 className="font-display text-lg font-bold text-[#0B1F3A]">{test.title}</h2>
                              {test.description && (
                                <p className="text-sm text-slate-600 leading-relaxed">{test.description}</p>
                              )}
                              <p className="text-xs text-slate-500">
                                {test.questionCount} soru · {test.durationMinutes} dakika · {test.ownerName}
                                {hasSchedule && ` · ${startText ?? 'Hemen'} → ${endText ?? 'Süresiz'}`}
                              </p>
                            </div>
                            <button
                              type="button"
                              disabled={!canStart || testQuestionsCount === 0 || startingTestId === test.id}
                              onClick={() => void handleStartTestAttempt(test)}
                              className="inline-flex items-center justify-center gap-2 min-h-[42px] px-5 py-2 rounded-xl bg-[#0B1F3A] text-white text-sm font-semibold hover:bg-[#1D4ED8] disabled:opacity-45 disabled:hover:bg-[#0B1F3A] whitespace-nowrap shrink-0"
                            >
                              {startingTestId === test.id && (
                                <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                              )}
                              <span>
                                {!canStart
                                  ? scheduleStatus === 'upcoming'
                                    ? 'Henüz Başlamadı'
                                    : 'Süresi Doldu'
                                  : 'Testi Çöz'}
                              </span>
                            </button>
                          </article>
                        );
                      })
                    )}
                  </div>

                  {/* Geçmiş Test Sonuçlarım */}
                  {testResults.length > 0 && (
                    <div className="p-6 rounded-2xl bg-white border border-slate-200/90 space-y-4">
                      <h3 className="font-display text-base font-bold text-[#0B1F3A]">Geçmiş Test Sonuçlarım</h3>
                      <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse text-sm">
                          <thead>
                            <tr className="border-b border-slate-200 text-xs text-slate-500">
                              <th className="py-2 pr-3 font-semibold">Test</th>
                              <th className="py-2 px-3 font-semibold text-center">D / Y / B</th>
                              <th className="py-2 px-3 font-semibold text-center">Puan</th>
                              <th className="py-2 pl-3 font-semibold">Tarih</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100">
                            {testResults.map((res) => {
                              const hideResult = assignmentAllowResultMap.get(res.testId) === false;
                              return (
                                <tr key={res.id}>
                                  <td className="py-2.5 pr-3 font-medium text-[#0B1F3A]">
                                    {res.testTitle}
                                    {res.shareCode && (
                                      <span className="ml-2 font-mono text-[11px] text-slate-400">
                                        {res.shareCode}
                                      </span>
                                    )}
                                  </td>
                                  <td className="py-2.5 px-3 text-center font-mono text-xs tabular-nums">
                                    {hideResult ? (
                                      <span className="text-slate-400 font-sans">Sonuç gizli</span>
                                    ) : (
                                      <>
                                        <span className="text-emerald-700 font-semibold">{res.correctCount}</span> /{' '}
                                        <span className="text-red-700 font-semibold">{res.wrongCount}</span> /{' '}
                                        <span className="text-slate-500">{res.blankCount}</span>
                                      </>
                                    )}
                                  </td>
                                  <td className="py-2.5 px-3 text-center font-mono font-bold text-[#1D4ED8]">
                                    {hideResult ? (
                                      <span className="text-xs font-sans font-medium text-slate-400">Gizli</span>
                                    ) : (
                                      `%${res.scorePercent}`
                                    )}
                                  </td>
                                  <td className="py-2.5 pl-3 text-xs text-slate-500 whitespace-nowrap">
                                    {res.submittedAt?.toDate ? res.submittedAt.toDate().toLocaleString('tr-TR') : '—'}
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {activeTab === 'haftalik-plan' && (
                <StudentWeeklyPlanTab
                  uid={user.uid}
                  displayName={displayName}
                  className={userProfile?.className}
                  plans={weeklyPlans}
                  allQuestions={questions}
                  answersByQuestionId={answersByQuestionId}
                  onStartQuestions={(title, qs) => handleStartSolving(title, qs, 0, 'haftalik-plan')}
                />
              )}

              {activeTab === 'kredilerim' && (
                <StudentCreditsTab
                  settings={creditSettings}
                  wallet={creditWallet}
                  ledger={creditLedger}
                  onRefresh={refreshCredits}
                />
              )}

              {activeTab === 'profil' && (
                <div className="max-w-xl p-6 sm:p-8 rounded-2xl bg-white border border-slate-200/90 space-y-6">
                  <div>
                    <h2 className="font-display text-xl font-bold text-[#0B1F3A]">Hesap Bilgilerim</h2>
                    <p className="mt-1 text-sm text-slate-600">
                      E-posta adresiniz: <span className="font-medium text-[#0B1F3A]">{user.email}</span>
                    </p>
                  </div>

                  {profileError && (
                    <div role="alert" className="flex items-start gap-2.5 text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg px-3.5 py-2.5">
                      <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                      <span>{profileError}</span>
                    </div>
                  )}

                  {profileMessage && (
                    <div role="status" className="flex items-start gap-2.5 text-sm text-emerald-900 bg-emerald-50 border border-emerald-200 rounded-lg px-3.5 py-2.5">
                      <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-700" aria-hidden="true" />
                      <span>{profileMessage}</span>
                    </div>
                  )}

                  <form onSubmit={handleSaveProfile} className="space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                      <div>
                        <label htmlFor="profile-first-name" className="block text-sm font-medium text-[#0B1F3A] mb-1.5">
                          Ad
                        </label>
                        <input
                          id="profile-first-name"
                          type="text"
                          maxLength={LIMITS.FIRST_NAME_MAX}
                          value={firstName}
                          onChange={(e) => setProfileDraft({ firstName: e.target.value, lastName, schoolName, className })}
                          className="w-full min-h-[44px] px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm text-[#0B1F3A] focus:outline-none focus:border-[#1D4ED8]"
                        />
                      </div>
                      <div>
                        <label htmlFor="profile-last-name" className="block text-sm font-medium text-[#0B1F3A] mb-1.5">
                          Soyad
                        </label>
                        <input
                          id="profile-last-name"
                          type="text"
                          maxLength={LIMITS.LAST_NAME_MAX}
                          value={lastName}
                          onChange={(e) => setProfileDraft({ firstName, lastName: e.target.value, schoolName, className })}
                          className="w-full min-h-[44px] px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm text-[#0B1F3A] focus:outline-none focus:border-[#1D4ED8]"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                      <div>
                        <label htmlFor="profile-class-name" className="block text-sm font-medium text-[#0B1F3A] mb-1.5">
                          Sınıf / Şube
                        </label>
                        <select
                          id="profile-class-name"
                          value={className}
                          onChange={(e) => setProfileDraft({ firstName, lastName, schoolName, className: e.target.value })}
                          className="w-full min-h-[44px] px-3.5 py-2.5 rounded-lg border border-slate-300 bg-white text-sm text-[#0B1F3A] focus:outline-none focus:border-[#1D4ED8]"
                        >
                          <option value="">Seçilmedi</option>
                          {DEFAULT_CLASS_OPTIONS.map((cls) => (
                            <option key={cls} value={cls}>
                              {cls}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label htmlFor="profile-school-name" className="block text-sm font-medium text-[#0B1F3A] mb-1.5">
                          Okul (İsteğe bağlı)
                        </label>
                        <input
                          id="profile-school-name"
                          type="text"
                          maxLength={LIMITS.SCHOOL_NAME_MAX}
                          value={schoolName}
                          onChange={(e) => setProfileDraft({ firstName, lastName, schoolName: e.target.value, className })}
                          placeholder="Okulunuzun adı"
                          className="w-full min-h-[44px] px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm text-[#0B1F3A] focus:outline-none focus:border-[#1D4ED8]"
                        />
                      </div>
                    </div>

                    {userProfile?.activeAccessCode && (
                      <div className="p-3.5 rounded-xl bg-emerald-50/70 border border-emerald-200 text-xs text-emerald-950 flex flex-wrap items-center justify-between gap-2">
                        <span>
                          Aktif Kullanım Kodu: <strong className="font-mono">{userProfile.activeAccessCode}</strong>
                        </span>
                        {userProfile.accessExpiresAt?.toDate && (
                          <span>
                            Son Geçerlilik: <strong>{userProfile.accessExpiresAt.toDate().toLocaleDateString('tr-TR')}</strong>
                          </span>
                        )}
                      </div>
                    )}

                    <button
                      type="submit"
                      disabled={profileSaving}
                      className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#0B1F3A] text-white text-sm font-semibold hover:bg-[#1D4ED8] disabled:opacity-60 inline-flex items-center gap-2"
                    >
                      {profileSaving && <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />}
                      <span>Bilgileri Kaydet</span>
                    </button>
                  </form>

                  <div className="pt-5 border-t border-slate-100 space-y-3">
                    <p className="text-sm font-semibold text-[#0B1F3A]">Şifre İşlemleri</p>
                    <p className="text-xs text-slate-600 leading-relaxed">
                      Şifrenizi değiştirmek için kayıtlı e-posta adresinize güvenli sıfırlama bağlantısı gönderebilirsiniz.
                    </p>
                    <button
                      type="button"
                      disabled={resetLoading}
                      onClick={() => void handleSendResetEmail()}
                      className="min-h-[42px] px-4 py-2 rounded-xl border border-slate-300 text-sm font-semibold text-[#0B1F3A] hover:bg-slate-50 inline-flex items-center gap-2 disabled:opacity-60"
                    >
                      {resetLoading ? (
                        <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                      ) : (
                        <Mail className="w-4 h-4" aria-hidden="true" />
                      )}
                      <span>Şifre Sıfırlama Bağlantısı Gönder</span>
                    </button>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>

      <ReportQuestionModal
        key={reportingQuestion?.id ?? 'closed'}
        user={user}
        question={reportingQuestion}
        onClose={() => setReportingQuestion(null)}
        onSubmitted={() => {
          if (uid) {
            listMyQuestionReports(uid)
              .then(setMyReports)
              .catch(() => {});
          }
        }}
      />
    </div>
  );
}
