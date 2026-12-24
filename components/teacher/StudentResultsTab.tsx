'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  BarChart3,
  Download,
  Loader2,
  Search,
  UserCheck,
  X,
} from 'lucide-react';
import {
  TrendLineChart,
  VerticalBarChart,
} from '@/components/analytics/AnalyticsCharts';
import {
  listAllTestResultsForAdmin,
  listResultsForTeacher,
  type FirestoreQuestion,
  type FirestoreTestResult,
  type FirestoreTestSheet,
} from '@/lib/firebase/firestore-service';
import type { Subject } from '@/lib/types';

interface StudentResultsTabProps {
  currentUid: string | null;
  isFirebaseAdmin: boolean;
  tests: FirestoreTestSheet[];
  allQuestions: FirestoreQuestion[];
  subjects: Subject[];
}

interface StudentAggregate {
  studentUid: string;
  studentName: string;
  studentClassName: string;
  attemptCount: number;
  totalCorrect: number;
  totalWrong: number;
  totalBlank: number;
  totalQuestions: number;
  averageScore: number;
  bestScore: number;
  latestMs: number;
  results: FirestoreTestResult[];
}

function escapeCsvCell(value: string | number): string {
  const text = String(value ?? '');
  if (/[",\n;]/.test(text)) {
    return `"${text.replace(/"/g, '""')}"`;
  }
  return text;
}

function formatDuration(seconds: number): string {
  const safe = Math.max(0, Math.round(seconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${mins} dk ${secs} sn`;
}

export default function StudentResultsTab({
  currentUid,
  isFirebaseAdmin,
  tests,
  allQuestions,
  subjects,
}: StudentResultsTabProps) {
  const [rawResults, setRawResults] = useState<FirestoreTestResult[]>([]);
  const [loading, setLoading] = useState(Boolean(currentUid));
  const [error, setError] = useState<string | null>(null);

  const [selectedTestId, setSelectedTestId] = useState<string>('all');
  const [selectedClass, setSelectedClass] = useState<string>('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [focusedStudentUid, setFocusedStudentUid] = useState<string | null>(null);

  useEffect(() => {
    if (!currentUid) return;
    let active = true;
    const loader = isFirebaseAdmin
      ? listAllTestResultsForAdmin()
      : listResultsForTeacher(currentUid);

    loader
      .then((list) => {
        if (!active) return;
        setRawResults(list);
        setError(null);
      })
      .catch(() => {
        if (!active) return;
        setError('Yetkili öğrenci sonuçları yüklenirken bir sorun oluştu.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [currentUid, isFirebaseAdmin]);

  const classOptions = useMemo(() => {
    const set = new Set<string>();
    rawResults.forEach((r) => {
      const cls = (r.studentClassName ?? '').trim();
      if (cls) set.add(cls);
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b, 'tr-TR'));
  }, [rawResults]);

  const testOptions = useMemo(() => {
    const map = new Map<string, string>();
    tests.forEach((t) => map.set(t.id, t.title));
    rawResults.forEach((r) => {
      if (!map.has(r.testId)) map.set(r.testId, r.testTitle);
    });
    return Array.from(map.entries()).map(([id, title]) => ({ id, title }));
  }, [tests, rawResults]);

  const filteredResults = useMemo(() => {
    const q = searchTerm.trim().toLocaleLowerCase('tr-TR');
    return rawResults.filter((r) => {
      if (selectedTestId !== 'all' && r.testId !== selectedTestId) return false;
      if (selectedClass !== 'all' && (r.studentClassName ?? '').trim() !== selectedClass) return false;
      if (q) {
        const hitName = r.studentName.toLocaleLowerCase('tr-TR').includes(q);
        const hitTest = r.testTitle.toLocaleLowerCase('tr-TR').includes(q);
        const hitCode = (r.shareCode ?? '').toLocaleLowerCase('tr-TR').includes(q);
        if (!hitName && !hitTest && !hitCode) return false;
      }
      return true;
    });
  }, [rawResults, selectedTestId, selectedClass, searchTerm]);

  const summary = useMemo(() => {
    let totalCorrect = 0;
    let totalWrong = 0;
    let totalBlank = 0;
    let scoreSum = 0;
    let bestScore = 0;
    const studentSet = new Set<string>();

    filteredResults.forEach((r) => {
      totalCorrect += r.correctCount;
      totalWrong += r.wrongCount;
      totalBlank += r.blankCount;
      scoreSum += r.scorePercent;
      if (r.scorePercent > bestScore) bestScore = r.scorePercent;
      studentSet.add(r.studentUid);
    });

    return {
      attemptCount: filteredResults.length,
      studentCount: studentSet.size,
      avgScore: filteredResults.length > 0 ? Math.round(scoreSum / filteredResults.length) : 0,
      bestScore,
      totalCorrect,
      totalWrong,
      totalBlank,
    };
  }, [filteredResults]);

  const scoreDistributionData = useMemo(() => {
    const buckets = [
      { key: 'b0', label: '0–49', color: '#DC2626', count: 0 },
      { key: 'b1', label: '50–69', color: '#D97706', count: 0 },
      { key: 'b2', label: '70–84', color: '#1D4ED8', count: 0 },
      { key: 'b3', label: '85–100', color: '#059669', count: 0 },
    ];
    filteredResults.forEach((r) => {
      if (r.scorePercent < 50) buckets[0].count += 1;
      else if (r.scorePercent < 70) buckets[1].count += 1;
      else if (r.scorePercent < 85) buckets[2].count += 1;
      else buckets[3].count += 1;
    });
    const maxCount = Math.max(1, ...buckets.map((b) => b.count));
    return buckets.map((b) => ({
      key: b.key,
      label: b.label,
      value: b.count,
      maxValue: maxCount,
      color: b.color,
      meta: `${b.count} sonuç`,
    }));
  }, [filteredResults]);

  const classAverageData = useMemo(() => {
    const map = new Map<string, { sum: number; count: number }>();
    filteredResults.forEach((r) => {
      const cls = (r.studentClassName ?? '').trim() || 'Sınıf Belirtilmedi';
      const prev = map.get(cls) ?? { sum: 0, count: 0 };
      map.set(cls, { sum: prev.sum + r.scorePercent, count: prev.count + 1 });
    });
    return Array.from(map.entries())
      .map(([cls, val]) => ({
        key: cls,
        label: cls,
        value: Math.round(val.sum / val.count),
        color: '#0B1F3A',
        meta: `${val.count} çözüm`,
      }))
      .sort((a, b) => b.value - a.value);
  }, [filteredResults]);

  const studentAggregates = useMemo<StudentAggregate[]>(() => {
    const map = new Map<string, StudentAggregate>();
    filteredResults.forEach((r) => {
      const ms = r.submittedAt?.toMillis?.() ?? 0;
      const existing = map.get(r.studentUid);
      if (!existing) {
        map.set(r.studentUid, {
          studentUid: r.studentUid,
          studentName: r.studentName,
          studentClassName: (r.studentClassName ?? '').trim(),
          attemptCount: 1,
          totalCorrect: r.correctCount,
          totalWrong: r.wrongCount,
          totalBlank: r.blankCount,
          totalQuestions: r.totalQuestions,
          averageScore: r.scorePercent,
          bestScore: r.scorePercent,
          latestMs: ms,
          results: [r],
        });
      } else {
        existing.attemptCount += 1;
        existing.totalCorrect += r.correctCount;
        existing.totalWrong += r.wrongCount;
        existing.totalBlank += r.blankCount;
        existing.totalQuestions += r.totalQuestions;
        existing.bestScore = Math.max(existing.bestScore, r.scorePercent);
        existing.latestMs = Math.max(existing.latestMs, ms);
        existing.results.push(r);
        if (!existing.studentClassName && r.studentClassName) {
          existing.studentClassName = r.studentClassName.trim();
        }
        const sumScores = existing.results.reduce((acc, item) => acc + item.scorePercent, 0);
        existing.averageScore = Math.round(sumScores / existing.results.length);
      }
    });
    return Array.from(map.values()).sort((a, b) => b.averageScore - a.averageScore || b.attemptCount - a.attemptCount);
  }, [filteredResults]);

  const focusedStudent = useMemo(
    () => (focusedStudentUid ? studentAggregates.find((s) => s.studentUid === focusedStudentUid) ?? null : null),
    [focusedStudentUid, studentAggregates]
  );

  const focusedStudentDetails = useMemo(() => {
    if (!focusedStudent) return null;
    const questionById = new Map(allQuestions.map((q) => [q.id, q]));
    const subjectNameBySlug = new Map(subjects.map((s) => [s.slug, s.name]));

    const subjectStats = new Map<string, { label: string; correct: number; wrong: number; total: number }>();
    const diffStats = new Map<string, { label: string; correct: number; wrong: number; total: number }>([
      ['easy', { label: 'Kolay', correct: 0, wrong: 0, total: 0 }],
      ['medium', { label: 'Orta', correct: 0, wrong: 0, total: 0 }],
      ['hard', { label: 'Zor', correct: 0, wrong: 0, total: 0 }],
    ]);

    focusedStudent.results.forEach((res) => {
      Object.entries(res.answers ?? {}).forEach(([qId, selectedOpt]) => {
        const q = questionById.get(qId);
        if (!q) return;
        const isCorrect = selectedOpt === q.correctOption;

        const sName = subjectNameBySlug.get(q.subjectSlug) ?? q.subjectSlug;
        const sPrev = subjectStats.get(q.subjectSlug) ?? { label: sName, correct: 0, wrong: 0, total: 0 };
        sPrev.total += 1;
        if (isCorrect) sPrev.correct += 1;
        else sPrev.wrong += 1;
        subjectStats.set(q.subjectSlug, sPrev);

        const dPrev = diffStats.get(q.difficulty);
        if (dPrev) {
          dPrev.total += 1;
          if (isCorrect) dPrev.correct += 1;
          else dPrev.wrong += 1;
        }
      });
    });

    const timelinePoints = [...focusedStudent.results]
      .sort((a, b) => (a.submittedAt?.toMillis?.() ?? 0) - (b.submittedAt?.toMillis?.() ?? 0))
      .map((r) => ({
        key: r.id,
        label: r.submittedAt?.toDate
          ? r.submittedAt.toDate().toLocaleDateString('tr-TR', { day: '2-digit', month: 'short' })
          : '—',
        title: r.testTitle,
        value: r.scorePercent,
        meta: `${r.correctCount}D / ${r.wrongCount}Y / ${r.blankCount}B`,
      }));

    return {
      timelinePoints,
      subjectBars: Array.from(subjectStats.entries()).map(([slug, val]) => ({
        key: slug,
        label: val.label,
        value: Math.round((val.correct / Math.max(1, val.total)) * 100),
        color: '#1D4ED8',
        meta: `${val.correct}D / ${val.wrong}Y`,
      })),
      diffBars: Array.from(diffStats.entries())
        .filter(([, val]) => val.total > 0)
        .map(([key, val]) => ({
          key,
          label: val.label,
          value: Math.round((val.correct / Math.max(1, val.total)) * 100),
          color: key === 'easy' ? '#059669' : key === 'medium' ? '#1D4ED8' : '#D97706',
          meta: `${val.correct}D / ${val.wrong}Y`,
        })),
    };
  }, [focusedStudent, allQuestions, subjects]);

  const handleExportCsv = () => {
    if (filteredResults.length === 0) return;
    const headers = ['Öğrenci', 'Sınıf', 'Test', 'Kod', 'Doğru', 'Yanlış', 'Boş', 'Toplam', 'Puan (%)', 'Süre', 'Tarih'];
    const rows = filteredResults.map((r) => [
      escapeCsvCell(r.studentName),
      escapeCsvCell(r.studentClassName ?? ''),
      escapeCsvCell(r.testTitle),
      escapeCsvCell(r.shareCode ?? ''),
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
    link.download = 'yetkili-ogrenci-sonuclari.csv';
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  if (!currentUid) {
    return (
      <div className="p-8 rounded-2xl bg-white border border-slate-200 text-center space-y-2">
        <p className="font-display text-lg font-bold text-[#0B1F3A]">Firebase Bağlantısı Gerekli</p>
        <p className="text-sm text-slate-600">
          Yetkili öğrenci sonuçlarını görüntülemek için üstteki düğmeden Google hesabınızla bağlanın.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="p-6 rounded-2xl bg-white border border-slate-200/90 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-xl font-bold text-[#0B1F3A]">Öğrenci Başarı Sonuçları</h2>
          <p className="mt-1 text-sm text-slate-500">
            {isFirebaseAdmin
              ? 'Yönetici yetkisiyle sistemdeki tüm test sonuçlarını gerçek verilerle inceliyorsunuz.'
              : 'Güvenlik kuralları gereği yalnızca kendi oluşturduğunuz testlere katılan yetkili öğrencilerin sonuçlarını görüntüleyebilirsiniz.'}
          </p>
        </div>
        {filteredResults.length > 0 && (
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center justify-center gap-2 min-h-[40px] px-4 py-2 rounded-xl bg-[#0B1F3A] text-white text-xs sm:text-sm font-semibold hover:bg-[#1D4ED8] shrink-0"
          >
            <Download className="w-4 h-4" aria-hidden="true" />
            <span>CSV İndir</span>
          </button>
        )}
      </div>

      {/* Filtreler */}
      <div className="p-4 sm:p-5 rounded-2xl bg-white border border-slate-200/90 grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Öğrenci, test veya kod ara..."
            className="w-full min-h-[42px] pl-9 pr-3 py-2 rounded-lg border border-slate-300 text-sm text-[#0B1F3A] focus:outline-none focus:border-[#1D4ED8]"
          />
        </div>
        <select
          value={selectedTestId}
          onChange={(e) => setSelectedTestId(e.target.value)}
          className="w-full min-h-[42px] px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm text-[#0B1F3A]"
        >
          <option value="all">Tüm Yetkili Testler</option>
          {testOptions.map((t) => (
            <option key={t.id} value={t.id}>
              {t.title}
            </option>
          ))}
        </select>
        <select
          value={selectedClass}
          onChange={(e) => setSelectedClass(e.target.value)}
          className="w-full min-h-[42px] px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm text-[#0B1F3A]"
        >
          <option value="all">Tüm Sınıflar</option>
          {classOptions.map((cls) => (
            <option key={cls} value={cls}>
              {cls}
            </option>
          ))}
        </select>
      </div>

      {error && (
        <p role="alert" className="flex items-center gap-2 text-sm text-red-700 bg-red-50 border border-red-200 rounded-xl px-4 py-3">
          <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </p>
      )}

      {loading ? (
        <div className="p-12 rounded-2xl bg-white border border-slate-200/90 flex items-center justify-center gap-2.5 text-sm text-slate-600">
          <Loader2 className="w-5 h-5 animate-spin text-[#1D4ED8]" aria-hidden="true" />
          <span>Öğrenci sonuçları yükleniyor...</span>
        </div>
      ) : filteredResults.length === 0 ? (
        <div className="p-10 rounded-2xl bg-white border border-slate-200/90 text-center space-y-2">
          <div className="w-12 h-12 rounded-xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto">
            <BarChart3 className="w-6 h-6" aria-hidden="true" />
          </div>
          <p className="font-display text-base font-bold text-[#0B1F3A]">Henüz sonuç kaydı bulunmuyor</p>
          <p className="text-sm text-slate-500 max-w-md mx-auto">
            Öğrencileriniz paylaştığınız test kodlarıyla testleri çözdüğünde tüm gerçek başarı analizleri ve grafikler burada listelenir.
          </p>
        </div>
      ) : (
        <>
          {/* KPI Kartları */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="p-5 rounded-2xl bg-white border border-slate-200/90">
              <p className="text-xs font-semibold text-slate-500">Toplam Test Çözümü</p>
              <p className="mt-2 font-display text-3xl font-bold text-[#0B1F3A] tabular-nums">
                {summary.attemptCount}
              </p>
            </div>
            <div className="p-5 rounded-2xl bg-white border border-slate-200/90">
              <p className="text-xs font-semibold text-slate-500">Katılan Öğrenci</p>
              <p className="mt-2 font-display text-3xl font-bold text-[#1D4ED8] tabular-nums">
                {summary.studentCount}
              </p>
            </div>
            <div className="p-5 rounded-2xl bg-white border border-slate-200/90">
              <p className="text-xs font-semibold text-slate-500">Ortalama Başarı</p>
              <p className="mt-2 font-display text-3xl font-bold text-emerald-700 tabular-nums">
                %{summary.avgScore}
              </p>
            </div>
            <div className="p-5 rounded-2xl bg-white border border-slate-200/90">
              <p className="text-xs font-semibold text-slate-500">En Yüksek Puan</p>
              <p className="mt-2 font-display text-3xl font-bold text-[#0B1F3A] tabular-nums">
                %{summary.bestScore}
              </p>
              <p className="mt-1 text-[11px] text-slate-500 font-mono">
                {summary.totalCorrect}D / {summary.totalWrong}Y / {summary.totalBlank}B
              </p>
            </div>
          </div>

          {/* Grafikler */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <div className="p-6 rounded-2xl bg-white border border-slate-200/90 space-y-4">
              <div>
                <h3 className="font-display text-base font-bold text-[#0B1F3A]">Başarı Puanı Dağılımı</h3>
                <p className="text-xs text-slate-500">Yetkili test çözümlerinin puan aralıklarına göre sayısı</p>
              </div>
              <VerticalBarChart data={scoreDistributionData} unitSuffix="sonuç" />
            </div>
            <div className="p-6 rounded-2xl bg-white border border-slate-200/90 space-y-4">
              <div>
                <h3 className="font-display text-base font-bold text-[#0B1F3A]">Sınıflara Göre Ortalama Başarı</h3>
                <p className="text-xs text-slate-500">Katılımcı öğrencilerin sınıf bazlı ortalama puanları</p>
              </div>
              <VerticalBarChart data={classAverageData} />
            </div>
          </div>

          {/* Öğrenci Bazlı Özet */}
          <div className="p-6 rounded-2xl bg-white border border-slate-200/90 space-y-4">
            <div>
              <h3 className="font-display text-base font-bold text-[#0B1F3A] flex items-center gap-2">
                <UserCheck className="w-4 h-4 text-[#1D4ED8]" aria-hidden="true" />
                <span>Öğrenci Bazlı Analiz</span>
              </h3>
              <p className="text-xs text-slate-500">
                Ayrıntılı gelişim grafiği ve soru dağılımı görmek için bir öğrenciye tıklayın.
              </p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-xs text-slate-500">
                    <th className="py-2.5 pr-3 font-semibold">Öğrenci</th>
                    <th className="py-2.5 px-3 font-semibold">Sınıf</th>
                    <th className="py-2.5 px-3 font-semibold text-center">Test</th>
                    <th className="py-2.5 px-3 font-semibold text-center">Toplam D / Y / B</th>
                    <th className="py-2.5 px-3 font-semibold text-center">Ortalama</th>
                    <th className="py-2.5 pl-3 font-semibold text-right">Detay</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {studentAggregates.map((st) => (
                    <tr
                      key={st.studentUid}
                      className={focusedStudentUid === st.studentUid ? 'bg-blue-50/50' : 'hover:bg-slate-50/70'}
                    >
                      <td className="py-3 pr-3 font-semibold text-[#0B1F3A]">{st.studentName}</td>
                      <td className="py-3 px-3 text-slate-600">{st.studentClassName || '—'}</td>
                      <td className="py-3 px-3 text-center font-mono text-xs tabular-nums">{st.attemptCount}</td>
                      <td className="py-3 px-3 text-center font-mono text-xs tabular-nums">
                        <span className="text-emerald-700 font-semibold">{st.totalCorrect}</span> /{' '}
                        <span className="text-red-700 font-semibold">{st.totalWrong}</span> /{' '}
                        <span className="text-slate-500">{st.totalBlank}</span>
                      </td>
                      <td className="py-3 px-3 text-center font-mono font-bold text-[#1D4ED8] tabular-nums">
                        %{st.averageScore}
                      </td>
                      <td className="py-3 pl-3 text-right">
                        <button
                          type="button"
                          onClick={() =>
                            setFocusedStudentUid((prev) =>
                              prev === st.studentUid ? null : st.studentUid
                            )
                          }
                          className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-semibold text-[#0B1F3A] hover:border-[#1D4ED8] hover:text-[#1D4ED8]"
                        >
                          {focusedStudentUid === st.studentUid ? 'Gizle' : 'İncele'}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Seçili Öğrenci Detay Paneli */}
          {focusedStudent && focusedStudentDetails && (
            <div className="p-6 rounded-2xl bg-white border-2 border-[#1D4ED8]/30 space-y-6">
              <div className="flex items-start justify-between gap-3 pb-4 border-b border-slate-100">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#1D4ED8]">
                    Öğrenci Detay Analizi
                  </p>
                  <h3 className="mt-0.5 font-display text-xl font-bold text-[#0B1F3A]">
                    {focusedStudent.studentName}
                    {focusedStudent.studentClassName && (
                      <span className="ml-2 text-sm font-normal text-slate-500">
                        ({focusedStudent.studentClassName})
                      </span>
                    )}
                  </h3>
                  <p className="mt-1 text-xs text-slate-500 font-mono">
                    {focusedStudent.attemptCount} test · Ortalama %{focusedStudent.averageScore} · En Yüksek %{focusedStudent.bestScore}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setFocusedStudentUid(null)}
                  aria-label="Detay panelini kapat"
                  className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-500 hover:bg-slate-100"
                >
                  <X className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>

              <div className="space-y-2">
                <h4 className="font-display text-sm font-bold text-[#0B1F3A]">Zaman İçindeki Test Gelişimi</h4>
                <TrendLineChart points={focusedStudentDetails.timelinePoints} />
              </div>

              {(focusedStudentDetails.subjectBars.length > 0 || focusedStudentDetails.diffBars.length > 0) && (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                  {focusedStudentDetails.subjectBars.length > 0 && (
                    <div className="space-y-2">
                      <h4 className="font-display text-sm font-bold text-[#0B1F3A]">Ders Bazlı Başarı (Yetkili Testler)</h4>
                      <VerticalBarChart data={focusedStudentDetails.subjectBars} />
                    </div>
                  )}
                  {focusedStudentDetails.diffBars.length > 0 && (
                    <div className="space-y-2">
                      <h4 className="font-display text-sm font-bold text-[#0B1F3A]">Zorluk Bazlı Başarı (Yetkili Testler)</h4>
                      <VerticalBarChart data={focusedStudentDetails.diffBars} />
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Tüm Gönderimler */}
          <div className="p-6 rounded-2xl bg-white border border-slate-200/90 space-y-4">
            <h3 className="font-display text-base font-bold text-[#0B1F3A]">
              Tüm Yetkili Test Sonuçları ({filteredResults.length})
            </h3>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-xs text-slate-500">
                    <th className="py-2.5 pr-3 font-semibold">Öğrenci</th>
                    <th className="py-2.5 px-3 font-semibold">Sınıf</th>
                    <th className="py-2.5 px-3 font-semibold">Test</th>
                    <th className="py-2.5 px-3 font-semibold text-center">D / Y / B</th>
                    <th className="py-2.5 px-3 font-semibold text-center">Başarı</th>
                    <th className="py-2.5 px-3 font-semibold">Süre</th>
                    <th className="py-2.5 pl-3 font-semibold">Tarih</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredResults.map((r) => (
                    <tr key={r.id}>
                      <td className="py-3 pr-3 font-medium text-[#0B1F3A]">{r.studentName}</td>
                      <td className="py-3 px-3 text-slate-600">{r.studentClassName || '—'}</td>
                      <td className="py-3 px-3 text-slate-700">
                        {r.testTitle}
                        {r.shareCode && (
                          <span className="ml-1.5 font-mono text-[11px] text-slate-400">{r.shareCode}</span>
                        )}
                      </td>
                      <td className="py-3 px-3 text-center font-mono text-xs tabular-nums">
                        <span className="text-emerald-700 font-semibold">{r.correctCount}</span> /{' '}
                        <span className="text-red-700 font-semibold">{r.wrongCount}</span> /{' '}
                        <span className="text-slate-500">{r.blankCount}</span>
                      </td>
                      <td className="py-3 px-3 text-center font-mono font-bold text-[#1D4ED8] tabular-nums">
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
          </div>
        </>
      )}
    </div>
  );
}
