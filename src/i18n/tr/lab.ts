import type { LabCheckId, LabCheckStatus } from '../../lib/prompt-lab';

const checks: Record<LabCheckId, Record<LabCheckStatus, string>> = {
  taskPresent: {
    pass: 'Görev adımları tanımlı.',
    tip: 'Görev adımlarını ekleyin.',
    warn: 'Henüz görev yazılmadı: modelin ne yapacağını en az bir adımla belirtin.',
  },
  roleAndContext: {
    pass: 'Rol ve bağlam birlikte tanımlı.',
    tip: 'Rol ve bağlamı doldurmak yanıtın tonunu ve okuyucu düzeyini sabitler.',
    warn: 'Rol veya bağlam eksik.',
  },
  outputFormat: {
    pass: 'Çıktı formatı belirtilmiş.',
    tip: 'Çıktı formatı ekleyin (ör. başlıklar, tablo sütunları veya JSON şeması).',
    warn: 'Çıktı formatı eksik.',
  },
  exitPath: {
    pass: 'Bilgi eksikliği için çıkış yolu tanımlı.',
    tip: 'Çıkış yolu ekleyin ("Bilgi metinde yoksa tahmin etme, belirt"): uydurma yanıt riskini azaltır.',
    warn: 'Çıkış yolu eksik.',
  },
  inputDelimiters: {
    pass: 'Girdi alanı ayraçlarla (etiket, üçlü tırnak veya kod bloğu) talimattan ayrılmış.',
    tip: 'Girdiyi ayraç içine alın.',
    warn: 'Girdi ayraçsız görünüyor: dış metni <girdi>…</girdi> gibi etiketlerle sararak prompt enjeksiyonu riskini azaltın.',
  },
  positiveConstraints: {
    pass: 'Kısıtlar ne yapılacağını da gösteren kurallar içeriyor.',
    tip: 'Kısıtlarda yalnızca "yapma / kullanma" demek yerine beklediğiniz ölçütü pozitif olarak yazın (ör. "en fazla 120 kelime").',
    warn: 'Kısıtlar belirsiz.',
  },
  brokenBraces: {
    pass: 'Değişken parantezleri dengeli.',
    tip: 'Değişken parantezlerini kontrol edin.',
    warn: 'Eşleşmeyen süslü parantez var: değişkenleri {{değişken_adı}} biçiminde ikişer parantezle yazın.',
  },
  sensitivePattern: {
    pass: 'E-posta ya da anahtar kalıbı görülmedi.',
    tip: 'Kişisel verileri kontrol edin.',
    warn: 'Metinde e-posta adresi veya API anahtarına benzeyen bir ifade var; bir YZ aracına yapıştırmadan önce kişisel ve gizli bilgileri çıkarın.',
  },
};

const lab = {
  meta: {
    title: 'Prompt Laboratuvarı',
    description:
      'Kendi promptunuzu rol, bağlam, görev, örnek, kısıt, çıktı formatı ve çıkış yolu parçalarıyla tarayıcıda kurun, kalite kontrol listesinden geçirin ve indirin.',
  },
  title: 'Prompt Laboratuvarı',
  lead: 'Kendi promptunuzu parça parça kuracağınız ve eksik kalan noktaları anında göreceğiniz çalışma alanı. Sıfırdan başlayabilir ya da Prompt Kütüphanesi’ndeki bir şablonu yükleyip kendi işinize uyarlayabilirsiniz.',
  notice: {
    title: 'Tarayıcı içi önizleme: verileriniz hiçbir yere gönderilmez',
    body: 'Bu çalışma alanında yazdıklarınız yalnızca açık olan tarayıcı sekmesinde işlenir; hiçbir sunucuya gönderilmez ve kaydedilmez. Sayfayı kapatmadan önce promptunuzu kopyalayın ya da Markdown (.md) dosyası olarak indirin. Çoklu model denemesi (Arena bağlantısı) yakında eklenecek.',
  },
  noJs: {
    body: 'Prompt Laboratuvarı tarayıcıda etkileşimli çalıştığı için JavaScript gerektirir. Hazır şablonları incelemek için Prompt Kütüphanesi’ne, ilkeleri okumak için Öğren bölümüne geçebilirsiniz.',
    libraryCta: 'Kütüphaneyi incele',
    learnCta: 'Öğren paketlerine git',
  },
  starter: {
    label: 'Başlangıç şablonu',
    blankOption: 'Boş çalışma alanı (sıfırdan kur)',
    loadButton: 'Şablonu yükle',
    clearButton: 'Tümünü temizle',
    loadedAnnouncement: (name: string) => `"${name}" şablonu çalışma alanına yüklendi.`,
    clearedAnnouncement: 'Çalışma alanı temizlendi.',
  },
  fields: {
    heading: 'Prompt parçaları',
    title: {
      label: 'Şablon başlığı (isteğe bağlı)',
      hint: 'İndireceğiniz .md dosyasının başlığı ve dosya adı olarak kullanılır.',
      placeholder: 'ör. Haftalık rapor özeti',
    },
    role: {
      label: 'Rol',
      hint: 'Modelin hangi uzmanlıkla ve hangi tonda yanıt vereceğini yazın.',
      placeholder: 'ör. Sen, karmaşık teknik metinleri sadeleştiren deneyimli bir editörsün.',
    },
    context: {
      label: 'Bağlam',
      hint: 'Yanıtı kim okuyacak, hangi arka plan bilgisi geçerli ve amaç ne?',
      placeholder: 'ör. Özeti teknik olmayan proje paydaşları okuyacak. Değişkenler için {{hedef_kitle}} biçimini kullanabilirsiniz.',
    },
    instructions: {
      label: 'Görev adımları',
      hint: 'Her satıra bir adım yazın; çıktıda otomatik numaralandırılır. Eylem fiilleriyle başlayın.',
      placeholder: 'Metindeki ana sorunu tek cümleyle tanımla.\nÖnerilen çözümleri en fazla üç maddede özetle.',
    },
    examples: {
      heading: 'Örnekler (isteğe bağlı — az örnekli prompt / few-shot)',
      hint: 'Beklediğiniz biçimi sözle anlatmak zorlaştığında bir ya da birkaç örnek girdi-çıktı çifti ekleyin.',
      inputLabel: (index: string) => `${index}. örnek girdi`,
      outputLabel: (index: string) => `${index}. örnek çıktı`,
      add: 'Örnek ekle',
      remove: 'Örneği kaldır',
    },
    constraints: {
      label: 'Kısıtlar (isteğe bağlı)',
      hint: 'Her satıra bir sınır yazın; çıktıda madde işaretli listeye dönüşür. "Yapma" yerine ölçülebilir pozitif kurallar seçin.',
      placeholder: 'Toplam 120 kelimeyi geçme.\nYalnızca verilen metindeki rakamları kullan.',
    },
    outputFormat: {
      label: 'Çıktı formatı',
      hint: 'Başlıkları, tablo sütunlarını ya da JSON şemasını açıkça tanımlayın.',
      placeholder: 'ör. "Özet" ve "Açık sorular" başlıklı iki kısa bölüm yaz.',
    },
    exitPath: {
      label: 'Bilgi yoksa (çıkış yolu)',
      hint: 'Bilgi eksik ya da belirsiz olduğunda modelin tahmin yerine ne yapacağını söyleyin.',
      placeholder: 'ör. Metinde yanıt yoksa tahmin yürütme; "Verilen metinde bu bilgi yer almıyor." yaz.',
    },
    input: {
      label: 'Girdi alanı (isteğe bağlı)',
      hint: 'İşlenecek metni veya {{değişken}} yer tutucusunu etiketler içine yerleştirin.',
      placeholder: '<metin>\n{{metin}}\n</metin>',
      wrapButton: '<girdi> etiketine al',
      defaultTag: 'girdi',
    },
  },
  output: {
    heading: 'Birleştirilmiş prompt',
    empty: 'Soldaki alanları doldurdukça yapılandırılmış promptunuz burada oluşur.',
    stats: '{chars} karakter · ~{tokens} yaklaşık token',
    tokenNote: 'Token sayısı yaklaşık bir tahmindir; kesin sayı kullandığınız modele göre değişir.',
    copy: 'Promptu kopyala',
    copied: 'Kopyalandı',
    copyFailed: 'Kopyalanamadı. Metni seçip elle kopyalayın.',
    download: 'Markdown (.md) indir',
    variablesHeading: 'Algılanan {{değişkenler}}',
    noVariables: 'Henüz {{değişken}} tanımlamadınız. Tekrar kullanacağınız kısımları {{örnek}} biçiminde yazabilirsiniz.',
  },
  checklist: {
    heading: 'Kalite ve güvenlik kontrol listesi',
    intro: 'Kurallar yazdığınız metni tarayıcınızda denetler; yapay zekâ puanlaması değil, şeffaf yapı kontrolüdür.',
    statusLabels: {
      pass: 'Tamam',
      tip: 'Öneri',
      warn: 'Dikkat',
    } satisfies Record<LabCheckStatus, string>,
    checks,
  },
};

export default lab;
