import { buildUnitsFromSeed, UnitSeed } from './builder';

// MEB 7. Sınıf Sosyal Bilgiler Öğretim Programı
const SOSYAL_7_SEEDS: UnitSeed[] = [
  {
    kind: 'Ünite',
    title: 'Birey ve Toplum',
    topics: [
      {
        title: 'İletişim ve İnsan İlişkileri',
        description: 'Olumlu ve olumsuz iletişim tutumları, empati ve etkili dinleme becerileri.',
        subtopics: ['Empati ve sen/ben dili', 'İletişimi etkileyen tutumlar', 'Kitle iletişim araçları ve özgürlükler'],
        outcomes: [
          { code: 'SB.7.1.1', text: 'İletişimi etkileyen tutum ve davranışları analiz ederek kendi tutum ve davranışlarını sorgular.' },
          { code: 'SB.7.1.2', text: 'Bireysel ve toplumsal ilişkilerde olumlu iletişim yollarını kullanır.' },
          { code: 'SB.7.1.3', text: 'Medyanın sosyal değişim ve etkileşimdeki rolünü tartışır.' },
          { code: 'SB.7.1.4', text: 'İletişim araçlarından yararlanırken haklarını kullanır ve sorumluluklarını yerine getirir.' },
        ],
      },
    ],
  },
  {
    kind: 'Ünite',
    title: 'Kültür ve Miras',
    topics: [
      {
        title: 'Osmanlı Devletinin Kuruluşu ve Yükselişi',
        description: 'Osmanlı Beyliğinin siyasi güç haline gelmesi, fetih politikası ve toplumsal yapısı.',
        subtopics: ['Kuruluş dönemi ve iskân politikası', 'İstanbul’un Fethi', 'Osmanlı kültür ve sanatı'],
        outcomes: [
          { code: 'SB.7.2.1', text: 'Osmanlı Devletinin siyasi güç olarak ortaya çıkış sürecini ve bu süreci etkileyen faktörleri açıklar.' },
          { code: 'SB.7.2.2', text: 'Osmanlı Devletinin fetih siyasetini örnekler üzerinden analiz eder.' },
          { code: 'SB.7.2.3', text: 'Avrupa’daki gelişmelerle bağlantılı olarak Osmanlı Devletini değişime zorlayan süreçleri kavrar.' },
          { code: 'SB.7.2.4', text: 'Osmanlı Devletinde ıslahat hareketleri sonucu ortaya çıkan kurumlardan hareketle toplumsal ve ekonomik değişim hakkında çıkarımlarda bulunur.' },
          { code: 'SB.7.2.5', text: 'Osmanlı kültür, sanat ve estetik anlayışına örnekler verir.' },
        ],
      },
    ],
  },
  {
    kind: 'Ünite',
    title: 'İnsanlar, Yerler ve Çevreler',
    topics: [
      {
        title: 'Ülkemizde ve Dünyada Nüfus',
        description: 'Nüfusun dağılışını etkileyen doğal ve beşerî faktörler ile göç olgusu.',
        subtopics: ['Nüfus yoğunluğu ve dağılışı', 'Nüfus piramitleri ve grafikler', 'Göçün nedenleri ve sonuçları', 'Yerleşme ve seyahat özgürlüğü'],
        outcomes: [
          { code: 'SB.7.3.1', text: 'Örnek incelemeler yoluyla geçmişten günümüze, yerleşmeyi etkileyen faktörler hakkında çıkarımlarda bulunur.' },
          { code: 'SB.7.3.2', text: 'Türkiye’de nüfusun dağılışını etkileyen faktörlerden hareketle Türkiye’nin demografik özelliklerini yorumlar.' },
          { code: 'SB.7.3.3', text: 'Örnek incelemeler yoluyla göçün neden ve sonuçlarını tartışır.' },
          { code: 'SB.7.3.4', text: 'Temel haklardan yerleşme ve seyahat özgürlüğünün kısıtlanması halinde ortaya çıkacak olumsuz durumlara örnekler gösterir.' },
        ],
      },
    ],
  },
  {
    kind: 'Ünite',
    title: 'Bilim, Teknoloji ve Toplum',
    topics: [
      {
        title: 'Bilginin Serüveni ve Bilimsel Gelişmeler',
        description: 'Yazının icadı, Türk-İslam bilginleri ve özgür düşüncenin bilime katkısı.',
        subtopics: ['Kil tabletten genel ağa yazı', 'Türk-İslam bilim insanları', '15–20. yüzyıl Avrupa bilimsel gelişmeleri', 'Düşünce özgürlüğü'],
        outcomes: [
          { code: 'SB.7.4.1', text: 'Bilginin korunması, yaygınlaştırılması ve aktarılmasında değişim ve sürekliliği inceler.' },
          { code: 'SB.7.4.2', text: 'Türk-İslam medeniyetinde yetişen bilginlerin bilimsel gelişme sürecine katkılarını tartışır.' },
          { code: 'SB.7.4.3', text: 'XV-XX. yüzyıllar arasında Avrupa’da yaşanan gelişmelerin günümüz bilimsel birikiminin oluşmasına etkisini analiz eder.' },
          { code: 'SB.7.4.4', text: 'Özgür düşüncenin bilimsel gelişmelere katkısını değerlendirir.' },
        ],
      },
    ],
  },
  {
    kind: 'Ünite',
    title: 'Üretim, Dağıtım ve Tüketim',
    topics: [
      {
        title: 'Üretimde Toprak, Vakıflar ve Meslek Seçimi',
        description: 'Toprağın tarihsel önemi, vakıf kültürü, meslek eğitimi ve dijital ekonomi.',
        subtopics: ['Tımar sistemi ve toprak', 'Vakıf kültürü', 'Dijitalleşme ve e-ticaret', 'Geleceğin meslekleri'],
        outcomes: [
          { code: 'SB.7.5.1', text: 'Üretimde ve yönetimde toprağın önemini geçmişten ve günümüzden örneklerle açıklar.' },
          { code: 'SB.7.5.2', text: 'Üretim teknolojisindeki gelişmelerin sosyal ve ekonomik hayata etkilerini değerlendirir.' },
          { code: 'SB.7.5.3', text: 'Kurumların ve sivil toplum kuruluşlarının çalışmalarına ve sosyal yaşamdaki rollerine örnekler verir.' },
          { code: 'SB.7.5.4', text: 'Tarih boyunca Türklerde meslek edindirme ve meslek etiği kazandırmada rol oynayan kurumları tanır.' },
          { code: 'SB.7.5.5', text: 'Dünyadaki gelişmelere bağlı olarak ortaya çıkan yeni meslekleri dikkate alarak mesleki tercihlerine yönelik planlama yapar.' },
          { code: 'SB.7.5.6', text: 'Dijital teknolojilerin üretim, dağıtım ve tüketim ağında meydana getirdiği değişimleri analiz eder.' },
        ],
      },
    ],
  },
  {
    kind: 'Ünite',
    title: 'Etkin Vatandaşlık',
    topics: [
      {
        title: 'Demokrasi Serüveni ve Türkiye Cumhuriyeti',
        description: 'Demokrasinin tarihsel gelişimi, temel nitelikler ve aktif vatandaşlık.',
        subtopics: ['Demokrasinin gelişimi', 'Atatürk’ün demokrasiye katkıları', 'Devletin temel nitelikleri', 'Demokrasi kültürünün uygulanması'],
        outcomes: [
          { code: 'SB.7.6.1', text: 'Demokrasinin ortaya çıkışını, gelişim evrelerini ve günümüzde ifade ettiği anlamları açıklar.' },
          { code: 'SB.7.6.2', text: 'Atatürk’ün Türk demokrasisinin gelişimine katkılarını açıklar.' },
          { code: 'SB.7.6.3', text: 'Türkiye Cumhuriyeti Devletinin temel niteliklerini toplumsal hayattaki uygulamalarla ilişkilendirir.' },
          { code: 'SB.7.6.4', text: 'Demokrasinin uygulanma süreçlerinde karşılaşılan sorunları analiz eder.' },
        ],
      },
    ],
  },
  {
    kind: 'Ünite',
    title: 'Küresel Bağlantılar',
    topics: [
      {
        title: 'Uluslararası Kuruluşlar ve Küresel Sorunlar',
        description: 'Türkiye’nin üye olduğu kuruluşlar, ekonomik ilişkiler ve küresel sorunlara çözümler.',
        subtopics: ['Uluslararası kuruluşlar', 'Ekonomik ilişkiler ve ticaret', 'Kalıp yargılar', 'Küresel sorunlar ve çözümler'],
        outcomes: [
          { code: 'SB.7.7.1', text: 'Türkiye’nin üyesi olduğu uluslararası kuruluşlara örnekler verir.' },
          { code: 'SB.7.7.2', text: 'Türkiye’nin ilişki içerisinde olduğu ekonomik bölge ve kuruluşları tanır.' },
          { code: 'SB.7.7.3', text: 'Çeşitli kültürlere yönelik kalıp yargıları sorgular.' },
          { code: 'SB.7.7.4', text: 'Arkadaşlarıyla birlikte küresel sorunların çözümüne yönelik fikir önerileri geliştirir.' },
        ],
      },
    ],
  },
];

export const SOSYAL_7_UNITS = buildUnitsFromSeed('sosyal-bilgiler', 'SB', SOSYAL_7_SEEDS, 7);
