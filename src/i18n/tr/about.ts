interface Term {
  term: string;
  description: string;
}

const problems: Term[] = [
  {
    term: 'Balık vermek mi, balık tutmayı öğretmek mi?',
    description:
      'Hazır bir promptu kopyalamak size bir balık vermek gibidir: o günü kurtarır ama balık tutmayı öğretmez. Durum biraz değişince yeniden başa dönersiniz.',
  },
  {
    term: 'Deneme-yanılmanın maliyeti',
    description:
      'İstediğiniz sonuca ulaşana kadar yazdığınız her deneme, zaman ve kullanım kredisi harcatır.',
  },
  {
    term: 'Kule-i Babil problemi',
    description:
      'Her model farklı bir dil konuşuyor gibi: modelden bağımsız (model-agnostik) ortak bir standart yok. Bir modelde öğrendiğiniz yöntem ötekinde aynı sonucu vermeyebiliyor.',
  },
];

const solutions: Term[] = [
  {
    term: 'Tekerleği her model için yeniden icat etmemek',
    description:
      'Önce her modelde geçerli ilkeleri öğreteceğiz; modele özgü ayrıntıları ayrı bir "Model notu" olarak vereceğiz. Böylece her yeni model için baştan başlamanız gerekmeyecek.',
  },
  {
    term: 'Mantığı öğreten paketler',
    description:
      'YZ ile konuşmanın mantığını ve yeni nesil okuryazarlığı, yani YZ araçlarını bilinçli kullanabilmeyi, öğretim tasarımıyla hazırlanmış yapılandırılmış paketlerle öğreteceğiz.',
  },
  {
    term: 'Test edilen bir Prompt Kütüphanesi',
    description:
      'Test edilmiş ve kalıp (pattern) hâline getirilmiş promptlardan oluşacak bir Prompt Kütüphanesi kuruyoruz. Önizlemesi yayında, ancak önizlemedeki promptlar henüz test edilmedi; bir prompt "Test edildi" rozetini yalnızca kayıtlı test kanıtıyla alacak.',
  },
];

const principles: Term[] = [
  {
    term: 'Öğretiriz',
    description:
      'Her prompt, neden işe yaradığını anlatan bir açıklamayla gelir. Amacımız, kendi promptunuzu yazabilmenizi sağlamak.',
  },
  {
    term: 'Modelden bağımsızız',
    description:
      'Hiçbir sağlayıcıyı öne çıkarmayız. Önce her modelde geçerli ilkeyi anlatır, modele özgü ipuçlarını ayrı bir "Model notu" olarak veririz.',
  },
  {
    term: 'Dürüstüz',
    description:
      'Henüz yapılmamış bir özelliği "Yakında" diye gösteririz. Sayılar gerçek veriden gelir, "Test edildi" rozeti yalnızca kayıtlı kanıtla verilir ve hedeflerimizi sonuç gibi yazmayız.',
  },
  {
    term: 'Özgünüz',
    description:
      'İçeriğimizi Türkçe ve özgün olarak yazarız. Başka sitelerden, kitaplardan ya da videolardan kopyalamaz, birebir çevirmeyiz; yararlandığımız kaynağa bağlantı veririz.',
  },
  {
    term: 'Gizliliğinize saygı duyarız',
    description:
      'Bu site çerez ve analitik kullanmaz; tarayıcınızda yalnızca giriş yaptığınızda oturum bilgisi saklanır. İleride paylaşacağınız promptlar ve etkileşim verileriniz, açık rızanız olmadan analiz edilmeyecek ve model eğitiminde kullanılmayacak.',
  },
];

const goals: Term[] = [
  {
    term: 'Kullanıcı hedefi',
    description: "İlk 12 ayda 5000'den fazla aktif kullanıcıya ulaşmayı hedefliyoruz.",
  },
  {
    term: 'Kalite hedefi',
    description: 'Kullanıcıların ilk denemede %80 oranında doğru çıktı almasını hedefliyoruz.',
  },
];

const roles: Term[] = [
  {
    term: 'Kurucu ve ürün geliştirme',
    description: 'Ürünün yönünü belirler ve ürünü geliştirir.',
  },
  {
    term: 'Sunucu tarafı (backend) ve YZ entegrasyonu',
    description: 'Prompt Laboratuvarı ve Arena için gereken sunucu altyapısını ve YZ modelleriyle güvenli bağlantıyı kuracak.',
  },
  {
    term: 'Arayüz ve kullanıcı deneyimi (UI/UX)',
    description: 'Sizin gördüğünüz ve kullandığınız ekranları tasarlar ve geliştirir.',
  },
];

const about = {
  meta: {
    title: 'Hakkında',
    description: 'Prompt Meister neden var, neyi amaçlıyor ve hangi ilkelerle çalışıyor.',
  },
  title: 'Hakkında',
  lead: 'Amacımız, yapay zekâ (YZ) ile çalışan herkesin istediği sonucu alabilmesi. Bunu hazır cevaplar dağıtarak değil, mantığı öğreterek yapmak istiyoruz.',
  mission: {
    heading: 'Misyonumuz',
    paragraphs: [
      "İnsanlara YZ'den istedikleri sonucu almayı öğretmek istiyoruz. YZ'ye bir iş yaptırmak için yazdığınız talimat metnine prompt denir. Pek çok kişi YZ'den tutarsız ya da düşük kaliteli sonuç alıyor, çünkü ona doğru soruyu nasıl soracağını bilmiyor.",
      'Bu yüzden promptları yalnızca paylaşmıyor, her birinin neden işe yaradığını da açıklıyoruz. Hazır bir prompt bir işi bir kez çözer; mantığını bilmek ise her yeni işte yeniden işinize yarar.',
    ],
  },
  problems: {
    heading: 'Üç sorun, üç çözüm',
    intro: 'Projenin çıkış noktası, YZ ile çalışan herkesin bir noktada karşılaştığı üç sorun.',
    problemsHeading: 'Sorunlar',
    solutionsHeading: 'Çözümlerimiz',
    problems,
    solutions,
  },
  community: {
    heading: 'GitHub yaklaşımıyla bir topluluk',
    paragraphs: [
      'GitHub, yazılımcıların kodlarını herkese açık paylaştığı, birbirlerinin projelerine değişiklik önerdiği ve her değişikliğin geçmişini tuttuğu bir platformdur.',
      'Aynı yaklaşımı promptlara taşımak istiyoruz: Promptlarınızı paylaşacak, başkalarının promptlarını birlikte geliştirecek ve her sürümün geçmişini görebileceksiniz. Herkesin öğrendiğini paylaştığı, birbirini besleyen bir topluluk, öğrenmeyi de verimli kılar.',
    ],
    sloganIntro: 'Bu fikri sloganımız özetliyor:',
    slogan: 'Konuşmayı öğrenin, öğrendiklerinizi paylaşın.',
    featuresLink: 'Topluluk bölümünün nasıl çalışacağını okuyun',
  },
  principles: {
    heading: 'İlkelerimiz',
    items: principles,
    privacyLink: 'Gizlilik Politikası sayfasını okuyun',
  },
  status: {
    heading: 'Neredeyiz?',
    paragraphs: [
      'Prompt Meister erken aşamada bir girişim ve şu an ön kuluçka sürecinde. Ön kuluçka, bir girişim fikrinin ürüne dönüşmeden önce sınandığı ve geliştirildiği ilk dönemdir.',
      'Bu site ilk adımımız. Prompt Kütüphanesi, Öğren, Prompt Laboratuvarı ve Topluluk önizlemelerini yayımladık; Arena ve Soru-Cevap ise geliştirme aşamasında.',
    ],
    featuresLink: 'Bölümlerin durumunu Özellikler sayfasında görün',
    goalsHeading: 'Hedeflerimiz',
    goalsIntro: 'Bunlar ulaşmak istediğimiz hedefler; henüz gerçekleşmiş ya da ölçülmüş sonuçlar değil.',
    goals,
  },
  team: {
    heading: 'Ekip',
    intro: 'Küçük bir kurucu ekibiz. Ekipteki roller şunlar:',
    roles,
  },
  vision: {
    heading: 'Vizyonumuz',
    paragraphs: [
      'Uzun vadede, dünyadaki YZ kullanıcılarının promptlarını paylaştığı, geliştirdiği ve birbirinden öğrendiği küresel bir AI Prompt Sözlüğü kurmak istiyoruz. Yazılımcılar için GitHub neyse, YZ kullanıcıları için de öyle bir buluşma noktası.',
      'Bu yola Türkçe toplulukla başlıyoruz. Site birden çok dili destekleyecek biçimde kuruldu; İngilizce sürüm bunların ilki.',
    ],
  },
  difference: {
    heading: 'Neyi farklı yapıyoruz?',
    intro: 'Bugün YZ ile çalışan biri şu adımların her biri için çoğu zaman ayrı bir yere gidiyor:',
    steps: ['Prompt fikri bulmak', 'Çıktıları farklı modellerde karşılaştırmak', 'Takıldığı yerde soru sormak'],
    closing:
      'Biz bu dağınık adımları tek bir yerde toplamak istiyoruz: yeni başlayanlara uygun, yapılandırılmış ve promptları sayfadan ayrılmadan deneyebileceğiniz bir yerde. Prompt Kütüphanesi, Arena ve Soru-Cevap bu adımların karşılığı olacak.',
  },
  cta: {
    heading: 'Bize yazın',
    body: 'Bir sorunuz, öneriniz ya da birlikte çalışma fikriniz varsa duymak isteriz.',
    button: 'İletişime geç',
  },
};

export default about;
