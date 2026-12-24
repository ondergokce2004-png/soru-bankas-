import { buildUnitsFromSeed, UnitSeed } from './builder';

// MEB 5. Sınıf Öğretim Programları (Türkçe, Matematik, Fen Bilimleri, Sosyal Bilgiler, İngilizce, Din Kültürü)

const MAT_5_SEEDS: UnitSeed[] = [
  {
    kind: 'Ünite',
    title: 'Doğal Sayılar',
    topics: [
      {
        title: 'Milyonlu Sayılar ve Örüntüler',
        description: 'En çok dokuz basamaklı doğal sayılar, basamak değeri ve sayı örüntüleri.',
        subtopics: ['Bölük ve basamak değeri', 'Sayıları karşılaştırma', 'Sayı ve şekil örüntüleri'],
        outcomes: [
          { code: 'M.5.1.1.1', text: 'En çok dokuz basamaklı doğal sayıları okur ve yazar.' },
          { code: 'M.5.1.1.2', text: 'En çok dokuz basamaklı doğal sayıların bölüklerini, basamaklarını ve rakamların basamak değerlerini belirtir.' },
          { code: 'M.5.1.1.3', text: 'Kuralı verilen sayı ve şekil örüntülerinin istenen adımlarını oluşturur.' },
        ],
      },
    ],
  },
  {
    kind: 'Ünite',
    title: 'Doğal Sayılarla İşlemler',
    topics: [
      {
        title: 'Dört İşlem ve Problemler',
        description: 'Toplama, çıkarma, çarpma, bölme, zihinden işlem ve üslü niceliklere giriş.',
        subtopics: ['Tahmin ve zihinden işlem', 'Parantezli işlemler', 'Bir doğal sayının karesi ve küpü'],
        outcomes: [
          { code: 'M.5.1.2.1', text: 'En çok beş basamaklı doğal sayılarla toplama ve çıkarma işlemi yapar.' },
          { code: 'M.5.1.2.4', text: 'Doğal sayılarla çarpma ve bölme işlemlerini yapar ve sonuçları tahmin eder.' },
          { code: 'M.5.1.2.10', text: 'Bir doğal sayının karesini ve küpünü üslü ifade olarak gösterir ve değerini hesaplar.' },
          { code: 'M.5.1.2.11', text: 'En çok iki işlem adımlı parantezli ifadelerin sonucunu bulur.' },
        ],
      },
    ],
  },
  {
    kind: 'Ünite',
    title: 'Kesirler, Ondalık Gösterim ve Yüzdeler',
    topics: [
      {
        title: 'Kesirler ve Kesirlerle İşlemler',
        description: 'Birim kesirler, tam sayılı kesirler, denk kesirler ve toplama/çıkarma.',
        subtopics: ['Birim kesir', 'Tam sayılı ve bileşik kesir', 'Denk kesirler ve sadeleştirme'],
        outcomes: [
          { code: 'M.5.1.3.1', text: 'Birim kesirleri sayı doğrusunda gösterir ve sıralar.' },
          { code: 'M.5.1.3.2', text: 'Tam sayılı kesrin, bir doğal sayı ile bir basit kesrin toplamı olduğunu anlar ve bileşik kesre dönüştürür.' },
          { code: 'M.5.1.4.1', text: 'Paydaları eşit veya biri diğerinin katı olan iki kesrin toplama ve çıkarma işlemini yapar.' },
        ],
      },
      {
        title: 'Ondalık Gösterim ve Yüzdeler',
        description: 'Paydası 10, 100, 1000 olan kesirlerin ondalık ve yüzde gösterimi.',
        subtopics: ['Ondalık gösterimi okuma ve sıralama', 'Yüzde sembolü ve dönüşümler'],
        outcomes: [
          { code: 'M.5.1.5.1', text: 'Bir bütün 10, 100 veya 1000 eş parçaya bölündüğünde ortaya çıkan kesrin ondalık gösterimini yazar.' },
          { code: 'M.5.1.6.1', text: 'Paydası 100 olan kesirleri yüzde sembolü (%) ile gösterir.' },
        ],
      },
    ],
  },
  {
    kind: 'Ünite',
    title: 'Temel Geometrik Kavramlar, Üçgenler ve Dörtgenler',
    topics: [
      {
        title: 'Doğru, Açı ve Çokgenler',
        description: 'Doğru, doğru parçası, ışın, açı çeşitleri ve üçgen/dörtgenlerin özellikleri.',
        subtopics: ['Dar, dik ve geniş açı', 'Üçgen çeşitleri', 'Dikdörtgen, kare ve paralelkenar'],
        outcomes: [
          { code: 'M.5.2.1.1', text: 'Doğru, doğru parçası ve ışını açıklar ve sembolle gösterir.' },
          { code: 'M.5.2.1.4', text: 'Dar, dik ve geniş açıları oluşturur ve tanır.' },
          { code: 'M.5.2.2.2', text: 'Üçgenleri açılarına ve kenarlarına göre sınıflandırır.' },
        ],
      },
    ],
  },
  {
    kind: 'Ünite',
    title: 'Veri Toplama, Uzunluk ve Alan Ölçme',
    topics: [
      {
        title: 'Araştırma Sorusu ve Sütun Grafiği',
        description: 'Veri toplama, sıklık tablosu ve sütun grafiği oluşturma/yorumlama.',
        subtopics: ['Sıklık tablosu', 'Sütun grafiği yorumlama'],
        outcomes: [
          { code: 'M.5.3.1.1', text: 'Araştırma soruları üretir, veri toplar ve uygun grafiklerle gösterir.' },
          { code: 'M.5.3.1.2', text: 'Sıklık tablosu ve sütun grafiği oluşturur ve yorumlar.' },
        ],
      },
      {
        title: 'Çevre, Alan ve Geometrik Cisimler',
        description: 'Uzunluk birimleri, dikdörtgenin alanı ve dikdörtgenler prizması.',
        subtopics: ['Uzunluk ölçü birimleri', 'Dikdörtgenin çevre ve alanı', 'Dikdörtgenler prizması yüzey alanı'],
        outcomes: [
          { code: 'M.5.2.3.1', text: 'Uzunluk ölçme birimlerini tanır ve birbirine dönüştürür.' },
          { code: 'M.5.2.4.1', text: 'Dikdörtgenin alanını, komşu iki kenar uzunluğunun çarpımıyla hesaplar.' },
          { code: 'M.5.2.5.1', text: 'Dikdörtgenler prizmasını tanır ve temel elemanlarını belirler.' },
        ],
      },
    ],
  },
];

const FEN_5_SEEDS: UnitSeed[] = [
  {
    kind: 'Ünite',
    title: 'Güneş, Dünya ve Ay',
    topics: [
      {
        title: 'Güneş, Dünya ve Ay’ın Özellikleri ve Hareketleri',
        description: 'Gök cisimlerinin yapısı, büyüklükleri, dönme ve dolanma hareketleri ile Ay’ın evreleri.',
        subtopics: ['Güneş’in yapısı', 'Ay’ın yüzey özellikleri', 'Ay’ın evreleri'],
        outcomes: [
          { code: 'F.5.1.1.1', text: 'Güneş’in özelliklerini açıklar.' },
          { code: 'F.5.1.2.1', text: 'Ay’ın özelliklerini açıklar.' },
          { code: 'F.5.1.3.1', text: 'Ay’ın dönme ve dolanma hareketlerini açıklar.' },
          { code: 'F.5.1.3.2', text: 'Ay’ın evrelerini modeller üzerinde gösterir.' },
        ],
      },
    ],
  },
  {
    kind: 'Ünite',
    title: 'Canlılar Dünyası',
    topics: [
      {
        title: 'Canlıların Sınıflandırılması',
        description: 'Mikroskobik canlılar, mantarlar, bitkiler ve hayvanlar.',
        subtopics: ['Mikroskobik canlılar', 'Mantarlar', 'Çiçekli ve çiçeksiz bitkiler', 'Omurgalı ve omurgasız hayvanlar'],
        outcomes: [
          { code: 'F.5.2.1.1', text: 'Canlılara örnekler vererek benzerlik ve farklılıklarına göre sınıflandırır.' },
        ],
      },
    ],
  },
  {
    kind: 'Ünite',
    title: 'Kuvvetin Ölçülmesi ve Sürtünme',
    topics: [
      {
        title: 'Dinamometre ve Sürtünme Kuvveti',
        description: 'Kuvvetin büyüklüğünün dinamometre ile ölçülmesi ve sürtünme kuvvetinin günlük yaşama etkileri.',
        subtopics: ['Dinamometre ve Newton', 'Sürtünme kuvvetinin artırılması ve azaltılması'],
        outcomes: [
          { code: 'F.5.3.1.1', text: 'Kuvvetin büyüklüğünü dinamometre ile ölçer.' },
          { code: 'F.5.3.2.1', text: 'Çeşitli ortamlarda sürtünme kuvvetinin harekete etkisini deneyerek keşfeder.' },
        ],
      },
    ],
  },
  {
    kind: 'Ünite',
    title: 'Madde ve Değişim',
    topics: [
      {
        title: 'Hâl Değişimi ve Isı',
        description: 'Erime, donma, buharlaşma, yoğuşma, süblimleşme ve genleşme/büzülme.',
        subtopics: ['Maddenin hâl değişimi', 'Isı ve sıcaklık farkı', 'Genleşme ve büzülme'],
        outcomes: [
          { code: 'F.5.4.1.1', text: 'Maddelerin ısı etkisiyle hâl değiştirebileceğini deney yaparak gösterir.' },
          { code: 'F.5.4.3.1', text: 'Isı ve sıcaklık arasındaki temel farkları açıklar.' },
          { code: 'F.5.4.4.1', text: 'Isı etkisiyle maddelerin genleşip büzüleceğine yönelik deneyler yapar.' },
        ],
      },
    ],
  },
  {
    kind: 'Ünite',
    title: 'Işığın Yayılması',
    topics: [
      {
        title: 'Işığın Yayılması, Yansıması ve Tam Gölge',
        description: 'Işığın doğrusal yayılması, saydam/yarı saydam/opak maddeler ve gölge oluşumu.',
        subtopics: ['Işığın doğrusal yayılması', 'Düzgün ve dağınık yansıma', 'Tam gölge oluşumu'],
        outcomes: [
          { code: 'F.5.5.1.1', text: 'Bir kaynaktan çıkan ışığın her yönde ve doğrusal bir yol izlediğini gözlemleyerek çizimle gösterir.' },
          { code: 'F.5.5.3.1', text: 'Maddeleri, ışığı geçirme durumlarına göre sınıflandırır.' },
          { code: 'F.5.5.4.1', text: 'Tam gölgenin nasıl oluştuğunu gözlemleyerek basit ışın çizimleriyle gösterir.' },
        ],
      },
    ],
  },
  {
    kind: 'Ünite',
    title: 'İnsan ve Çevre',
    topics: [
      {
        title: 'Biyoçeşitlilik ve Çevre Sorunları',
        description: 'Biyoçeşitliliğin önemi, insan faaliyetlerinin çevreye etkileri ve doğal afetlerden korunma.',
        subtopics: ['Biyoçeşitlilik', 'Çevre kirliliği', 'Yıkıcı doğa olayları'],
        outcomes: [
          { code: 'F.5.6.1.1', text: 'Biyoçeşitliliğin doğal yaşam için önemini sorgular.' },
          { code: 'F.5.6.2.1', text: 'İnsan ve çevre arasındaki etkileşimin önemini ifade eder.' },
        ],
      },
    ],
  },
  {
    kind: 'Ünite',
    title: 'Elektrik Devre Elemanları',
    topics: [
      {
        title: 'Basit Elektrik Devresi',
        description: 'Devre elemanlarının sembolleri ve ampul parlaklığını etkileyen değişkenler.',
        subtopics: ['Devre elemanlarının sembolleri', 'Bağımlı, bağımsız ve kontrol edilen değişkenler'],
        outcomes: [
          { code: 'F.5.7.1.1', text: 'Bir elektrik devresindeki elemanları sembolleriyle gösterir.' },
          { code: 'F.5.7.2.1', text: 'Bir elektrik devresindeki ampul parlaklığını etkileyen değişkenlerin neler olduğunu tahmin eder ve test eder.' },
        ],
      },
    ],
  },
];

const TUR_5_SEEDS: UnitSeed[] = [
  {
    kind: 'Tema',
    title: 'Sözcükte ve Cümlede Anlam',
    topics: [
      {
        title: 'Sözcükler Arası Anlam İlişkileri',
        description: 'Gerçek, mecaz ve terim anlam; eş/zıt anlam ve eş sesli sözcükler.',
        subtopics: ['Gerçek ve mecaz anlam', 'Eş ve zıt anlamlı sözcükler', 'Deyim ve atasözleri'],
        outcomes: [
          { code: 'T.5.3.5', text: 'Bağlamdan yararlanarak bilmediği kelime ve kelime gruplarının anlamını tahmin eder.' },
          { code: 'T.5.3.7', text: 'Sözcüklerin gerçek, mecaz ve terim anlamlarını ayırt eder.' },
          { code: 'T.5.3.6', text: 'Deyim ve atasözlerinin metne katkısını belirler.' },
        ],
      },
      {
        title: 'Cümlede Anlam İlişkileri',
        description: 'Sebep-sonuç, amaç-sonuç, koşul, öznel ve nesnel yargılar.',
        subtopics: ['Sebep-sonuç ve amaç-sonuç', 'Öznel ve nesnel cümleler', 'Karşılaştırma'],
        outcomes: [
          { code: 'T.5.3.20', text: 'Metindeki neden-sonuç, amaç-sonuç ve koşul cümlelerini belirler.' },
          { code: 'T.5.3.21', text: 'Öznel ve nesnel yargılı ifadeleri ayırt eder.' },
        ],
      },
    ],
  },
  {
    kind: 'Tema',
    title: 'Parçada Anlam ve Metin Türleri',
    topics: [
      {
        title: 'Ana Fikir, Konu ve Hikâye Unsurları',
        description: 'Paragrafın konusu, ana fikri, yardımcı fikirleri ve hikâye unsurları.',
        subtopics: ['Konu ve ana fikir', 'Ana duygu', 'Olay, yer, zaman, kişi'],
        outcomes: [
          { code: 'T.5.3.16', text: 'Metnin konusunu ve ana fikrini/ana duygusunu belirler.' },
          { code: 'T.5.3.18', text: 'Metindeki hikâye unsurlarını belirler.' },
        ],
      },
    ],
  },
  {
    kind: 'Tema',
    title: 'Ses Bilgisi, Kök/Ek ve Yazım Kuralları',
    topics: [
      {
        title: 'Ses Olayları ve Sözcükte Yapı',
        description: 'Ünlü düşmesi, ünsüz benzeşmesi ve yumuşaması; kök, yapım ve çekim eki.',
        subtopics: ['Ses olayları', 'Kök ve ek kavramı', 'Büyük harf ve noktalama işaretleri'],
        outcomes: [
          { code: 'T.5.3.8', text: 'Sözcüklerdeki ses olaylarını fark eder.' },
          { code: 'T.5.3.9', text: 'Kök ve ekleri ayırt eder.' },
          { code: 'T.5.4.11', text: 'Yazım kurallarını ve noktalama işaretlerini doğru kullanır.' },
        ],
      },
    ],
  },
];

const SOSYAL_5_SEEDS: UnitSeed[] = [
  {
    kind: 'Ünite',
    title: 'Birlikte Yaşamak',
    topics: [
      {
        title: 'Grup, Rol ve Sorumluluklar',
        description: 'Bireyin içinde yer aldığı gruplar, roller, haklar ve sorumluluklar ile kültürel zenginlik.',
        subtopics: ['Gruplar ve rollerimiz', 'Kültürel özellikler', 'Yardımlaşma ve dayanışma'],
        outcomes: [
          { code: 'SB.5.1.1', text: 'Dâhil olduğu gruplar ve bu gruplardaki rolleri arasındaki ilişkileri çözümleyebilir.' },
          { code: 'SB.5.1.2', text: 'Kültürel özelliklere saygı duymanın birlikte yaşamaya etkisini yorumlayabilir.' },
          { code: 'SB.5.1.3', text: 'Toplumsal birliği sürdürmeye yönelik yardımlaşma ve dayanışma faaliyetlerine örnekler verir.' },
        ],
      },
    ],
  },
  {
    kind: 'Ünite',
    title: 'Evimiz Dünya',
    topics: [
      {
        title: 'Yaşadığımız İlin Göreceli Konumu ve Doğal Özellikler',
        description: 'Göreceli konum, doğal ve beşerî çevre, afetlere karşı alınabilecek önlemler.',
        subtopics: ['Göreceli konum', 'Doğal ve beşerî çevre etkileşimi', 'Afet bilinci ve hazırlık'],
        outcomes: [
          { code: 'SB.5.2.1', text: 'Yaşadığı ilin göreceli konum özelliklerini belirleyebilir.' },
          { code: 'SB.5.2.2', text: 'Yaşadığı ilde doğal ve beşerî çevredeki değişimi neden ve sonuçlarıyla yorumlayabilir.' },
          { code: 'SB.5.2.3', text: 'Yaşadığı ilde meydana gelebilecek afetlerin etkilerini azaltmaya yönelik farkındalık etkinlikleri düzenler.' },
        ],
      },
    ],
  },
  {
    kind: 'Ünite',
    title: 'Ortak Mirasımız',
    topics: [
      {
        title: 'Anadolu ve Mezopotamya Medeniyetleri',
        description: 'Ortak miras kavramı ve Anadolu/Mezopotamya uygarlıklarının insanlığa katkıları.',
        subtopics: ['Ortak miras ögeleri', 'Anadolu medeniyetleri', 'Mezopotamya medeniyetleri'],
        outcomes: [
          { code: 'SB.5.3.1', text: 'Yaşadığı ildeki ortak miras ögelerine ilişkin oluşturduğu ürünü paylaşabilir.' },
          { code: 'SB.5.3.2', text: 'Anadolu’da ilk yerleşimleri kuran toplumların sosyal hayatlarına yönelik bakış açısı geliştirebilir.' },
          { code: 'SB.5.3.3', text: 'Mezopotamya ve Anadolu medeniyetlerinin ortak mirasa katkılarını karşılaştırabilir.' },
        ],
      },
    ],
  },
  {
    kind: 'Ünite',
    title: 'Yaşayan Demokrasimiz',
    topics: [
      {
        title: 'Demokrasi ve Cumhuriyet, Temel Haklar',
        description: 'Demokrasinin temel ilkeleri, etkin vatandaşlık, temel hak ve sorumluluklar.',
        subtopics: ['Demokrasi ve Cumhuriyet', 'Etkin vatandaşlık', 'Çocuk hakları ve sorumlulukları'],
        outcomes: [
          { code: 'SB.5.4.1', text: 'Demokrasi ve cumhuriyet kavramları arasındaki ilişkiyi çözümleyebilir.' },
          { code: 'SB.5.4.2', text: 'Toplum düzenine etkisi bakımından etkin vatandaş olmanın önemini yorumlayabilir.' },
          { code: 'SB.5.4.3', text: 'Temel insan hak ve sorumluluklarının önemini sorgulayabilir.' },
        ],
      },
    ],
  },
  {
    kind: 'Ünite',
    title: 'Hayatımızdaki Ekonomi',
    topics: [
      {
        title: 'Kaynakların Verimli Kullanımı ve Bütçe',
        description: 'Bilinçli tüketim, tasarruf, bütçe planlaması ve ekonomik faaliyetler.',
        subtopics: ['İhtiyaç ve istek', 'Bütçe oluşturma', 'Yaşadığımız ildeki ekonomik faaliyetler'],
        outcomes: [
          { code: 'SB.5.5.1', text: 'Kaynakları verimli kullanmanın doğa ve insanlar üzerindeki etkisini yorumlayabilir.' },
          { code: 'SB.5.5.2', text: 'İhtiyaç ve isteklerini karşılamak için gerekli bütçeyi planlayabilir.' },
          { code: 'SB.5.5.3', text: 'Yaşadığı ildeki ekonomik faaliyetleri özetleyebilir.' },
        ],
      },
    ],
  },
  {
    kind: 'Ünite',
    title: 'Teknoloji ve Sosyal Bilimler',
    topics: [
      {
        title: 'Teknolojik Gelişmeler ve Bilinçli Kullanım',
        description: 'Teknolojinin toplum hayatına etkileri, güvenli internet ve sanal ortamda sorumluluk.',
        subtopics: ['Teknolojinin değişime etkisi', 'Sanal ortamda hak ve sorumluluklar', 'Doğru bilgiye ulaşma'],
        outcomes: [
          { code: 'SB.5.6.1', text: 'Teknolojik gelişmelerin toplum hayatına etkilerini tartışabilir.' },
          { code: 'SB.5.6.2', text: 'Teknolojik ürünlerin bilinçli kullanımının önemine ilişkin ürün oluşturabilir.' },
        ],
      },
    ],
  },
];

const ING_5_SEEDS: UnitSeed[] = [
  {
    kind: 'Ünite',
    title: 'Hello!',
    topics: [
      {
        title: 'Greetings, Countries and School Subjects',
        description: 'Kendini tanıtma, ülkeler, milletler ve sevilen/sevilmeyen okul dersleri.',
        subtopics: ['Countries and nationalities', 'Likes and dislikes', 'Timetable'],
        outcomes: [
          { code: 'E5.1.L1', text: 'Students will be able to understand simple personal information.' },
          { code: 'E5.1.S1', text: 'Students will be able to introduce themselves and meet other people.' },
        ],
      },
    ],
  },
  {
    kind: 'Ünite',
    title: 'My Town',
    topics: [
      {
        title: 'Places and Giving Directions',
        description: 'Şehirdeki yerler, yer edatları ve basit yol tarifi.',
        subtopics: ['Prepositions of place', 'Asking and giving directions'],
        outcomes: [
          { code: 'E5.2.S1', text: 'Students will be able to talk about the locations of things and people.' },
          { code: 'E5.2.S2', text: 'Students will be able to give directions in a simple way.' },
        ],
      },
    ],
  },
  {
    kind: 'Ünite',
    title: 'Games, Daily Routine and Health',
    topics: [
      {
        title: 'Daily Routines and Expressing Ability',
        description: 'Günlük rutinler, saatler, can/can’t ve basit sağlık ifadeleri.',
        subtopics: ['Simple Present Tense', 'Telling the time', 'Health problems and suggestions'],
        outcomes: [
          { code: 'E5.3.S1', text: 'Students will be able to express ability and inability.' },
          { code: 'E5.4.S1', text: 'Students will be able to talk about daily routines and tell the time.' },
          { code: 'E5.5.S1', text: 'Students will be able to identify common illnesses and give basic advice.' },
        ],
      },
    ],
  },
];

const DIN_5_SEEDS: UnitSeed[] = [
  {
    kind: 'Ünite',
    title: 'Allah İnancı',
    topics: [
      {
        title: 'Allah’ın Varlığı, Birliği ve İhlas Suresi',
        description: 'Evrendeki düzen, Allah’ın isimleri ve İhlas suresi ile anlamı.',
        subtopics: ['Evrendeki düzen', 'Tevhid inancı', 'İhlas suresi'],
        outcomes: [
          { code: 'DKAB.5.1.1', text: 'Evrendeki mükemmel düzen ile Allah’ın varlığı ve birliği arasında ilişki kurar.' },
          { code: 'DKAB.5.1.4', text: 'İhlas suresini okur ve anlamını söyler.' },
        ],
      },
    ],
  },
  {
    kind: 'Ünite',
    title: 'Namaz',
    topics: [
      {
        title: 'Namaz İbadeti ve Kılınışı',
        description: 'Namazın önemi, hazırlık şartları, abdest ve Tahiyyat duası.',
        subtopics: ['Abdest ve temizlik', 'Namazın farzları', 'Tahiyyat duası'],
        outcomes: [
          { code: 'DKAB.5.2.1', text: 'Namazın insan hayatındaki önemini fark eder.' },
          { code: 'DKAB.5.2.3', text: 'Namazın kılınışını örneklerle açıklar.' },
        ],
      },
    ],
  },
  {
    kind: 'Ünite',
    title: 'Ahlaki Değerler ve Hz. Muhammed’in Aile Hayatı',
    topics: [
      {
        title: 'Adab-ı Muaşeret ve Aile İçi İletişim',
        description: 'Nezaket kuralları, selamlaşma, sevgi ve saygı ile Peygamberimizin aile örnekliği.',
        subtopics: ['Nezaket kuralları', 'Ailede sevgi ve saygı', 'Hz. Muhammed’in ailesi'],
        outcomes: [
          { code: 'DKAB.5.3.1', text: 'Günlük hayatta uyulması gereken nezaket kurallarını fark eder.' },
          { code: 'DKAB.5.4.1', text: 'Hz. Muhammed’in aile hayatına yönelik örnekler verir.' },
        ],
      },
    ],
  },
];

export const MAT_5_UNITS = buildUnitsFromSeed('matematik', 'MAT', MAT_5_SEEDS, 5);
export const FEN_5_UNITS = buildUnitsFromSeed('fen-bilimleri', 'FEN', FEN_5_SEEDS, 5);
export const TUR_5_UNITS = buildUnitsFromSeed('turkce', 'TUR', TUR_5_SEEDS, 5);
export const SOSYAL_5_UNITS = buildUnitsFromSeed('sosyal-bilgiler', 'SB', SOSYAL_5_SEEDS, 5);
export const ING_5_UNITS = buildUnitsFromSeed('ingilizce', 'ING', ING_5_SEEDS, 5);
export const DIN_5_UNITS = buildUnitsFromSeed('din-kulturu', 'DKAB', DIN_5_SEEDS, 5);
