import Link from 'next/link';
import { ArrowRight, ArrowUpRight } from 'lucide-react';
import { SUBJECTS } from '@/lib/data/subjects';
import SubjectIcon from '@/components/ui/SubjectIcon';
import MotionReveal from '@/components/ui/MotionReveal';

export default function SubjectsSection() {
  return (
    <section
      id="dersler"
      className="py-16 sm:py-20 lg:py-24 bg-[#F6F8FC] scroll-mt-20"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <MotionReveal className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10 lg:mb-12">
          <div className="max-w-2xl">
            <h2 className="font-display text-2xl sm:text-3xl lg:text-[34px] font-bold tracking-tight text-[#0B1F3A] text-balance">
              Dersler ve Soru Bankaları
            </h2>
            <p className="mt-2.5 text-[15px] sm:text-base text-slate-600 leading-relaxed">
              Her ders kendi simgesi, renk uyumu ve ünite sırasıyla düzenlendi.
              İstediğin ders kartına tıklayarak soru bankası sayfasını aç.
            </p>
          </div>

          <Link
            href="/dersler"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#1D4ED8] hover:text-[#0B1F3A] transition-colors whitespace-nowrap shrink-0"
          >
            <span>Tüm Dersler</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </Link>
        </MotionReveal>

        {/* Balanced 6-column layout: 3 equal cards on row 1, 2 wider cards on row 2 */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-5 lg:gap-6">
          {SUBJECTS.map((subject, index) => {
            const spanClass =
              index === 4
                ? 'sm:col-span-2 lg:col-span-3'
                : index === 3
                ? 'sm:col-span-1 lg:col-span-3'
                : 'sm:col-span-1 lg:col-span-2';

            return (
              <MotionReveal
                key={subject.id}
                delay={index * 0.04}
                className={spanClass}
              >
                <Link
                  href={subject.href}
                  className={`group flex flex-col h-full p-6 sm:p-7 rounded-2xl bg-white border border-slate-200/90 ${subject.theme.hoverBorder} transition-all duration-200 hover:shadow-[0_10px_28px_-14px_rgba(11,31,58,0.22)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1D4ED8]`}
                >
                  <div className="flex items-start justify-between gap-4">
                    <div
                      className={`w-12 h-12 rounded-xl ${subject.theme.iconBg} ${subject.theme.iconText} flex items-center justify-center shrink-0 transition-transform duration-200 group-hover:-translate-y-0.5`}
                    >
                      <SubjectIcon iconKey={subject.iconKey} className="w-6 h-6" />
                    </div>

                    <span className="text-xs font-medium text-slate-500 font-mono tabular-nums pt-1 whitespace-nowrap">
                      {subject.unitCount} {subject.unitLabel} · {subject.topicCount} Konu
                    </span>
                  </div>

                  <div className="mt-6 flex-1">
                    <h3 className="font-display text-xl font-bold text-[#0B1F3A] tracking-tight">
                      {subject.name}
                    </h3>
                    <p className="mt-2.5 text-sm sm:text-[15px] text-slate-600 leading-relaxed">
                      {subject.summary}
                    </p>
                  </div>

                  <div className="mt-6 pt-4 border-t border-slate-100 flex items-center justify-between gap-3">
                    <span
                      className={`text-sm font-semibold ${subject.theme.accentText} group-hover:underline underline-offset-4`}
                    >
                      Soru Bankasına Git
                    </span>
                    <ArrowUpRight
                      className={`w-4 h-4 ${subject.theme.accentText} transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5`}
                      aria-hidden="true"
                    />
                  </div>
                </Link>
              </MotionReveal>
            );
          })}
        </div>
      </div>
    </section>
  );
}
