import { buildUnitsFromSeed, UnitSeed } from './builder';

// MEB 6. Sınıf Öğretim Programları

const MAT_6_SEEDS: UnitSeed[] = [
  {
    kind: 'Ünite',
    title: 'Doğal Sayılarla İşlemler, Çarpanlar ve Katlar',
    topics: [
      {
        title: 'Üslü İfadeler ve İşlem Önceliği',
        description: 'Tekrarlı çarpım, üslü ifadeler, ortak çarpan parantezi ve işlem önceliği.',
        subtopics: ['Üslü ifadeler', 'İşlem önceliği', 'Dağılma özelliği'],
        outcomes: [
          { code: 'M.6.1.1.1', text: 'Bir doğal sayının kendisiyle tekrarlı çarpımını üslü ifade olarak yazar ve değerini hesaplar.' },
          { code: 'M.6.1.1.2', text: 'İşlem önceliğini dikkate alarak doğal sayılarla dört işlem yapar.' },
          { code: 'M.6.1.1.3', text: 'Doğal sayılarda ortak çarpan parantezine alma ve dağılma özelliğini uygulamaya yönelik işlemler yapar.' },
        ],
      },
      {
        title: 'Çarpanlar, Katlar ve Bölünebilme',
        description: 'Asal sayılar, çarpan ağacı, 2-3-4-5-6-9-10 ile bölünebilme kuralları.',
        subtopics: ['Bölünebilme kuralları', 'Asal sayılar ve asal çarpanlar', 'Ortak bölen ve ortak kat'],
        outcomes: [
          { code: 'M.6.1.2.1', text: 'Doğal sayıların çarpanlarını ve katlarını belirler.' },
          { code: 'M.6.1.2.2', text: '2, 3, 4, 5, 6, 9 ve 10’a kalansız bölünebilme kurallarını açıklar ve kullanır.' },
          { code: 'M.6.1.2.3', text: 'Asal sayıları özellikleriyle belirler ve asal çarpanlara ayırır.' },
        ],
      },
    ],
  },
  {
    kind: 'Ünite',
    title: 'Kümeler, Tam Sayılar ve Kesirler',
    topics: [
      {
        title: 'Kümeler ve Tam Sayılar',
        description: 'Küme kavramı, kesişim/birleşim ve tam sayıların sayı doğrusunda gösterimi.',
        subtopics: ['Kümelerde kesişim ve birleşim', 'Tam sayılar ve mutlak değer'],
        outcomes: [
          { code: 'M.6.1.3.1', text: 'Kümeler ile ilgili temel kavramları anlar.' },
          { code: 'M.6.1.4.1', text: 'Tam sayıları tanır ve sayı doğrusunda gösterir.' },
          { code: 'M.6.1.4.3', text: 'Bir tam sayının mutlak değerini belirler ve anlamlandırır.' },
        ],
      },
      {
        title: 'Kesirlerle ve Ondalık Gösterimlerle İşlemler',
        description: 'Kesirlerde çarpma/bölme ve ondalık gösterimlerle dört işlem.',
        subtopics: ['Kesirlerde çarpma ve bölme', 'Ondalık gösterimlerde yuvarlama', 'Ondalık çarpma ve bölme'],
        outcomes: [
          { code: 'M.6.1.5.4', text: 'Kesirlerle çarpma ve bölme işlemlerini yapar.' },
          { code: 'M.6.1.6.4', text: 'Ondalık ifadelerle çarpma ve bölme işlemlerini yapar.' },
        ],
      },
    ],
  },
  {
    kind: 'Ünite',
    title: 'Oran ve Cebirsel İfadeler',
    topics: [
      {
        title: 'Oran ve Cebirsel Düşünme',
        description: 'Birimli/birimsiz oran, cebirsel ifadeler ve değişken yerine değer koyma.',
        subtopics: ['Oran kavramı', 'Cebirsel ifadelerin değeri'],
        outcomes: [
          { code: 'M.6.1.7.1', text: 'Çoklukları karşılaştırmada oran kullanır ve oranı farklı biçimlerde gösterir.' },
          { code: 'M.6.2.1.1', text: 'Sözel olarak verilen bir duruma uygun cebirsel ifade yazar.' },
        ],
      },
    ],
  },
  {
    kind: 'Ünite',
    title: 'Veri Analizi, Açılar, Alan ve Çember',
    topics: [
      {
        title: 'Aritmetik Ortalama ve Açıklık',
        description: 'Veri grubunda aritmetik ortalama ve açıklık hesaplama.',
        subtopics: ['Aritmetik ortalama', 'Açıklık'],
        outcomes: [
          { code: 'M.6.4.2.1', text: 'Bir veri grubuna ait açıklığı ve aritmetik ortalamayı hesaplar ve yorumlar.' },
        ],
      },
      {
        title: 'Açılar, Alan Ölçme ve Çember',
        description: 'Komşu/tümler/bütünler/ters açılar, üçgen-paralelkenar alanı ve çemberin çevresi.',
        subtopics: ['Tümler, bütünler ve ters açılar', 'Üçgen ve paralelkenar alanı', 'Çember ve π sayısı'],
        outcomes: [
          { code: 'M.6.3.1.2', text: 'Komşu, tümler, bütünler ve ters açıların özelliklerini keşfeder.' },
          { code: 'M.6.3.2.1', text: 'Üçgenin ve paralelkenarın alan bağıntısını oluşturur.' },
          { code: 'M.6.3.3.2', text: 'Bir çemberin uzunluğunun çapına oranının sabit bir değer (π) olduğunu keşfeder.' },
        ],
      },
    ],
  },
];

const FEN_6_SEEDS: UnitSeed[] = [
  {
    kind: 'Ünite',
    title: 'Güneş Sistemi ve Tutulmalar',
    topics: [
      {
        title: 'Gezegenler, Güneş ve Ay Tutulması',
        description: 'İç ve dış gezegenler, asteroid kuşağı, Güneş ve Ay tutulmaları.',
        subtopics: ['Güneş sistemi gezegenleri', 'Güneş tutulması', 'Ay tutulması'],
        outcomes: [
          { code: 'F.6.1.1.1', text: 'Güneş sistemindeki gezegenleri birbirleri ile karşılaştırır.' },
          { code: 'F.6.1.2.1', text: 'Güneş ve Ay tutulmalarının nasıl oluştuğunu tahmin eder.' },
        ],
      },
    ],
  },
  {
    kind: 'Ünite',
    title: 'Vücudumuzdaki Sistemler',
    topics: [
      {
        title: 'Destek ve Hareket, Sindirim, Dolaşım, Solunum, Boşaltım',
        description: 'Temel vücut sistemlerinin yapı ve görevleri.',
        subtopics: ['İskelet ve kaslar', 'Sindirim sistemi', 'Dolaşım ve kan grupları', 'Solunum ve boşaltım'],
        outcomes: [
          { code: 'F.6.2.1.1', text: 'Destek ve hareket sistemine ait yapıları örneklerle açıklar.' },
          { code: 'F.6.2.2.1', text: 'Sindirim sistemini oluşturan yapı ve organların görevlerini açıklar.' },
          { code: 'F.6.2.3.1', text: 'Dolaşım sistemini oluşturan yapı ve organların görevlerini açıklar.' },
          { code: 'F.6.2.4.1', text: 'Solunum sistemini oluşturan yapı ve organların görevlerini açıklar.' },
          { code: 'F.6.2.5.1', text: 'Boşaltım sistemini oluşturan yapı ve organları görevleriyle açıklar.' },
        ],
      },
    ],
  },
  {
    kind: 'Ünite',
    title: 'Kuvvet ve Hareket',
    topics: [
      {
        title: 'Bileşke Kuvvet ve Sabit Süratli Hareket',
        description: 'Dengelenmiş/dengelenmemiş kuvvetler, sürat = yol / zaman.',
        subtopics: ['Bileşke kuvvet', 'Sürat kavramı', 'Yol-zaman grafikleri'],
        outcomes: [
          { code: 'F.6.3.1.2', text: 'Aynı doğrultulu ve yönlü/zıt yönlü kuvvetlerin bileşkesini belirler.' },
          { code: 'F.6.3.2.1', text: 'Sürati tanımlar ve birimini ifade eder.' },
        ],
      },
    ],
  },
  {
    kind: 'Ünite',
    title: 'Madde ve Isı',
    topics: [
      {
        title: 'Tanecikli Yapı, Yoğunluk ve Isı Yalıtımı',
        description: 'Maddenin tanecikli yapısı, yoğunluk hesaplama (d = m/V) ve yakıtlar.',
        subtopics: ['Tanecikli yapı', 'Yoğunluk', 'Isı iletimi ve yalıtım'],
        outcomes: [
          { code: 'F.6.4.1.1', text: 'Maddelerin; tanecikli, boşluklu ve hareketli yapıda olduğunu ifade eder.' },
          { code: 'F.6.4.2.1', text: 'Yoğunluğu tanımlar ve deney yaparak hesaplar.' },
          { code: 'F.6.4.3.2', text: 'Binalarda ısı yalıtımının önemini tartışır.' },
        ],
      },
    ],
  },
  {
    kind: 'Ünite',
    title: 'Ses ve Özellikleri / İletken ve Yalıtkanlar',
    topics: [
      {
        title: 'Sesin Yayılması, Yansıması ve Elektrik İletkenliği',
        description: 'Sesin ortamlardaki hızı, soğurulması, iletken/yalıtkan maddeler ve elektriksel direnç.',
        subtopics: ['Sesin yayılması ve soğurulması', 'İletken ve yalıtkan maddeler', 'Elektriksel direnç'],
        outcomes: [
          { code: 'F.6.5.1.1', text: 'Sesin yayılabildiği ortamları tahmin eder ve tahminlerini test eder.' },
          { code: 'F.6.7.1.1', text: 'Maddelerin elektriği iletme durumlarını sınıflandırır.' },
          { code: 'F.6.7.2.1', text: 'Elektrik devresinde ampulün parlaklığının bağlı olduğu değişkenleri açıklar.' },
        ],
      },
    ],
  },
];

const TUR_6_SEEDS: UnitSeed[] = [
  {
    kind: 'Tema',
    title: 'Anlam Bilgisi ve Metin Türleri',
    topics: [
      {
        title: 'Sözcük, Cümle ve Parçada Anlam',
        description: 'Çok anlamlılık, cümle yorumu, düşünceyi geliştirme yolları ve metin türleri.',
        subtopics: ['Sözcükte anlam', 'Karşılaştırma, örneklendirme, benzetme', 'Anlatıcı bakış açısı'],
        outcomes: [
          { code: 'T.6.3.17', text: 'Metinle ilgili soruları cevaplar.' },
          { code: 'T.6.3.24', text: 'Metnin içeriğini yorumlar ve ana fikri belirler.' },
          { code: 'T.6.3.26', text: 'Metin türlerini ayırt eder.' },
        ],
      },
    ],
  },
  {
    kind: 'Tema',
    title: 'Dil Bilgisi (İsimler, Sıfatlar, Zamirler, Edat-Bağlaç)',
    topics: [
      {
        title: 'Sözcük Türleri',
        description: 'İsim ve sıfat tamlamaları, zamir çeşitleri, edat ve bağlaçların işlevleri.',
        subtopics: ['İsim ve sıfat tamlaması', 'Kişi, işaret, belgisiz ve soru zamirleri', 'Edat, bağlaç ve ünlem'],
        outcomes: [
          { code: 'T.6.3.10', text: 'İsim ve sıfat tamlamalarının metnin anlamına katkısını açıklar.' },
          { code: 'T.6.3.11', text: 'Zamirlerin metnin anlamına katkısını açıklar.' },
          { code: 'T.6.3.12', text: 'Edat, bağlaç ve ünlemlerin metnin anlamına katkısını açıklar.' },
        ],
      },
    ],
  },
];

const SOSYAL_6_SEEDS: UnitSeed[] = [
  {
    kind: 'Ünite',
    title: 'Birey ve Toplum',
    topics: [
      {
        title: 'Sosyal Rollerimiz, Kültür ve Dayanışma',
        description: 'Zaman içinde değişen roller, kültürün birleştirici gücü, ön yargı ve hak arama yolları.',
        subtopics: ['Sosyal roller', 'Ön yargı ve kalıp yargılar', 'Sosyal yardımlaşma', 'Haklarımızı arama'],
        outcomes: [
          { code: 'SB.6.1.1', text: 'Sosyal rollerin zaman içerisindeki değişimini inceler.' },
          { code: 'SB.6.1.2', text: 'Sosyal, kültürel ve tarihî bağların toplumsal birlikteliğin oluşmasındaki yerini ve rolünü analiz eder.' },
          { code: 'SB.6.1.3', text: 'Toplumda uyum içerisinde yaşayabilmek için farklılıklara yönelik ön yargıları sorgular.' },
          { code: 'SB.6.1.5', text: 'Bir soruna getirilen çözümlerin hak, sorumluluk ve özgürlükler temelinde olması gerektiğini savunur.' },
        ],
      },
    ],
  },
  {
    kind: 'Ünite',
    title: 'Kültür ve Miras',
    topics: [
      {
        title: 'İlk Türk Devletleri ve İslamiyet’in Doğuşu',
        description: 'Orta Asya Türk devletleri, İslamiyet’in doğuşu, Türklerin İslamiyet’i kabulü ve İpek Yolu.',
        subtopics: ['Asya Hun, Kök Türk ve Uygurlar', 'İslamiyet ve yayılışı', 'Karahanlılar, Gazneliler, Büyük Selçuklular', 'İpek Yolu'],
        outcomes: [
          { code: 'SB.6.2.1', text: 'Orta Asya’da kurulan ilk Türk devletlerinin coğrafi, siyasal, ekonomik ve kültürel özelliklerine ilişkin çıkarımlarda bulunur.' },
          { code: 'SB.6.2.2', text: 'İslamiyet’in ortaya çıkışını ve beraberinde getirdiği değişimleri yorumlar.' },
          { code: 'SB.6.2.3', text: 'Türklerin İslamiyet’i kabulleri ile birlikte siyasi, sosyal ve kültürel alanlarda meydana gelen değişimleri fark eder.' },
          { code: 'SB.6.2.4', text: 'Türklerin Anadolu’yu yurt edinme sürecini XI ve XIII. yüzyıllar kapsamında analiz eder.' },
          { code: 'SB.6.2.5', text: 'Tarihî ticaret yollarının toplumlar arası siyasi, kültürel ve ekonomik ilişkilerdeki rolünü açıklar.' },
        ],
      },
    ],
  },
  {
    kind: 'Ünite',
    title: 'İnsanlar, Yerler ve Çevreler',
    topics: [
      {
        title: 'Konum, Türkiye’nin Fiziki Özellikleri ve İklimler',
        description: 'Paralel/meridyen, mutlak ve göreceli konum, Türkiye’nin yeryüzü şekilleri ve dünya iklimleri.',
        subtopics: ['Paralel ve meridyen', 'Kıtalar ve okyanuslar', 'Türkiye’nin yeryüzü şekilleri ve iklimi', 'Farklı iklimlerde yaşam'],
        outcomes: [
          { code: 'SB.6.3.1', text: 'Konum ile ilgili kavramları kullanarak kıtaların, okyanusların ve ülkemizin coğrafi konumunu tanımlar.' },
          { code: 'SB.6.3.2', text: 'Türkiye’nin temel fiziki coğrafya özelliklerinden yer şekillerini, iklim özelliklerini ve bitki örtüsünü ilgili haritalar üzerinde inceler.' },
          { code: 'SB.6.3.4', text: 'Dünyanın farklı doğal ortamlarındaki insan yaşantılarından yola çıkarak iklim özellikleri hakkında çıkarımlarda bulunur.' },
        ],
      },
    ],
  },
  {
    kind: 'Ünite',
    title: 'Bilim, Teknoloji ve Toplum',
    topics: [
      {
        title: 'Sosyal Bilimler, Bilimsel Araştırma ve Telif Hakkı',
        description: 'Bilimsel araştırma basamakları, kaynakça gösterme ve telif/patent hakları.',
        subtopics: ['Bilimsel araştırma basamakları', 'Kaynakça yazımı', 'Telif ve patent hakları'],
        outcomes: [
          { code: 'SB.6.4.1', text: 'Sosyal bilimlerdeki çalışma ve bulgulardan hareketle sosyal bilimlerin toplum hayatına etkisine örnekler verir.' },
          { code: 'SB.6.4.3', text: 'Bilimsel ve teknolojik gelişmelerin gelecekteki yaşam üzerine etkilerine ilişkin fikirler ileri sürer.' },
          { code: 'SB.6.4.4', text: 'Telif ve patent hakları saklı ürünlerin yasal yollardan temin edilmesinin gerekliliğini savunur.' },
        ],
      },
    ],
  },
  {
    kind: 'Ünite',
    title: 'Üretim, Dağıtım ve Tüketim',
    topics: [
      {
        title: 'Kaynaklar, Yatırım, Vergi ve Meslek Seçimi',
        description: 'Doğal kaynakların bilinçli kullanımı, yatırım/pazarlama, vergi bilinci ve nitelikli insan gücü.',
        subtopics: ['Doğal kaynaklar ve ekonomi', 'Yatırım ve pazarlama', 'Vergi vatandaşlık görevi'],
        outcomes: [
          { code: 'SB.6.5.1', text: 'Ülkemizin kaynaklarıyla ekonomik faaliyetlerini ilişkilendirir.' },
          { code: 'SB.6.5.2', text: 'Kaynakların bilinçsizce tüketilmesinin canlı yaşamına etkilerini analiz eder.' },
          { code: 'SB.6.5.5', text: 'Vatandaşlık sorumluluğu ve ülke ekonomisine katkısı açısından vergi vermenin gereğini ve önemini savunur.' },
        ],
      },
    ],
  },
  {
    kind: 'Ünite',
    title: 'Etkin Vatandaşlık',
    topics: [
      {
        title: 'Yönetim Biçimleri ve Kuvvetler Ayrılığı',
        description: 'Monarşi, oligarşi, teokrasi, cumhuriyet; yasama, yürütme, yargı ve demokratik katılım.',
        subtopics: ['Yönetim biçimleri', 'Yasama, yürütme, yargı', 'Hak ve sorumluluklar'],
        outcomes: [
          { code: 'SB.6.6.1', text: 'Demokrasinin temel ilkeleri açısından farklı yönetim biçimlerini karşılaştırır.' },
          { code: 'SB.6.6.2', text: 'Türkiye Cumhuriyeti Devletinde yasama, yürütme ve yargı güçleri arasındaki ilişkiyi açıklar.' },
          { code: 'SB.6.6.5', text: 'Türkiye Cumhuriyeti’nin etkin bir vatandaşı olarak hak ve sorumluluklarının anayasal güvence altında olduğunu açıklar.' },
        ],
      },
    ],
  },
  {
    kind: 'Ünite',
    title: 'Küresel Bağlantılar',
    topics: [
      {
        title: 'Türk Dünyası, Dış Ticaret ve Uluslararası İlişkiler',
        description: 'Türk Cumhuriyetleri ile ilişkiler, ithalat-ihracat ve uluslararası arenada Türkiye.',
        subtopics: ['Türk Cumhuriyetleri', 'İthalat ve ihracat', 'Popüler kültür'],
        outcomes: [
          { code: 'SB.6.7.1', text: 'Ülkemizin, Türk Cumhuriyetleri ve komşu devletlerle olan kültürel, sosyal, siyasi ve ekonomik ilişkilerini analiz eder.' },
          { code: 'SB.6.7.2', text: 'Ülkemizin diğer ülkelerle olan ekonomik ilişkilerini kaynaklar ve ihtiyaçlar açısından analiz eder.' },
          { code: 'SB.6.7.4', text: 'Popüler kültürün, kültürümüz üzerindeki etkilerini sorgular.' },
        ],
      },
    ],
  },
];

const ING_6_SEEDS: UnitSeed[] = [
  {
    kind: 'Ünite',
    title: 'Life & Yummy Breakfast',
    topics: [
      {
        title: 'Daily Routines, Dates and Breakfast Habits',
        description: 'Günlük yaşam, tarih söyleme ve kahvaltı tercihleri.',
        subtopics: ['Simple Present', 'Dates and times', 'Food and drinks'],
        outcomes: [
          { code: 'E6.1.S1', text: 'Students will be able to talk about repeated actions and tell the time and dates.' },
          { code: 'E6.2.S1', text: 'Students will be able to express likes and dislikes about food and drinks.' },
        ],
      },
    ],
  },
  {
    kind: 'Ünite',
    title: 'Downtown & Weather and Emotions',
    topics: [
      {
        title: 'Comparing Places and Weather Conditions',
        description: 'Karşılaştırma sıfatları (comparatives), şimdiki zaman ve hava durumu.',
        subtopics: ['Present Continuous', 'Comparatives', 'Weather and emotions'],
        outcomes: [
          { code: 'E6.3.S1', text: 'Students will be able to describe places and make simple comparisons.' },
          { code: 'E6.4.S1', text: 'Students will be able to describe the weather and express emotions.' },
        ],
      },
    ],
  },
];

const DIN_6_SEEDS: UnitSeed[] = [
  {
    kind: 'Ünite',
    title: 'Peygamber ve İlahi Kitap İnancı',
    topics: [
      {
        title: 'Peygamberlerin Özellikleri ve İlahi Kitaplar',
        description: 'Nübüvvet, peygamberlerin sıfatları, dört ilahi kitap ve Kunut duaları.',
        subtopics: ['Peygamberlerin sıfatları', 'İlahi kitaplar', 'Kunut duaları'],
        outcomes: [
          { code: 'DKAB.6.1.1', text: 'Peygamber ve peygamberlik kavramlarını tanımlar ve peygamberlerin özelliklerini sıralar.' },
          { code: 'DKAB.6.1.3', text: 'İlahi kitapları ve gönderildikleri peygamberleri eşleştirir.' },
        ],
      },
    ],
  },
  {
    kind: 'Ünite',
    title: 'Namaz ve Zararlı Alışkanlıklar',
    topics: [
      {
        title: 'Namaz Çeşitleri ve Sağlıklı Yaşam',
        description: 'Farz, vacip, nafile namazlar ve zararlı alışkanlıklardan korunma.',
        subtopics: ['Namaz çeşitleri', 'Zararlı alışkanlıklardan korunma'],
        outcomes: [
          { code: 'DKAB.6.2.1', text: 'Namazları farz, vacip ve nafile olarak sınıflandırır.' },
          { code: 'DKAB.6.3.1', text: 'İslam’ın zararlı alışkanlıklar konusundaki tavrını ayet ve hadislerle açıklar.' },
        ],
      },
    ],
  },
];

export const MAT_6_UNITS = buildUnitsFromSeed('matematik', 'MAT', MAT_6_SEEDS, 6);
export const FEN_6_UNITS = buildUnitsFromSeed('fen-bilimleri', 'FEN', FEN_6_SEEDS, 6);
export const TUR_6_UNITS = buildUnitsFromSeed('turkce', 'TUR', TUR_6_SEEDS, 6);
export const SOSYAL_6_UNITS = buildUnitsFromSeed('sosyal-bilgiler', 'SB', SOSYAL_6_SEEDS, 6);
export const ING_6_UNITS = buildUnitsFromSeed('ingilizce', 'ING', ING_6_SEEDS, 6);
export const DIN_6_UNITS = buildUnitsFromSeed('din-kulturu', 'DKAB', DIN_6_SEEDS, 6);
