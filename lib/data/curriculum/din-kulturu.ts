import { buildUnitsFromSeed, UnitSeed } from './builder';

const DIN_SEEDS: UnitSeed[] = [
  {
    kind: 'Ünite',
    title: 'Melek ve Ahiret İnancı',
    topics: [
      {
        title: 'Görülen ve Görülemeyen Varlıklar',
        description: 'Duyularla algılanabilen ve algılanamayan varlık âlemi.',
        outcomes: [
          'Varlıkları görülen ve görülemeyen olarak ayırt ederek örnekler verir.',
          'Görülemeyen varlıklarla ilgili bilgi kaynağı olarak vahyin önemini açıklar.',
        ],
      },
      {
        title: 'Melekler ve Özellikleri',
        description: 'Meleklerin yaratılışı, özellikleri ve dört büyük meleğin görevleri.',
        outcomes: [
          'Meleklerin temel özelliklerini ve görevlerine göre çeşitlerini açıklar.',
          'Meleklere imanın insan davranışlarına etkisini değerlendirir.',
        ],
      },
      {
        title: 'Dünya ve Ahiret Hayatı',
        description: 'Dünya yaşamının geçiciliği ile ahiret hayatı arasındaki denge.',
        outcomes: [
          'Dünya ve ahiret hayatı arasındaki ilişkiyi ayet ve hadisler ışığında açıklar.',
          'Sorumluluk bilincinin dünya ve ahiret dengesiyle bağını kurar.',
        ],
      },
      {
        title: 'Ahiret Hayatının Aşamaları',
        description: 'Berzah, kıyamet, ba’s, haşir, mizan, cennet ve cehennem kavramları.',
        outcomes: [
          'Ahiret hayatının aşamalarını sırasıyla ve doğru anlamlarıyla açıklar.',
          'Hesap bilincinin günlük yaşama yansımalarını ifade eder.',
        ],
      },
      {
        title: 'Ahiret İnancının İnsan Davranışlarına Etkisi',
        description: 'Ahiret inancının ahlak, adalet ve sorumluluk bilincine katkısı.',
        outcomes: [
          'Ahiret inancının bireysel ve toplumsal davranışlara olumlu etkilerini yorumlar.',
          'Zorluklar karşısında sabır ve umut duygusunu ahiret inancıyla ilişkilendirir.',
        ],
      },
      {
        title: 'Bir Peygamber Tanıyorum: Hz. İsa (a.s.)',
        description: 'Hz. İsa’nın hayatı, tebliğ mücadelesi ve ahlaki mesajı.',
        outcomes: [
          'Hz. İsa’nın (a.s.) hayatını ve peygamberlik görevini ana hatlarıyla tanır.',
          'Hz. İsa’nın (a.s.) tevhit ve merhamet mesajından çıkarımlar yapar.',
        ],
      },
      {
        title: 'Bir Sure Tanıyorum: Nâs Suresi ve Anlamı',
        description: 'Nâs suresinin okunuşu, anlamı ve verdiği temel mesajlar.',
        outcomes: [
          'Nâs suresini okur ve temel anlamını ifade eder.',
          'Sureden kötülüklerden Allah’a sığınma bilincini kavrar.',
        ],
      },
    ],
  },
  {
    kind: 'Ünite',
    title: 'Hac ve Kurban',
    topics: [
      {
        title: "İslam'da Hac İbadeti ve Önemi",
        description: 'Hac ibadetinin farziyeti, şartları ve evrensel kardeşlik yönü.',
        outcomes: [
          'Hac ibadetinin İslam’daki yerini ve kimlere farz olduğunu açıklar.',
          'Haccın birlik, beraberlik ve eşitlik bilincine katkısını yorumlar.',
        ],
      },
      {
        title: 'Haccın Yapılışı',
        description: 'İhram, tavaf, sa’y, vakfe ve şeytan taşlama gibi hac menasiki.',
        outcomes: [
          'Hac ibadetinin temel rükünlerini ve yapılış aşamalarını sıralar.',
          'Kâbe, Arafat, Müzdelife ve Mina mekânlarının önemini ifade eder.',
        ],
      },
      {
        title: 'Umre ve Önemi',
        description: 'Umre ibadetinin tanımı, yapılışı ve hac ile farkları.',
        outcomes: [
          'Umre ibadetini tanımlar ve hac ibadetiyle benzerlik-farklılıklarını belirtir.',
          'Umrenin manevi eğitim açısından değerini açıklar.',
        ],
      },
      {
        title: 'Kurban İbadeti ve Önemi',
        description: 'Kurban ibadetinin amacı, çeşitleri ve toplumsal dayanışma boyutu.',
        outcomes: [
          'Kurban ibadetinin İslam’daki anlamını ve hükmünü açıklar.',
          'Kurbanın paylaşma ve yardımlaşma kültürüne katkısını değerlendirir.',
        ],
      },
      {
        title: 'Bir Peygamber Tanıyorum: Hz. İsmail (a.s.)',
        description: 'Hz. İsmail’in teslimiyeti, sabrı ve hac-kurban geleneğindeki yeri.',
        outcomes: [
          'Hz. İsmail’in (a.s.) hayatını ve örnek kişilik özelliklerini tanır.',
          'Hac ve kurban ibadetleriyle Hz. İsmail kıssası arasındaki bağı kurar.',
        ],
      },
      {
        title: "Bir Ayet Tanıyorum: En'âm Suresi 162. Ayet ve Anlamı",
        description: 'En’âm suresi 162. ayetin anlamı ve ihlas bilinci.',
        outcomes: [
          'En’âm suresi 162. ayetin anlamını ve verdiği mesajı açıklar.',
          'İbadet ve davranışlarda Allah’a bağlılık ve samimiyetin önemini yorumlar.',
        ],
      },
    ],
  },
  {
    kind: 'Ünite',
    title: 'Ahlaki Tutum ve Davranışlar',
    topics: [
      {
        title: "İslam'da Güzel Ahlak",
        description: 'İslam’ın ahlak anlayışı ve iman-ahlak ilişkisi.',
        outcomes: [
          'Güzel ahlakın İslam’daki yerini ve imanla ilişkisini açıklar.',
          'Güzel ahlaklı olmanın birey ve toplum hayatına etkilerini değerlendirir.',
        ],
      },
      {
        title: "İslam'ın Övdüğü Ahlaki Tutum ve Davranışlar",
        description: 'Adalet, dürüstlük, saygı, sabır, sorumluluk, vatanseverlik ve yardımseverlik.',
        outcomes: [
          'Adalet, dürüstlük, sabır ve yardımseverlik gibi temel erdemleri örneklerle açıklar.',
          'Günlük yaşam durumlarını ahlaki değerler çerçevesinde yorumlar.',
        ],
      },
      {
        title: 'Bir Peygamber Tanıyorum: Hz. Salih (a.s.)',
        description: 'Hz. Salih’in Semud kavmine tebliği ve doğruluk mücadelesi.',
        outcomes: [
          'Hz. Salih’in (a.s.) peygamberlik mücadelesini ana hatlarıyla özetler.',
          'Kıssadan çıkarılabilecek ahlaki ilkeleri ifade eder.',
        ],
      },
      {
        title: 'Bir Sure Tanıyorum: Felak Suresi ve Anlamı',
        description: 'Felak suresinin okunuşu, anlamı ve verdiği temel mesajlar.',
        outcomes: [
          'Felak suresini okur ve temel anlamını açıklar.',
          'Surenin korunma ve Allah’a güvenme mesajını yorumlar.',
        ],
      },
    ],
  },
  {
    kind: 'Ünite',
    title: "Allah'ın Kulu ve Elçisi: Hz. Muhammed",
    topics: [
      {
        title: "Allah'ın Kulu Olarak Hz. Muhammed",
        description: 'Hz. Muhammed’in insani yönü, tevazusu ve kulluk bilinci.',
        outcomes: [
          'Hz. Muhammed’in (s.a.v.) bir insan ve kul olarak özelliklerini ayetlerle açıklar.',
          'Kulluk bilinci ve mütevazı yaşam örneğini günlük hayatla ilişkilendirir.',
        ],
      },
      {
        title: "Allah'ın Elçisi Olarak Hz. Muhammed",
        description: 'Hz. Muhammed’in peygamberlik görevi, merhameti ve örnekliği.',
        outcomes: [
          'Hz. Muhammed’in (s.a.v.) vahyi tebliğ, açıklama ve temsil görevlerini açıklar.',
          'Peygamberimizin rahmet ve rehberlik yönüne örnekler verir.',
        ],
      },
      {
        title: 'Bir Sure Tanıyorum: Kâfirûn Suresi ve Anlamı',
        description: 'Kâfirûn suresinin okunuşu, anlamı ve inanç özgürlüğü mesajı.',
        outcomes: [
          'Kâfirûn suresini okur ve temel anlamını belirtir.',
          'Surede vurgulanan inançta kararlılık ve saygı ilkelerini değerlendirir.',
        ],
      },
    ],
  },
  {
    kind: 'Ünite',
    title: 'İslam Düşüncesinde Yorumlar',
    topics: [
      {
        title: 'Dinin Anlaşılmasında Farklı Yorumlar',
        description: 'İnsan, kültür, coğrafya ve sosyal şartların yorum çeşitliliğine etkisi.',
        outcomes: [
          'Din ile din anlayışı arasındaki farkı açıklar.',
          'Dinin anlaşılmasında farklı yorumların oluşma nedenlerini listeler.',
        ],
      },
      {
        title: 'İslam Düşüncesinde Yorum Biçimleri',
        description: 'İtikadi ve fıkhi yorum biçimlerinin temel özellikleri.',
        outcomes: [
          'İtikadi ve fıkhi yorumların İslam düşünce geleneğindeki yerini açıklar.',
          'Farklı yorumlara karşı hoşgörü ve saygı bilincini değerlendirir.',
        ],
      },
      {
        title: 'İslam Düşüncesinde Tasavvufi Yorumlar',
        description: 'Anadolu’yu şekillendiren tasavvufi yorumlar ve sevgi anlayışı.',
        outcomes: [
          'Tasavvufi yorumların ahlaki ve manevi yönünü temel kavramlarla açıklar.',
          'Yesevilik, Mevlevilik, Alevilik-Bektaşilik gibi yorumların ortak değerlerini tanır.',
        ],
      },
    ],
  },
];

export const DIN_UNITS = buildUnitsFromSeed('din-kulturu', 'DKAB', DIN_SEEDS);
