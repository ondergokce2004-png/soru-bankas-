'use client';

import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Award,
  BarChart3,
  BookOpen,
  RotateCcw,
  Target,
  TrendingUp,
} from 'lucide-react';
import {
  computeStudentAnalytics,
  type PerformanceBucket,
} from '@/lib/analytics/student-analytics';
import {
  AccuracyDonutChart,
  TrendLineChart,
  VerticalBarChart,
} from '@/components/analytics/AnalyticsCharts';
import type {
  FirestoreQuestion,
  FirestoreStudentAnswer,
  FirestoreTestResult,
} from '@/lib/firebase/firestore-service';
import type { Subject, SubjectSlug } from '@/lib/types';

interface StudentAnalyticsTabProps {
  subjects: Subject[];
  questions: FirestoreQuestion[];
  answers: FirestoreStudentAnswer[];
  testResults: FirestoreTestResult[];
  onStartSolving: (title: string, queue: FirestoreQuestion[], startIndex?: number) => void;
  onGoToQuestionBank: () => void;
}

type BreakdownTab = 'unit' | 'topic' | 'outcome';
type TimelineMode = 'tests' | 'daily';

const DIFFICULTY_LABELS: Record<string, string> = {
  easy: 'Kolay',
  medium: 'Orta',
  hard: 'Zor',
};

const DIFFICULTY_COLORS: Record<string, string> = {
  easy: '#059669',
  medium: '#1D4ED8',
  hard: '#D97706',
};

const SUBJECT_BAR_COLORS: Record<string, string> = {
  matematik: '#1D4ED8',
  'fen-bilimleri': '#059669',
  turkce: '#0B1F3A',
  'sosyal-bilgiler': '#0F766E',
  ingilizce: '#4F46E5',
  'din-kulturu': '#D97706',
};

function getBarColorByPercent(pct: number): string {
  if (pct >= 75) return 'bg-emerald-600';
  if (pct >= 50) return 'bg-[#1D4ED8]';
  return 'bg-red-600';
}

function BreakdownBarRow({
  item,
  actionLabel,
  onAction,
}: {
  item: PerformanceBucket;
  actionLabel?: string;
  onAction?: () => void;
}) {
  return (
    <div className="py-3.5 border-b border-slate-100 last:border-b-0 space-y-2">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div className="min-w-0">
          <p className="text-sm font-semibold text-[#0B1F3A] truncate">{item.label}</p>
          {item.subLabel && <p className="text-xs text-slate-500 line-clamp-1">{item.subLabel}</p>}
        </div>
        <div className="flex items-center gap-3 shrink-0">
          <span className="font-mono text-xs text-slate-600 tabular-nums">
            <span className="text-emerald-700 font-semibold">{item.correct}D</span> /{' '}
            <span className="text-red-700 font-semibold">{item.wrong}Y</span> ({item.solved} soru)
          </span>
          <span className="font-mono text-xs font-bold text-[#0B1F3A] w-11 text-right tabular-nums">
            %{item.successPercent}
          </span>
          {actionLabel && onAction && (
            <button
              type="button"
              onClick={onAction}
              className="px-2.5 py-1 rounded-lg border border-slate-300 text-[11px] font-semibold text-[#0B1F3A] hover:border-[#1D4ED8] hover:text-[#1D4ED8] whitespace-nowrap"
            >
              {actionLabel}
            </button>
          )}
        </div>
      </div>
      <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
        <div
          className={`h-full rounded-full transition-all duration-300 ${getBarColorByPercent(item.successPercent)}`}
          style={{ width: `${item.solved > 0 ? Math.max(item.successPercent, 3) : 0}%` }}
        />
      </div>
    </div>
  );
}

export default function StudentAnalyticsTab({
  subjects,
  questions,
  answers,
  testResults,
  onStartSolving,
  onGoToQuestionBank,
}: StudentAnalyticsTabProps) {
  const [breakdownTab, setBreakdownTab] = useState<BreakdownTab>('unit');
  const [subjectFilter, setSubjectFilter] = useState<'all' | SubjectSlug>('all');
  const [timelineMode, setTimelineMode] = useState<TimelineMode>(
    testResults.length > 0 ? 'tests' : 'daily'
  );

  const analytics = useMemo(
    () => computeStudentAnalytics(subjects, questions, answers, testResults),
    [subjects, questions, answers, testResults]
  );

  const hasAnyData = analytics.totalSolved > 0 || analytics.testsCompleted > 0;

  const subjectChartData = useMemo(
    () =>
      analytics.bySubject.map((s) => ({
        key: s.key,
        label: subjects.find((subj) => subj.slug === s.key)?.shortName ?? s.label,
        value: s.successPercent,
        color: SUBJECT_BAR_COLORS[s.key] ?? '#1D4ED8',
        meta: s.solved > 0 ? `${s.correct}D / ${s.wrong}Y` : 'Kayıt yok',
      })),
    [analytics.bySubject, subjects]
  );

  const difficultyChartData = useMemo(
    () =>
      analytics.byDifficulty.map((d) => ({
        key: d.key,
        label: d.label,
        value: d.successPercent,
        color: DIFFICULTY_COLORS[d.key] ?? '#1D4ED8',
        meta: d.solved > 0 ? `${d.correct}D / ${d.wrong}Y (${d.solved})` : 'Çözülmedi',
      })),
    [analytics.byDifficulty]
  );

  const timelinePoints = useMemo(() => {
    if (timelineMode === 'tests') {
      return analytics.testTimeline.map((pt) => ({
        key: pt.id,
        label: pt.dateLabel,
        title: pt.title,
        value: pt.scorePercent,
        meta: `${pt.correctCount}D / ${pt.wrongCount}Y / ${pt.blankCount}B`,
      }));
    }
    return analytics.dailyTimeline.map((pt) => ({
      key: pt.dateKey,
      label: pt.dateLabel,
      title: `${pt.dateLabel} Soru Çözümü`,
      value: pt.successPercent,
      meta: `${pt.correct}D / ${pt.wrong}Y (${pt.solved} soru)`,
    }));
  }, [timelineMode, analytics.testTimeline, analytics.dailyTimeline]);

  const filteredBreakdown = useMemo(() => {
    const list =
      breakdownTab === 'unit'
        ? analytics.byUnit
        : breakdownTab === 'topic'
          ? analytics.byTopic
          : analytics.byOutcome;
    if (subjectFilter === 'all') return list;
    return list.filter((item) => item.subjectSlug === subjectFilter);
  }, [analytics.byUnit, analytics.byTopic, analytics.byOutcome, breakdownTab, subjectFilter]);

  const handlePracticeTopic = (bucket: PerformanceBucket) => {
    const topicQuestions = questions.filter(
      (q) =>
        (!bucket.subjectSlug || q.subjectSlug === bucket.subjectSlug) &&
        (!bucket.unitId || q.unitId === bucket.unitId) &&
        (!bucket.topicId || q.topicId === bucket.topicId)
    );
    if (topicQuestions.length > 0) {
      onStartSolving(`Konu Tekrarı · ${bucket.label}`, topicQuestions, 0);
    }
  };

  const handlePracticeOutcome = (bucket: PerformanceBucket) => {
    const outcomeQuestions = questions.filter(
      (q) => q.outcomeId === bucket.key || (q.outcomeCode && q.outcomeCode === bucket.label)
    );
    if (outcomeQuestions.length > 0) {
      onStartSolving(`Kazanım Tekrarı · ${bucket.label}`, outcomeQuestions, 0);
    }
  };

  const wrongQueue = useMemo(
    () => analytics.wrongQuestions.map((entry) => entry.question),
    [analytics.wrongQuestions]
  );

  if (!hasAnyData) {
    return (
      <div className="p-10 rounded-2xl bg-white border border-slate-200/90 text-center space-y-4">
        <div className="w-12 h-12 rounded-xl bg-blue-50 text-[#1D4ED8] flex items-center justify-center mx-auto">
          <BarChart3 className="w-6 h-6" aria-hidden="true" />
        </div>
        <div className="space-y-1.5 max-w-md mx-auto">
          <h2 className="font-display text-xl font-bold text-[#0B1F3A]">Henüz Başarı Verisi Yok</h2>
          <p className="text-sm text-slate-600 leading-relaxed">
            Bu ekran tamamen gerçek çözüm kayıtlarınızdan hesaplanır. Soru Bankası&apos;ndan soru çözdüğünüzde veya bir testi tamamladığınızda tüm grafikler ve analizler otomatik olarak oluşacaktır.
          </p>
        </div>
        <button
          type="button"
          onClick={onGoToQuestionBank}
          className="inline-flex items-center justify-center gap-2 min-h-[44px] px-6 py-2.5 rounded-xl bg-[#0B1F3A] text-white text-sm font-semibold hover:bg-[#1D4ED8]"
        >
          <BookOpen className="w-4 h-4" aria-hidden="true" />
          <span>Soru Bankası&apos;na Git</span>
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Başlık */}
      <div className="p-6 rounded-2xl bg-white border border-slate-200/90 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-xl font-bold text-[#0B1F3A]">Ayrıntılı Başarı Analizi</h2>
          <p className="mt-1 text-sm text-slate-500">
            Tüm istatistik ve grafikler veritabanındaki gerçek soru çözümleriniz ve test sonuçlarınızdan hesaplanır.
          </p>
        </div>
        {wrongQueue.length > 0 && (
          <button
            type="button"
            onClick={() => onStartSolving('Başarı Analizi · Yanlış Tekrarı', wrongQueue, 0)}
            className="inline-flex items-center justify-center gap-2 min-h-[42px] px-4 py-2 rounded-xl bg-red-700 text-white text-xs sm:text-sm font-semibold hover:bg-red-800 whitespace-nowrap shrink-0"
          >
            <RotateCcw className="w-4 h-4" aria-hidden="true" />
            <span>Yanlışları Tekrar Çöz ({wrongQueue.length})</span>
          </button>
        )}
      </div>

      {/* KPI Kartları */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3 sm:gap-4">
        <div className="p-5 rounded-2xl bg-white border border-slate-200/90">
          <p className="text-xs font-semibold text-slate-500">Toplam Çözülen</p>
          <p className="mt-2 font-display text-3xl font-bold text-[#0B1F3A] tabular-nums">
            {analytics.totalSolved}
          </p>
          <p className="mt-1 text-[11px] text-slate-500">{analytics.totalAttempts} toplam deneme</p>
        </div>
        <div className="p-5 rounded-2xl bg-white border border-slate-200/90">
          <p className="text-xs font-semibold text-emerald-700">Doğru Sayısı</p>
          <p className="mt-2 font-display text-3xl font-bold text-emerald-700 tabular-nums">
            {analytics.correctCount}
          </p>
          <p className="mt-1 text-[11px] text-slate-500">Benzersiz doğru kayıt</p>
        </div>
        <div className="p-5 rounded-2xl bg-white border border-slate-200/90">
          <p className="text-xs font-semibold text-red-700">Yanlış Sayısı</p>
          <p className="mt-2 font-display text-3xl font-bold text-red-700 tabular-nums">
            {analytics.wrongCount}
          </p>
          <p className="mt-1 text-[11px] text-slate-500">{analytics.pendingReviewCount} tekrar bekliyor</p>
        </div>
        <div className="p-5 rounded-2xl bg-white border border-slate-200/90">
          <p className="text-xs font-semibold text-slate-500">Boş Sayısı</p>
          <p className="mt-2 font-display text-3xl font-bold text-slate-700 tabular-nums">
            {analytics.blankCount}
          </p>
          <p className="mt-1 text-[11px] text-slate-500">{analytics.testsCompleted} test kaydında</p>
        </div>
        <div className="p-5 rounded-2xl bg-[#0B1F3A] text-white col-span-2 lg:col-span-1">
          <p className="text-xs font-semibold text-slate-300">Başarı Yüzdesi</p>
          <p className="mt-2 font-display text-3xl font-bold text-white tabular-nums">
            %{analytics.successPercent}
          </p>
          <p className="mt-1 text-[11px] text-slate-300">
            {analytics.testAverageScore !== null
              ? `Test ort.: %${analytics.testAverageScore}`
              : 'Henüz test çözülmedi'}
          </p>
        </div>
      </div>

      {/* Donut & Zorluk Grafikleri */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="p-6 rounded-2xl bg-white border border-slate-200/90 space-y-4">
          <div>
            <h3 className="font-display text-base font-bold text-[#0B1F3A]">Genel Doğru / Yanlış / Boş Dağılımı</h3>
            <p className="text-xs text-slate-500">Çözülen sorular ve testlerde boş bırakılanların oranı</p>
          </div>
          <AccuracyDonutChart
            correct={analytics.correctCount}
            wrong={analytics.wrongCount}
            blank={analytics.blankCount}
            successPercent={analytics.successPercent}
          />
        </div>

        <div className="p-6 rounded-2xl bg-white border border-slate-200/90 space-y-4">
          <div>
            <h3 className="font-display text-base font-bold text-[#0B1F3A]">Zorluk Seviyesine Göre Başarı</h3>
            <p className="text-xs text-slate-500">Kolay, orta ve zor sorulardaki doğru oranınız</p>
          </div>
          <VerticalBarChart
            data={difficultyChartData}
            emptyText="Henüz zorluk verisi bulunmuyor."
          />
        </div>
      </div>

      {/* Derslere Göre Başarı */}
      <div className="p-6 rounded-2xl bg-white border border-slate-200/90 space-y-5">
        <div>
          <h3 className="font-display text-base font-bold text-[#0B1F3A]">Derslere Göre Başarı</h3>
          <p className="text-xs text-slate-500">Beş LGS dersindeki gerçek başarı yüzdeleriniz</p>
        </div>
        <VerticalBarChart data={subjectChartData} emptyText="Henüz ders bazlı kayıt yok." />
        <div className="overflow-x-auto pt-2">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs text-slate-500">
                <th className="py-2 pr-3 font-semibold">Ders</th>
                <th className="py-2 px-3 font-semibold text-center">Çözülen</th>
                <th className="py-2 px-3 font-semibold text-center">Doğru</th>
                <th className="py-2 px-3 font-semibold text-center">Yanlış</th>
                <th className="py-2 pl-3 font-semibold text-right">Başarı</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {analytics.bySubject.map((s) => (
                <tr key={s.key}>
                  <td className="py-2.5 pr-3 font-medium text-[#0B1F3A]">{s.label}</td>
                  <td className="py-2.5 px-3 text-center font-mono text-xs tabular-nums">{s.solved}</td>
                  <td className="py-2.5 px-3 text-center font-mono text-xs text-emerald-700 font-semibold tabular-nums">
                    {s.correct}
                  </td>
                  <td className="py-2.5 px-3 text-center font-mono text-xs text-red-700 font-semibold tabular-nums">
                    {s.wrong}
                  </td>
                  <td className="py-2.5 pl-3 text-right font-mono text-xs font-bold text-[#1D4ED8] tabular-nums">
                    {s.solved > 0 ? `%${s.successPercent}` : '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Zaman İçindeki Gelişim */}
      <div className="p-6 rounded-2xl bg-white border border-slate-200/90 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="font-display text-base font-bold text-[#0B1F3A] flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-[#1D4ED8]" aria-hidden="true" />
              <span>Zaman İçindeki Gelişim</span>
            </h3>
            <p className="text-xs text-slate-500">Tamamlanan testler ve günlük çözüm başarı eğrisi</p>
          </div>
          <div className="inline-flex p-1 rounded-xl bg-slate-100 shrink-0">
            <button
              type="button"
              onClick={() => setTimelineMode('tests')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                timelineMode === 'tests'
                  ? 'bg-white text-[#0B1F3A] shadow-xs'
                  : 'text-slate-600 hover:text-[#0B1F3A]'
              }`}
            >
              Test Bazlı ({analytics.testTimeline.length})
            </button>
            <button
              type="button"
              onClick={() => setTimelineMode('daily')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                timelineMode === 'daily'
                  ? 'bg-white text-[#0B1F3A] shadow-xs'
                  : 'text-slate-600 hover:text-[#0B1F3A]'
              }`}
            >
              Günlük Çözüm ({analytics.dailyTimeline.length})
            </button>
          </div>
        </div>
        <TrendLineChart
          points={timelinePoints}
          emptyText={
            timelineMode === 'tests'
              ? 'Henüz tamamlanmış bir test bulunmuyor. Test çözdükçe gelişim grafiği burada oluşur.'
              : 'Henüz tarihli soru çözüm kaydı bulunmuyor.'
          }
        />
      </div>

      {/* En Başarılı ve Eksik Konular */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="p-6 rounded-2xl bg-white border border-slate-200/90 space-y-4">
          <h3 className="font-display text-base font-bold text-[#0B1F3A] flex items-center gap-2">
            <Award className="w-4 h-4 text-emerald-600" aria-hidden="true" />
            <span>En Başarılı Olduğum Konular</span>
          </h3>
          {analytics.strongestTopics.length === 0 ? (
            <p className="py-6 text-sm text-slate-500">
              Henüz %60 ve üzeri başarı sağlanan konu kaydı yok.
            </p>
          ) : (
            <div>
              {analytics.strongestTopics.map((topic) => (
                <BreakdownBarRow key={topic.key} item={topic} />
              ))}
            </div>
          )}
        </div>

        <div className="p-6 rounded-2xl bg-white border border-slate-200/90 space-y-4">
          <h3 className="font-display text-base font-bold text-[#0B1F3A] flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-red-600" aria-hidden="true" />
            <span>Eksik Olduğum / Geliştirilecek Konular</span>
          </h3>
          {analytics.weakestTopics.length === 0 ? (
            <p className="py-6 text-sm text-slate-500">
              Şu an eksik olarak işaretlenen bir konu bulunmuyor. Harika gidiyorsunuz!
            </p>
          ) : (
            <div>
              {analytics.weakestTopics.map((topic) => (
                <BreakdownBarRow
                  key={topic.key}
                  item={topic}
                  actionLabel="Konuyu Çalış"
                  onAction={() => handlePracticeTopic(topic)}
                />
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Ünite / Konu / Kazanım Detay Tablosu */}
      <div className="p-6 rounded-2xl bg-white border border-slate-200/90 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Target className="w-4 h-4 text-[#1D4ED8]" aria-hidden="true" />
            <h3 className="font-display text-base font-bold text-[#0B1F3A]">
              Ünite, Konu ve Kazanım Bazlı Başarı
            </h3>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex p-1 rounded-xl bg-slate-100">
              {(
                [
                  { key: 'unit', label: 'Ünite' },
                  { key: 'topic', label: 'Konu' },
                  { key: 'outcome', label: 'Kazanım' },
                ] as const
              ).map((t) => (
                <button
                  key={t.key}
                  type="button"
                  onClick={() => setBreakdownTab(t.key)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                    breakdownTab === t.key
                      ? 'bg-white text-[#0B1F3A] shadow-xs'
                      : 'text-slate-600 hover:text-[#0B1F3A]'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
            <select
              value={subjectFilter}
              onChange={(e) => setSubjectFilter(e.target.value as 'all' | SubjectSlug)}
              className="min-h-[36px] px-3 py-1 rounded-lg border border-slate-300 bg-white text-xs text-[#0B1F3A]"
            >
              <option value="all">Tüm Dersler</option>
              {subjects.map((s) => (
                <option key={s.slug} value={s.slug}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {filteredBreakdown.length === 0 ? (
          <p className="py-6 text-sm text-slate-500 text-center">
            {breakdownTab === 'outcome'
              ? 'Kazanım kodu tanımlanmış çözülmüş soru kaydı henüz bulunmuyor.'
              : 'Seçilen filtreye ait kayıt bulunmuyor.'}
          </p>
        ) : (
          <div>
            {filteredBreakdown.map((item) => (
              <BreakdownBarRow
                key={item.key}
                item={item}
                actionLabel={breakdownTab === 'topic' ? 'Çalış' : breakdownTab === 'outcome' ? 'Pekiştir' : undefined}
                onAction={
                  breakdownTab === 'topic'
                    ? () => handlePracticeTopic(item)
                    : breakdownTab === 'outcome'
                      ? () => handlePracticeOutcome(item)
                      : undefined
                }
              />
            ))}
          </div>
        )}
      </div>

      {/* Yanlış Yapılan Sorular */}
      <div className="p-6 rounded-2xl bg-white border border-slate-200/90 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="font-display text-base font-bold text-[#0B1F3A]">
              Yanlış Yaptığım Sorular ({analytics.wrongQuestions.length})
            </h3>
            <p className="text-xs text-slate-500">
              Eksiklerinizi kapatmak için soruları tek tek veya toplu olarak tekrar çözebilirsiniz.
            </p>
          </div>
          {wrongQueue.length > 0 && (
            <button
              type="button"
              onClick={() => onStartSolving('Yanlışlar · Toplu Tekrar', wrongQueue, 0)}
              className="inline-flex items-center gap-1.5 min-h-[38px] px-4 py-1.5 rounded-lg bg-[#0B1F3A] text-white text-xs font-semibold hover:bg-[#1D4ED8] shrink-0"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Tümünü Tekrar Çöz</span>
            </button>
          )}
        </div>

        {analytics.wrongQuestions.length === 0 ? (
          <p className="py-6 text-sm text-slate-500 text-center">
            Yanlış yapılmış soru kaydı bulunmuyor.
          </p>
        ) : (
          <ul className="divide-y divide-slate-100">
            {analytics.wrongQuestions.map((entry, idx) => (
              <li
                key={entry.question.id}
                className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="font-semibold text-[#1D4ED8]">{entry.subjectName}</span>
                    <span className="text-slate-400">· {entry.topicTitle}</span>
                    {entry.outcomeLabel && (
                      <span className="font-mono text-slate-500">({entry.outcomeLabel})</span>
                    )}
                    <span className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-700 font-medium">
                      {DIFFICULTY_LABELS[entry.question.difficulty] ?? entry.question.difficulty}
                    </span>
                    <span className="text-red-700 font-semibold">
                      {entry.answer.wrongCount} yanlış
                    </span>
                  </div>
                  <p className="text-sm text-[#0B1F3A] line-clamp-2">{entry.question.prompt}</p>
                </div>
                <button
                  type="button"
                  onClick={() => onStartSolving('Yanlış Soru Tekrarı', wrongQueue, idx)}
                  className="inline-flex items-center justify-center gap-1.5 min-h-[38px] px-3.5 py-1.5 rounded-lg border border-slate-300 text-xs font-semibold text-[#0B1F3A] hover:border-[#1D4ED8] hover:text-[#1D4ED8] shrink-0 whitespace-nowrap"
                >
                  <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Tekrar Çöz</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
