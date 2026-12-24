import { buildUnitsFromSeed, UnitSeed } from './builder';

const INGILIZCE_SEEDS: UnitSeed[] = [
  {
    kind: 'Tema',
    title: 'School Life & Education',
    topics: [
      {
        title: 'Extra-curricular activities at school',
        description: 'Okul kulüpleri, ders dışı etkinlikler ve tercih bildirme ifadeleri.',
        outcomes: [
          'Okul içi ve ders dışı etkinliklerle ilgili konuşma ve metinleri anlar.',
          'Katılmak istediği okul kulüpleri hakkında kısa ifadeler kurar.',
        ],
      },
      {
        title: 'Competitions and celebrations at school',
        description: 'Okul yarışmaları, kutlama organizasyonları ve davet kalıpları.',
        outcomes: [
          'Yarışma ve okul kutlamalarıyla ilgili afiş, tablo ve metinleri yorumlar.',
          'Etkinlik zamanı, yeri ve katılımcıları hakkında bilgi alışverişinde bulunur.',
        ],
      },
      {
        title: 'National days and celebrations',
        description: 'Millî bayramlar ve anma günlerinin İngilizce anlatımı.',
        outcomes: [
          'Millî bayramlar ve kutlama etkinlikleriyle ilgili temel ifadeleri kavrar.',
          'Farklı tarihlerdeki kutlamalarla ilgili kısa okuma parçalarını çözümler.',
        ],
      },
    ],
  },
  {
    kind: 'Tema',
    title: 'Classroom Life & Learning',
    topics: [
      {
        title: 'Technological tools for learning',
        description: 'Eğitimde kullanılan dijital araçlar ve işlevleri.',
        outcomes: [
          'Öğrenme amaçlı teknolojik araçların adlarını ve kullanım amaçlarını tanır.',
          'Eğitim teknolojilerine ilişkin diyaloglarda doğru çıkarımlar yapar.',
        ],
      },
      {
        title: 'Learning activities in the classroom',
        description: 'Sınıf içi öğrenme etkinlikleri, yönergeler ve çalışma yöntemleri.',
        outcomes: [
          'Sınıf içi öğrenme etkinliklerini ve yönergeleri doğru biçimde anlar.',
          'Kendi çalışma alışkanlıklarını belirten basit cümleleri yorumlar.',
        ],
      },
      {
        title: 'Cardinal numbers (500-1000)',
        description: '500 ile 1000 arasındaki sayma sayılarının okunuşu ve kullanımı.',
        outcomes: [
          '500–1000 aralığındaki sayma sayılarını yazılı ve sözel olarak ayırt eder.',
          'Fiyat, miktar veya tarih içeren metinlerdeki sayıları doğru çözümler.',
        ],
      },
      {
        title: 'Ordinal numbers 50-100',
        description: '50 ile 100 arasındaki sıra sayılarının kurulumu ve cümledeki kullanımı.',
        outcomes: [
          '50–100 aralığındaki sıra sayılarını doğru biçimde okur ve yazar.',
          'Sıralama ve derecelendirme bildiren metinlerde sıra sayılarını kullanır.',
        ],
      },
    ],
  },
  {
    kind: 'Tema',
    title: 'Personal Life & Well-Being',
    topics: [
      {
        title: 'Body parts, illnesses, and keeping good health',
        description: 'Vücut bölümleri, yaygın rahatsızlıklar ve sağlıklı yaşam önerileri.',
        outcomes: [
          'Vücut bölümlerini ve yaygın sağlık sorunlarını ifade eden sözcükleri kavrar.',
          'Sağlıklı yaşam alışkanlıklarına dair tavsiye cümlelerini yorumlar.',
        ],
      },
      {
        title: "The place of technology in people's lives",
        description: 'Teknolojinin günlük yaşamdaki olumlu ve olumsuz etkileri.',
        outcomes: [
          'Teknoloji kullanım alışkanlıklarıyla ilgili metinleri analiz eder.',
          'Dengeli teknoloji kullanımına yönelik önerileri ayırt eder.',
        ],
      },
    ],
  },
  {
    kind: 'Tema',
    title: 'Family Life & Home',
    topics: [
      {
        title: "Family members' hobbies",
        description: 'Aile bireylerinin ilgi alanları ve serbest zaman etkinlikleri.',
        outcomes: [
          'Aile bireylerinin hobilerini anlatan kısa paragrafları anlar.',
          'Farklı kişilerin tercih ve etkinlik sıklıklarını karşılaştırır.',
        ],
      },
      {
        title: 'Generation gap in the family',
        description: 'Kuşaklar arası iletişim, farklı bakış açıları ve saygı.',
        outcomes: [
          'Kuşak farkına dair diyalog ve metinlerdeki ana fikri belirler.',
          'Aile içi iletişimi güçlendiren önerileri değerlendirir.',
        ],
      },
    ],
  },
  {
    kind: 'Tema',
    title: 'Life in the Neighbourhood & City and Social Life',
    topics: [
      {
        title: 'Public services in the neighbourhood and city',
        description: 'Kamu kurumları, hizmet noktaları ve yön tarifi ifadeleri.',
        outcomes: [
          'Mahalle ve şehirdeki kamu hizmet binalarını işlevleriyle eşleştirir.',
          'Günlük ihtiyaçlara göre gidilecek yerleri içeren soruları çözer.',
        ],
      },
      {
        title: 'Life in different kinds of cities',
        description: 'Büyük şehir, kasaba ve kırsal yaşam özelliklerinin karşılaştırılması.',
        outcomes: [
          'Farklı şehir türlerindeki yaşam koşullarını karşılaştırır.',
          'Yaşam alanı tercihlerine yönelik avantaj ve dezavantajları yorumlar.',
        ],
      },
    ],
  },
  {
    kind: 'Tema',
    title: 'Life in the World & Culture',
    topics: [
      {
        title: 'Capitals, landmarks, famous places, and activities in capitals',
        description: 'Başkentler, simge yapılar ve kültürel gezi etkinlikleri.',
        outcomes: [
          'Başkentler ve önemli simge yapılarla ilgili tanıtıcı metinleri anlar.',
          'Turistik gezi planı ve etkinlik broşürlerindeki bilgileri yorumlar.',
        ],
      },
      {
        title: 'Sports events in different parts of the world',
        description: 'Uluslararası spor organizasyonları ve spor branşları.',
        outcomes: [
          'Dünyanın farklı bölgelerindeki spor etkinliklerini tanıtan metinleri çözümler.',
          'Etkinlik takvimleri ve sonuç tablolarından çıkarım yapar.',
        ],
      },
    ],
  },
  {
    kind: 'Tema',
    title: 'Life in Nature',
    topics: [
      {
        title: 'Animals and natural resources in nature',
        description: 'Yaban hayatı, hayvan yaşam alanları ve doğal kaynaklar.',
        outcomes: [
          'Hayvan türlerini, habitatlarını ve doğal kaynakları tanıtan metinleri anlar.',
          'Doğadaki denge ve kaynak kullanımına dair temel ifadeleri kavrar.',
        ],
      },
      {
        title: 'Protecting animals and nature',
        description: 'Nesli tükenen canlıları ve doğayı koruma yöntemleri.',
        outcomes: [
          'Doğayı ve hayvanları korumaya yönelik tavsiye cümlelerini ayırt eder.',
          'Çevre koruma kampanyalarıyla ilgili afiş ve diyalogları yorumlar.',
        ],
      },
    ],
  },
  {
    kind: 'Tema',
    title: 'Life in the Universe & Future',
    topics: [
      {
        title: 'Space technology',
        description: 'Uzay araştırmaları, gezegenler ve gelecek teknolojileri.',
        outcomes: [
          'Uzay teknolojisi ve gök cisimleriyle ilgili İngilizce terimleri kavrar.',
          'Gelecekteki uzay görevlerine dair tahmin cümlelerini anlar.',
        ],
      },
      {
        title: 'Life in the future with robots',
        description: 'Robotlar, yapay zekâ ve geleceğin yaşam senaryoları.',
        outcomes: [
          'Gelecekte robotların günlük yaşamda kullanımına dair metinleri yorumlar.',
          'Gelecek zaman ifadeleriyle yapılan tahminleri karşılaştırır.',
        ],
      },
    ],
  },
];

export const INGILIZCE_UNITS = buildUnitsFromSeed('ingilizce', 'ING', INGILIZCE_SEEDS);
