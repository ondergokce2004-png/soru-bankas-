import Link from 'next/link';
import { ArrowRight, BookOpen, Brain, Sparkles } from 'lucide-react';
import { SUBJECTS } from '@/lib/data/subjects';
import { NEXT_GEN_SUBTYPES } from '@/lib/data/next-gen';
import NextGenBankClient from '@/components/curriculum/NextGenBankClient';

export const metadata = {
  title: 'Yeni Nesil LGS Soruları | 7. Sınıf LGS Dijital Soru Bankası',
  description:
    '7. sınıf müfredatına uygun 9 beceri türünde (grafik, tablo, görsel, deney, mantık, muhakeme, çıkarım) yeni nesil LGS soruları.',
};

export default function YeniNesilSorularPage() {
  const subjects = SUBJECTS;

  return (
    <main className="min-h-screen bg-[#F8FAFD] py-10 sm:py-14">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
        {/* Başlık */}
        <section className="rounded-3xl bg-[#0B1F3A] text-white p-7 sm:p-10 space-y-4">
          <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-blue-200">
            <Sparkles className="w-4 h-4" aria-hidden="true" />
            <span>9. Aşama · Beceri Temelli LGS Modülü</span>
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight">
            Yeni Nesil LGS Soruları
          </h1>
          <p className="max-w-3xl text-sm sm:text-base text-slate-200 leading-relaxed">
            7. sınıf kazanımlarının dışına çıkmadan hazırlanmış uzun paragraf, günlük yaşam, grafik, tablo, görsel yorumlama, matematiksel muhakeme, deney-gözlem, mantık ve çıkarım yapma sorularını 5 ders ve 3 zorluk seviyesinde çözün.
          </p>
        </section>

        {/* 9 Beceri Türü */}
        <section className="space-y-4" aria-labelledby="ng-subtypes-heading">
          <div className="flex items-center gap-2">
            <Brain className="w-5 h-5 text-[#1D4ED8]" aria-hidden="true" />
            <h2 id="ng-subtypes-heading" className="font-display text-xl font-bold text-[#0B1F3A]">
              Yeni Nesil Soru Türleri (9 Kategori)
            </h2>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {NEXT_GEN_SUBTYPES.map((subtype) => (
              <div
                key={subtype.value}
                className="rounded-2xl bg-white border border-slate-200/90 p-5 space-y-1.5"
              >
                <h3 className="font-display text-sm font-bold text-[#0B1F3A]">{subtype.label}</h3>
                <p className="text-xs text-slate-600 leading-relaxed">{subtype.description}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Etkileşimli Çözücü */}
        <section className="space-y-4" aria-labelledby="ng-solver-heading">
          <h2 id="ng-solver-heading" className="font-display text-xl font-bold text-[#0B1F3A]">
            Yeni Nesil Soru Havuzu
          </h2>
          <NextGenBankClient subjects={subjects} />
        </section>

        {/* 5 Ders Bağlantıları */}
        <section className="space-y-4" aria-labelledby="ng-subjects-heading">
          <div className="flex items-center gap-2">
            <BookOpen className="w-5 h-5 text-[#1D4ED8]" aria-hidden="true" />
            <h2 id="ng-subjects-heading" className="font-display text-xl font-bold text-[#0B1F3A]">
              Derslere Göre Konu ve Kazanımlar
            </h2>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            {subjects.map((subject) => (
              <Link
                key={subject.slug}
                href={`/dersler/${subject.slug}`}
                className="group rounded-xl bg-white border border-slate-200/90 p-4 flex items-center justify-between gap-2 hover:border-[#1D4ED8] transition-colors"
              >
                <span className="text-sm font-bold text-[#0B1F3A] group-hover:text-[#1D4ED8]">
                  {subject.name}
                </span>
                <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-[#1D4ED8]" aria-hidden="true" />
              </Link>
            ))}
          </div>
        </section>
      </div>
    </main>
  );
}
