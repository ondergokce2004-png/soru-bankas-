import { FeatureItem } from '@/lib/types';

export const PLATFORM_FEATURES: FeatureItem[] = [
  {
    id: 'konu-bazli',
    orderLabel: '01.',
    title: 'Konu Bazlı Soru Bankası',
    description:
      'Her ders kendi ünite ve kazanım sırasına göre düzenlenir. Öğrenciler eksik oldukları başlığı seçip doğrudan ilgili sorulara odaklanabilir.',
    iconKey: 'layers',
    href: '/soru-bankasi',
    ctaLabel: 'Dersleri İncele',
  },
  {
    id: 'yeni-nesil',
    orderLabel: '02.',
    title: 'Yeni Nesil LGS Soruları',
    description:
      'Tablo, grafik ve günlük yaşam senaryoları içeren muhakeme soruları ile 8. sınıf LGS sınav yapısına erkenden uyum sağlanır.',
    iconKey: 'sparkles',
    href: '/yeni-nesil-sorular',
    ctaLabel: 'Yapıyı Gör',
  },
  {
    id: 'basari-analizi',
    orderLabel: '03.',
    title: 'Başarı Analizi',
    description:
      'Doğru, yanlış ve boş oranları ders ve konu bazında izlenir; öğrencinin güçlü yönleri ve tekrar gerektiren başlıkları netleşir.',
    iconKey: 'chart',
    href: '/ogrenci-girisi',
    ctaLabel: 'Öğrenci Girişi',
  },
  {
    id: 'test-olusturma',
    orderLabel: '04.',
    title: 'Test Oluşturma',
    description:
      'Öğretmenler ders, konu ve zorluk düzeyine göre hızlıca özel deneme veya ödev testi hazırlayıp öğrencileriyle paylaşabilecek.',
    iconKey: 'clipboard',
    href: '/ogretmen-girisi',
    ctaLabel: 'Öğretmen Girişi',
  },
];
