import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft, Info } from 'lucide-react';
import PageIntro from '@/components/layout/PageIntro';
import SubjectIcon from '@/components/ui/SubjectIcon';
import CurriculumSelector from '@/components/curriculum/CurriculumSelector';
import SubjectUnitsAccordion from '@/components/curriculum/SubjectUnitsAccordion';
import { getSubjectBySlug, SUBJECTS } from '@/lib/data/subjects';

export function generateStaticParams() {
  return SUBJECTS.map((subject) => ({ ders: subject.slug }));
}

interface SubjectDetailPageProps {
  params: Promise<{ ders: string }>;
}

export default async function SubjectDetailPage({
  params,
}: SubjectDetailPageProps) {
  const { ders } = await params;
  const subject = getSubjectBySlug(ders);

  if (!subject) {
    notFound();
  }

  return (
    <>
      <PageIntro
        breadcrumbs={[
          { label: 'Ana Sayfa', href: '/' },
          { label: 'Soru Bankası', href: '/soru-bankasi' },
          { label: subject.name },
        ]}
        title={`${subject.name} Soru Bankası`}
        description={`${subject.summary} (${subject.unitCount} ${subject.unitLabel}, ${subject.topicCount} konu, ${subject.outcomeCount} kazanım)`}
      />

      <section className="py-12 sm:py-16 bg-[#F6F8FC]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
          {/* Status banner */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 sm:p-6 rounded-2xl bg-white border border-slate-200/90">
            <div className="flex items-start gap-3.5">
              <div
                className={`w-11 h-11 rounded-xl ${subject.theme.iconBg} ${subject.theme.iconText} flex items-center justify-center shrink-0`}
              >
                <SubjectIcon iconKey={subject.iconKey} className="w-5 h-5" />
              </div>
              <div>
                <h2 className="font-display text-base font-bold text-[#0B1F3A]">
                  Müfredat Ağacı Hazır
                </h2>
                <p className="mt-1 text-sm text-slate-600 leading-relaxed flex items-start gap-1.5">
                  <Info
                    className="w-4 h-4 text-[#1D4ED8] shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                  <span>
                    Ders → {subject.unitLabel} → Konu → Kazanım seçim sistemi
                    aktiftir. Soru çözümü ve ekleme ekranı sonraki aşamada bu
                    seçim yapısını doğrudan kullanacaktır.
                  </span>
                </p>
              </div>
            </div>

            <Link
              href="/soru-bankasi"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#1D4ED8] hover:text-[#0B1F3A] transition-colors whitespace-nowrap shrink-0"
            >
              <ArrowLeft className="w-4 h-4" aria-hidden="true" />
              <span>Tüm Dersler</span>
            </Link>
          </div>

          {/* Interactive selector pre-selected to this subject */}
          <CurriculumSelector initialSubject={subject.slug} allowManage />

          {/* Complete expandable unit/topic/outcome outline */}
          <div className="pt-4 border-t border-slate-200/80 space-y-4">
            <h2 className="font-display text-xl font-bold text-[#0B1F3A]">
              {subject.name} — Tüm{' '}
              {subject.unitLabel === 'Tema' ? 'Temalar' : 'Üniteler'}, Konular
              ve Kazanımlar
            </h2>
            <SubjectUnitsAccordion subjectSlug={subject.slug} />
          </div>
        </div>
      </section>
    </>
  );
}
