'use client';

import { FileCheck2, FilePlus2, Layers, ListChecks } from 'lucide-react';
import { SUBJECTS } from '@/lib/data/subjects';
import type { FirestoreQuestion, FirestoreTestSheet } from '@/lib/firebase/firestore-service';
import SubjectIcon from '@/components/ui/SubjectIcon';

interface OverviewTabProps {
  questions: FirestoreQuestion[];
  tests: FirestoreTestSheet[];
  onNavigate: (tab: string) => void;
}

export default function OverviewTab({ questions, tests, onNavigate }: OverviewTabProps) {
  const totalQuestions = questions.length;
  const easyCount = questions.filter((q) => q.difficulty === 'easy').length;
  const mediumCount = questions.filter((q) => q.difficulty === 'medium').length;
  const hardCount = questions.filter((q) => q.difficulty === 'hard').length;
  const totalTests = tests.length;

  const subjectDistribution = SUBJECTS.map((subject) => {
    const count = questions.filter((q) => q.subjectSlug === subject.slug).length;
    const share = totalQuestions > 0 ? Math.round((count / totalQuestions) * 100) : 0;
    return { subject, count, share };
  });
  const maxCount = Math.max(1, ...subjectDistribution.map((item) => item.count));

  const kpis = [
    { label: 'Toplam Eklediğim Soru', value: totalQuestions, tone: 'text-[#0B1F3A]' },
    { label: 'Kolay Soru', value: easyCount, tone: 'text-emerald-700' },
    { label: 'Orta Soru', value: mediumCount, tone: 'text-[#1D4ED8]' },
    { label: 'Zor Soru', value: hardCount, tone: 'text-amber-700' },
    { label: 'Toplam Test', value: totalTests, tone: 'text-[#0B1F3A]' },
  ];

  return (
    <div className="space-y-8">
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-5 gap-4">
        {kpis.map((kpi) => (
          <div key={kpi.label} className="p-5 rounded-2xl bg-white border border-slate-200/90">
            <p className="text-xs font-medium text-slate-500 leading-snug">{kpi.label}</p>
            <p className={`mt-3 font-display text-3xl font-bold tabular-nums ${kpi.tone}`}>{kpi.value}</p>
          </div>
        ))}
      </div>

      <div className="p-6 sm:p-8 rounded-2xl bg-white border border-slate-200/90">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-5 border-b border-slate-100">
          <div>
            <h2 className="font-display text-lg font-bold text-[#0B1F3A]">Derslere Göre Soru Dağılımı</h2>
            <p className="mt-1 text-sm text-slate-500">Eklediğiniz soruların beş 7. sınıf dersi içindeki dağılımı.</p>
          </div>
          <span className="font-mono text-xs font-semibold text-slate-500 tabular-nums">Toplam: {totalQuestions} soru</span>
        </div>

        <div className="mt-6 space-y-5">
          {subjectDistribution.map(({ subject, count, share }) => {
            const widthPct = totalQuestions === 0 ? 0 : Math.max(4, Math.round((count / maxCount) * 100));
            return (
              <div key={subject.slug} className="space-y-2">
                <div className="flex items-center justify-between gap-3 text-sm">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className={`w-8 h-8 rounded-lg ${subject.theme.iconBg} ${subject.theme.iconText} flex items-center justify-center shrink-0`}>
                      <SubjectIcon iconKey={subject.iconKey} className="w-4 h-4" />
                    </div>
                    <span className="font-semibold text-[#0B1F3A] truncate">{subject.name}</span>
                  </div>
                  <div className="flex items-center gap-2 shrink-0 font-mono text-xs tabular-nums">
                    <span className="font-semibold text-[#0B1F3A]">{count}</span>
                    <span className="text-slate-400">· %{share}</span>
                  </div>
                </div>
                <div className="h-2.5 w-full rounded-full bg-slate-100 overflow-hidden">
                  <div className={`h-full rounded-full ${subject.theme.ruleColor} transition-all duration-300`} style={{ width: `${count > 0 ? widthPct : 0}%` }} />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <button type="button" onClick={() => onNavigate('yeni-soru')} className="p-5 rounded-2xl bg-white border border-slate-200/90 hover:border-[#1D4ED8]/60 text-left transition-colors">
          <FilePlus2 className="w-5 h-5 text-[#1D4ED8]" aria-hidden="true" />
          <p className="mt-3 font-display text-sm font-bold text-[#0B1F3A]">Yeni Soru Ekle</p>
          <p className="mt-1 text-xs text-slate-500">Ders, ünite ve kazanım seçerek soru oluştur.</p>
        </button>
        <button type="button" onClick={() => onNavigate('sorularim')} className="p-5 rounded-2xl bg-white border border-slate-200/90 hover:border-[#1D4ED8]/60 text-left transition-colors">
          <ListChecks className="w-5 h-5 text-[#0B1F3A]" aria-hidden="true" />
          <p className="mt-3 font-display text-sm font-bold text-[#0B1F3A]">Sorularımı Yönet</p>
          <p className="mt-1 text-xs text-slate-500">Yalnızca kendi eklediğin soruları düzenle.</p>
        </button>
        <button type="button" onClick={() => onNavigate('test-olustur')} className="p-5 rounded-2xl bg-white border border-slate-200/90 hover:border-[#1D4ED8]/60 text-left transition-colors">
          <FileCheck2 className="w-5 h-5 text-[#1D4ED8]" aria-hidden="true" />
          <p className="mt-3 font-display text-sm font-bold text-[#0B1F3A]">Test Oluştur</p>
          <p className="mt-1 text-xs text-slate-500">Sorulardan deneme veya ödev testi derle.</p>
        </button>
        <button type="button" onClick={() => onNavigate('mufredat')} className="p-5 rounded-2xl bg-white border border-slate-200/90 hover:border-[#1D4ED8]/60 text-left transition-colors">
          <Layers className="w-5 h-5 text-[#0B1F3A]" aria-hidden="true" />
          <p className="mt-3 font-display text-sm font-bold text-[#0B1F3A]">Ders ve Konu Yönetimi</p>
          <p className="mt-1 text-xs text-slate-500">Ünite, konu ve kazanım ağacını yönet.</p>
        </button>
      </div>
    </div>
  );
}
