import { buildUnitsFromSeed, UnitSeed } from './builder';

const MATEMATIK_SEEDS: UnitSeed[] = [
  {
    kind: 'Tema',
    title: 'Sayılar ve Nicelikler (1)',
    topics: [
      {
        title: 'Tam Sayılar ve Rasyonel Sayı Kavramı',
        description: 'Tam sayılarla temel ilişkiler ve rasyonel sayıların sayı doğrusunda gösterimi.',
        outcomes: [
          'Rasyonel sayıları tanır ve sayı doğrusunda gösterir.',
          'Tam sayıların rasyonel sayıların bir alt kümesi olduğunu fark eder.',
        ],
      },
      {
        title: 'Rasyonel Sayıların Ondalık Gösterimi',
        description: 'Rasyonel sayıları ondalık ve devirli ondalık gösterime dönüştürme.',
        outcomes: [
          'Rasyonel sayıları ondalık gösterimle ifade eder.',
          'Devirli olan ve olmayan ondalık gösterimleri rasyonel sayı olarak yazar.',
        ],
      },
      {
        title: 'Rasyonel Sayıların Sıralanması ve Karşılaştırılması',
        description: 'Sayı doğrusu, payda eşitleme ve ondalık gösterimle sıralama stratejileri.',
        outcomes: [
          'Rasyonel sayıları sayı doğrusunda ve eşitsizlik sembolleriyle sıralar ve karşılaştırır.',
          'İki rasyonel sayı arasında başka rasyonel sayılar bulunduğunu belirler.',
        ],
      },
      {
        title: 'Rasyonel Sayılarla İşlemler ve Problem Çözme',
        description: 'Toplama, çıkarma, çarpma, bölme, kuvvet alma ve çok adımlı problemler.',
        outcomes: [
          'Rasyonel sayılarla toplama, çıkarma, çarpma ve bölme işlemlerini yapar.',
          'Rasyonel sayılarla ilgili çok adımlı günlük yaşam problemlerini çözer.',
        ],
      },
    ],
  },
  {
    kind: 'Tema',
    title: 'Geometrik Nicelikler (1)',
    topics: [
      {
        title: 'Dönüşümler ve Alan/Yüzey İncelemelerine Giriş',
        description: 'Düzlemsel şekillerde temel dönüşüm sezgisi ve alan/yüzey ilişkilerinin incelenmesi.',
        outcomes: [
          'Düzlemsel şekillerin dönüşümler altındaki alan ve yüzey değişimlerini inceler.',
          'Birim kareler ve modeller yardımıyla alan hesaplamalarına yönelik çıkarım yapar.',
        ],
      },
    ],
  },
  {
    kind: 'Tema',
    title: 'İstatistiksel Araştırma Süreci',
    topics: [
      {
        title: 'Nicel (Sürekli) Veri Dağılımları ve Analizi',
        description: 'Araştırma sorusu oluşturma, veri toplama ve sürekli verilerin grafiksel yorumlanması.',
        outcomes: [
          'Nicel (sürekli) veri dağılımlarını uygun tablo ve grafiklerle temsil eder.',
          'Veri dağılımlarını merkezi eğilim ve yayılım ölçüleriyle yorumlar.',
        ],
      },
    ],
  },
  {
    kind: 'Tema',
    title: 'Dönüşüm',
    topics: [
      {
        title: 'Yansıma Dönüşümü ve Geometrik İnşalar',
        description: 'Koordinat sisteminde yansıma ve temel geometrik araçlarla şekil inşaları.',
        outcomes: [
          'Düzlemsel şekillerin bir doğruya göre yansıma görüntüsünü çizer.',
          'Yansıma simetrisini kullanarak geometrik inşalar gerçekleştirir.',
        ],
      },
    ],
  },
  {
    kind: 'Tema',
    title: 'Geometrik Şekiller',
    topics: [
      {
        title: 'Üçgende Elemanlar ve İnşa',
        description: 'Üçgenin kenarortay, açıortay, yükseklik elemanları ve çizim koşulları.',
        outcomes: [
          'Üçgende açıortay, kenarortay ve yükseklik elemanlarını belirler ve çizer.',
          'Yeterli elemanları verilen bir üçgeni uygun geometrik araçlarla inşa eder.',
        ],
      },
    ],
  },
  {
    kind: 'Tema',
    title: 'Sayılar ve Nicelikler (2)',
    topics: [
      {
        title: 'Oran ve Orantı',
        description: 'Doğru orantı, ters orantı ve orantı sabitini kullanarak problem çözme.',
        outcomes: [
          'Oran kavramını kullanarak iki çokluk arasındaki ilişkiyi belirler.',
          'Doğru ve ters orantılı çoklukları ayırt eder ve ilgili problemleri çözer.',
        ],
      },
    ],
  },
  {
    kind: 'Tema',
    title: 'Veriden Olasılığa',
    topics: [
      {
        title: 'Teorik Olasılık',
        description: 'Örnek uzay, olay çıktıları ve eş olasılıklı durumlarda olasılık hesaplama.',
        outcomes: [
          'Bir olayın tüm olası çıktılarını belirleyerek teorik olasılığını hesaplar.',
          'İmkânsız ve kesin olayların olasılık değerlerini yorumlar.',
        ],
      },
    ],
  },
  {
    kind: 'Tema',
    title: 'İşlemlerle Cebirsel Düşünme ve Değişimler',
    topics: [
      {
        title: 'Cebirsel İfadelerle İşlemler',
        description: 'Benzer terimler, toplama, çıkarma ve doğal sayı ile çarpma işlemleri.',
        outcomes: [
          'Cebirsel ifadelerle toplama, çıkarma ve çarpma işlemlerini yapar.',
          'Sayı örüntülerinin kuralını harf kullanarak ifade eder.',
        ],
      },
      {
        title: 'Denklem ve Eşitlikler',
        description: 'Eşitliğin korunumu ilkesi ve birinci dereceden bir bilinmeyenli denklemler.',
        outcomes: [
          'Birinci dereceden bir bilinmeyenli denklemleri kurar ve çözer.',
          'Denklem kurmayı gerektiren gerçek yaşam problemlerini çözer.',
        ],
      },
      {
        title: 'Algoritma Yapılandırma',
        description: 'Matematiksel süreçlerin adım adım algoritma olarak modellenmesi.',
        outcomes: [
          'Cebirsel ve aritmetik işlem süreçlerini mantıklı adımlarla algoritma hâlinde yapılandırır.',
          'Oluşturulan algoritmaların çıktısını test eder ve hatalı adımları düzeltir.',
        ],
      },
    ],
  },
  {
    kind: 'Tema',
    title: 'Geometrik Nicelikler (2)',
    topics: [
      {
        title: 'Geometrik Cisimler ve Hacim/Yüzey Alanı',
        description: 'Dik prizma ve temel geometrik cisimlerin açınımları, yüzey alanı ve hacmi.',
        outcomes: [
          'Geometrik cisimlerin yüzey alanını ve hacmini hesaplamaya yönelik bağıntıları kullanır.',
          'Hacim ve yüzey alanı içeren problem durumlarını modeller ve çözer.',
        ],
      },
      {
        title: 'Daire ve Özel Dörtgenlerde Alan',
        description: 'Daire, daire dilimi, yamuk, eşkenar dörtgen ve paralelkenar alan bağıntıları.',
        outcomes: [
          'Eşkenar dörtgen ve yamuğun alan bağıntısını oluşturur ve uygular.',
          'Dairenin ve daire diliminin alanını hesaplar.',
        ],
      },
    ],
  },
];

export const MATEMATIK_UNITS = buildUnitsFromSeed('matematik', 'MAT', MATEMATIK_SEEDS);
