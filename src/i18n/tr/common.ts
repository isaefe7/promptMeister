import type { Level, Technique, UseCase } from '../../data/taxonomy';
import type { PromptSectionLabels } from '../../lib/prompt';

interface TaxonomyLabel {
  label: string;
  description: string;
}

const techniques: Record<Technique, TaxonomyLabel> = {
  'rol-ve-baglam': {
    label: 'Rol ve bağlam (role prompting)',
    description:
      'Modele bir uzmanlık rolü ve göreve özgü arka plan bilgisi vererek yanıtın tonunu, odağını ve düzeyini belirlemek.',
  },
  'az-ornekli': {
    label: 'Az örnekli prompt (few-shot prompting)',
    description: 'Prompta birkaç çözülmüş örnek ekleyerek modele beklenen biçimi ve mantığı göstermek.',
  },
  'yapilandirilmis-cikti': {
    label: 'Yapılandırılmış çıktı (structured output)',
    description: 'Çıktının yapısını (liste, tablo ya da programların okuyabildiği alan-değer biçimi JSON) açıkça tanımlayarak tutarlı ve işlenebilir yanıt almak.',
  },
  'dusunce-zinciri': {
    label: 'Düşünce zinciri (chain-of-thought)',
    description:
      'Modelden nihai yanıttan önce ara adımları yazmasını isteyerek akıl yürütmeyi görünür ve denetlenebilir kılmak.',
  },
  'kaynaga-dayandirma': {
    label: 'Kaynağa dayandırma (grounding)',
    description: 'Yanıtı yalnızca verilen metne dayandırmak ve her iddia için kaynaktan kanıt istemek.',
  },
  'oz-degerlendirme': {
    label: 'Öz değerlendirme (self-critique)',
    description: 'Modelin kendi taslağını belirli ölçütlere göre eleştirip düzeltmesini sağlamak.',
  },
  'gorev-ayristirma': {
    label: 'Görev ayrıştırma (task decomposition)',
    description: 'Karmaşık bir işi bir plana ve alt görevlere bölüp adım adım çözdürmek.',
  },
  'prompt-injection-savunmasi': {
    label: 'Prompt enjeksiyonuna karşı savunma (prompt injection defense)',
    description:
      'Güvenilmeyen metni talimatlardan ayraçlarla ayırarak metnin içindeki komutların uygulanmasını önlemek.',
  },
  'uslup-uyarlama': {
    label: 'Üslup ve hedef kitle uyarlama (style adaptation)',
    description: 'Metni hedef kitlenin düzeyine ve kanalın üslubuna göre yeniden yazdırmak.',
  },
  'kisitlar-ve-cikis-yolu': {
    label: 'Kısıtlar ve çıkış yolu (constraints and exit path)',
    description:
      'Uzunluk, ton ve kapsam sınırları koymak; bilgi yoksa uydurmak yerine bunu açıkça söylemesini istemek.',
  },
};

const useCases: Record<UseCase, TaxonomyLabel> = {
  egitim: { label: 'Eğitim', description: 'Ders anlatımı, alıştırma ve öğrenme desteği.' },
  'musteri-destegi': { label: 'Müşteri desteği', description: 'Müşteri mesajlarına yanıt ve destek süreçleri.' },
  pazarlama: { label: 'Pazarlama ve sosyal medya', description: 'Tanıtım metinleri ve kanal içerikleri.' },
  'veri-analizi': { label: 'Veri analizi', description: 'Sınıflandırma, veri çıkarma ve özetleme.' },
  kod: { label: 'Yazılım ve kod', description: 'Kod yazma, inceleme ve güvenli YZ entegrasyonu.' },
  arastirma: { label: 'Araştırma', description: 'Belge okuma, kaynaklı yanıt ve not çıkarma.' },
  'is-ve-operasyon': { label: 'İş ve operasyon', description: 'Planlama, toplantı ve süreç işleri.' },
  'yaratici-yazarlik': { label: 'Yaratıcı yazarlık', description: 'Öykü, metin ve taslak geliştirme.' },
};

const levels: Record<Level, TaxonomyLabel> = {
  baslangic: { label: 'Başlangıç', description: 'İlk yapılandırılmış promptlarını yazanlar için.' },
  orta: { label: 'Orta', description: 'Örnekle yönlendirmeyi ve çıktıyı biçimlendirmeyi öğrenenler için.' },
  ileri: { label: 'İleri', description: 'Çok adımlı ve güvenlik gerektiren işler için.' },
};

const promptLabels: PromptSectionLabels = {
  role: 'Rol',
  context: 'Bağlam',
  task: 'Görev',
  examples: 'Örnekler',
  exampleInput: 'Örnek girdi',
  exampleOutput: 'Örnek çıktı',
  constraints: 'Kısıtlar',
  outputFormat: 'Çıktı formatı',
  exitPath: 'Bilgi yoksa',
  input: 'Girdi',
};

const common = {
  site: {
    name: 'Prompt Meister',
    tagline: 'Konuşmayı öğrenin, öğrendiklerinizi paylaşın.',
    description:
      'Yapay zekâ (YZ) ile konuşmanın mantığını öğreten Türkçe bir öğrenme projesi. Bir promptun neden işe yaradığını öğrenin, öğrendiklerinizi paylaşın.',
    email: 'support@prompt-meister.com',
    copyright: (year: number) => `© ${year} Prompt Meister`,
  },
  meta: {
    titleSeparator: ' | ',
  },
  redirect: {
    linkText: 'Prompt Meister Türkçe ana sayfasına gidin',
  },
  a11y: {
    skipToContent: 'İçeriğe geç',
    mainNav: 'Ana menü',
    footerNav: 'Alt bilgi bağlantıları',
    menu: 'Menü',
    openMenu: 'Menüyü aç',
    closeMenu: 'Menüyü kapat',
    homeLink: 'Prompt Meister ana sayfası',
    breadcrumb: 'Sayfa konumu',
    tableOfContents: 'İçindekiler',
    opensNewTab: '(yeni sekmede açılır)',
    languageSwitcher: 'Dil seçimi',
    accountMenu: 'Hesap menüsü',
  },
  theme: {
    /** Erişilebilir ad: düğme her zaman geçilecek temayı söyler. */
    toDark: 'Koyu temaya geç',
    toLight: 'Açık temaya geç',
  },
  language: {
    /** Visible label of the switcher button; the current language code follows it. */
    label: 'Dil',
    /** Accessible name of the switcher button, e.g. "Dil: Türkçe. Dili değiştir". */
    buttonLabel: (current: string) => `Dil: ${current}. Dili değiştir`,
    current: 'Geçerli dil',
  },
  account: {
    login: 'Giriş Yap',
    signup: 'Kayıt Ol',
    logout: 'Çıkış Yap',
    signedInAs: 'Giriş yapan hesap',
    myAccount: 'Hesabım',
    loggingOut: 'Çıkış yapılıyor…',
    loggedOut: 'Çıkış yaptınız.',
    logoutFailed: 'Çıkış yapılamadı. Yeniden deneyin.',
    switchAccount: 'Hesap değiştir',
    closeDrawer: 'Hesap panelini kapat',
    backToMenu: 'Menüye dön',
    setStatus: 'Durum belirle',
    editStatus: 'Durumu düzenle',
    busyBadge: 'Meşgul',
    menu: {
      profile: 'Profiliniz',
      settings: 'Ayarlar',
      featurePreview: 'Özellik önizlemesi',
      appearance: 'Görünüm',
      accessibility: 'Erişilebilirlik',
      tryEnterprise: 'Kurumsal’ı deneyin',
      signOut: 'Çıkış Yap',
    },
    statusModal: {
      title: 'Durumu düzenle',
      whatsHappening: 'Neler oluyor?',
      placeholder: 'Ne üzerinde çalışıyorsunuz?',
      chooseEmoji: 'Durum emojisi seç',
      charsRemaining: (n: number) => `${n} karakter kaldı`,
      presets: {
        vacation: 'Tatilde',
        sick: 'Hasta',
        wfh: 'Evden çalışıyor',
        focusing: 'Odaklanıyor',
      },
      busyLabel: 'Meşgul',
      busyHint: 'İşaretlendiğinde profilinizde müsaitliğinizin sınırlı olduğu belirtilir.',
      expirationLabel: 'Süre',
      expirationHint: 'Seçilen süre sonunda durumunuz otomatik olarak temizlenir.',
      expirations: {
        never: 'Asla',
        '30m': '30 dakika içinde',
        '1h': '1 saat içinde',
        '4h': '4 saat içinde',
        today: 'Bugün',
        week: 'Bu hafta',
      },
      visibilityLabel: 'Görünürlük',
      visibilityHint: 'Durumunuzu kimlerin görebileceğini belirler.',
      visibilities: {
        everyone: 'Herkes',
        members: 'Giriş yapan üyeler',
      },
      clear: 'Durumu temizle',
      save: 'Durumu kaydet',
      saving: 'Kaydediliyor…',
      saved: 'Durum güncellendi.',
      cleared: 'Durum temizlendi.',
      error: 'Durum kaydedilemedi. Lütfen yeniden deneyin.',
    },
    appearancePanel: {
      title: 'Görünüm',
      themeLabel: 'Tema tercihi',
      themeSystem: 'Sistem varsayılanı',
      themeLight: 'Açık',
      themeDark: 'Koyu',
      contrastLabel: 'Kontrast',
      contrastNormal: 'Standart',
      contrastMore: 'Artırılmış kontrast',
      contrastDark: 'Koyu yüksek kontrast',
      contrastLight: 'Açık yüksek kontrast',
      tabSizeLabel: 'Sekme genişliği',
      tabSizeOption: (n: number) => `${n} boşluk`,
      syncedHint: 'Seçimleriniz bu tarayıcıda anında uygulanır ve hesabınızla eşlenir.',
    },
    accessibilityPanel: {
      title: 'Erişilebilirlik',
      reducedMotionLabel: 'Hareketi azalt',
      reducedMotionHint: 'Sayfa geçişlerini ve arka plan ışık animasyonunu durdurur.',
      highContrastLabel: 'Artırılmış kontrast',
      highContrastHint: 'Kenarlıkları, metin karşıtlığını ve odak halkalarını belirginleştirir.',
      keyboardHeading: 'Klavye kısayolları',
      keyboardHint:
        'İlk Tab tuşuyla İçeriğe geç bağlantısına ulaşabilir, açık menü ve çekmeceleri Escape ile kapatabilirsiniz.',
    },
    featurePreviewPanel: {
      title: 'Özellik önizlemesi',
      lead: 'Önizleme aşamasındaki araçları doğrudan deneyebilir, yakında açılacak özellikleri takip edebilirsiniz.',
      items: {
        lab: {
          name: 'Prompt Laboratuvarı',
          desc: 'Parça tabanlı kurucu, ayrıştırma, modele uyarlama ve token hesabı.',
        },
        learn: {
          name: 'Öğren paketleri',
          desc: 'Yapılandırılmış 4 temel YZ okuryazarlığı ve karşılaştırmalı ders paketi.',
        },
        community: {
          name: 'Topluluk paylaşımı',
          desc: 'Moderasyon onaylı prompt paylaşımı ve Laboratuvar’da tek tıkla açma.',
        },
        arena: {
          name: 'Arena',
          desc: 'Aynı promptun farklı YZ modellerindeki çıktılarını yan yana kıyaslama.',
        },
      },
    },
  },
  nav: {
    home: 'Ana Sayfa',
    features: 'Özellikler',
    library: 'Prompt Kütüphanesi',
    /** Kısa adlar; bağlantılar Özellikler sayfasındaki "Yakında" bölümlerine gider. */
    lab: 'Laboratuvar',
    learn: 'Eğitim',
    community: 'Topluluk',
    about: 'Hakkında',
    contact: 'İletişim',
    privacy: 'Gizlilik Politikası',
  },
  footer: {
    about:
      'Yapay zekâ (YZ) ile konuşmanın mantığını öğreten, modelden bağımsız ve Türkçe bir öğrenme projesi.',
    siteHeading: 'Site',
    contactHeading: 'İletişim',
    emailLabel: 'E-posta',
    privacyNote: 'Bu site çerez ve analitik kullanmaz.',
    lockupAlt: 'Prompt Meister logosu',
  },
  status: {
    preview: 'Önizleme',
    soon: 'Yakında',
    untested: 'Henüz test edilmedi',
    tested: 'Test edildi',
  },
  actions: {
    copy: 'Kopyala',
    copied: 'Kopyalandı',
    copyFailed: 'Kopyalanamadı. Metni seçip elle kopyalayın.',
    copyEmail: 'Adresi kopyala',
    emailCopied: 'E-posta adresi kopyalandı',
    reset: 'Sıfırla',
    clearFilters: 'Filtreleri temizle',
    showAll: 'Tümünü göster',
    viewPrompt: 'Promptu incele',
  },
  taxonomy: {
    techniques,
    useCases,
    levels,
    techniqueHeading: 'Teknik',
    useCaseHeading: 'Kullanım alanı',
    levelHeading: 'Seviye',
    glossaryTitle: 'Etiketlerdeki teknikler ne anlama geliyor?',
    sourceLabel: 'Kaynak:',
  },
  prompt: {
    labels: promptLabels,
    purpose: 'Amaç',
    instructions: 'Talimat',
    variables: 'Değişkenler',
    whyItWorks: 'Neden işe yarar?',
    testStatus: 'Test durumu',
    lastUpdated: 'Son güncelleme',
    lastTested: 'Son test tarihi',
    modelNote: 'Model notu',
    tagsLabel: 'Etiketler',
  },
};

export default common;
