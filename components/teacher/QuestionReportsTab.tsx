'use client';

import { useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Eye,
  Flag,
  Loader2,
  Pencil,
  RefreshCw,
  XCircle,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import {
  getQuestionById,
  REPORT_REASON_LABELS,
  REPORT_STATUS_LABELS,
  updateQuestionReportStatus,
  type FirestoreQuestion,
  type FirestoreQuestionReport,
  type QuestionReportReasonKey,
  type QuestionReportStatusKey,
} from '@/lib/firebase/firestore-service';
import type { Subject } from '@/lib/types';
import { QuestionImage } from '@/components/ui/QuestionImage';
import QuestionViewModal from './QuestionViewModal';

interface QuestionReportsTabProps {
  firebaseUser: User | null;
  currentUid: string | null;
  isAdmin: boolean;
  canEditPermission: boolean;
  subjects: Subject[];
  allQuestions: FirestoreQuestion[];
  reports: FirestoreQuestionReport[];
  onEditQuestion: (question: FirestoreQuestion) => void;
  onRefresh: () => Promise<void>;
}

const STATUS_BADGE: Record<QuestionReportStatusKey, { className: string; label: string }> = {
  open: {
    className: 'bg-red-50 text-red-800 border-red-200',
    label: REPORT_STATUS_LABELS.open,
  },
  reviewing: {
    className: 'bg-amber-50 text-amber-800 border-amber-200',
    label: REPORT_STATUS_LABELS.reviewing,
  },
  resolved: {
    className: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    label: REPORT_STATUS_LABELS.resolved,
  },
  rejected: {
    className: 'bg-slate-100 text-slate-700 border-slate-200',
    label: REPORT_STATUS_LABELS.rejected,
  },
};

const REASON_OPTIONS: Array<{ key: 'all' | QuestionReportReasonKey; label: string }> = [
  { key: 'all', label: 'Tüm Nedenler' },
  { key: 'typo', label: REPORT_REASON_LABELS.typo },
  { key: 'wrong_answer', label: REPORT_REASON_LABELS.wrong_answer },
  { key: 'multiple_correct', label: REPORT_REASON_LABELS.multiple_correct },
  { key: 'broken_image', label: REPORT_REASON_LABELS.broken_image },
  { key: 'unclear', label: REPORT_REASON_LABELS.unclear },
  { key: 'other', label: REPORT_REASON_LABELS.other },
];

export default function QuestionReportsTab({
  firebaseUser,
  currentUid,
  isAdmin,
  canEditPermission,
  subjects,
  allQuestions,
  reports,
  onEditQuestion,
  onRefresh,
}: QuestionReportsTabProps) {
  const [statusFilter, setStatusFilter] = useState<'all' | QuestionReportStatusKey>('all');
  const [reasonFilter, setReasonFilter] = useState<'all' | QuestionReportReasonKey>('all');
  const [noteDrafts, setNoteDrafts] = useState<Record<string, string>>({});
  const [busyReportId, setBusyReportId] = useState<string | null>(null);
  const [loadingQuestionId, setLoadingQuestionId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [viewingQuestion, setViewingQuestion] = useState<FirestoreQuestion | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const questionById = useMemo(
    () => new Map(allQuestions.map((q) => [q.id, q])),
    [allQuestions]
  );

  const subjectMap = useMemo(
    () => new Map(subjects.map((s) => [s.slug, s])),
    [subjects]
  );

  const counts = useMemo(() => {
    const out = { all: reports.length, open: 0, reviewing: 0, resolved: 0, rejected: 0 };
    for (const r of reports) {
      out[r.status] += 1;
    }
    return out;
  }, [reports]);

  const filteredReports = useMemo(() => {
    return reports.filter((r) => {
      if (statusFilter !== 'all' && r.status !== statusFilter) return false;
      if (reasonFilter !== 'all' && r.reason !== reasonFilter) return false;
      return true;
    });
  }, [reports, statusFilter, reasonFilter]);

  const resolveQuestion = async (questionId: string): Promise<FirestoreQuestion | null> => {
    const cached = questionById.get(questionId);
    if (cached) return cached;
    setLoadingQuestionId(questionId);
    setError(null);
    try {
      const fetched = await getQuestionById(questionId);
      if (!fetched) {
        setError('İlgili soru bulunamadı veya silinmiş olabilir.');
      }
      return fetched;
    } catch {
      setError('Soru bilgileri alınırken bir sorun oluştu.');
      return null;
    } finally {
      setLoadingQuestionId(null);
    }
  };

  const canManageQuestion = (q: FirestoreQuestion) =>
    isAdmin || (canEditPermission && currentUid !== null && q.ownerId === currentUid);

  const handleViewQuestion = async (questionId: string) => {
    const q = await resolveQuestion(questionId);
    if (q) setViewingQuestion(q);
  };

  const handleEditReportedQuestion = async (questionId: string) => {
    const q = await resolveQuestion(questionId);
    if (!q) return;
    if (!canManageQuestion(q)) {
      setError('Bu soru başka bir öğretmene ait olduğu için yalnızca görüntüleyebilirsiniz.');
      setViewingQuestion(q);
      return;
    }
    onEditQuestion(q);
  };

  const handleStatusChange = async (
    report: FirestoreQuestionReport,
    nextStatus: QuestionReportStatusKey
  ) => {
    if (!firebaseUser) {
      setError('İşlem yapmak için Google hesabınızla bağlı olmalısınız.');
      return;
    }
    setBusyReportId(report.id);
    setError(null);
    setFeedback(null);
    try {
      const note = noteDrafts[report.id] ?? report.teacherNote ?? '';
      await updateQuestionReportStatus(firebaseUser, report.id, nextStatus, note);
      await onRefresh();
      setFeedback(`Bildirim durumu "${REPORT_STATUS_LABELS[nextStatus]}" olarak güncellendi.`);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Bildirim durumu güncellenirken bir hata oluştu.'
      );
    } finally {
      setBusyReportId(null);
    }
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    setError(null);
    try {
      await onRefresh();
    } finally {
      setRefreshing(false);
    }
  };

  const getQuestionNames = (q: FirestoreQuestion | null) => {
    if (!q) return { subjectName: '', unitName: '', topicName: '' };
    const subject = subjectMap.get(q.subjectSlug);
    const unit = subject?.units.find((u) => u.id === q.unitId);
    const topic = unit?.topics.find((t) => t.id === q.topicId);
    return {
      subjectName: subject?.name ?? q.subjectName ?? q.subjectSlug,
      unitName: unit?.title ?? q.unitTitle ?? '',
      topicName: topic?.title ?? q.topicTitle ?? '',
    };
  };

  const viewingNames = getQuestionNames(viewingQuestion);

  return (
    <div className="space-y-6">
      <div className="p-6 rounded-2xl bg-white border border-slate-200/90 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1">
            <h2 className="font-display text-lg sm:text-xl font-bold text-[#0B1F3A] flex items-center gap-2">
              <Flag className="w-5 h-5 text-red-600" aria-hidden={true} />
              <span>Yanlış Soru Bildirimleri</span>
            </h2>
            <p className="text-xs sm:text-sm text-slate-500">
              Öğrencilerden gelen hatalı soru bildirimlerini inceleyin, soruya doğrudan ulaşın, cevabı veya açıklamayı düzenleyin ve durumu güncelleyin.
            </p>
          </div>
          <button
            type="button"
            onClick={() => void handleRefresh()}
            disabled={refreshing}
            className="inline-flex items-center gap-2 min-h-[40px] px-4 py-2 rounded-xl border border-slate-300 bg-white text-xs font-semibold text-[#0B1F3A] hover:bg-slate-50 disabled:opacity-60"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} aria-hidden={true} />
            <span>Yenile</span>
          </button>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex flex-wrap gap-2">
            {(['all', 'open', 'reviewing', 'resolved', 'rejected'] as const).map((statusKey) => {
              const active = statusFilter === statusKey;
              const label = statusKey === 'all' ? 'Tümü' : REPORT_STATUS_LABELS[statusKey];
              return (
                <button
                  key={statusKey}
                  type="button"
                  onClick={() => setStatusFilter(statusKey)}
                  className={`min-h-[36px] px-3.5 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                    active
                      ? 'bg-[#0B1F3A] text-white border-[#0B1F3A]'
                      : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  {label} ({counts[statusKey]})
                </button>
              );
            })}
          </div>

          <select
            aria-label="Bildirim nedeni filtresi"
            value={reasonFilter}
            onChange={(e) => setReasonFilter(e.target.value as 'all' | QuestionReportReasonKey)}
            className="min-h-[38px] px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-[#0B1F3A] focus:outline-none focus:border-[#1D4ED8]"
          >
            {REASON_OPTIONS.map((opt) => (
              <option key={opt.key} value={opt.key}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>

        {error && (
          <div
            role="alert"
            className="flex items-start gap-2.5 text-xs sm:text-sm text-red-800 bg-red-50 border border-red-200 rounded-xl px-4 py-3"
          >
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-700" aria-hidden={true} />
            <span>{error}</span>
          </div>
        )}
        {feedback && (
          <div
            role="status"
            className="flex items-center gap-2 text-xs sm:text-sm text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-xl px-4 py-3"
          >
            <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-700" aria-hidden={true} />
            <span>{feedback}</span>
          </div>
        )}
      </div>

      {filteredReports.length === 0 ? (
        <div className="p-10 rounded-2xl bg-white border border-slate-200/90 text-center space-y-2">
          <p className="text-sm font-semibold text-[#0B1F3A]">
            Bu filtrede bekleyen yanlış soru bildirimi bulunmuyor.
          </p>
          <p className="text-xs text-slate-500">
            Öğrenciler çözdükleri sorularda &quot;Yanlış Soru Bildir&quot; düğmesini kullandığında bildirimler burada listelenir.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredReports.map((report) => {
            const badge = STATUS_BADGE[report.status];
            const subjectName = subjectMap.get(report.subjectSlug)?.name ?? report.subjectSlug;
            const dateStr = report.createdAt?.toDate?.()?.toLocaleDateString('tr-TR', {
              day: '2-digit',
              month: 'short',
              year: 'numeric',
              hour: '2-digit',
              minute: '2-digit',
            });
            const cachedQuestion = questionById.get(report.questionId) ?? null;
            const canEditThis = cachedQuestion ? canManageQuestion(cachedQuestion) : isAdmin || report.questionOwnerId === currentUid;
            const noteValue = noteDrafts[report.id] ?? report.teacherNote ?? '';
            const isBusy = busyReportId === report.id;
            const isLoadingQ = loadingQuestionId === report.questionId;

            return (
              <article
                key={report.id}
                className="p-5 sm:p-6 rounded-2xl bg-white border border-slate-200/90 space-y-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className={`px-2.5 py-1 rounded-md border font-semibold ${badge.className}`}>
                      {badge.label}
                    </span>
                    <span className="px-2.5 py-1 rounded-md bg-red-50/70 border border-red-200/80 font-semibold text-red-900">
                      {REPORT_REASON_LABELS[report.reason]}
                    </span>
                    <span className="px-2 py-0.5 rounded bg-[#F8FAFD] border border-slate-200 font-semibold text-[#0B1F3A]">
                      {subjectName}
                    </span>
                    {report.topicTitle && (
                      <span className="text-slate-500">· {report.topicTitle}</span>
                    )}
                  </div>
                  <div className="text-xs text-slate-500 flex flex-wrap items-center gap-2">
                    <span className="font-semibold text-[#0B1F3A]">{report.reporterName}</span>
                    {dateStr && <span>· {dateStr}</span>}
                  </div>
                </div>

                <div className="p-3.5 rounded-xl bg-[#F8FAFD] border border-slate-200/80 text-xs sm:text-sm text-[#0B1F3A] leading-relaxed">
                  <span className="font-semibold text-slate-500 mr-1.5">Soru Özeti:</span>
                  {report.questionPromptSnippet}
                </div>

                <div className="text-sm text-slate-700 leading-relaxed whitespace-pre-wrap">
                  <span className="text-xs font-bold uppercase tracking-wide text-slate-500 block mb-1">
                    Öğrenci Açıklaması
                  </span>
                  {report.description}
                </div>

                {report.imageUrl && (
                  <div className="max-w-sm rounded-xl border border-slate-200 bg-[#F8FAFD] p-2">
                    <QuestionImage
                      src={report.imageUrl}
                      alt="Öğrenci bildirim görseli"
                      className="max-h-56 w-auto mx-auto rounded-lg object-contain"
                    />
                  </div>
                )}

                <div className="pt-3 border-t border-slate-100 space-y-3">
                  <div className="space-y-1.5">
                    <label
                      htmlFor={`note-${report.id}`}
                      className="text-xs font-semibold text-slate-600"
                    >
                      Öğretmen / Yönetici Notu
                    </label>
                    <textarea
                      id={`note-${report.id}`}
                      rows={2}
                      value={noteValue}
                      onChange={(e) =>
                        setNoteDrafts((prev) => ({ ...prev, [report.id]: e.target.value }))
                      }
                      placeholder="Yapılan inceleme veya düzeltme hakkında kısa bir not ekleyebilirsiniz..."
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs sm:text-sm text-[#0B1F3A] focus:outline-none focus:border-[#1D4ED8]"
                    />
                    {report.handledByName && (
                      <p className="text-[11px] text-slate-400">
                        Son işlem: {report.handledByName}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        disabled={isLoadingQ}
                        onClick={() => void handleViewQuestion(report.questionId)}
                        className="inline-flex items-center gap-1.5 min-h-[38px] px-3.5 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-[#0B1F3A] hover:bg-slate-50 disabled:opacity-60"
                      >
                        {isLoadingQ ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden={true} />
                        ) : (
                          <Eye className="w-3.5 h-3.5" aria-hidden={true} />
                        )}
                        <span>Soruyu Görüntüle</span>
                      </button>

                      {canEditThis ? (
                        <button
                          type="button"
                          disabled={isLoadingQ}
                          onClick={() => void handleEditReportedQuestion(report.questionId)}
                          className="inline-flex items-center gap-1.5 min-h-[38px] px-3.5 py-1.5 rounded-lg bg-[#0B1F3A] text-white text-xs font-semibold hover:bg-[#1D4ED8] disabled:opacity-60"
                        >
                          <Pencil className="w-3.5 h-3.5" aria-hidden={true} />
                          <span>Soruyu Düzenle</span>
                        </button>
                      ) : (
                        <span className="text-[11px] text-slate-500">
                          (Düzenleme yetkisi soru sahibinde veya yöneticide)
                        </span>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => void handleStatusChange(report, 'reviewing')}
                        className="inline-flex items-center gap-1.5 min-h-[36px] px-3 py-1.5 rounded-lg bg-amber-50 border border-amber-300 text-amber-900 text-xs font-semibold hover:bg-amber-100 disabled:opacity-60"
                      >
                        <Clock className="w-3.5 h-3.5" aria-hidden={true} />
                        <span>İnceleniyor</span>
                      </button>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => void handleStatusChange(report, 'resolved')}
                        className="inline-flex items-center gap-1.5 min-h-[36px] px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700 disabled:opacity-60"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" aria-hidden={true} />
                        <span>Çözüldü</span>
                      </button>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => void handleStatusChange(report, 'rejected')}
                        className="inline-flex items-center gap-1.5 min-h-[36px] px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-slate-700 text-xs font-semibold hover:bg-slate-100 disabled:opacity-60"
                      >
                        <XCircle className="w-3.5 h-3.5" aria-hidden={true} />
                        <span>Reddedildi</span>
                      </button>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      <QuestionViewModal
        question={viewingQuestion}
        subjectName={viewingNames.subjectName}
        unitName={viewingNames.unitName}
        topicName={viewingNames.topicName}
        canManage={viewingQuestion ? canManageQuestion(viewingQuestion) : false}
        onClose={() => setViewingQuestion(null)}
        onEdit={(q) => {
          setViewingQuestion(null);
          onEditQuestion(q);
        }}
        onRequestDelete={() => {
          setViewingQuestion(null);
        }}
      />
    </div>
  );
}
