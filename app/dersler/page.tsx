import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import PageIntro from '@/components/layout/PageIntro';
import SubjectIcon from '@/components/ui/SubjectIcon';
import CurriculumSelector from '@/components/curriculum/CurriculumSelector';
import { SUBJECTS } from '@/lib/data/subjects';

export default function DerslerPage() {
  return (
    <>
      <PageIntro
        breadcrumbs={[
          { label: 'Ana Sayfa', href: '/' },
          { label: 'Dersler' },
        ]}
        title="Ders, Ünite ve Konu Yönetimi"
        description="Beş dersin tamamı Ders → Ünite/Tema → Konu → Kazanım hiyerarşisiyle düzenlendi. Aşağıdan kademeli seçim yapabilir veya yeni konu ve kazanım ekleyebilirsiniz."
      />

      <section className="py-12 sm:py-16 bg-[#F6F8FC]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
          {/* Interactive 4-level cascading selector & teacher extension panel */}
          <CurriculumSelector allowManage />

          {/* Complete 5-subject directory */}
          <div className="pt-4 border-t border-slate-200/80 space-y-6">
            <div>
              <h2 className="font-display text-xl sm:text-2xl font-bold text-[#0B1F3A]">
                Tüm Derslerin Müfredat Özeti
              </h2>
              <p className="mt-1.5 text-sm text-slate-600">
                Her ders kartındaki ünite/tema listesini inceleyebilir ve ilgili
                soru bankası sayfasına geçebilirsiniz.
              </p>
            </div>

            <div className="space-y-5">
              {SUBJECTS.map((subject) => (
                <div
                  key={subject.id}
                  className="p-6 sm:p-8 rounded-2xl bg-white border border-slate-200/90"
                >
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-5 border-b border-slate-100">
                    <div className="flex items-start gap-4">
                      <div
                        className={`w-12 h-12 rounded-xl ${subject.theme.iconBg} ${subject.theme.iconText} flex items-center justify-center shrink-0`}
                      >
                        <SubjectIcon
                          iconKey={subject.iconKey}
                          className="w-6 h-6"
                        />
                      </div>
                      <div>
                        <h3 className="font-display text-xl font-bold text-[#0B1F3A]">
                          {subject.name}
                        </h3>
                        <p className="mt-1 text-xs font-mono text-slate-500 tabular-nums">
                          {subject.unitCount} {subject.unitLabel} ·{' '}
                          {subject.topicCount} Konu · {subject.outcomeCount}{' '}
                          Kazanım
                        </p>
                      </div>
                    </div>

                    <Link
                      href={subject.href}
                      className="inline-flex items-center justify-center gap-1.5 min-h-[42px] px-4 py-2 rounded-lg bg-[#0B1F3A] text-white text-sm font-semibold hover:bg-[#1D4ED8] transition-colors whitespace-nowrap shrink-0"
                    >
                      <span>Soru Bankasını Aç</span>
                      <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
                    </Link>
                  </div>

                  <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-3">
                    {subject.units.map((unit) => (
                      <div
                        key={unit.id}
                        className="flex items-baseline justify-between gap-2 text-sm border-b border-slate-100 pb-2"
                      >
                        <div className="flex items-baseline gap-2 min-w-0">
                          <span className="font-mono text-xs font-semibold text-[#1D4ED8] tabular-nums shrink-0">
                            {String(unit.order).padStart(2, '0')}.
                          </span>
                          <span className="text-slate-800 font-medium truncate">
                            {unit.title}
                          </span>
                        </div>
                        <span className="font-mono text-[11px] text-slate-400 tabular-nums shrink-0">
                          {unit.topics.length} konu
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
