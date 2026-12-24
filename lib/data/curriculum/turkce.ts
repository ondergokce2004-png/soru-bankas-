import { buildUnitsFromSeed, UnitSeed } from './builder';

const TURKCE_SEEDS: UnitSeed[] = [
  {
    kind: 'Tema',
    title: 'Hayat Boyu Gelişim',
    topics: [
      {
        title: 'Sözcükte Anlam',
        description: 'Gerçek, mecaz ve terim anlam özellikleri ile bağlama dayalı yorumlama.',
        outcomes: [
          'Bağlamdan yararlanarak bilmediği sözcük ve sözcük gruplarının anlamını tahmin eder.',
          'Sözcüklerin gerçek, mecaz ve terim anlamlarını ayırt eder.',
        ],
      },
      {
        title: 'Parçada Anlam',
        description: 'Ana fikir, konu, başlık ve yardımcı düşüncelerin belirlenmesi.',
        outcomes: [
          'Parçanın konusunu, ana fikrini ve yardımcı düşüncelerini belirler.',
          'Metinle ilgili çıkarım ve karşılaştırma sorularını çözer.',
        ],
      },
      {
        title: 'Fiillerde Anlam Özellikleri',
        description: 'İş (kılış), durum ve oluş fiillerinin ayırt edilmesi.',
        outcomes: [
          'Fiilleri anlam özelliklerine göre iş, durum ve oluş fiilleri olarak sınıflandırır.',
          'Cümlede kullanılan fiilin anlam özelliğini bağlam içinde belirler.',
        ],
      },
    ],
  },
  {
    kind: 'Tema',
    title: 'Bir Hilal Uğruna',
    topics: [
      {
        title: 'Sözcükler Arası Anlam İlişkileri',
        description: 'Eş anlam, zıt anlam, eş seslilik, somut-soyut ve genel-özel ilişkileri.',
        outcomes: [
          'Sözcükler arasındaki eş, zıt anlam ve çağrışım ilişkilerini tespit eder.',
          'Somut-soyut ve nitel-nicel anlam taşıyan sözcükleri ayırt eder.',
        ],
      },
      {
        title: 'Fiillerde Kip',
        description: 'Haber (bildirme) ve dilek (tasarlama) kiplerinin anlam ve görevleri.',
        outcomes: [
          'Haber kipleri ve dilek kiplerini ayırt ederek cümleye kattıkları anlamı açıklar.',
          'Uygun kip ekleriyle fiil çekimleri oluşturur.',
        ],
      },
      {
        title: 'Fiillerde Kişi ve Çekim',
        description: 'Şahıs ekleri, olumsuzluk ve soru çekimleri ile çekimli fiil analizi.',
        outcomes: [
          'Çekimli fiillerde kip ve kişi eklerini doğru şekilde çözümler.',
          'Fiillerin olumlu, olumsuz ve soru biçimlerini cümlede kullanır.',
        ],
      },
    ],
  },
  {
    kind: 'Tema',
    title: 'İletişim ve Sosyal İlişkiler',
    topics: [
      {
        title: 'Cümlede Anlam İlişkileri',
        description: 'Neden-sonuç, amaç-sonuç, koşul-sonuç ve karşılaştırma cümleleri.',
        outcomes: [
          'Cümlelerdeki neden-sonuç, amaç-sonuç ve koşul ilişkilerini belirler.',
          'Öznel ve nesnel yargılı anlatımları ayırt eder.',
        ],
      },
      {
        title: 'Fiillerde Anlam (Zaman) Kayması',
        description: 'Bir kip ekinin başka bir kip veya zaman anlamında kullanılması.',
        outcomes: [
          'Fiillerde anlam (zaman) kaymasını fark eder ve doğru kullanımını açıklar.',
          'Cümledeki kip kullanımının anlatım amacını yorumlar.',
        ],
      },
      {
        title: 'Fiilde Yapı',
        description: 'Basit, türemiş ve birleşik fiillerin yapı bakımından sınıflandırılması.',
        outcomes: [
          'Fiilleri yapılarına göre basit, türemiş ve birleşik fiil olarak gruplandırır.',
          'Kurallı, yardımcı eylemle oluşan ve anlamca kaynaşmış birleşik fiilleri tanır.',
        ],
      },
    ],
  },
  {
    kind: 'Tema',
    title: 'Türk Sanatı',
    topics: [
      {
        title: 'Deyimler ve Atasözleri',
        description: 'Deyim ve atasözlerinin anlamları, farkları ve metne katkısı.',
        outcomes: [
          'Deyim ve atasözlerinin metne kattığı anlamı açıklar.',
          'Verilen duruma en uygun deyim veya atasözünü seçer.',
        ],
      },
      {
        title: 'Söz Sanatları',
        description: 'Benzetme, kişileştirme, konuşturma, abartma ve karşıtlık sanatları.',
        outcomes: [
          'Metindeki söz sanatlarını tespit eder ve anlatıma etkisini değerlendirir.',
          'Şiir ve düzyazı örneklerinde benzetme ile kişileştirmeyi ayırt eder.',
        ],
      },
      {
        title: 'Ek Fiil',
        description: 'Ek fiilin isim soylu sözcükleri yüklem yapma ve birleşik zaman kurma görevi.',
        outcomes: [
          'Ek fiilin iki temel görevini cümleler üzerinde belirler.',
          'Basit zamanlı ve birleşik zamanlı fiilleri birbirinden ayırt eder.',
        ],
      },
    ],
  },
  {
    kind: 'Tema',
    title: 'Okuma Kültürü',
    topics: [
      {
        title: 'Metin Türleri',
        description: 'Öyküleyici, bilgilendirici, deneme, makale, biyografi ve anı türleri.',
        outcomes: [
          'Metnin biçim ve içerik özelliklerinden hareketle türünü belirler.',
          'Düşünce ve olay yazılarının temel özelliklerini karşılaştırır.',
        ],
      },
      {
        title: 'Anlatım Biçimleri ve Düşünceyi Geliştirme Yolları',
        description: 'Açıklama, tartışma, betimleme, öyküleme ile tanımlama ve örnekleme.',
        outcomes: [
          'Metinde kullanılan anlatım biçimlerini belirler.',
          'Tanımlama, karşılaştırma, örnekleme ve tanık gösterme yollarını ayırt eder.',
        ],
      },
      {
        title: 'Zarflar',
        description: 'Durum, zaman, yer-yön, miktar ve soru zarflarının görevleri.',
        outcomes: [
          'Zarfların fiilleri, fiilimsileri ve sıfatları nasıl nitelediğini belirler.',
          'Zarf türlerini cümledeki görevlerine göre ayırt eder.',
        ],
      },
    ],
  },
  {
    kind: 'Tema',
    title: 'Hak ve Sorumluluklar',
    topics: [
      {
        title: 'Örtülü Anlam ve Cümle Yorumlama',
        description: 'Doğrudan söylenmeyen, cümleden çıkarılabilen yargıların tespiti.',
        outcomes: [
          'Cümlede açıkça verilmeyen örtülü anlamları fark eder ve yorumlar.',
          'Eş ve yakın anlamlı cümleler arasındaki bağlantıyı kurar.',
        ],
      },
      {
        title: 'Yazım Kuralları ve Noktalama İşaretleri',
        description: 'Büyük harf, birleşik kelime, de/ki yazımı ve temel noktalama işaretleri.',
        outcomes: [
          'Yazım kurallarına aykırı kullanımları belirler ve düzeltir.',
          'Noktalama işaretlerini işlevlerine uygun şekilde kullanır.',
        ],
      },
      {
        title: 'Anlatım Bozuklukları',
        description: 'Anlama dayalı anlatım bozukluklarını tespit etme ve düzeltme.',
        outcomes: [
          'Gereksiz sözcük, çelişki ve anlam belirsizliği kaynaklı anlatım bozukluklarını bulur.',
          'Bozuk cümleleri dilin kurallarına uygun biçimde yeniden yazar.',
        ],
      },
    ],
  },
];

export const TURKCE_UNITS = buildUnitsFromSeed('turkce', 'TUR', TURKCE_SEEDS);
