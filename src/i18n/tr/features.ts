/** Keys of the six sections described on the Features page. */
export type FeatureKey = 'library' | 'lab' | 'arena' | 'learn' | 'qa' | 'community';

interface Feature {
  /** Fragment id of the section, also used by the table of contents. */
  anchor: string;
  name: string;
  status: 'preview' | 'soon';
  /** What the section does. */
  summary: string;
  /** How it will work: 3-5 points. */
  points: string[];
  /** Who it is for. */
  audience: string;
}

interface Term {
  term: string;
  description: string;
}

const sections: Record<FeatureKey, Feature> = {
  library: {
    anchor: 'prompt-kutuphanesi',
    name: 'Prompt Kütüphanesi',
    status: 'preview',
    summary:
      'Kategorilere ayrılmış ve kalıp (pattern) hâline getirilmiş promptların toplandığı bölüm. Buradaki promptlar yalnızca kopyalanmak için değil, neden işe yaradıklarını göstermek için yazılıyor. Önizlemede ilk örnek promptları şimdiden inceleyebilirsiniz.',
    points: [
      'Her prompt kartı amacı, rolü, bağlamı, talimatı, örnekleri, kısıtları ve çıktı formatını ayrı ayrı gösteriyor.',
      '"Neden işe yarar?" bölümü kullanılan tekniği açıklıyor; ör. az örnekli prompt (few-shot prompting).',
      'Promptlar teknik, kullanım alanı ve seviyeye göre etiketli. Aradığınızı arama ve filtrelerle bulabilirsiniz.',
      'Promptun {{değişken}} alanlarını doldurup onu kendi işinize uyarlayabilir, sonra kopyalayabilirsiniz.',
      '"Test edildi" rozeti yalnızca kayıtlı test kanıtı olan promptlarda gösterilecek.',
    ],
    audience:
      'İlk yapılandırılmış promptlarını yazanlar; hazır prompt kopyalamak yerine mantığını öğrenmek isteyen öğrenciler ve çalışanlar.',
  },
  lab: {
    anchor: 'prompt-laboratuvari',
    name: 'Prompt Laboratuvarı',
    status: 'preview',
    summary:
      'Kendi promptunuzu adım adım kurup rafine ettiğiniz tarayıcı içi çalışma alanı. Kod yazmanız ya da bir program indirmeniz gerekmez; önizlemede promptunuzu parça parça kurabilir, kalite kontrol listesinden geçirip kopyalayabilir veya indirebilirsiniz.',
    points: [
      'Promptunuzu rol, bağlam, görev, örnekler, kısıtlar, çıktı formatı ve çıkış yolu parçalarına göre düzenlersiniz; kalite kontrol listesi eksik kalan parçaları anında gösterir.',
      "Prompt Kütüphanesi'ndeki herhangi bir promptu tek tıkla başlangıç şablonu olarak açıp kendi işinize uyarlayabilirsiniz.",
      'Taslağınızı kopyalayabilir, Markdown olarak indirebilir veya giriş yaparak hesabınıza kaydedebilirsiniz. Yerel çalıştırmayı başlatırsanız prompt bu bilgisayardaki Ollama’ya gönderilir.',
      'Taslağınızı Arena’ya aktarıp iki modelin yanıtını karşılaştırabilirsiniz.',
      'Hazır bir promptunuz varsa yapıştırabilirsiniz: Laboratuvar her cümlenin hangi parçaya gittiğini renkle gösterir ve tek tıkla form alanlarına aktarır.',
      'Promptunuzu GPT, Claude, Gemini ya da açık modellerin en iyi okuduğu düzene uyarlayabilir, {{değişken}} değerlerini doldurabilir, token sayısını ve kendi sağlayıcı fiyatınızla maliyeti görebilirsiniz.',
    ],
    audience:
      'Hazır bir promptu kendi durumuna uyarlamak isteyenler ve deneme-yanılmaya daha az zaman ve kullanım kredisi harcamak isteyenler.',
  },
  arena: {
    anchor: 'arena',
    name: 'Arena',
    status: 'preview',
    summary: 'Aynı prompta verilen iki yanıtı Laboratuvar içinde yan yana inceleyin.',
    points: [
      'İki yerel Ollama modelini aynı ayarlarla sırayla çalıştırın.',
      'Diğer modellerden aldığınız yanıtları elle yapıştırabilirsiniz.',
      'Yanıtları doğruluk, eksiksizlik ve istediğiniz biçime uyum açısından inceleyin.',
    ],
    audience:
      'Hangi modelin işine daha uygun olduğunu kendi promptuyla görmek isteyenler; ekibi için model seçen geliştiriciler ve şirket ekipleri.',
  },
  learn: {
    anchor: 'ogren',
    name: 'Öğren',
    status: 'preview',
    summary:
      'YZ okuryazarlığını, yani YZ araçlarını bilinçli ve eleştirel kullanabilmeyi adım adım kazandıran yapılandırılmış paketler. Paketler öğretim tasarımı ilkeleriyle, konuları öğrenmeyi kolaylaştıracak bir sırayla hazırlandı; önizlemede ilk dört temel paketi inceleyebilirsiniz.',
    points: [
      "Paketler temelden ileriye doğru sıralanıyor: YZ'nin nasıl yanıt ürettiği, prompt anatomisi (bir promptu oluşturan parçalar), örnekle yönlendirme ve güvenli akıl yürütme.",
      'Teknikler Türkçe adı ve İngilizce karşılığıyla anlatılıyor; ör. düşünce zinciri (chain-of-thought).',
      "Her paket zayıf/güçlü prompt karşılaştırması, kısa bir öz denetim sorusu ve Prompt Kütüphanesi'ndeki örnek şablonlara bağlantılar içeriyor.",
      'Sorumlu kullanım her pakette yer alıyor: çıktıyı doğrulamak ve kişisel veriyi paylaşmamak gibi.',
    ],
    audience:
      "YZ'yi yeni kullanmaya başlayanlar, YZ öğrenen öğrenciler ve ekibine ortak bir YZ dili kazandırmak isteyenler.",
  },
  qa: {
    anchor: 'soru-cevap',
    name: 'Soru-Cevap',
    status: 'soon',
    summary:
      'YZ eğitimine odaklı, yapılandırılmış bir soru-cevap bölümü. Bir promptta ya da bir teknikte takıldığınızda topluluktan destek alabileceksiniz.',
    points: [
      'Sorular teknik, kullanım alanı ve seviye etiketleriyle düzenlenecek; benzer soruları bulmanız kolaylaşacak.',
      'Model çıktısı içeren sorularda prompt, model, sürüm ve parametreler birlikte paylaşılacak. Böylece sorun başkaları tarafından yeniden denenebilecek.',
      'Kaynak gösterilmeyen olgusal iddialar "doğrulanmadı" olarak işaretlenecek.',
    ],
    audience:
      'Bir promptu çalıştıramayanlar, beklediği sonucu alamayanlar ya da bir tekniği daha derinlemesine anlamak isteyenler.',
  },
  community: {
    anchor: 'topluluk',
    name: 'Topluluk',
    status: 'preview',
    summary:
      'Promptlarınızı paylaşacağınız, başkalarının promptlarını birlikte geliştireceğiniz ve birbirinizden öğreneceğiniz bölüm. Paylaşılan içerik moderasyondan, yani yayımlanmadan önce kurallara uygunluk denetiminden geçecek.',
    points: [
      'İlk adım yayında: Laboratuvar’da kaydettiğiniz bir promptu “Toplulukta paylaş” ile gönderebilirsiniz; bir yönetici onayladıktan sonra Topluluk sayfasında kullanıcı adınızla yayımlanır.',
      'Sürüm geçmişi yayında: paylaştığınız promptu yeniden paylaşınca yeni hâli ayrı bir sürüm olarak onaydan geçer; onaylı sürümler numaralanır ve her biri Laboratuvar’da açılabilir. Etiketler ve arama ile promptlar kolayca bulunur.',
      'Başkasının promptuna PR (pull request) ile katkı verebileceksiniz. PR, bir promptta yapmak istediğiniz değişikliği, sahibinin inceleyip kabul edebileceği bir öneri olarak göndermektir.',
      'Rozetler ve puanlar şeffaf ölçütlerle verilecek; bir rozetin neden kazanıldığını herkes görebilecek.',
      'Profiliniz, paylaştığınız ve katkı verdiğiniz promptlarla bir portfolyoya dönüşecek.',
      'Hesabınızı kendiniz oluşturursunuz (self-service kayıt); başlamak için kimsenin onayını beklemeniz gerekmez. Hesabınız Topluluk özellikleri yayına girdiğinde hazır olacak.',
    ],
    audience:
      'Bildiğini paylaşmak ve görünürlük kazanmak isteyenler, prompt şablonu hazırlayan içerik üreticileri ve başkalarının deneyiminden öğrenmek isteyen herkes.',
  },
};

const evidence: Term[] = [
  { term: 'Model ve sürüm', description: 'Promptun hangi modelin hangi sürümünde denendiği.' },
  {
    term: 'Parametreler',
    description: 'Yanıtı etkileyen ayarlar; ör. sıcaklık (temperature) ve en fazla yanıt uzunluğu.',
  },
  { term: 'Tarih', description: 'Testin yapıldığı gün. Son test tarihi prompt kartında görünecek.' },
  {
    term: 'Birden çok çalıştırma',
    description: 'Aynı test en az iki kez çalıştırılacak; tek bir başarılı çıktı yeterli sayılmayacak.',
  },
  {
    term: 'Sonuç',
    description: 'Her testin sonucu açıkça yazılacak: "Çalıştı", "Çalışmadı" ya da "Bazen çalıştı".',
  },
];

const principles: Term[] = [
  { term: 'Aynı girdi', description: 'Yerel ve bulut karşılaştırmalarında iki model de aynı promptu alır.' },
  { term: 'Ortak yanıt sınırı', description: 'İki modele aynı çıktı tokenı sınırı uygulanır. Yerel modellerde sıcaklık 0,2 olarak ayarlanır. Bulutta sağlayıcıların varsayılanları geçerlidir.' },
  { term: 'Kör değerlendirme', description: 'Yanıtları rastgele sırada görebilirsiniz. Model adları ve ayarlar puanlamadan sonra açılır.' },
  { term: 'Puanlama', description: 'Uygunluk, doğruluk, eksiksizlik ve biçim için ayrı ayrı 0, 1 veya 2 puan verin. Her yanıt en fazla 8 puan alır.' },
  { term: 'Kişisel sonuç', description: 'Puanlarınız yalnızca bu turdaki yanıtları karşılaştırır. Pencereyi kapattığınızda silinir.' },
];

const features = {
  meta: {
    title: 'Özellikler',
    description:
      'Prompt Kütüphanesi, Prompt Laboratuvarı, Arena, Öğren, Soru-Cevap ve Topluluk: Prompt Meister bölümleri ve durumları.',
  },
  title: 'Özellikler',
  lead: "Prompt Meister, yapay zekâ (YZ) ile çalışırken istediğiniz sonucu almayı öğretmek için altı bölümden oluşacak. Prompt, YZ'ye bir iş yaptırmak için yazdığınız talimat metnidir; her bölüm bu metni daha iyi yazmanın bir adımını üstlenecek.",
  notice: {
    title: 'Prompt Kütüphanesi, Öğren, Prompt Laboratuvarı, Arena ve Topluluk önizlemeleri yayında',
    body: 'Aşağıda çalışan önizlemeleri ve geliştirme aşamasındaki Soru-Cevap bölümünü bulabilirsiniz.',
  },
  tocTitle: 'Bu sayfada',
  labels: {
    how: 'Nasıl çalışacak?',
    howPreview: 'Nasıl çalışıyor?',
    audience: 'Kimin için?',
    libraryCta: 'Kütüphaneyi incele',
    learnCta: 'Öğren paketlerini incele',
    arenaCta: 'Arena’yı aç',
    labCta: 'Laboratuvarı aç',
    communityCta: 'Paylaşılan promptları incele',
  },
  sections,
  loop: {
    anchor: 'ogrenme-dongusu',
    heading: 'Öğrenme döngüsü',
    intro:
      'Bölümler birbirinden kopuk araçlar olarak değil, birbirini besleyen bir döngü olarak tasarlanıyor. Döngü şu sırayla ilerleyecek:',
    steps: {
      learn: 'Bir tekniğin mantığını öğreneceksiniz.',
      library: 'Bu tekniği kullanan bir prompt bulacaksınız.',
      lab: 'Promptu kendi işinize uyarlayıp rafine edeceksiniz.',
      arena: 'Sonucu farklı modellerde yan yana görüp doğrulayacaksınız.',
      qa: 'Takıldığınız yerde topluluğa soracaksınız.',
      community: 'Geliştirdiğiniz promptu paylaşacaksınız.',
    } satisfies Record<FeatureKey, string>,
    closing:
      'Paylaştığınız prompt başkası için yeni bir öğrenme malzemesi olacak ve döngü yeniden Öğren ile başlayacak.',
  },
  badge: {
    anchor: 'test-edildi-rozeti',
    tocLabel: '"Test edildi" rozeti',
    heading: '"Test edildi" rozeti ne anlama gelecek?',
    intro:
      'Bir YZ modeli aynı prompta her seferinde farklı bir yanıt verebilir. Bu yüzden tek bir başarılı deneme kanıt sayılmayacak. Bir prompt "Test edildi" rozetini ancak şu bilgiler kayıtlı olduğunda alacak:',
    evidence,
    retest:
      'Model ya da sürümü değiştiğinde prompt yeniden test edilecek. Bu otomatik bir iş değil; içeriği hazırlayan ekibin elle yürüteceği bir inceleme olacak.',
    untested:
      'Şu an önizlemedeki promptların hiçbirinde test kaydı yok; bu yüzden hepsi "Henüz test edilmedi" etiketini taşıyor.',
  },
  fairness: {
    anchor: 'adil-karsilastirma',
    tocLabel: 'Adil karşılaştırma',
    heading: "Arena'da adil karşılaştırma",
    intro: 'Bir karşılaştırma ancak koşullar eşitse anlamlıdır. Arena’da karşılaştırma ve puanlama şu şekilde çalışır.',
    principles,
  },
};

export default features;
