import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import PageIntro from '@/components/layout/PageIntro';
import SubjectIcon from '@/components/ui/SubjectIcon';
import { SUBJECTS } from '@/lib/data/subjects';

export default function SoruBankasiPage() {
  return (
    <>
      <PageIntro
        breadcrumbs={[
          { label: 'Ana Sayfa', href: '/' },
          { label: 'Soru Bankası' },
        ]}
        title="Soru Bankası"
        description="Çalışmak istediğiniz dersi seçerek ünite ve konu başlıklarına göre düzenlenen soru bankası sayfasına ulaşın."
      />

      <section className="py-12 sm:py-16 bg-[#F6F8FC]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {SUBJECTS.map((subject) => (
            <Link
              key={subject.id}
              href={subject.href}
              className={`group flex flex-col p-6 rounded-2xl bg-white border border-slate-200/90 ${subject.theme.hoverBorder} hover:shadow-[0_10px_28px_-14px_rgba(11,31,58,0.2)] transition-all duration-200`}
            >
              <div className="flex items-start justify-between gap-3">
                <div
                  className={`w-12 h-12 rounded-xl ${subject.theme.iconBg} ${subject.theme.iconText} flex items-center justify-center shrink-0`}
                >
                  <SubjectIcon iconKey={subject.iconKey} className="w-6 h-6" />
                </div>
                <span className="font-mono text-xs text-slate-500 tabular-nums pt-1 whitespace-nowrap">
                  {subject.unitCount} {subject.unitLabel} · {subject.topicCount} Konu
                </span>
              </div>

              <h2 className="mt-5 font-display text-xl font-bold text-[#0B1F3A]">
                {subject.name}
              </h2>
              <p className="mt-2 text-sm text-slate-600 leading-relaxed flex-1">
                {subject.summary}
              </p>

              <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between text-sm font-semibold">
                <span className={subject.theme.accentText}>Konuları Görüntüle</span>
                <ArrowUpRight className={`w-4 h-4 ${subject.theme.accentText}`} aria-hidden="true" />
              </div>
            </Link>
          ))}
        </div>
      </section>
    </>
  );
}
