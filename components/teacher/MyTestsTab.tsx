'use client';

import { useEffect, useState } from 'react';
import {
  BarChart3,
  CalendarClock,
  Check,
  Coins,
  Copy,
  Download,
  Eye,
  Loader2,
  Printer,
  Send,
  Share2,
  Trash2,
  X,
} from 'lucide-react';
import {
  deleteTestFromFirestore,
  getTestScheduleStatus,
  listResultsForTeacher,
  updateTestCreditCostInFirestore,
  updateTestScheduleInFirestore,
  updateTestStatusInFirestore,
  type FirestoreQuestion,
  type FirestoreTestResult,
  type FirestoreTestSheet,
} from '@/lib/firebase/firestore-service';
import type { Subject } from '@/lib/types';

interface MyTestsTabProps {
  subjects: Subject[];
  tests: FirestoreTestSheet[];
  allQuestions: FirestoreQuestion[];
  currentUid: string | null;
  onChanged: () => Promise<void>;
  onSendTest?: (testId: string) => void;
}

function toDatetimeLocalValue(ms?: number): string {
  if (!ms) return '';
  const date = new Date(ms);
  const offset = date.getTimezoneOffset() * 60000;
  return new Date(date.getTime() - offset).toISOString().slice(0, 16);
}

function formatDuration(seconds: number): string {
  const safe = Math.max(0, Math.round(seconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${mins} dk ${secs} sn`;
}

function escapeCsvCell(value: string | number): string {
  const text = String(value ?? '');
  if (/[",\n;]/.test(text)) {
    return `"${text.replace(/"/g, '""')}"`;
  }
  return text;
}

export default function MyTestsTab({
  subjects,
  tests,
  allQuestions,
  currentUid,
  onChanged,
  onSendTest,
}: MyTestsTabProps) {
  const [previewTest, setPreviewTest] = useState<FirestoreTestSheet | null>(null);
  const [resultsTest, setResultsTest] = useState<FirestoreTestSheet | null>(null);
  const [results, setResults] = useState<FirestoreTestResult[]>([]);
  const [resultsLoading, setResultsLoading] = useState(false);
  const [resultsError, setResultsError] = useState<string | null>(null);

  const [scheduleTest, setScheduleTest] = useState<FirestoreTestSheet | null>(null);
  const [scheduleStart, setScheduleStart] = useState('');
  const [scheduleEnd, setScheduleEnd] = useState('');
  const [scheduleError, setScheduleError] = useState<string | null>(null);

  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [editingCreditId, setEditingCreditId] = useState<string | null>(null);
  const [creditDraft, setCreditDraft] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [nowMs, setNowMs] = useState<number>(0);

  useEffect(() => {
    const timer = window.setTimeout(() => setNowMs(Date.now()), 0);
    return () => window.clearTimeout(timer);
  }, []);

  const getSubjectLabel = (slug: string) =>
    slug === 'karma' ? 'Karma (Çoklu Ders)' : subjects.find((s) => s.slug === slug)?.name ?? slug;

  const handleCopyText = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      window.setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 1800);
    } catch {
      setCopiedId(null);
    }
  };

  const handleToggleStatus = async (test: FirestoreTestSheet) => {
    setBusyId(test.id);
    try {
      await updateTestStatusInFirestore(test.id, test.status === 'published' ? 'draft' : 'published');
      await onChanged();
    } finally {
      setBusyId(null);
    }
  };

  const handleSaveCreditCost = async (test: FirestoreTestSheet) => {
    setBusyId(test.id);
    try {
      const val = creditDraft.trim() === '' ? null : Math.max(0, Math.min(1000, Math.round(Number(creditDraft) || 0)));
      await updateTestCreditCostInFirestore(test.id, val);
      setEditingCreditId(null);
      setCreditDraft('');
      await onChanged();
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (test: FirestoreTestSheet) => {
    setBusyId(test.id);
    try {
      await deleteTestFromFirestore(test.id, test.shareCode);
      setConfirmDeleteId(null);
      if (previewTest?.id === test.id) setPreviewTest(null);
      if (resultsTest?.id === test.id) setResultsTest(null);
      if (scheduleTest?.id === test.id) setScheduleTest(null);
      await onChanged();
    } finally {
      setBusyId(null);
    }
  };

  const handleOpenResults = async (test: FirestoreTestSheet) => {
    setPreviewTest(null);
    setScheduleTest(null);
    setResultsTest(test);
    setResults([]);
    setResultsError(null);
    if (!currentUid) {
      setResultsError('Sonuçları görmek için Google hesabınızla bağlanın.');
      return;
    }
    setResultsLoading(true);
    try {
      const list = await listResultsForTeacher(test.ownerId || currentUid, test.id);
      setResults(list);
    } catch {
      setResultsError('Test sonuçları yüklenirken bir hata oluştu.');
    } finally {
      setResultsLoading(false);
    }
  };

  const handleOpenSchedule = (test: FirestoreTestSheet) => {
    setPreviewTest(null);
    setResultsTest(null);
    setScheduleTest(test);
    setScheduleStart(toDatetimeLocalValue(test.startAt?.toMillis?.()));
    setScheduleEnd(toDatetimeLocalValue(test.endAt?.toMillis?.()));
    setScheduleError(null);
  };

  const handleSaveSchedule = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!scheduleTest) return;
    setScheduleError(null);
    const startAt = scheduleStart ? new Date(scheduleStart) : null;
    const endAt = scheduleEnd ? new Date(scheduleEnd) : null;
    if (startAt && Number.isNaN(startAt.getTime())) {
      setScheduleError('Geçerli bir başlangıç tarihi girin.');
      return;
    }
    if (endAt && Number.isNaN(endAt.getTime())) {
      setScheduleError('Geçerli bir bitiş tarihi girin.');
      return;
    }
    if (startAt && endAt && endAt.getTime() < startAt.getTime()) {
      setScheduleError('Bitiş tarihi başlangıç tarihinden önce olamaz.');
      return;
    }
    setBusyId(scheduleTest.id);
    try {
      await updateTestScheduleInFirestore(scheduleTest.id, startAt, endAt);
      setScheduleTest(null);
      await onChanged();
    } catch {
      setScheduleError('Tarih aralığı güncellenemedi.');
    } finally {
      setBusyId(null);
    }
  };

  const handleExportResultsCsv = () => {
    if (!resultsTest || results.length === 0) return;
    const headers = ['Öğrenci', 'Sınıf', 'Doğru', 'Yanlış', 'Boş', 'Toplam', 'Puan (%)', 'Süre', 'Tarih'];
    const rows = results.map((r) => [
      escapeCsvCell(r.studentName),
      escapeCsvCell(r.studentClassName ?? ''),
      r.correctCount,
      r.wrongCount,
      r.blankCount,
      r.totalQuestions,
      r.scorePercent,
      escapeCsvCell(formatDuration(r.durationSeconds)),
      escapeCsvCell(r.submittedAt?.toDate ? r.submittedAt.toDate().toLocaleString('tr-TR') : ''),
    ]);
    const csv = `\uFEFF${[headers.join(';'), ...rows.map((row) => row.join(';'))].join('\n')}`;
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `test-sonuclari-${resultsTest.shareCode ?? resultsTest.id}.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  const previewQuestions = previewTest
    ? previewTest.questionIds
        .map((id) => allQuestions.find((q) => q.id === id))
        .filter((q): q is FirestoreQuestion => Boolean(q))
    : [];

  const avgScore =
    results.length > 0
      ? Math.round(results.reduce((acc, item) => acc + item.scorePercent, 0) / results.length)
      : 0;
  const maxScore =
    results.length > 0 ? Math.max(...results.map((item) => item.scorePercent)) : 0;

  return (
    <div className="space-y-6">
      <div className="p-6 rounded-2xl bg-white border border-slate-200/90 flex items-center justify-between gap-2">
        <div>
          <h2 className="font-display text-lg font-bold text-[#0B1F3A]">Oluşturduğum Testler</h2>
          <p className="text-sm text-slate-500">
            Paylaşım kodlarını öğrencilerinizle paylaşın, tarih aralığını yönetin ve öğrenci sonuçlarını inceleyin.
          </p>
        </div>
        <span className="font-mono text-xs font-semibold text-slate-500 tabular-nums shrink-0">
          {tests.length} Test
        </span>
      </div>

      {tests.length === 0 ? (
        <div className="p-10 rounded-2xl bg-white border border-slate-200/90 text-center">
          <p className="font-display text-base font-bold text-[#0B1F3A]">
            Henüz oluşturulmuş test bulunmuyor
          </p>
          <p className="mt-1 text-sm text-slate-500">
            &quot;Test Oluştur&quot; bölümünden manuel veya otomatik soru seçerek ilk testinizi hazırlayabilirsiniz.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {tests.map((test) => {
            const scheduleStatus = getTestScheduleStatus(test, nowMs);
            const hasSchedule = Boolean(test.startAt || test.endAt);
            const startText = test.startAt?.toDate ? test.startAt.toDate().toLocaleString('tr-TR') : null;
            const endText = test.endAt?.toDate ? test.endAt.toDate().toLocaleString('tr-TR') : null;
            const shareMessage = test.shareCode
              ? `${test.title}\nTest Paylaşım Kodu: ${test.shareCode}${endText ? `\nSon Tarih: ${endText}` : ''}\nÖğrenci Paneli > Yayınlanan Testler bölümünden bu kodu girerek testi çözebilirsiniz.`
              : '';

            return (
              <div
                key={test.id}
                className="p-6 rounded-2xl bg-white border border-slate-200/90 flex flex-col gap-4"
              >
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="font-medium text-slate-600">{getSubjectLabel(test.subjectSlug)}</span>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span
                        className={`px-2 py-0.5 rounded font-semibold ${
                          test.status === 'published'
                            ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                            : 'bg-slate-100 text-slate-600 border border-slate-200'
                        }`}
                      >
                        {test.status === 'published' ? 'Yayında' : 'Taslak'}
                      </span>
                      {hasSchedule && (
                        <span
                          className={`px-2 py-0.5 rounded font-semibold ${
                            scheduleStatus === 'active'
                              ? 'bg-blue-50 text-[#1D4ED8] border border-blue-200'
                              : scheduleStatus === 'upcoming'
                                ? 'bg-amber-50 text-amber-800 border border-amber-200'
                                : 'bg-red-50 text-red-700 border border-red-200'
                          }`}
                        >
                          {scheduleStatus === 'active'
                            ? 'Açık'
                            : scheduleStatus === 'upcoming'
                              ? 'Başlamadı'
                              : 'Süresi Doldu'}
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          setEditingCreditId(editingCreditId === test.id ? null : test.id);
                          setCreditDraft(typeof test.creditCost === 'number' ? String(test.creditCost) : '');
                        }}
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded font-semibold bg-amber-50 text-amber-900 border border-amber-200 hover:bg-amber-100"
                      >
                        <Coins className="w-3 h-3" aria-hidden={true} />
                        <span>{typeof test.creditCost === 'number' ? `${test.creditCost} kredi` : 'Varsayılan kredi'}</span>
                      </button>
                    </div>
                  </div>
                  {editingCreditId === test.id && (
                    <div className="p-3 rounded-xl bg-amber-50/70 border border-amber-200 flex flex-wrap items-center gap-2 text-xs">
                      <span className="font-semibold text-amber-950">Özel kredi maliyeti:</span>
                      <input
                        type="number"
                        min={0}
                        max={1000}
                        value={creditDraft}
                        onChange={(e) => setCreditDraft(e.target.value)}
                        placeholder="Boş = varsayılan"
                        className="w-32 min-h-[34px] px-2.5 py-1 rounded-lg border border-amber-300 bg-white font-mono text-xs text-[#0B1F3A]"
                      />
                      <button
                        type="button"
                        disabled={busyId === test.id}
                        onClick={() => void handleSaveCreditCost(test)}
                        className="min-h-[34px] px-3 py-1 rounded-lg bg-[#0B1F3A] text-white font-semibold hover:bg-[#1D4ED8] disabled:opacity-60"
                      >
                        Kaydet
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingCreditId(null)}
                        className="px-2 py-1 text-slate-600 hover:underline"
                      >
                        Vazgeç
                      </button>
                    </div>
                  )}
                  <h3 className="font-display text-lg font-bold text-[#0B1F3A]">{test.title}</h3>
                  {test.description && <p className="text-sm text-slate-600">{test.description}</p>}
                  {(test.unitTitle || test.topicTitle || test.outcomeCode) && (
                    <p className="text-xs text-slate-500">
                      {[test.unitTitle, test.topicTitle, test.outcomeCode].filter(Boolean).join(' · ')}
                    </p>
                  )}
                </div>

                {/* Paylaşım Kodu */}
                {test.shareCode && (
                  <div className="p-3 rounded-xl bg-[#F8FAFD] border border-slate-200 flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                        Paylaşım Kodu
                      </p>
                      <p className="font-mono text-sm font-bold tracking-wider text-[#0B1F3A]">
                        {test.shareCode}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => void handleCopyText(`code-${test.id}`, test.shareCode ?? '')}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-white border border-slate-300 text-[#0B1F3A] hover:border-[#1D4ED8]"
                      >
                        {copiedId === `code-${test.id}` ? (
                          <Check className="w-3.5 h-3.5 text-emerald-700" aria-hidden="true" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                        )}
                        <span>{copiedId === `code-${test.id}` ? 'Kopyalandı' : 'Kodu Kopyala'}</span>
                      </button>
                      <button
                        type="button"
                        title="Paylaşım mesajını kopyala"
                        onClick={() => void handleCopyText(`msg-${test.id}`, shareMessage)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-[#1D4ED8] text-white hover:bg-[#0B1F3A]"
                      >
                        {copiedId === `msg-${test.id}` ? (
                          <Check className="w-3.5 h-3.5" aria-hidden="true" />
                        ) : (
                          <Share2 className="w-3.5 h-3.5" aria-hidden="true" />
                        )}
                        <span>{copiedId === `msg-${test.id}` ? 'Hazır' : 'Paylaş'}</span>
                      </button>
                    </div>
                  </div>
                )}

                <div className="space-y-1 text-xs text-slate-500">
                  <p className="font-mono tabular-nums">
                    {test.questionCount} soru · {test.durationMinutes} dakika
                    {typeof test.easyCount === 'number' &&
                      typeof test.mediumCount === 'number' &&
                      typeof test.hardCount === 'number' && (
                        <span className="ml-2 font-sans">
                          ({test.easyCount}K / {test.mediumCount}O / {test.hardCount}Z)
                        </span>
                      )}
                  </p>
                  {hasSchedule && (
                    <p className="flex items-center gap-1.5">
                      <CalendarClock className="w-3.5 h-3.5 shrink-0 text-slate-400" aria-hidden="true" />
                      <span>
                        {startText ?? 'Hemen'} → {endText ?? 'Süresiz'}
                      </span>
                    </p>
                  )}
                </div>

                <div className="mt-auto pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setResultsTest(null);
                        setScheduleTest(null);
                        setPreviewTest(test);
                      }}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-[#0B1F3A] border border-slate-300 hover:border-[#1D4ED8]"
                    >
                      <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Önizle</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleOpenResults(test)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-[#1D4ED8] bg-blue-50 border border-blue-200 hover:bg-blue-100"
                    >
                      <BarChart3 className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Sonuçlar</span>
                    </button>
                    {onSendTest && (
                      <button
                        type="button"
                        onClick={() => onSendTest(test.id)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-white bg-[#1D4ED8] hover:bg-[#0B1F3A]"
                      >
                        <Send className="w-3.5 h-3.5" aria-hidden={true} />
                        <span>Gönder</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => handleOpenSchedule(test)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-slate-700 hover:bg-slate-100"
                    >
                      <CalendarClock className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Tarih</span>
                    </button>
                    <button
                      type="button"
                      disabled={busyId === test.id}
                      onClick={() => void handleToggleStatus(test)}
                      className="px-2.5 py-1.5 rounded-lg text-xs font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-50"
                    >
                      {test.status === 'published' ? 'Taslağa Al' : 'Yayınla'}
                    </button>
                  </div>
                  {confirmDeleteId === test.id ? (
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        disabled={busyId === test.id}
                        onClick={() => void handleDelete(test)}
                        className="px-3 py-1.5 rounded-lg text-xs font-semibold text-white bg-red-700"
                      >
                        Sil
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="px-2 py-1.5 text-xs text-slate-600"
                      >
                        Vazgeç
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(test.id)}
                      aria-label="Testi sil"
                      className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-500 hover:text-red-700 hover:bg-red-50"
                    >
                      <Trash2 className="w-4 h-4" aria-hidden="true" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Tarih Düzenleme Paneli */}
      {scheduleTest && (
        <form
          onSubmit={handleSaveSchedule}
          className="p-6 rounded-2xl bg-white border border-slate-200/90 space-y-4"
        >
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100">
            <div>
              <h3 className="font-display text-lg font-bold text-[#0B1F3A]">
                Tarih Aralığı — {scheduleTest.title}
              </h3>
              <p className="text-xs text-slate-500">
                Boş bırakırsanız test tarih kısıtı olmadan erişilebilir olur.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setScheduleTest(null)}
              aria-label="Kapat"
              className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-500 hover:bg-slate-100"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="edit-start-at" className="block text-xs font-semibold text-slate-600 mb-1">
                Başlangıç Tarihi ve Saati
              </label>
              <input
                id="edit-start-at"
                type="datetime-local"
                value={scheduleStart}
                onChange={(e) => setScheduleStart(e.target.value)}
                className="w-full min-h-[42px] px-3 py-2 rounded-lg border border-slate-300 text-sm text-[#0B1F3A]"
              />
            </div>
            <div>
              <label htmlFor="edit-end-at" className="block text-xs font-semibold text-slate-600 mb-1">
                Bitiş Tarihi ve Saati
              </label>
              <input
                id="edit-end-at"
                type="datetime-local"
                value={scheduleEnd}
                onChange={(e) => setScheduleEnd(e.target.value)}
                className="w-full min-h-[42px] px-3 py-2 rounded-lg border border-slate-300 text-sm text-[#0B1F3A]"
              />
            </div>
          </div>
          {scheduleError && <p className="text-xs text-red-700">{scheduleError}</p>}
          <div className="flex items-center gap-2">
            <button
              type="submit"
              disabled={busyId === scheduleTest.id}
              className="min-h-[40px] px-4 py-2 rounded-lg bg-[#0B1F3A] text-white text-xs font-semibold hover:bg-[#1D4ED8] disabled:opacity-60"
            >
              Tarihleri Kaydet
            </button>
            <button
              type="button"
              onClick={() => {
                setScheduleStart('');
                setScheduleEnd('');
              }}
              className="min-h-[40px] px-3 py-2 rounded-lg text-xs font-medium text-slate-600 hover:bg-slate-100"
            >
              Tarihleri Temizle
            </button>
          </div>
        </form>
      )}

      {/* Test Sonuçları Paneli */}
      {resultsTest && (
        <div className="p-6 rounded-2xl bg-white border border-slate-200/90 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
            <div>
              <h3 className="font-display text-lg font-bold text-[#0B1F3A]">
                Test Sonuçları — {resultsTest.title}
              </h3>
              {resultsTest.shareCode && (
                <p className="text-xs font-mono text-slate-500 mt-0.5">
                  Kod: {resultsTest.shareCode}
                </p>
              )}
            </div>
            <div className="flex items-center gap-2">
              {results.length > 0 && (
                <button
                  type="button"
                  onClick={handleExportResultsCsv}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold bg-[#0B1F3A] text-white hover:bg-[#1D4ED8]"
                >
                  <Download className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>CSV İndir</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => setResultsTest(null)}
                className="px-3 py-2 rounded-lg text-xs font-semibold text-slate-600 border border-slate-300"
              >
                Kapat
              </button>
            </div>
          </div>

          {resultsLoading ? (
            <div className="py-8 flex items-center justify-center gap-2 text-sm text-slate-600">
              <Loader2 className="w-4 h-4 animate-spin text-[#1D4ED8]" aria-hidden="true" />
              <span>Sonuçlar yükleniyor...</span>
            </div>
          ) : resultsError ? (
            <p className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg px-4 py-3">
              {resultsError}
            </p>
          ) : results.length === 0 ? (
            <p className="py-6 text-sm text-slate-500 text-center">
              Bu testi henüz çözen bir öğrenci bulunmuyor.
            </p>
          ) : (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="p-4 rounded-xl bg-[#F8FAFD] border border-slate-200">
                  <p className="text-xs text-slate-500">Katılan Öğrenci</p>
                  <p className="mt-1 font-display text-2xl font-bold text-[#0B1F3A]">{results.length}</p>
                </div>
                <div className="p-4 rounded-xl bg-[#F8FAFD] border border-slate-200">
                  <p className="text-xs text-slate-500">Ortalama Başarı</p>
                  <p className="mt-1 font-display text-2xl font-bold text-[#1D4ED8]">%{avgScore}</p>
                </div>
                <div className="p-4 rounded-xl bg-[#F8FAFD] border border-slate-200">
                  <p className="text-xs text-slate-500">En Yüksek Başarı</p>
                  <p className="mt-1 font-display text-2xl font-bold text-emerald-700">%{maxScore}</p>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 text-xs text-slate-500">
                      <th className="py-2.5 pr-3 font-semibold">Öğrenci</th>
                      <th className="py-2.5 px-3 font-semibold">Sınıf</th>
                      <th className="py-2.5 px-3 font-semibold text-center">D / Y / B</th>
                      <th className="py-2.5 px-3 font-semibold text-center">Başarı</th>
                      <th className="py-2.5 px-3 font-semibold">Süre</th>
                      <th className="py-2.5 pl-3 font-semibold">Tarih</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {results.map((r) => (
                      <tr key={r.id}>
                        <td className="py-3 pr-3 font-medium text-[#0B1F3A]">{r.studentName}</td>
                        <td className="py-3 px-3 text-slate-600">{r.studentClassName || '—'}</td>
                        <td className="py-3 px-3 text-center font-mono text-xs tabular-nums">
                          <span className="text-emerald-700 font-semibold">{r.correctCount}</span> /{' '}
                          <span className="text-red-700 font-semibold">{r.wrongCount}</span> /{' '}
                          <span className="text-slate-500">{r.blankCount}</span>
                        </td>
                        <td className="py-3 px-3 text-center font-mono font-bold text-[#1D4ED8]">
                          %{r.scorePercent}
                        </td>
                        <td className="py-3 px-3 text-xs text-slate-600 whitespace-nowrap">
                          {formatDuration(r.durationSeconds)}
                        </td>
                        <td className="py-3 pl-3 text-xs text-slate-500 whitespace-nowrap">
                          {r.submittedAt?.toDate ? r.submittedAt.toDate().toLocaleString('tr-TR') : '—'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>
      )}

      {/* Önizleme ve Yazdırma Paneli */}
      {previewTest && (
        <div className="p-6 sm:p-8 rounded-2xl bg-white border border-slate-200/90 space-y-6">
          <div className="flex items-center justify-between gap-3 pb-4 border-b border-slate-200">
            <div>
              <h3 className="font-display text-xl font-bold text-[#0B1F3A]">{previewTest.title}</h3>
              <p className="mt-1 text-xs font-mono text-slate-500 tabular-nums">
                {previewTest.questionCount} soru · {previewTest.durationMinutes} dakika
                {previewTest.shareCode ? ` · Kod: ${previewTest.shareCode}` : ''}
              </p>
            </div>
            <div className="flex items-center gap-2 print:hidden">
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold text-white bg-[#0B1F3A] hover:bg-[#1D4ED8]"
              >
                <Printer className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Yazdır</span>
              </button>
              <button
                type="button"
                onClick={() => setPreviewTest(null)}
                className="px-3.5 py-2 rounded-lg text-xs font-semibold text-slate-600 border border-slate-300"
              >
                Kapat
              </button>
            </div>
          </div>
          <ol className="space-y-6">
            {previewQuestions.map((q, index) => (
              <li key={q.id} className="pb-5 border-b border-slate-100 last:border-b-0 space-y-3">
                <p className="text-[15px] text-[#0B1F3A]">
                  <span className="font-mono font-bold mr-2">{index + 1}.</span>
                  {q.prompt}
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-sm text-slate-700 pl-6">
                  <p>A) {q.optionA}</p>
                  <p>B) {q.optionB}</p>
                  <p>C) {q.optionC}</p>
                  <p>D) {q.optionD}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      )}
    </div>
  );
}
