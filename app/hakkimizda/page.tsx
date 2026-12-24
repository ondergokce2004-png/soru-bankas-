import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import PageIntro from '@/components/layout/PageIntro';

export default function HakkimizdaPage() {
  return (
    <>
      <PageIntro
        breadcrumbs={[
          { label: 'Ana Sayfa', href: '/' },
          { label: 'Hakkımızda' },
        ]}
        title="Hakkımızda"
        description="7. Sınıf LGS Dijital Soru Bankası; ortaokul öğrencilerinin sınav hazırlık sürecini sade, planlı ve erişilebilir kılmak için tasarlanmış bir eğitim platformudur."
      />

      <section className="py-12 sm:py-16 bg-[#F6F8FC]">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
          <div className="p-7 sm:p-8 rounded-2xl bg-white border border-slate-200/90 space-y-4">
            <h2 className="font-display text-xl font-bold text-[#0B1F3A]">
              Platformun Amacı
            </h2>
            <p className="text-[15px] text-slate-600 leading-relaxed">
              8. sınıfta girilen Liselere Geçiş Sistemi (LGS) sınavı için güçlü
              bir temel 7. sınıfta atılır. Bu platform; Matematik, Fen Bilimleri,
              Türkçe, İngilizce ve Din Kültürü ve Ahlak Bilgisi derslerini tek
              bir düzenli çatı altında buluşturarak öğrencilerin konu eksiklerini
              zamanında fark etmelerine yardımcı olur.
            </p>
            <p className="text-[15px] text-slate-600 leading-relaxed">
              Öğretmenler için de ders, ünite ve zorluk düzeyine göre test
              hazırlama ve öğrencilerin başarı durumlarını takip etme süreçlerini
              kolaylaştıran modüler bir altyapı sunulmaktadır.
            </p>
          </div>

          <div className="p-7 sm:p-8 rounded-2xl bg-white border border-slate-200/90 space-y-4">
            <h2 className="font-display text-xl font-bold text-[#0B1F3A]">
              Geliştirme Aşamaları
            </h2>
            <ul className="space-y-3 text-[15px] text-slate-600 leading-relaxed">
              <li>
                <span className="font-mono text-sm font-semibold text-[#1D4ED8] mr-2">
                  01.
                </span>
                Ana sayfa, ders kartları, öne çıkan özellikler ve sayfalar arası
                gezinme altyapısı hazırlandı.
              </li>
              <li>
                <span className="font-mono text-sm font-semibold text-[#1D4ED8] mr-2">
                  02.
                </span>
                Firebase Authentication ile öğrenci ve öğretmen girişleri
                bağlanacak şekilde veri ve servis katmanı oluşturuldu.
              </li>
              <li>
                <span className="font-mono text-sm font-semibold text-[#1D4ED8] mr-2">
                  03.
                </span>
                Konu bazlı soru çözümü, test oluşturma ve başarı analizi modülleri
                sırasıyla platforma eklenecek.
              </li>
            </ul>

            <div className="pt-4">
              <Link
                href="/"
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#1D4ED8] hover:text-[#0B1F3A] transition-colors"
              >
                <span>Ana Sayfaya Dön</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
