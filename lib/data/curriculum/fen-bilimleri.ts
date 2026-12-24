import { buildUnitsFromSeed, UnitSeed } from './builder';

const FEN_SEEDS: UnitSeed[] = [
  {
    kind: 'Ünite',
    title: 'Uzay Çağı',
    topics: [
      {
        title: 'Türkiye ve Uzay Araştırmaları',
        description: 'Uzay teknolojileri, yapay uydular ve Türkiye’nin uzay çalışmaları.',
        outcomes: [
          'Uzay teknolojileri ile günlük yaşam araçları arasındaki ilişkiyi açıklar.',
          'Türkiye’nin görev yapan ve planlanan uzay çalışmalarını değerlendirir.',
        ],
      },
      {
        title: 'Uzayda Neler Var?',
        description: 'Yıldızların yaşam döngüsü, takımyıldızları, galaksiler ve uzay kirliliği.',
        outcomes: [
          'Yıldız oluşum sürecini, bulutsu, galaksi ve gök ada kavramlarını açıklar.',
          'Uzay kirliliğinin nedenlerini ve alınabilecek önlemleri tartışır.',
        ],
      },
    ],
  },
  {
    kind: 'Ünite',
    title: 'Kuvvet ve Enerjiyi Keşfedelim',
    topics: [
      {
        title: 'Kuvvet, İş ve Enerji İlişkisi',
        description: 'Fiziksel anlamda iş, kütle-ağırlık farkı ve enerji türleri.',
        outcomes: [
          'Fiziksel anlamda işin kuvvet ve yer değiştirmeye bağlı olduğunu ifade eder.',
          'Kinetik ve potansiyel enerji kavramlarını örneklerle açıklar.',
        ],
      },
      {
        title: 'Enerji Dönüşümleri',
        description: 'Kinetik ve potansiyel enerji dönüşümü ile sürtünme kuvvetinin etkisi.',
        outcomes: [
          'Enerjinin korunumu ilkesinden hareketle enerji dönüşümlerini yorumlar.',
          'Sürtünme kuvvetinin kinetik enerji üzerindeki etkisini örneklerle açıklar.',
        ],
      },
    ],
  },
  {
    kind: 'Ünite',
    title: 'Vücudumuzdaki Sistemler',
    topics: [
      {
        title: 'Sindirim Sistemi',
        description: 'Sindirim organları, fiziksel-kimyasal sindirim ve besinlerin emilimi.',
        outcomes: [
          'Sindirim sistemini oluşturan yapı ve organları görevleriyle açıklar.',
          'Fiziksel ve kimyasal sindirimi karşılaştırarak örnekler verir.',
        ],
      },
      {
        title: 'Dolaşım Sistemi',
        description: 'Kalp, damarlar, kan yapısı, büyük-küçük kan dolaşımı ve kan bağışı.',
        outcomes: [
          'Dolaşım sistemini oluşturan yapı ve organların görevlerini açıklar.',
          'Büyük ve küçük kan dolaşımını şema üzerinde ayırt eder.',
        ],
      },
      {
        title: 'Solunum Sistemi',
        description: 'Solunum yolu organları, akciğerler ve gaz alışverişi mekanizması.',
        outcomes: [
          'Solunum sistemini oluşturan yapı ve organların görevlerini açıklar.',
          'Soluk alıp verme sürecinde gerçekleşen gaz alışverişini ifade eder.',
        ],
      },
      {
        title: 'Boşaltım Sistemi',
        description: 'Böbrekler, üreter, idrar kesesi ve homeostasinin korunması.',
        outcomes: [
          'Boşaltım sistemini oluşturan yapı ve organları şema üzerinde gösterir.',
          'Boşaltım sisteminin sağlığını korumak için yapılması gerekenleri belirtir.',
        ],
      },
    ],
  },
  {
    kind: 'Ünite',
    title: 'Işığın Kırılması ve Mercekler',
    topics: [
      {
        title: 'Işığın Kırılması',
        description: 'Ortam değiştiren ışığın yön ve sürat değişimi.',
        outcomes: [
          'Ortam değiştiren ışığın kırılmasını deney ve çizimlerle açıklar.',
          'Yoğunluğu farklı ortamlarda ışığın izlediği yolu tahmin eder.',
        ],
      },
      {
        title: 'Mercekler',
        description: 'İnce ve kalın kenarlı mercekler, odak noktası ve kullanım alanları.',
        outcomes: [
          'İnce ve kalın kenarlı merceklerin ışığı kırma biçimlerini karşılaştırır.',
          'Merceklerin günlük yaşam ve teknolojideki kullanım alanlarına örnekler verir.',
        ],
      },
    ],
  },
  {
    kind: 'Ünite',
    title: 'Maddenin Doğasına Yolculuk',
    topics: [
      {
        title: 'Maddenin Tanecikli Yapısı',
        description: 'Atomun temel parçacıkları, atom modelleri ve molekül kavramı.',
        outcomes: [
          'Atomun yapısını ve temel parçacıklarını (proton, nötron, elektron) açıklar.',
          'Geçmişten günümüze atom teorilerindeki değişimi özetler.',
        ],
      },
      {
        title: 'Saf Maddeler',
        description: 'Elementlerin sembolleri, bileşiklerin formülleri ve özellikleri.',
        outcomes: [
          'Elementleri ve bileşikleri sınıflandırarak sembol ve formüllerini tanır.',
          'Yaygın element ve bileşiklerin kullanım alanlarına örnekler verir.',
        ],
      },
      {
        title: 'Karışımlar',
        description: 'Homojen ve heterojen karışımlar, çözünme hızını etkileyen faktörler.',
        outcomes: [
          'Homojen (çözelti) ve heterojen karışımları ayırt eder.',
          'Çözünme hızına etki eden faktörleri deneysel olarak belirler.',
        ],
      },
      {
        title: 'Karışımların Ayrılması',
        description: 'Buharlaştırma, yoğunluk farkı, damıtma ve eleme yöntemleri.',
        outcomes: [
          'Karışımların ayrılması için uygun fiziksel yöntemi seçer.',
          'Günlük yaşamda kullanılan ayırma yöntemlerini açıklar.',
        ],
      },
    ],
  },
  {
    kind: 'Ünite',
    title: 'Elektriklenme',
    topics: [
      {
        title: 'Elektrik Yükleri ve Elektriklenme',
        description: 'Pozitif-negatif yükler, sürtünme, dokunma ve etki ile elektriklenme.',
        outcomes: [
          'Elektriklenmenin sürtünme, dokunma ve etki ile nasıl oluştuğunu açıklar.',
          'Aynı ve zıt elektrik yükleri arasındaki itme-çekme kuvvetlerini yorumlar.',
        ],
      },
    ],
  },
  {
    kind: 'Ünite',
    title: 'Sürdürülebilir Yaşam ve Geri Dönüşüm',
    topics: [
      {
        title: 'Besin Zinciri ve Enerji Akışı',
        description: 'Üretici, tüketici ve ayrıştırıcılar ile ekosistemde enerji aktarımı.',
        outcomes: [
          'Besin zincirindeki üretici, tüketici ve ayrıştırıcıların rollerini açıklar.',
          'Ekosistemdeki enerji akışını besin piramidi üzerinde yorumlar.',
        ],
      },
      {
        title: 'Sürdürülebilir Yaşam',
        description: 'Kaynakların verimli kullanımı, evsel atıklar ve geri dönüşüm bilinci.',
        outcomes: [
          'Geri dönüşümün kaynak tasarrufu ve çevreye katkısını değerlendirir.',
          'Sürdürülebilir yaşam için bireysel ve toplumsal çözüm önerileri geliştirir.',
        ],
      },
    ],
  },
];

export const FEN_UNITS = buildUnitsFromSeed('fen-bilimleri', 'FEN', FEN_SEEDS);
