import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { PLATFORM_FEATURES } from '@/lib/data/features';
import FeatureIcon from '@/components/ui/FeatureIcon';
import MotionReveal from '@/components/ui/MotionReveal';

export default function FeaturesSection() {
  return (
    <section
      id="ozellikler"
      className="py-16 sm:py-20 lg:py-24 bg-white border-y border-slate-200/80"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <MotionReveal className="max-w-2xl mb-10 lg:mb-12">
          <h2 className="font-display text-2xl sm:text-3xl lg:text-[34px] font-bold tracking-tight text-[#0B1F3A] text-balance">
            Öne Çıkan Özellikler
          </h2>
          <p className="mt-2.5 text-[15px] sm:text-base text-slate-600 leading-relaxed">
            7. sınıf düzeyinde planlı tekrar, beceri temelli soru çözümü ve
            öğretmen destekli değerlendirme araçları tek çatı altında.
          </p>
        </MotionReveal>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-6">
          {PLATFORM_FEATURES.map((feature, index) => (
            <MotionReveal
              key={feature.id}
              delay={index * 0.05}
              className="flex flex-col h-full p-6 rounded-2xl bg-[#F8FAFD] border border-slate-200/90 hover:border-[#1D4ED8]/45 transition-colors duration-200"
            >
              <div className="flex items-center justify-between gap-3">
                <span className="font-mono text-sm font-semibold text-[#1D4ED8] tabular-nums">
                  {feature.orderLabel}
                </span>
                <div className="w-10 h-10 rounded-lg bg-white border border-slate-200 text-[#0B1F3A] flex items-center justify-center shrink-0">
                  <FeatureIcon iconKey={feature.iconKey} className="w-5 h-5" />
                </div>
              </div>

              <h3 className="mt-6 font-display text-lg font-bold text-[#0B1F3A] leading-snug">
                {feature.title}
              </h3>

              <p className="mt-2.5 text-sm text-slate-600 leading-relaxed flex-1">
                {feature.description}
              </p>

              <Link
                href={feature.href}
                className="mt-6 pt-4 border-t border-slate-200/80 inline-flex items-center gap-1.5 text-sm font-semibold text-[#0B1F3A] hover:text-[#1D4ED8] transition-colors"
              >
                <span>{feature.ctaLabel}</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Link>
            </MotionReveal>
          ))}
        </div>
      </div>
    </section>
  );
}
