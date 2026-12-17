// Blog ve haber yazıları. İlk aşamada içerik backend'e bağlı değildir, buradan gelir.
// Yeni yazı eklemek için diziye bir nesne ekleyin:
//   slug:        URL'de görünen benzersiz ad (/blog/<slug>), küçük harf ve tire
//   category:    'haber' | 'rehber' | 'etkinlik-raporu'
//   publishedAt: 'YYYY-MM-DD'
//   coverImage:  isteğe bağlı, public/ altındaki bir görselin yolu (yoksa kategori ikonu gösterilir)
//   eventTypes:  isteğe bağlı; yazının altında bu türdeki yaklaşan etkinlikler önerilir
//   body:        bloklar: { type: 'p' | 'h2', text } veya { type: 'ul' | 'ol', items: [...] }

//
// Çeviriler: İngilizce metinler posts.en.js içinde, aynı slug ile durur. Seçili dilde
// çevirisi olmayan yazı Türkçe gösterilir.
import i18n, { currentLocale } from '../../i18n';
import POSTS_EN from './posts.en';

const TRANSLATIONS = { en: POSTS_EN };

const category = (value, tagClass) => ({
  value,
  tagClass,
  get label() {
    return i18n.t(`blog.categories.${value}`);
  },
});

export const BLOG_CATEGORIES = [
  category('haber', 'bg-info-bg text-info'),
  category('rehber', 'bg-success-bg text-success'),
  category('etkinlik-raporu', 'bg-warning-bg text-warning'),
];

export const getBlogCategory = (value) =>
  BLOG_CATEGORIES.find((c) => c.value === value) || BLOG_CATEGORIES[0];

const POSTS = [
  {
    slug: 'etkinlik-sayfalari-artik-herkese-acik',
    title: 'Etkinlik sayfaları artık herkese açık',
    category: 'haber',
    publishedAt: '2026-12-09',
    author: 'reLeaf ekibi',
    excerpt:
      'Bir etkinliği arkadaşlarınla paylaştığında, bağlantıyı açan herkes ayrıntıları giriş yapmadan görebiliyor. Katılmak için yine hesap gerekiyor.',
    eventTypes: [],
    body: [
      {
        type: 'p',
        text: 'Şimdiye kadar bir etkinlik bağlantısını açan kişi önce giriş sayfasına yönlendiriliyordu. Bu, etkinliği WhatsApp grubunda ya da sosyal medyada paylaşmak isteyen düzenleyiciler için gereksiz bir engeldi.',
      },
      {
        type: 'p',
        text: 'Artık etkinlik sayfaları herkese açık. Tarih, konum, harita, açıklama, fotoğraflar ve katılımcı listesi giriş yapmadan görülebiliyor.',
      },
      { type: 'h2', text: 'Neler değişmedi?' },
      {
        type: 'ul',
        items: [
          'Etkinliğe katılmak, ayrılmak ve fotoğraf yüklemek için hâlâ giriş yapmak gerekiyor.',
          'Giriş yapmamış biri "Katılmak için giriş yap" butonuna bastığında, giriş ya da kayıttan sonra aynı etkinlik sayfasına geri dönüyor.',
          'Etkinliği yalnızca oluşturan kişi düzenleyebiliyor.',
        ],
      },
      {
        type: 'p',
        text: 'Bir etkinlik düzenliyorsan bağlantısını gönül rahatlığıyla paylaşabilirsin. Ne kadar çok kişi görürse, o kadar çok el doğaya dokunur.',
      },
    ],
  },
  {
    slug: 'evde-atik-ayristirmaya-baslamak',
    title: 'Evde atık ayrıştırmaya başlamak için 5 adım',
    category: 'rehber',
    publishedAt: '2026-12-02',
    author: 'reLeaf ekibi',
    excerpt:
      'Ayrıştırma karmaşık görünebilir ama birkaç alışkanlıkla kısa sürede rutine dönüşür. Mutfaktan başlayan basit bir düzen öneriyoruz.',
    eventTypes: ['temizlik', 'egitim'],
    body: [
      {
        type: 'p',
        text: 'Geri dönüşüm, atığın çöpe atıldığı anda değil, evde nasıl ayrıldığında başlar. Karışık atık içindeki temiz ambalajın değerlendirilme şansı çok düşüktür. İyi haber şu: Ayrıştırmak için büyük bir düzen kurmanıza gerek yok.',
      },
      { type: 'h2', text: '1. İki kutuyla başla' },
      {
        type: 'p',
        text: 'İlk gün dört renkli kutu almak yerine mutfakta iki kap yeterli: biri geri dönüştürülebilir ambalajlar, diğeri diğer atıklar için. Alışkanlık oturduğunda cam ve kağıdı ayrı toplayabilirsin.',
      },
      { type: 'h2', text: '2. Ambalajı boşalt, kabaca çalkala' },
      {
        type: 'p',
        text: 'Yoğurt kabı ya da konserve kutusunun içindeki yemek artığı, yanındaki temiz kağıdı da kirletir. Kusursuz yıkamak gerekmez, içini boşaltıp kısaca çalkalamak yeterli.',
      },
      { type: 'h2', text: '3. Hacmi küçült' },
      {
        type: 'p',
        text: 'Pet şişeleri ezmek ve karton kutuları düzleştirmek kutunun daha geç dolmasını sağlar. Bu küçük adım, ayrıştırmayı sürdürmeyi çok kolaylaştırır.',
      },
      { type: 'h2', text: '4. Emin olmadığını ayırma' },
      {
        type: 'p',
        text: 'Yağlı pizza kutusu, kirli peçete ya da çok katmanlı ambalajlar çoğu zaman geri dönüştürülemez. Emin değilsen genel atığa at; yanlış ayrılan tek bir parça bütün torbanın değerini düşürebilir.',
      },
      { type: 'h2', text: '5. Belediyenin toplama noktalarını öğren' },
      {
        type: 'ul',
        items: [
          'Mahallendeki ambalaj atığı kumbaralarının yerini not et.',
          'Pil, elektronik atık ve bitkisel yağ için ayrı toplama noktalarını belediyenin sitesinden kontrol et.',
          'Toplama günlerini takvimine ekle.',
        ],
      },
      {
        type: 'p',
        text: 'Bir sonraki adım? Yakınındaki bir temizlik etkinliğine katıl. Sokakta ve sahilde topladığımız atıkları da ayrıştırarak teslim ediyoruz.',
      },
    ],
  },
  {
    // ÖRNEK İÇERİK: gerçek bir etkinlik raporuyla değiştirin.
    slug: 'ornek-sahil-temizligi-raporu',
    title: 'Sahil temizliği sonrası: neler topladık, neler öğrendik?',
    category: 'etkinlik-raporu',
    publishedAt: '2026-11-24',
    author: 'reLeaf ekibi',
    excerpt:
      'Bir sabah boyunca sahilde topladığımız atıkları türlerine göre ayırdık. En çok karşılaştığımız atıklar ve bir sonraki etkinlik için notlarımız.',
    eventTypes: ['kiyi', 'temizlik'],
    body: [
      {
        type: 'p',
        text: 'Bu yazı, etkinlik raporlarının nasıl görüneceğini göstermek için hazırlanmış bir örnektir. Gerçek bir etkinlikten sonra toplanan atık miktarı, katılımcı sayısı ve fotoğraflarla güncellenmelidir.',
      },
      { type: 'h2', text: 'Etkinliğin akışı' },
      {
        type: 'ol',
        items: [
          'Buluşma noktasında eldiven ve torbaları dağıttık, güvenlik kurallarını konuştuk.',
          'Gönüllüler küçük gruplara ayrılarak sahil şeridini bölümlere böldü.',
          'Toplanan atıkları plastik, cam, metal ve diğer olarak ayırıp tarttık.',
          'Ayrıştırılmış atıkları belediyenin toplama ekibine teslim ettik.',
        ],
      },
      { type: 'h2', text: 'En sık karşılaştıklarımız' },
      {
        type: 'ul',
        items: [
          'Sigara izmaritleri: küçük oldukları için gözden kaçıyor ama sayıca en fazla atık genelde bunlar.',
          'Pet şişe ve kapakları.',
          'Tek kullanımlık plastik çatal, pipet ve ambalaj parçaları.',
        ],
      },
      { type: 'h2', text: 'Bir sonraki sefer için' },
      {
        type: 'p',
        text: 'İzmaritler için küçük kaplar getirmek işi hızlandırıyor. Ayrıca atıkları sahada ayrıştırmak, sonradan uğraşmaktan çok daha kolay. Bir sonraki etkinlikte görüşmek üzere.',
      },
    ],
  },
];

const byNewest = (a, b) => new Date(b.publishedAt) - new Date(a.publishedAt);

// Yazıyı seçili dile çevirir (çeviri yoksa olduğu gibi döner)
const localize = (post) => {
  const translated = TRANSLATIONS[i18n.resolvedLanguage]?.[post.slug];
  return translated ? { ...post, ...translated } : post;
};

export const getAllPosts = () => [...POSTS].sort(byNewest).map(localize);

export const getPostBySlug = (slug) => {
  const post = POSTS.find((p) => p.slug === slug);
  return post ? localize(post) : null;
};

export const getLatestPosts = (count = 3) => getAllPosts().slice(0, count);

// Okuma süresi: dakikada ~200 kelime, en az 1 dakika
export const getReadingMinutes = (post) => {
  const text = post.body
    .map((block) => (block.items ? block.items.join(' ') : block.text || ''))
    .join(' ');
  const words = text.trim().split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(words / 200));
};

export const formatPostDate = (value) =>
  new Date(`${value}T00:00:00`).toLocaleDateString(currentLocale(), { day: 'numeric', month: 'long', year: 'numeric' });
