'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  CheckCircle2,
  Eye,
  Loader2,
  Search,
  ShieldAlert,
} from 'lucide-react';
import {
  listAllQuestionsForAdmin,
  listDemoQuestions,
  listDemoTopics,
  publishQuestionToDemo,
  publishTopicToDemo,
  removeQuestionFromDemo,
  removeTopicFromDemo,
  type FirestoreDemoQuestion,
  type FirestoreDemoTopic,
  type FirestoreQuestion,
} from '@/lib/firebase/firestore-service';
import { NEXT_GEN_SUBTYPE_SHORT_LABELS } from '@/lib/data/next-gen';
import type { Subject } from '@/lib/types';

interface DemoManagementTabProps {
  adminUid: string | null;
  isFirebaseAdmin: boolean;
  subjects: Subject[];
}

export default function DemoManagementTab({
  adminUid,
  isFirebaseAdmin,
  subjects,
}: DemoManagementTabProps) {
  const [questions, setQuestions] = useState<FirestoreQuestion[]>([]);
  const [demoQuestions, setDemoQuestions] = useState<FirestoreDemoQuestion[]>([]);
  const [demoTopics, setDemoTopics] = useState<FirestoreDemoTopic[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [searchQ, setSearchQ] = useState('');
  const [searchTopic, setSearchTopic] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const refreshDemo = async () => {
    setError(null);
    try {
      const [allQs, dQs, dTopics] = await Promise.all([
        listAllQuestionsForAdmin(),
        listDemoQuestions(),
        listDemoTopics(),
      ]);
      setQuestions(allQs);
      setDemoQuestions(dQs);
      setDemoTopics(dTopics);
    } catch {
      setError('Demo verileri yüklenemedi.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!isFirebaseAdmin) return;
    let active = true;
    Promise.all([listAllQuestionsForAdmin(), listDemoQuestions(), listDemoTopics()])
      .then(([allQs, dQs, dTopics]) => {
        if (!active) return;
        setQuestions(allQs);
        setDemoQuestions(dQs);
        setDemoTopics(dTopics);
        setError(null);
      })
      .catch(() => {
        if (!active) return;
        setError('Demo verileri yüklenemedi.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [isFirebaseAdmin]);

  const demoQuestionIds = useMemo(() => new Set(demoQuestions.map((d) => d.id)), [demoQuestions]);
  const demoTopicIds = useMemo(() => new Set(demoTopics.map((d) => d.id)), [demoTopics]);

  const filteredQuestions = useMemo(() => {
    const q = searchQ.trim().toLocaleLowerCase('tr-TR');
    return questions.filter((item) => {
      if (!q) return true;
      return `${item.prompt} ${item.subjectName ?? ''} ${item.topicTitle ?? ''}`
        .toLocaleLowerCase('tr-TR')
        .includes(q);
    });
  }, [questions, searchQ]);

  const allTopics = useMemo(() => {
    return subjects.flatMap((s) =>
      s.units.flatMap((u) =>
        u.topics.map((t) => ({
          topicId: t.id,
          subjectSlug: s.slug,
          subjectName: s.name,
          unitId: u.id,
          unitTitle: u.title,
          title: t.title,
          description: t.description ?? '',
        }))
      )
    );
  }, [subjects]);

  const filteredTopics = useMemo(() => {
    const q = searchTopic.trim().toLocaleLowerCase('tr-TR');
    return allTopics.filter((t) => {
      if (!q) return true;
      return `${t.subjectName} ${t.unitTitle} ${t.title}`.toLocaleLowerCase('tr-TR').includes(q);
    });
  }, [allTopics, searchTopic]);

  if (!isFirebaseAdmin || !adminUid) {
    return (
      <div className="p-6 rounded-2xl bg-amber-50 border border-amber-200 text-sm text-amber-950 flex items-start gap-3">
        <ShieldAlert className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" aria-hidden="true" />
        <div className="space-y-1">
          <p className="font-bold">Yetkili Google Yönetici Oturumu Gerekli</p>
          <p className="text-xs leading-relaxed">
            Ana sayfada yayınlanan demo sorular ve konuları yönetmek için doğrulanmış yönetici Google hesabıyla oturum açmanız gerekir.
          </p>
        </div>
      </div>
    );
  }

  const toggleQuestion = async (q: FirestoreQuestion) => {
    setBusyId(q.id);
    setError(null);
    setSuccess(null);
    try {
      if (demoQuestionIds.has(q.id)) {
        await removeQuestionFromDemo(q.id);
        setSuccess('Soru demo yayından kaldırıldı.');
      } else {
        await publishQuestionToDemo(adminUid, q);
        setSuccess('Soru ana sayfa demosunda yayınlandı.');
      }
      await refreshDemo();
    } catch {
      setError('Demo sorusu güncellenemedi.');
    } finally {
      setBusyId(null);
    }
  };

  const toggleTopic = async (t: (typeof allTopics)[number]) => {
    setBusyId(t.topicId);
    setError(null);
    setSuccess(null);
    try {
      if (demoTopicIds.has(t.topicId)) {
        await removeTopicFromDemo(t.topicId);
        setSuccess('Konu demo yayından kaldırıldı.');
      } else {
        await publishTopicToDemo(adminUid, t);
        setSuccess('Konu ana sayfa demosunda yayınlandı.');
      }
      await refreshDemo();
    } catch {
      setError('Demo konusu güncellenemedi.');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      {error && (
        <div role="alert" className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}
      {success && (
        <div role="status" className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-700" aria-hidden="true" />
          <span>{success}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Demo Sorular */}
        <section className="rounded-2xl bg-white border border-slate-200/90 p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-base font-bold text-[#0B1F3A] flex items-center gap-2">
              <Eye className="w-4 h-4 text-[#1D4ED8]" aria-hidden="true" />
              <span>Demo Sorular ({demoQuestions.length} yayında)</span>
            </h2>
          </div>

          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
            <input
              type="search"
              value={searchQ}
              onChange={(e) => setSearchQ(e.target.value)}
              placeholder="Soru ara..."
              className="w-full min-h-[40px] pl-9 pr-3 py-1.5 rounded-lg border border-slate-300 text-xs"
            />
          </div>

          {loading ? (
            <div className="py-6 flex items-center justify-center gap-2 text-xs text-slate-500">
              <Loader2 className="w-4 h-4 animate-spin text-[#1D4ED8]" aria-hidden="true" />
              <span>Yükleniyor...</span>
            </div>
          ) : (
            <div className="max-h-[460px] overflow-y-auto space-y-2.5 pr-1">
              {filteredQuestions.map((q) => {
                const isPublished = demoQuestionIds.has(q.id);
                return (
                  <div
                    key={q.id}
                    className={`p-3 rounded-xl border text-xs flex items-start justify-between gap-3 ${
                      isPublished ? 'bg-emerald-50/50 border-emerald-200' : 'bg-[#F8FAFD] border-slate-200'
                    }`}
                  >
                    <div className="min-w-0 space-y-1">
                      <p className="font-semibold text-[#0B1F3A]">
                        {q.subjectName || q.subjectSlug} · {q.topicTitle || q.topicId}
                        {q.questionType === 'next_gen' && q.nextGenSubtype
                          ? ` · ${NEXT_GEN_SUBTYPE_SHORT_LABELS[q.nextGenSubtype]}`
                          : ''}
                      </p>
                      <p className="text-slate-600 line-clamp-2">{q.prompt}</p>
                    </div>
                    <button
                      type="button"
                      disabled={busyId === q.id}
                      onClick={() => void toggleQuestion(q)}
                      className={`shrink-0 min-h-[32px] px-3 py-1 rounded-lg text-[11px] font-semibold disabled:opacity-50 ${
                        isPublished
                          ? 'bg-red-50 text-red-700 border border-red-200 hover:bg-red-100'
                          : 'bg-[#0B1F3A] text-white hover:bg-[#1D4ED8]'
                      }`}
                    >
                      {isPublished ? 'Kaldır' : 'Demoda Yayınla'}
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Demo Konular */}
        <section className="rounded-2xl bg-white border border-slate-200/90 p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-base font-bold text-[#0B1F3A] flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-[#1D4ED8]" aria-hidden="true" />
              <span>Demo Konular ({demoTopics.length} yayında)</span>
            </h2>
          </div>

          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
            <input
              type="search"
              value={searchTopic}
              onChange={(e) => setSearchTopic(e.target.value)}
              placeholder="Konu veya ders ara..."
              className="w-full min-h-[40px] pl-9 pr-3 py-1.5 rounded-lg border border-slate-300 text-xs"
            />
          </div>

          {loading ? (
            <div className="py-6 flex items-center justify-center gap-2 text-xs text-slate-500">
              <Loader2 className="w-4 h-4 animate-spin text-[#1D4ED8]" aria-hidden="true" />
              <span>Yükleniyor...</span>
            </div>
          ) : (
            <div className="max-h-[460px] overflow-y-auto space-y-2 pr-1">
              {filteredTopics.slice(0, 120).map((t) => {
                const isPublished = demoTopicIds.has(t.topicId);
                return (
                  <div
                    key={t.topicId}
                    className={`p-3 rounded-xl border text-xs flex items-center justify-between gap-3 ${
                      isPublished ? 'bg-emerald-50/50 border-emerald-200' : 'bg-[#F8FAFD] border-slate-200'
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="font-semibold text-[#0B1F3A] truncate">{t.title}</p>
                      <p className="text-[11px] text-slate-500 truncate">
                        {t.subjectName} · {t.unitTitle}
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={busyId === t.topicId}
                      onClick={() => void toggleTopic(t)}
                      className={`shrink-0 min-h-[32px] px-3 py-1 rounded-lg text-[11px] font-semibold disabled:opacity-50 ${
                        isPublished
                          ? 'bg-red-50 text-red-700 border border-red-200 hover:bg-red-100'
                          : 'bg-[#0B1F3A] text-white hover:bg-[#1D4ED8]'
                      }`}
                    >
                      {isPublished ? 'Kaldır' : 'Yayınla'}
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
