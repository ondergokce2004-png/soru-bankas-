'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  BarChart3,
  BookOpenCheck,
  CalendarDays,
  ClipboardList,
  Clock,
  Coins,
  Database,
  Eye,
  FilePlus2,
  FileStack,
  FileUp,
  Flag,
  KeyRound,
  LayoutDashboard,
  Layers,
  Loader2,
  LogOut,
  Menu,
  Send,
  Settings,
  ShieldCheck,
  Sparkles,
  UserCog,
  Users,
  X,
} from 'lucide-react';
import { useFirebase } from '@/components/providers/FirebaseProvider';
import { SUBJECTS } from '@/lib/data/subjects';
import {
  listCurriculumGradesFromFirestore,
  listCurriculumSubjectsFromFirestore,
  listCurriculumUnitsFromFirestore,
  listCustomOutcomesFromFirestore,
  listCustomTopicsFromFirestore,
  listMyQuestions,
  listMyTests,
  listPublicQuestions,
  listQuestionReportsForStaff,
  listTestQuestionUsage,
  type FirestoreCurriculumGrade,
  type FirestoreCurriculumSubject,
  type FirestoreCurriculumUnit,
  type FirestoreCustomOutcome,
  type FirestoreCustomTopic,
  type FirestoreQuestion,
  type FirestoreQuestionReport,
  type FirestoreTestQuestionUsage,
  type FirestoreTestSheet,
} from '@/lib/firebase/firestore-service';
import type { Subject } from '@/lib/types';
import { mergeCurriculumTree } from '@/lib/data/curriculum/grades';
import OverviewTab from './OverviewTab';
import QuestionFormTab from './QuestionFormTab';
import BulkImportTab from './BulkImportTab';
import QuestionsListTab from './QuestionsListTab';
import TestBuilderTab, { type UsedQuestionInfo } from './TestBuilderTab';
import MyTestsTab from './MyTestsTab';
import StudyGroupsTab from './StudyGroupsTab';
import TestAssignmentsTab from './TestAssignmentsTab';
import WeeklyPlanTab from './WeeklyPlanTab';
import StudentResultsTab from './StudentResultsTab';
import CurriculumTab from './CurriculumTab';
import QuestionReportsTab from './QuestionReportsTab';
import AccountSettingsTab from './AccountSettingsTab';
import TeacherManagementTab from './admin/TeacherManagementTab';
import StudentClassManagementTab from './admin/StudentClassManagementTab';
import AccessCodesTab from './admin/AccessCodesTab';
import DemoManagementTab from './admin/DemoManagementTab';
import CreditManagementTab from './admin/CreditManagementTab';

type TabKey =
  | 'genel-bakis'
  | 'yeni-soru'
  | 'toplu-aktar'
  | 'sorularim'
  | 'soru-bankasi'
  | 'yeni-nesil'
  | 'test-olustur'
  | 'testlerim'
  | 'test-gonder'
  | 'calisma-gruplari'
  | 'haftalik-plan'
  | 'ogrenci-sonuclari'
  | 'bildirimler'
  | 'mufredat'
  | 'yonetim-ogretmenler'
  | 'yonetim-siniflar'
  | 'yonetim-kodlar'
  | 'yonetim-krediler'
  | 'yonetim-demo'
  | 'ayarlar';

interface MenuItem {
  key: TabKey;
  label: string;
  icon: React.ComponentType<{ className?: string; 'aria-hidden'?: boolean }>;
  adminOnly?: boolean;
}

const MENU_ITEMS: MenuItem[] = [
  { key: 'genel-bakis', label: 'Genel Bakış', icon: LayoutDashboard },
  { key: 'yeni-soru', label: 'Yeni Soru Ekle', icon: FilePlus2 },
  { key: 'toplu-aktar', label: 'Toplu Soru Aktar', icon: FileUp },
  { key: 'sorularim', label: 'Sorularım', icon: BookOpenCheck },
  { key: 'soru-bankasi', label: 'Soru Bankası', icon: Database },
  { key: 'yeni-nesil', label: 'Yeni Nesil Sorular', icon: Sparkles },
  { key: 'test-olustur', label: 'Test Oluştur', icon: FileStack },
  { key: 'testlerim', label: 'Oluşturduğum Testler', icon: ClipboardList },
  { key: 'test-gonder', label: 'Test Gönder & Takip', icon: Send },
  { key: 'calisma-gruplari', label: 'Çalışma Grupları', icon: Users },
  { key: 'haftalik-plan', label: 'Haftalık Çalışma Planı', icon: CalendarDays },
  { key: 'ogrenci-sonuclari', label: 'Öğrenci Sonuçları', icon: BarChart3 },
  { key: 'bildirimler', label: 'Yanlış Soru Bildirimleri', icon: Flag },
  { key: 'mufredat', label: 'Ders ve Konu Yönetimi', icon: Layers },
  { key: 'yonetim-ogretmenler', label: 'Öğretmen Yönetimi', icon: UserCog, adminOnly: true },
  { key: 'yonetim-siniflar', label: 'Sınıflar & Öğrenciler', icon: Users, adminOnly: true },
  { key: 'yonetim-kodlar', label: 'Kullanım Kodları', icon: KeyRound, adminOnly: true },
  { key: 'yonetim-krediler', label: 'Kredi Yönetimi', icon: Coins, adminOnly: true },
  { key: 'yonetim-demo', label: 'Demo İçerik Yönetimi', icon: Eye, adminOnly: true },
  { key: 'ayarlar', label: 'Hesap Ayarları', icon: Settings },
];

export default function TeacherDashboard() {
  const router = useRouter();
  const {
    user,
    userRole,
    authReady,
    isStudent,
    isFirebaseAdmin,
    adminSession,
    hasTeacherAccess,
    teacherApprovalStatus,
    teacherPermissions,
    signInWithGoogle,
    signOutAll,
  } = useFirebase();

  const isAdminUi = Boolean(isFirebaseAdmin || adminSession);

  const [activeTab, setActiveTab] = useState<TabKey>('genel-bakis');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [editingQuestion, setEditingQuestion] = useState<FirestoreQuestion | null>(null);
  const [preselectedSendTestId, setPreselectedSendTestId] = useState<string | null>(null);
  const [myQuestions, setMyQuestions] = useState<FirestoreQuestion[]>([]);
  const [publicQuestions, setPublicQuestions] = useState<FirestoreQuestion[]>([]);
  const [myTests, setMyTests] = useState<FirestoreTestSheet[]>([]);
  const [customGrades, setCustomGrades] = useState<FirestoreCurriculumGrade[]>([]);
  const [customSubjects, setCustomSubjects] = useState<FirestoreCurriculumSubject[]>([]);
  const [customUnits, setCustomUnits] = useState<FirestoreCurriculumUnit[]>([]);
  const [customTopics, setCustomTopics] = useState<FirestoreCustomTopic[]>([]);
  const [customOutcomes, setCustomOutcomes] = useState<FirestoreCustomOutcome[]>([]);
  const [questionReports, setQuestionReports] = useState<FirestoreQuestionReport[]>([]);
  const [testUsageRecords, setTestUsageRecords] = useState<FirestoreTestQuestionUsage[]>([]);
  const [dataLoading, setDataLoading] = useState(false);
  const [dataError, setDataError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const uid = user?.uid ?? null;

  const loadFirestoreData = useCallback(async () => {
    if (!uid) return;
    setDataLoading(true);
    setDataError(null);
    try {
      const [mine, pub, tests, grades, subjects, units, topics, outcomes, reports, usage] =
        await Promise.all([
          listMyQuestions(uid),
          listPublicQuestions(),
          listMyTests(uid),
          listCurriculumGradesFromFirestore().catch(() => []),
          listCurriculumSubjectsFromFirestore().catch(() => []),
          listCurriculumUnitsFromFirestore().catch(() => []),
          listCustomTopicsFromFirestore(),
          listCustomOutcomesFromFirestore(),
          listQuestionReportsForStaff().catch(() => []),
          listTestQuestionUsage().catch(() => []),
        ]);
      setMyQuestions(mine);
      setPublicQuestions(pub);
      setMyTests(tests);
      setCustomGrades(grades);
      setCustomSubjects(subjects);
      setCustomUnits(units);
      setCustomTopics(topics);
      setCustomOutcomes(outcomes);
      setQuestionReports(reports);
      setTestUsageRecords(usage);
    } catch {
      setDataError('Firestore verileri alınırken bir sorun oluştu. Hesabınızın doğrulandığından ve onaylandığından emin olun.');
    } finally {
      setDataLoading(false);
    }
  }, [uid]);

  useEffect(() => {
    if (!authReady || !uid || !hasTeacherAccess) return;
    let active = true;
    Promise.all([
      listMyQuestions(uid),
      listPublicQuestions(),
      listMyTests(uid),
      listCurriculumGradesFromFirestore().catch(() => []),
      listCurriculumSubjectsFromFirestore().catch(() => []),
      listCurriculumUnitsFromFirestore().catch(() => []),
      listCustomTopicsFromFirestore(),
      listCustomOutcomesFromFirestore(),
      listQuestionReportsForStaff().catch(() => []),
      listTestQuestionUsage().catch(() => []),
    ])
      .then(([mine, pub, tests, grades, subjects, units, topics, outcomes, reports, usage]) => {
        if (!active) return;
        setMyQuestions(mine);
        setPublicQuestions(pub);
        setMyTests(tests);
        setCustomGrades(grades);
        setCustomSubjects(subjects);
        setCustomUnits(units);
        setCustomTopics(topics);
        setCustomOutcomes(outcomes);
        setQuestionReports(reports);
        setTestUsageRecords(usage);
        setDataError(null);
      })
      .catch(() => {
        if (!active) return;
        setDataError('Firestore verileri alınırken bir sorun oluştu.');
      })
      .finally(() => {
        if (active) setDataLoading(false);
      });
    return () => {
      active = false;
    };
  }, [authReady, uid, hasTeacherAccess]);

  const openReportsCount = useMemo(
    () => questionReports.filter((r) => r.status === 'open' || r.status === 'reviewing').length,
    [questionReports]
  );

  const usedQuestionMap = useMemo(() => {
    const map = new Map<string, UsedQuestionInfo>();
    for (const rec of testUsageRecords) {
      map.set(rec.questionId, {
        usedCount: Math.max(1, rec.usedCount || 1),
        testTitles: rec.testTitle ? [rec.testTitle] : [],
      });
    }
    // Also merge loaded myTests so tests created before usage tracking existed are recognized.
    for (const test of myTests) {
      for (const qId of test.questionIds ?? []) {
        const existing = map.get(qId);
        if (existing) {
          if (test.title && !existing.testTitles.includes(test.title)) {
            existing.testTitles.push(test.title);
            if (existing.usedCount < existing.testTitles.length) {
              existing.usedCount = existing.testTitles.length;
            }
          }
        } else {
          map.set(qId, {
            usedCount: 1,
            testTitles: test.title ? [test.title] : [],
          });
        }
      }
    }
    return map;
  }, [testUsageRecords, myTests]);

  const mergedTree = useMemo(() => {
    return mergeCurriculumTree({
      customGrades: customGrades.map((g) => ({
        id: g.id,
        level: g.level,
        label: g.label,
        description: g.description,
        order: g.order,
        isActive: g.isActive,
        source: 'custom' as const,
      })),
      customSubjects: customSubjects.map((s) => ({
        id: s.id,
        slug: s.slug,
        name: s.name,
        shortName: s.shortName,
        code: s.code,
        summary: s.summary,
        iconKey: s.iconKey,
        unitLabel: s.unitLabel,
        gradeLevels: s.gradeLevels,
        isActive: s.isActive,
      })),
      customUnits: customUnits.map((u) => ({
        id: u.id,
        gradeLevel: u.gradeLevel,
        subjectSlug: u.subjectSlug,
        order: u.order,
        kind: u.kind,
        title: u.title,
      })),
      customTopics: customTopics.map((t) => ({
        id: t.id,
        gradeLevel: t.gradeLevel ?? 7,
        subjectSlug: t.subjectSlug,
        unitId: t.unitId,
        order: 0,
        title: t.title,
        description: t.description,
        subtopics: t.subtopics,
        source: 'custom' as const,
      })),
      customOutcomes: customOutcomes.map((o) => ({
        id: o.id,
        gradeLevel: o.gradeLevel ?? 7,
        subjectSlug: o.subjectSlug,
        unitId: o.unitId,
        topicId: o.topicId,
        code: o.code,
        text: o.text,
        source: 'custom' as const,
      })),
    });
  }, [customGrades, customSubjects, customUnits, customTopics, customOutcomes]);

  const mergedSubjects: Subject[] = useMemo(() => {
    return mergedTree.subjectsByGrade[7] ?? SUBJECTS;
  }, [mergedTree]);

  const allAccessibleQuestions = useMemo(() => {
    const map = new Map<string, FirestoreQuestion>();
    myQuestions.forEach((q) => map.set(q.id, q));
    publicQuestions.forEach((q) => { if (!map.has(q.id)) map.set(q.id, q); });
    return Array.from(map.values());
  }, [myQuestions, publicQuestions]);

  const visibleMenuItems = useMemo(() => {
    return MENU_ITEMS.filter((item) => {
      if (item.adminOnly && !isAdminUi) return false;
      if (!isAdminUi) {
        if ((item.key === 'yeni-soru' || item.key === 'toplu-aktar') && !teacherPermissions.canAddQuestion) return false;
        if ((item.key === 'sorularim' || item.key === 'soru-bankasi' || item.key === 'yeni-nesil') && !teacherPermissions.canViewBank) return false;
        if ((item.key === 'test-olustur' || item.key === 'testlerim' || item.key === 'test-gonder' || item.key === 'ogrenci-sonuclari') && !teacherPermissions.canCreateTest) return false;
        if (item.key === 'mufredat' && !teacherPermissions.canManageCurriculum) return false;
      }
      return true;
    });
  }, [isAdminUi, teacherPermissions]);

  if (!authReady) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F6F8FC]">
        <div className="flex items-center gap-3 text-sm font-medium text-[#0B1F3A]">
          <Loader2 className="w-5 h-5 animate-spin text-[#1D4ED8]" aria-hidden="true" />
          <span>Panel hazırlanıyor...</span>
        </div>
      </div>
    );
  }

  if (!hasTeacherAccess) {
    const isUnapprovedTeacher = Boolean(user && userRole === 'teacher' && teacherApprovalStatus !== 'approved');
    const title = isStudent
      ? 'Bu Sayfaya Erişim Yetkiniz Yok'
      : isUnapprovedTeacher
      ? teacherApprovalStatus === 'pending'
        ? 'Yönetici Onayı Bekleniyor'
        : teacherApprovalStatus === 'rejected'
        ? 'Başvurunuz Reddedildi'
        : 'Hesabınız Askıya Alındı'
      : 'Öğretmen Girişi Gerekli';
    const message = isStudent
      ? 'Öğrenci hesapları öğretmen yönetim paneline erişemez; soru ekleme, düzenleme veya silme işlemi yapamaz.'
      : isUnapprovedTeacher
      ? teacherApprovalStatus === 'pending'
        ? 'Öğretmen kaydınız başarıyla alındı. Sisteme erişebilmeniz için yönetici onayı bekleniyor. Onay verildikten sonra sayfayı yenileyerek panele girebilirsiniz.'
        : teacherApprovalStatus === 'rejected'
        ? 'Öğretmenlik başvurunuz yönetici tarafından onaylanmadı. Detaylı bilgi için yöneticinizle iletişime geçin.'
        : 'Öğretmen hesabınız geçici olarak askıya alınmış durumda. Lütfen yöneticinizle iletişime geçin.'
      : 'Öğretmen yönetim paneline erişmek için lütfen giriş yapın.';

    return (
      <div className="min-h-screen flex items-center justify-center p-6 bg-[#F6F8FC]">
        <div className="max-w-md w-full p-8 rounded-2xl bg-white border border-slate-200 text-center space-y-5">
          <div className={`w-12 h-12 rounded-xl text-white flex items-center justify-center mx-auto ${isStudent || isUnapprovedTeacher ? 'bg-amber-600' : 'bg-[#0B1F3A]'}`}>
            {isUnapprovedTeacher ? <Clock className="w-6 h-6" aria-hidden="true" /> : <ShieldCheck className="w-6 h-6" aria-hidden="true" />}
          </div>
          <h1 className="font-display text-2xl font-bold text-[#0B1F3A]">{title}</h1>
          <p className="text-sm text-slate-600 leading-relaxed">{message}</p>
          <div className="flex flex-col gap-2.5">
            {isStudent ? (
              <Link href="/ogrenci-paneli" className="inline-flex items-center justify-center min-h-[46px] px-5 py-2.5 rounded-xl bg-[#0B1F3A] text-white text-sm font-semibold hover:bg-[#1D4ED8]">
                Öğrenci Paneline Dön
              </Link>
            ) : isUnapprovedTeacher ? (
              <button
                type="button"
                onClick={() => void signOutAll().then(() => router.push('/'))}
                className="inline-flex items-center justify-center min-h-[46px] px-5 py-2.5 rounded-xl bg-[#0B1F3A] text-white text-sm font-semibold hover:bg-[#1D4ED8]"
              >
                Çıkış Yap
              </button>
            ) : (
              <Link href="/ogretmen-girisi" className="inline-flex items-center justify-center min-h-[46px] px-5 py-2.5 rounded-xl bg-[#0B1F3A] text-white text-sm font-semibold hover:bg-[#1D4ED8]">
                Öğretmen Girişi Sayfasına Git
              </Link>
            )}
            <Link href="/" className="inline-flex items-center justify-center min-h-[42px] px-5 py-2 rounded-xl text-sm font-medium text-slate-600 hover:bg-slate-100">
              Ana Sayfaya Dön
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const activeTitle = MENU_ITEMS.find((item) => item.key === activeTab)?.label ?? 'Genel Bakış';

  const sidebarContent = (
    <div className="h-full flex flex-col bg-[#0B1F3A] text-slate-100">
      <div className="px-6 py-5 border-b border-[#18355E] flex items-center justify-between gap-2">
        <Link href="/" className="font-display text-[17px] font-bold tracking-tight text-white whitespace-nowrap">7. Sınıf LGS</Link>
        <button type="button" onClick={() => setSidebarOpen(false)} aria-label="Menüyü kapat" className="lg:hidden w-9 h-9 rounded-lg flex items-center justify-center text-slate-300 hover:bg-white/10">
          <X className="w-5 h-5" aria-hidden="true" />
        </button>
      </div>
      <nav aria-label="Öğretmen Panel Menüsü" className="flex-1 px-3 py-5 space-y-1 overflow-y-auto">
        {visibleMenuItems.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.key;
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => {
                setActiveTab(item.key);
                if (item.key !== 'yeni-soru') setEditingQuestion(null);
                setNotice(null);
                setSidebarOpen(false);
              }}
              className={`w-full min-h-[44px] px-3.5 py-2.5 rounded-xl flex items-center gap-3 text-sm font-medium transition-colors text-left ${active ? 'bg-[#1D4ED8] text-white' : 'text-slate-300 hover:text-white hover:bg-white/10'}`}
            >
              <Icon className="w-4 h-4 shrink-0" aria-hidden={true} />
              <span className="truncate flex-1">{item.label}</span>
              {item.key === 'bildirimler' && openReportsCount > 0 && (
                <span className="px-2 py-0.5 rounded-full bg-red-500 text-white text-[11px] font-bold leading-none shrink-0">
                  {openReportsCount}
                </span>
              )}
            </button>
          );
        })}
      </nav>
      <div className="px-3 py-4 border-t border-[#18355E] space-y-3">
        <div className="px-3 py-2 text-xs text-slate-300 truncate">
          <p className="font-semibold text-white truncate">{user?.displayName || adminSession?.username || 'Öğretmen'}</p>
          <p className="text-slate-400 truncate">{isAdminUi ? 'Tam Yetkili Yönetici' : 'Onaylı Öğretmen Hesabı'}</p>
        </div>
        <button type="button" onClick={() => void signOutAll().then(() => router.push('/'))} className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl flex items-center gap-3 text-sm font-medium text-slate-200 hover:text-white hover:bg-red-500/20">
          <LogOut className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>Çıkış Yap</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#F6F8FC] text-[#0B1F3A]">
      <aside className="hidden lg:block fixed inset-y-0 left-0 w-[268px] z-40 print:hidden">{sidebarContent}</aside>
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex print:hidden">
          <div className="w-[272px] max-w-[82vw] h-full shadow-xl">{sidebarContent}</div>
          <button type="button" aria-label="Menüyü kapat" onClick={() => setSidebarOpen(false)} className="flex-1 bg-slate-900/45" />
        </div>
      )}
      <div className="flex-1 lg:pl-[268px] min-w-0 flex flex-col print:pl-0">
        <header className="sticky top-0 z-30 h-16 bg-white/95 backdrop-blur-md border-b border-slate-200/90 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4 print:hidden">
          <div className="flex items-center gap-3 min-w-0">
            <button type="button" onClick={() => setSidebarOpen(true)} aria-label="Menüyü aç" className="lg:hidden inline-flex items-center justify-center w-10 h-10 rounded-lg text-[#0B1F3A] hover:bg-slate-100">
              <Menu className="w-5 h-5" aria-hidden="true" />
            </button>
            <h1 className="font-display text-lg font-bold text-[#0B1F3A] truncate">{activeTitle}</h1>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            {dataLoading && <Loader2 className="w-4 h-4 animate-spin text-[#1D4ED8]" aria-hidden="true" />}
            <Link href="/" className="text-xs sm:text-sm font-medium text-slate-600 hover:text-[#1D4ED8] whitespace-nowrap">Siteye Dön</Link>
          </div>
        </header>

        <div className="flex-1 p-4 sm:p-6 lg:p-8 max-w-6xl w-full mx-auto space-y-6">
          {!user && adminSession && (
            <div className="p-4 sm:p-5 rounded-2xl bg-[#EFF4FF] border border-[#BFDBFE] flex flex-col sm:flex-row sm:items-center justify-between gap-4 print:hidden">
              <div className="text-sm text-[#0B1F3A]">
                <p className="font-semibold">Yönetici oturumunuz aktif ({adminSession.username})</p>
                <p className="mt-0.5 text-slate-600">Firebase Firestore verilerini canlı okumak ve yönetmek için Google hesabınızı bağlayın.</p>
              </div>
              <button type="button" onClick={() => void signInWithGoogle()} className="min-h-[42px] px-4 py-2 rounded-xl bg-[#0B1F3A] text-white text-xs sm:text-sm font-semibold hover:bg-[#1D4ED8] whitespace-nowrap shrink-0">Google ile Bağlan</button>
            </div>
          )}

          {dataError && <div role="alert" className="p-4 rounded-xl bg-red-50 border border-red-200 text-sm text-red-700">{dataError}</div>}
          {notice && (
            <div role="status" className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-sm text-emerald-900 flex items-center justify-between gap-3">
              <span className="font-medium">{notice}</span>
              <button type="button" onClick={() => setNotice(null)} aria-label="Bildirimi kapat" className="text-emerald-800 hover:text-emerald-950">
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          )}

          {activeTab === 'genel-bakis' && <OverviewTab questions={myQuestions} tests={myTests} onNavigate={(tab) => setActiveTab(tab as TabKey)} />}
          {activeTab === 'yeni-soru' && (isAdminUi || teacherPermissions.canAddQuestion) && (
            <QuestionFormTab
              key={editingQuestion?.id ?? 'new'}
              subjects={mergedSubjects}
              grades={mergedTree.grades}
              subjectsByGrade={mergedTree.subjectsByGrade}
              firebaseUser={user}
              isAdmin={isFirebaseAdmin}
              editingQuestion={editingQuestion}
              onSaved={async (warningMessage) => {
                const wasEditing = Boolean(editingQuestion);
                setEditingQuestion(null);
                await loadFirestoreData();
                if (wasEditing) {
                  setNotice(warningMessage ?? 'Soru ve görsel bilgileri Firestore üzerinde başarıyla güncellendi.');
                  setActiveTab('sorularim');
                }
              }}
              onCancelEdit={() => {
                setEditingQuestion(null);
                setNotice(null);
                setActiveTab('sorularim');
              }}
              onGoToMyQuestions={() => {
                setEditingQuestion(null);
                setNotice(null);
                setActiveTab('sorularim');
              }}
              onGoToCurriculum={() => {
                setEditingQuestion(null);
                setNotice(null);
                setActiveTab('mufredat');
              }}
            />
          )}
          {activeTab === 'toplu-aktar' && (isAdminUi || teacherPermissions.canAddQuestion) && (
            <BulkImportTab
              subjects={mergedSubjects}
              existingQuestions={allAccessibleQuestions}
              firebaseUser={user}
              onApproved={loadFirestoreData}
            />
          )}
          {activeTab === 'sorularim' && (isAdminUi || teacherPermissions.canViewBank) && (
            <QuestionsListTab
              mode="mine"
              subjects={mergedSubjects}
              questions={myQuestions}
              allQuestions={allAccessibleQuestions}
              currentUid={uid}
              isAdmin={isFirebaseAdmin}
              canEdit={isAdminUi || teacherPermissions.canEditQuestion}
              canDelete={isAdminUi || teacherPermissions.canDeleteQuestion}
              onEdit={(q) => {
                if (!isFirebaseAdmin && (q.ownerId !== uid || !teacherPermissions.canEditQuestion)) return;
                setNotice(null);
                setEditingQuestion(q);
                setActiveTab('yeni-soru');
              }}
              onChanged={loadFirestoreData}
            />
          )}
          {activeTab === 'soru-bankasi' && (isAdminUi || teacherPermissions.canViewBank) && (
            <QuestionsListTab
              mode="bank"
              subjects={mergedSubjects}
              questions={publicQuestions}
              allQuestions={allAccessibleQuestions}
              currentUid={uid}
              isAdmin={isFirebaseAdmin}
              canEdit={isAdminUi || teacherPermissions.canEditQuestion}
              canDelete={isAdminUi || teacherPermissions.canDeleteQuestion}
              onEdit={(q) => {
                if (!isFirebaseAdmin && (q.ownerId !== uid || !teacherPermissions.canEditQuestion)) return;
                setNotice(null);
                setEditingQuestion(q);
                setActiveTab('yeni-soru');
              }}
              onChanged={loadFirestoreData}
            />
          )}
          {activeTab === 'yeni-nesil' && (isAdminUi || teacherPermissions.canViewBank) && (
            <QuestionsListTab
              mode="bank"
              subjects={mergedSubjects}
              questions={publicQuestions}
              allQuestions={allAccessibleQuestions}
              currentUid={uid}
              isAdmin={isFirebaseAdmin}
              defaultTypeFilter="next_gen"
              canEdit={isAdminUi || teacherPermissions.canEditQuestion}
              canDelete={isAdminUi || teacherPermissions.canDeleteQuestion}
              onEdit={(q) => {
                if (!isFirebaseAdmin && (q.ownerId !== uid || !teacherPermissions.canEditQuestion)) return;
                setNotice(null);
                setEditingQuestion(q);
                setActiveTab('yeni-soru');
              }}
              onChanged={loadFirestoreData}
            />
          )}
          {activeTab === 'test-olustur' && (isAdminUi || teacherPermissions.canCreateTest) && (
            <TestBuilderTab
              subjects={mergedSubjects}
              availableQuestions={allAccessibleQuestions}
              usedQuestionMap={usedQuestionMap}
              firebaseUser={user}
              onCreated={async (created) => {
                await loadFirestoreData();
                setNotice(`Test kaydedildi! Paylaşım Kodu: ${created.shareCode}`);
                setActiveTab('testlerim');
              }}
            />
          )}
          {activeTab === 'testlerim' && (isAdminUi || teacherPermissions.canCreateTest) && (
            <MyTestsTab
              subjects={mergedSubjects}
              tests={myTests}
              allQuestions={allAccessibleQuestions}
              currentUid={uid}
              onChanged={loadFirestoreData}
              onSendTest={(testId) => {
                setPreselectedSendTestId(testId);
                setActiveTab('test-gonder');
              }}
            />
          )}
          {activeTab === 'test-gonder' && (isAdminUi || teacherPermissions.canCreateTest) && (
            <TestAssignmentsTab
              firebaseUser={user}
              isFirebaseAdmin={isFirebaseAdmin}
              tests={myTests}
              preselectedTestId={preselectedSendTestId}
              onChanged={loadFirestoreData}
            />
          )}
          {activeTab === 'calisma-gruplari' && (
            <StudyGroupsTab firebaseUser={user} isFirebaseAdmin={isFirebaseAdmin} />
          )}
          {activeTab === 'haftalik-plan' && (
            <WeeklyPlanTab
              firebaseUser={user}
              isFirebaseAdmin={isFirebaseAdmin}
              subjects={mergedSubjects}
              allQuestions={allAccessibleQuestions}
              tests={myTests}
            />
          )}
          {activeTab === 'ogrenci-sonuclari' && (isAdminUi || teacherPermissions.canCreateTest) && (
            <StudentResultsTab
              currentUid={uid}
              isFirebaseAdmin={isFirebaseAdmin}
              tests={myTests}
              allQuestions={allAccessibleQuestions}
              subjects={mergedSubjects}
            />
          )}
          {activeTab === 'bildirimler' && (
            <QuestionReportsTab
              firebaseUser={user}
              currentUid={uid}
              isAdmin={isFirebaseAdmin}
              canEditPermission={isAdminUi || teacherPermissions.canEditQuestion}
              subjects={mergedSubjects}
              allQuestions={allAccessibleQuestions}
              reports={questionReports}
              onEditQuestion={(q) => {
                if (!isFirebaseAdmin && (q.ownerId !== uid || !teacherPermissions.canEditQuestion)) return;
                setNotice(null);
                setEditingQuestion(q);
                setActiveTab('yeni-soru');
              }}
              onRefresh={loadFirestoreData}
            />
          )}
          {activeTab === 'mufredat' && (isAdminUi || teacherPermissions.canManageCurriculum) && (
            <CurriculumTab
              grades={mergedTree.grades}
              subjectsByGrade={mergedTree.subjectsByGrade}
              customUnits={customUnits}
              customTopics={customTopics}
              customOutcomes={customOutcomes}
              firebaseUser={user}
              isAdmin={isFirebaseAdmin}
              onChanged={loadFirestoreData}
            />
          )}
          {activeTab === 'yonetim-ogretmenler' && isAdminUi && (
            <TeacherManagementTab adminUid={uid} isFirebaseAdmin={isFirebaseAdmin} />
          )}
          {activeTab === 'yonetim-siniflar' && isAdminUi && (
            <StudentClassManagementTab isFirebaseAdmin={isFirebaseAdmin} />
          )}
          {activeTab === 'yonetim-kodlar' && isAdminUi && (
            <AccessCodesTab adminUid={uid} isFirebaseAdmin={isFirebaseAdmin} />
          )}
          {activeTab === 'yonetim-krediler' && isAdminUi && (
            <CreditManagementTab firebaseUser={user} isFirebaseAdmin={isFirebaseAdmin} />
          )}
          {activeTab === 'yonetim-demo' && isAdminUi && (
            <DemoManagementTab adminUid={uid} isFirebaseAdmin={isFirebaseAdmin} subjects={mergedSubjects} />
          )}
          {activeTab === 'ayarlar' && <AccountSettingsTab />}
        </div>
      </div>
    </div>
  );
}
