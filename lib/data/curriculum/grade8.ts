import { buildUnitsFromSeed, UnitSeed } from './builder';

// MEB 8. Sınıf LGS Öğretim Programları (Sosyal Bilgiler alanı: T.C. İnkılap Tarihi ve Atatürkçülük)

const MAT_8_SEEDS: UnitSeed[] = [
  {
    kind: 'Ünite',
    title: 'Çarpanlar ve Katlar, Üslü İfadeler',
    topics: [
      {
        title: 'EBOB, EKOK ve Aralarında Asal Sayılar',
        description: 'Pozitif tam sayı çarpanları, EBOB-EKOK problemleri ve aralarında asallık.',
        subtopics: ['Asal çarpanlar', 'EBOB ve EKOK', 'Aralarında asal sayılar'],
        outcomes: [
          { code: 'M.8.1.1.1', text: 'Verilen pozitif tam sayıların pozitif tam sayı çarpanlarını bulur, üslü ifadelerin çarpımı şeklinde yazar.' },
          { code: 'M.8.1.1.2', text: 'İki doğal sayının en büyük ortak bölenini (EBOB) ve en küçük ortak katını (EKOK) hesaplar, ilgili problemleri çözer.' },
          { code: 'M.8.1.1.3', text: 'Verilen iki doğal sayının aralarında asal olup olmadığını belirler.' },
        ],
      },
      {
        title: 'Üslü İfadeler ve Bilimsel Gösterim',
        description: 'Negatif üs, temel üs kuralları, 10’un kuvvetleri ve bilimsel gösterim.',
        subtopics: ['Tam sayı kuvvetler', 'Üslü ifadelerde çarpma ve bölme', 'Bilimsel gösterim'],
        outcomes: [
          { code: 'M.8.1.2.1', text: 'Tam sayıların, tam sayı kuvvetlerini hesaplar.' },
          { code: 'M.8.1.2.2', text: 'Üslü ifadelerle ilgili temel kuralları anlar, birbirine denk ifadeler oluşturur.' },
          { code: 'M.8.1.2.5', text: 'Çok büyük ve çok küçük sayıları bilimsel gösterimle ifade eder.' },
        ],
      },
    ],
  },
  {
    kind: 'Ünite',
    title: 'Kareköklü İfadeler ve Veri Analizi',
    topics: [
      {
        title: 'Kareköklü İfadeler ve Gerçek Sayılar',
        description: 'Tam kare sayılar, a√b gösterimi, dört işlem ve irrasyonel/gerçek sayılar.',
        subtopics: ['Tam kare ve tahmin', 'a√b dönüşümü', 'Dört işlem', 'Rasyonel ve irrasyonel sayılar'],
        outcomes: [
          { code: 'M.8.1.3.1', text: 'Tam kare pozitif tam sayılarla bu sayıların karekökleri arasındaki ilişkiyi belirler.' },
          { code: 'M.8.1.3.3', text: 'Kareköklü bir ifadeyi a√b şeklinde yazar ve a√b şeklindeki ifadede katsayıyı kök içine alır.' },
          { code: 'M.8.1.3.4', text: 'Kareköklü ifadelerde çarpma, bölme, toplama ve çıkarma işlemlerini yapar.' },
          { code: 'M.8.1.3.8', text: 'Gerçek sayıları tanır, rasyonel ve irrasyonel sayılarla ilişkilendirir.' },
        ],
      },
      {
        title: 'Veri Analizi',
        description: 'Çizgi, sütun ve daire grafiklerini yorumlama ve birbirine dönüştürme.',
        subtopics: ['Daire grafiği', 'Grafik dönüşümleri'],
        outcomes: [
          { code: 'M.8.4.1.2', text: 'Verileri sütun, daire veya çizgi grafiği ile gösterir ve bu gösterimler arasında uygun dönüşümler yapar.' },
        ],
      },
    ],
  },
  {
    kind: 'Ünite',
    title: 'Basit Olayların Olma Olasılığı ve Cebirsel İfadeler',
    topics: [
      {
        title: 'Olasılık ve Özdeşlikler',
        description: 'Eş olası durumlar, basit olay olasılığı, özdeşlikler ve çarpanlara ayırma.',
        subtopics: ['Olasılık hesabı', 'İki kare farkı ve tam kare', 'Çarpanlara ayırma'],
        outcomes: [
          { code: 'M.8.5.1.1', text: 'Bir olaya ait olası durumları belirler ve olasılığını hesaplar.' },
          { code: 'M.8.2.1.3', text: 'Özdeşlikleri modellerle açıklar ve cebirsel ifadeleri çarpanlara ayırır.' },
        ],
      },
    ],
  },
  {
    kind: 'Ünite',
    title: 'Doğrusal Denklemler ve Eşitsizlikler',
    topics: [
      {
        title: 'Koordinat Sistemi, Eğim ve Eşitsizlik',
        description: 'Birinci dereceden denklemler, doğrusal grafikler, eğim ve eşitsizlik çözümü.',
        subtopics: ['Koordinat sistemi', 'Doğrusal ilişki ve eğim', 'Eşitsizlikler'],
        outcomes: [
          { code: 'M.8.2.2.1', text: 'Birinci dereceden bir bilinmeyenli denklemleri çözer.' },
          { code: 'M.8.2.2.4', text: 'Doğrusal denklemlerin grafiğini çizer ve eğimi açıklar.' },
          { code: 'M.8.2.3.1', text: 'Birinci dereceden bir bilinmeyenli eşitsizlikleri sayı doğrusunda gösterir ve çözer.' },
        ],
      },
    ],
  },
  {
    kind: 'Ünite',
    title: 'Üçgenler, Eşlik-Benzerlik ve Dönüşüm Geometrisi',
    topics: [
      {
        title: 'Üçgen Eşitsizliği, Pisagor ve Geometrik Cisimler',
        description: 'Kenarortay/açıortay/yükseklik, Pisagor bağıntısı, benzerlik, öteleme/yansıma ve silindir/koni/piramit.',
        subtopics: ['Pisagor bağıntısı', 'Eşlik ve benzerlik', 'Öteleme ve yansıma', 'Dik dairesel silindir, piramit ve koni'],
        outcomes: [
          { code: 'M.8.3.1.5', text: 'Pisagor bağıntısını oluşturur, ilgili problemleri çözer.' },
          { code: 'M.8.3.3.1', text: 'Eşlik ve benzerliği ilişkilendirir, benzerlik oranını belirler.' },
          { code: 'M.8.3.4.1', text: 'Dik dairesel silindirin yüzey alanını ve hacim bağıntısını oluşturur.' },
        ],
      },
    ],
  },
];

const FEN_8_SEEDS: UnitSeed[] = [
  {
    kind: 'Ünite',
    title: 'Mevsimler ve İklim',
    topics: [
      {
        title: 'Mevsimlerin Oluşumu ve İklim',
        description: 'Dünya’nın eksen eğikliği, gece-gündüz süreleri, hava olayları ve iklim.',
        subtopics: ['Eksen eğikliği ve mevsimler', 'Hava olayları ve iklim farkı'],
        outcomes: [
          { code: 'F.8.1.1.1', text: 'Mevsimlerin oluşumuna yönelik tahminlerde bulunur.' },
          { code: 'F.8.1.2.1', text: 'İklim ve hava olayları arasındaki farkı açıklar.' },
        ],
      },
    ],
  },
  {
    kind: 'Ünite',
    title: 'DNA ve Genetik Kod',
    topics: [
      {
        title: 'DNA, Kalıtım, Mutasyon ve Biyoteknoloji',
        description: 'DNA eşlenmesi, Mendel kalıtımı, çaprazlamalar, mutasyon/modifikasyon/adaptasyon.',
        subtopics: ['DNA ve gen', 'Kalıtım ve çaprazlama', 'Mutasyon ve adaptasyon', 'Biyoteknoloji'],
        outcomes: [
          { code: 'F.8.2.1.1', text: 'Nükleotid, gen, DNA ve kromozom kavramlarını açıklar.' },
          { code: 'F.8.2.2.2', text: 'Tek karakter çaprazlamaları ile ilgili problemler çözerek sonuçlar hakkında tartışır.' },
          { code: 'F.8.2.3.1', text: 'Mutasyon ve modifikasyon arasındaki farkı açıklar.' },
        ],
      },
    ],
  },
  {
    kind: 'Ünite',
    title: 'Basınç',
    topics: [
      {
        title: 'Katı, Sıvı ve Gaz Basıncı',
        description: 'Basıncı etkileyen değişkenler ve Pascal prensibi.',
        subtopics: ['Katı basıncı', 'Sıvı basıncı ve Pascal prensibi', 'Açık hava basıncı'],
        outcomes: [
          { code: 'F.8.3.1.1', text: 'Katı basıncını etkileyen değişkenleri deneyerek keşfeder.' },
          { code: 'F.8.3.1.2', text: 'Sıvı basıncını etkileyen değişkenleri tahmin eder ve test eder.' },
        ],
      },
    ],
  },
  {
    kind: 'Ünite',
    title: 'Madde ve Endüstri',
    topics: [
      {
        title: 'Periyodik Sistem, Kimyasal Tepkimeler, Asit-Baz ve Isı',
        description: 'Metal/ametal/yarı metal, fiziksel/kimyasal değişim, pH ölçeği ve özısı.',
        subtopics: ['Periyodik sistem', 'Asitler ve bazlar', 'Özısı ve hâl değişim grafikleri'],
        outcomes: [
          { code: 'F.8.4.1.1', text: 'Periyodik sistemde grup ve periyotların nasıl oluşturulduğunu açıklar.' },
          { code: 'F.8.4.4.1', text: 'Asit ve bazların genel özelliklerini ifade eder.' },
          { code: 'F.8.4.5.1', text: 'Isınmanın maddenin cinsine, kütlesine ve sıcaklık değişimine bağlı olduğunu deneyle keşfeder.' },
        ],
      },
    ],
  },
  {
    kind: 'Ünite',
    title: 'Basit Makineler, Enerji Dönüşümleri ve Elektrik',
    topics: [
      {
        title: 'Basit Makineler, Fotosentez ve Elektrik Yükleri',
        description: 'Kaldıraç, makara, eğik düzlem, fotosentez/solunum, elektriklenme ve güç santralleri.',
        subtopics: ['Makaralar ve kaldıraçlar', 'Besin zinciri ve fotosentez', 'Elektriklenme ve topraklama'],
        outcomes: [
          { code: 'F.8.5.1.1', text: 'Basit makinelerin sağladığı avantajları örnekler üzerinden açıklar.' },
          { code: 'F.8.6.2.1', text: 'Fotosentez hızını etkileyen faktörler ile ilgili çıkarımlarda bulunur.' },
          { code: 'F.8.7.1.1', text: 'Elektriklenmeyi, bazı doğa olayları ve teknolojideki uygulama örnekleri ile açıklar.' },
        ],
      },
    ],
  },
];

const TUR_8_SEEDS: UnitSeed[] = [
  {
    kind: 'Tema',
    title: 'Fiilimsiler, Cümlenin Ögeleri ve Fiilde Çatı',
    topics: [
      {
        title: 'Fiilimsiler (İsim-fiil, Sıfat-fiil, Zarf-fiil)',
        description: 'Fiilimsi türlerinin ayırt edilmesi ve cümledeki görevleri.',
        subtopics: ['İsim-fiil', 'Sıfat-fiil', 'Zarf-fiil'],
        outcomes: [
          { code: 'T.8.3.9', text: 'Fiilimsilerin cümledeki işlevlerini kavrar.' },
        ],
      },
      {
        title: 'Cümlenin Ögeleri ve Fiilde Çatı',
        description: 'Temel/yardımcı ögeler, etken-edilgen ve geçişli-geçişsiz çatılar.',
        subtopics: ['Özne, yüklem, nesne, tümleç', 'Öznesine ve nesnesine göre çatı'],
        outcomes: [
          { code: 'T.8.4.18', text: 'Cümlenin ögelerini ayırt eder.' },
          { code: 'T.8.4.19', text: 'Fiillerin çatı özelliklerinin anlama olan katkısını kavrar.' },
        ],
      },
    ],
  },
  {
    kind: 'Tema',
    title: 'Sözel Mantık, Paragraf ve Cümle Türleri',
    topics: [
      {
        title: 'Sözel Mantık, Grafik Yorumlama ve Yazım Kuralları',
        description: 'Yeni nesil muhakeme soruları, cümle türleri ve anlatım bozuklukları.',
        subtopics: ['Sözel mantık', 'Cümle türleri', 'Yazım ve noktalama'],
        outcomes: [
          { code: 'T.8.3.18', text: 'Metindeki söz sanatlarını tespit eder ve görsellerle ilgili soruları cevaplar.' },
          { code: 'T.8.4.20', text: 'Anlatım bozukluklarını belirler ve düzeltir.' },
        ],
      },
    ],
  },
];

// MEB 8. Sınıf T.C. İnkılap Tarihi ve Atatürkçülük (Sosyal Bilgiler dersi kapsamında)
const SOSYAL_8_SEEDS: UnitSeed[] = [
  {
    kind: 'Ünite',
    title: 'Bir Kahraman Doğuyor',
    topics: [
      {
        title: 'Mustafa Kemal’in Çocukluğu, Öğrenim ve Askerlik Hayatı',
        description: '20. yüzyıl başında Avrupa ve Osmanlı Devleti ile Mustafa Kemal’in fikir hayatını etkileyen olaylar.',
        subtopics: ['Uyanan Avrupa ve sarsılan Osmanlı', 'Öğrenim hayatı', 'Fikir hayatını etkileyen kişi ve olaylar', 'Askerlik hayatı'],
        outcomes: [
          { code: 'İTA.8.1.1', text: 'Avrupa’daki gelişmelerin yansımaları bağlamında Osmanlı Devleti’nin yirminci yüzyılın başlarındaki siyasi ve sosyal durumunu kavrar.' },
          { code: 'İTA.8.1.2', text: 'Mustafa Kemal’in çocukluk ve öğrenim hayatından hareketle onun kişilik özelliklerinin oluşumu hakkında çıkarımlarda bulunur.' },
          { code: 'İTA.8.1.3', text: 'Gençlik döneminde Mustafa Kemal’in fikir hayatını etkileyen önemli kişileri ve olayları kavrar.' },
          { code: 'İTA.8.1.4', text: 'Mustafa Kemal’in askerlik hayatı ile ilgili olayları ve olguları onun kişilik özellikleri ile ilişkilendirir.' },
        ],
      },
    ],
  },
  {
    kind: 'Ünite',
    title: 'Millî Uyanış: Bağımsızlık Yolunda Atılan Adımlar',
    topics: [
      {
        title: 'I. Dünya Savaşı, Cemiyetler ve TBMM’nin Açılması',
        description: 'Mondros, Kuvâ-yı Millîye, genelgeler, kongreler, Misak-ı Millî ve Sevr Antlaşması.',
        subtopics: ['I. Dünya Savaşı ve cepheler', 'Mondros ve cemiyetler', 'Amasya, Erzurum ve Sivas', 'TBMM’nin açılması ve Sevr'],
        outcomes: [
          { code: 'İTA.8.2.1', text: 'Birinci Dünya Savaşı’nın sebep ve sonuçlarını kavrar.' },
          { code: 'İTA.8.2.3', text: 'Mondros Ateşkes Antlaşması’nın imzalanması ve uygulanması karşısında Osmanlı yönetiminin, Mustafa Kemal’in ve halkın tutumunu analiz eder.' },
          { code: 'İTA.8.2.5', text: 'Millî Mücadele’nin hazırlık döneminde Mustafa Kemal’in yaptığı çalışmaları analiz eder.' },
          { code: 'İTA.8.2.6', text: 'Misak-ı Millî’nin kabulünü ve Büyük Millet Meclisinin açılışını vatanın bütünlüğü esası ile ilişkilendirir.' },
        ],
      },
    ],
  },
  {
    kind: 'Ünite',
    title: 'Millî Bir Destan: Ya İstiklal Ya Ölüm!',
    topics: [
      {
        title: 'Cepheler, Sakarya, Büyük Taarruz ve Lozan',
        description: 'Doğu, Güney ve Batı cepheleri, Mudanya Ateşkes ve Lozan Barış Antlaşması.',
        subtopics: ['Doğu ve Güney cepheleri', 'İnönü, Kütahya-Eskişehir, Sakarya', 'Büyük Taarruz ve Lozan'],
        outcomes: [
          { code: 'İTA.8.3.1', text: 'Millî Mücadele Dönemi’nde Doğu Cephesi ve Güney Cephesi’nde meydana gelen gelişmeleri kavrar.' },
          { code: 'İTA.8.3.3', text: 'Millî Mücadele’nin zor bir döneminde Maarif Kongresi yapan Atatürk’ün, millî ve çağdaş eğitime verdiği önemi kavrar.' },
          { code: 'İTA.8.3.5', text: 'Sakarya Meydan Savaşı’nın kazanılmasında ve Büyük Taarruz’un başarılı olmasında Mustafa Kemal’in rolüne ilişkin çıkarımlarda bulunur.' },
          { code: 'İTA.8.3.6', text: 'Lozan Antlaşması’nın sağladığı kazanımları analiz eder.' },
        ],
      },
    ],
  },
  {
    kind: 'Ünite',
    title: 'Atatürkçülük ve Çağdaşlaşan Türkiye',
    topics: [
      {
        title: 'Atatürk İlkeleri ve İnkılapları',
        description: 'Altı temel ilke ile siyasi, hukuki, eğitim-kültür, toplumsal ve ekonomik alandaki inkılaplar.',
        subtopics: ['Atatürk ilkeleri', 'Siyasi ve hukuki inkılaplar', 'Eğitim, kültür ve ekonomi inkılapları'],
        outcomes: [
          { code: 'İTA.8.4.1', text: 'Çağdaşlaşan Türkiye’nin temeli olan Atatürk ilkelerini açıklar.' },
          { code: 'İTA.8.4.2', text: 'Siyasi alanda meydana gelen gelişmeleri kavrar.' },
          { code: 'İTA.8.4.4', text: 'Eğitim ve kültür alanında yapılan inkılapları ve gelişmeleri kavrar.' },
          { code: 'İTA.8.4.6', text: 'Ekonomi alanında meydana gelen gelişmeleri kavrar.' },
        ],
      },
    ],
  },
  {
    kind: 'Ünite',
    title: 'Demokratikleşme Çabaları ve Atatürk Dönemi Dış Politika',
    topics: [
      {
        title: 'Çok Partili Hayat ve Dış Politika İlkeleri',
        description: 'Terakkiperver ve Serbest Cumhuriyet Fırkaları, dış politika esasları, Hatay’ın anavatana katılması.',
        subtopics: ['Çok partili hayata geçiş', 'Atatürk dönemi dış politika', 'Hatay’ın katılması'],
        outcomes: [
          { code: 'İTA.8.5.1', text: 'Atatürk Dönemi’ndeki demokratikleşme yolunda atılan adımları açıklar.' },
          { code: 'İTA.8.6.1', text: 'Atatürk Dönemi Türk dış politikasının temel ilkelerini ve amaçlarını açıklar.' },
          { code: 'İTA.8.6.3', text: 'Hatay’ın Türkiye’ye katılma sürecini değerlendirir.' },
        ],
      },
    ],
  },
];

const ING_8_SEEDS: UnitSeed[] = [
  {
    kind: 'Ünite',
    title: 'Friendship & Teen Life',
    topics: [
      {
        title: 'Invitations, Preferences and Daily Life',
        description: 'Davet etme, kabul/ret ifadeleri ve gençlerin günlük yaşam tercihleri.',
        subtopics: ['Accepting and refusing', 'Prefer / like', 'Frequency adverbs'],
        outcomes: [
          { code: 'E8.1.S1', text: 'Students will be able to accept and refuse invitations politely.' },
          { code: 'E8.2.S1', text: 'Students will be able to express what they prefer, like and dislike.' },
        ],
      },
    ],
  },
  {
    kind: 'Ünite',
    title: 'In the Kitchen, On the Phone & The Internet',
    topics: [
      {
        title: 'Recipes, Phone Conversations and Internet Habits',
        description: 'Süreç anlatımı (first, then, next, finally), telefon konuşmaları ve güvenli internet.',
        subtopics: ['Sequencing words', 'Phone expressions', 'Internet safety'],
        outcomes: [
          { code: 'E8.3.R1', text: 'Students will be able to understand the overall meaning of short texts about a process.' },
          { code: 'E8.5.S1', text: 'Students will be able to talk about their Internet habits.' },
        ],
      },
    ],
  },
];

const DIN_8_SEEDS: UnitSeed[] = [
  {
    kind: 'Ünite',
    title: 'Kader İnancı',
    topics: [
      {
        title: 'Kader, Kaza, İrade ve Tevekkül',
        description: 'Evrensel yasalar (fiziksel, biyolojik, toplumsal), cüzi/külli irade ve Ayetel Kürsi.',
        subtopics: ['Evrensel yasalar', 'İnsan iradesi ve sorumluluk', 'Ayetel Kürsi'],
        outcomes: [
          { code: 'DKAB.8.1.1', text: 'Kader ve kaza inancını ayet ve hadislerle açıklar.' },
          { code: 'DKAB.8.1.3', text: 'İnsanın ilmi, iradesi, sorumluluğu ile kader arasında ilişki kurar.' },
          { code: 'DKAB.8.1.5', text: 'Ayetel Kürsi’yi okur ve anlamını söyler.' },
        ],
      },
    ],
  },
  {
    kind: 'Ünite',
    title: 'Zekât ve Sadaka',
    topics: [
      {
        title: 'Paylaşma ve Yardımlaşma İbadeti',
        description: 'Zekât, fitre, sadaka-i cariye, Maun suresi ve toplumsal dayanışma.',
        subtopics: ['Zekât kimlere verilir?', 'Sadaka-i cariye', 'Maun suresi'],
        outcomes: [
          { code: 'DKAB.8.2.1', text: 'İslam’ın paylaşma ve yardımlaşmaya verdiği önemi ayet ve hadisler ışığında yorumlar.' },
          { code: 'DKAB.8.2.2', text: 'Zekât ve sadaka ibadetini ayet ve hadislerle açıklar.' },
        ],
      },
    ],
  },
  {
    kind: 'Ünite',
    title: 'Din ve Hayat / Hz. Muhammed’in Örnekliği',
    topics: [
      {
        title: 'Dinin Temel Gayesi ve Peygamberimizin Ahlakı',
        description: 'Zarurat-ı hamse (can, nesil, akıl, mal, dinin korunması) ve doğruluk/merhamet.',
        subtopics: ['Beş temel ilke', 'Hz. Muhammed’in doğruluğu ve güvenilirliği'],
        outcomes: [
          { code: 'DKAB.8.3.2', text: 'İslam dininin can, nesil, akıl, mal ve din emniyetiyle ilgili ortaya koyduğu ilke ve hedefleri analiz eder.' },
          { code: 'DKAB.8.4.1', text: 'Hz. Muhammed’in doğruluk ve güvenilirliğini örneklerle açıklar.' },
        ],
      },
    ],
  },
];

export const MAT_8_UNITS = buildUnitsFromSeed('matematik', 'MAT', MAT_8_SEEDS, 8);
export const FEN_8_UNITS = buildUnitsFromSeed('fen-bilimleri', 'FEN', FEN_8_SEEDS, 8);
export const TUR_8_UNITS = buildUnitsFromSeed('turkce', 'TUR', TUR_8_SEEDS, 8);
export const SOSYAL_8_UNITS = buildUnitsFromSeed('sosyal-bilgiler', 'İTA', SOSYAL_8_SEEDS, 8);
export const ING_8_UNITS = buildUnitsFromSeed('ingilizce', 'ING', ING_8_SEEDS, 8);
export const DIN_8_UNITS = buildUnitsFromSeed('din-kulturu', 'DKAB', DIN_8_SEEDS, 8);
