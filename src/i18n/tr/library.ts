const library = {
  meta: {
    title: 'Prompt Kütüphanesi',
    description:
      'Neden işe yaradığını anlatan, tekniğe, kullanım alanına ve seviyeye göre ayrılmış Türkçe promptlar.',
  },
  title: 'Prompt Kütüphanesi',
  lead:
    'Prompt, yapay zekâya (YZ) ne istediğinizi anlatan talimat metnidir. Buradaki her prompt hem kullanıma hazır bir kalıp sunar hem de neden işe yaradığını açıklar; böylece mantığını kendi işlerinize taşıyabilirsiniz.',
  notice: {
    title: 'Bu bir önizleme',
    body:
      'Kütüphanedeki promptlar henüz test edilmedi. "Test edildi" rozeti yalnızca kayıtlı kanıtla gösterilecek: model ve sürümü, parametreler (yanıtı etkileyen ayarlar), tarih, birden çok çalıştırma ve sonuç.',
    bodyTested:
      '"Test edildi" rozetini taşıyan promptlar kayıtlı kanıtla test edildi; diğerleri henüz test edilmedi. Her testin modeli ve sürümü, parametreleri, tarihi, gönderilen prompt, tüm çıktıları ve sonucu prompt sayfasında görünür.',
  },
  filters: {
    guide: 'Başlangıç önerileri ve teknik sözlüğü',
    advanced: 'Teknik ve sıralama',
    formLabel: 'Promptları arayın ve süzün',
    search: 'Ara',
    searchHint: 'Başlıkta, açıklamada ve etiketlerde arar. Türkçe karakter yazmanız gerekmez.',
    searchPlaceholder: 'ör. özet, tablo, öğrenci',
    technique: 'Teknik',
    allTechniques: 'Tüm teknikler',
    useCase: 'Kullanım alanı',
    allUseCases: 'Tüm alanlar',
    level: 'Seviye',
    allLevels: 'Tümü',
    sort: 'Sıralama',
    sortLevel: 'Seviyeye göre',
    sortTitle: "A'dan Z'ye",
    testedOnly: 'Yalnızca test edilenler',
    clear: 'Filtreleri temizle',
  },
  start: {
    heading: 'Önerilen başlangıç sırası',
    intro:
      'Prompt yazmaya yeni başlıyorsanız başlangıç seviyesindeki promptlarla bu sırayla ilerleyin. Sıra, en temel teknikten başlar.',
  },
  results: {
    heading: 'Promptlar',
    /** {total} and {shown} are filled in on the server and in the browser. */
    summaryAll: '{total} prompt gösteriliyor.',
    summaryFiltered: '{total} prompttan {shown} tanesi gösteriliyor.',
    emptyTitle: 'Eşleşen prompt bulunamadı.',
    emptyBody: 'Daha genel bir kelime deneyin ya da filtreleri temizleyin.',
  },
  detail: {
    tagsHeading: 'Etiketler',
    updated: 'Son güncelleme',
    purpose: 'Amaç',
    workbench: {
      heading: 'Promptu kişiselleştirin',
      intro:
        'Prompt, yapay zekâya (YZ) verdiğiniz talimat metnidir. Bu promptun size göre değişen kısımları değişkenlerdir: alanları doldurdukça aşağıdaki metin güncellenir, boş bıraktıklarınız süslü parantez içinde kalır.',
      introNoJs:
        'Prompt, yapay zekâya (YZ) verdiğiniz talimat metnidir. Bu promptun size göre değişen kısımları süslü parantez içindeki değişkenlerdir. Metni kopyaladıktan sonra bu kısımları kendi bilgilerinizle değiştirin.',
      noVariables: 'Bu promptta doldurulacak değişken yok; olduğu gibi kullanabilirsiniz.',
      variablesHeading: 'Değişkenler',
      exampleLabel: 'Örnek:',
      fillExamples: 'Örnekleri kullan',
      reset: 'Alanları temizle',
      promptHeading: 'Prompt',
      characters: '{count} karakter',
      copy: 'Promptu kopyala',
      copied: 'Kopyalandı',
      copyFailed: 'Kopyalanamadı. Metni seçip elle kopyalayın.',
      placeholderNote:
        'Kopyalamadan önce süslü parantez içinde kalan değişken olup olmadığını kontrol edin.',
      transfer: 'Doldurduğum haliyle yeni sekmede aç',
      transferError: 'Aktarım tamamlanamadı. Yeni sekmelere izin verip tekrar deneyin.',
      openInArena: 'Arena’da karşılaştır',
      openInLab: 'Şablonu Laboratuvar’da aç',
    },
    why: {
      heading: 'Neden işe yarar?',
      techniquesHeading: 'Kullanılan teknikler',
    },
    anatomy: {
      heading: 'Promptun parçaları',
      intro:
        'Her parça modele farklı bir şey söyler. Kendi promptlarınızı yazarken aynı iskeleti kullanabilirsiniz.',
      exampleInput: 'Örnek girdi',
      exampleOutput: 'Örnek çıktı',
      parts: {
        purpose: {
          label: 'Amaç',
          help: 'Bu promptla ne elde etmek istediğinizi özetler. Modele değil, size yol gösterir.',
        },
        role: {
          label: 'Rol',
          help: 'Modelin hangi bakış açısıyla ve hangi tonla yanıt vereceğini belirler.',
        },
        context: {
          label: 'Bağlam',
          help: 'Görevi etkileyen arka plan bilgisidir: kim okuyacak, ne biliniyor, ne amaçlanıyor.',
        },
        instructions: {
          label: 'Talimat',
          help: 'Modelin izleyeceği adımlardır. Sıralı adımlar yanıtın iskeletini sabitler.',
        },
        examples: {
          label: 'Örnekler',
          help: 'Beklenen girdi ve çıktıyı gösterir. Model biçimi ve mantığı örneklerden çıkarır.',
        },
        constraints: {
          label: 'Kısıtlar',
          help: 'Uzunluk, ton ve kapsam sınırlarıdır. Neyi yapmamasından çok neyi yapmasını söylemek daha iyi sonuç verir.',
        },
        outputFormat: {
          label: 'Çıktı formatı',
          help: 'Yanıtın biçimini tanımlar: başlıklar, liste, tablo ya da JSON (yapılandırılmış veri biçimi).',
        },
        exitPath: {
          label: 'Bilgi yoksa (çıkış yolu)',
          help: 'Model emin olmadığında ne yapacağını söyler; uydurmak yerine bunu belirtmesini ya da soru sormasını sağlar.',
        },
        input: {
          label: 'Girdi',
          help: 'Sizin vereceğiniz metindir. Etiketlerle talimattan ayrılır, böylece metnin içindeki ifadeler talimat gibi okunmaz.',
        },
      },
    },
    tests: {
      heading: 'Test durumu',
      untested: 'Bu prompt henüz test edilmedi.',
      willRecord: 'Test edildiğinde burada şunlar yer alacak:',
      recordItems: [
        'Modelin adı ve sürümü',
        'Kullanılan parametreler, yani yanıtı etkileyen ayarlar; örneğin sıcaklık (temperature), yanıtların ne kadar değişken olacağını belirler',
        'Testin tarihi',
        'Çalıştırma sayısı; tek bir çıktı kanıt sayılmaz, en az iki çalıştırma gerekir',
        'Sonuç: çalıştı, çalışmadı ya da bazen çalıştı',
      ],
      reTest: 'Model güncellendiğinde prompt yeniden test edilir ve son test tarihi burada görünür.',
      tableCaption: 'Kayıtlı testler',
      columns: {
        model: 'Model',
        version: 'Sürüm',
        date: 'Tarih',
        parameters: 'Parametreler',
        runs: 'Çalıştırma',
        result: 'Sonuç',
        notes: 'Not',
      },
      results: {
        ok: 'Çalıştı',
        'not-ok': 'Çalışmadı',
        'sometimes-ok': 'Bazen çalıştı',
      },
      lastTested: 'Son test tarihi',
      providers: {
        anthropic: 'Anthropic',
        gemini: 'Google Gemini',
        ollama: 'Ollama (yerel açık model)',
        openai: 'OpenAI',
      },
      showRun: '{model} için girdiyi ve {count} çıktıyı göster',
      sentPrompt: 'Gönderilen prompt',
      runHeading: 'Çalıştırma {n}',
      tokens: 'girdi {input} / çıktı {output} token',
      tokenHint: 'Token, modelin metni böldüğü küçük parçalardır.',
      finish: 'bitiş: {reason}',
      truncated: 'Çıktı uzunluk sınırında kesildi.',
      emptyOutput: 'Model boş yanıt döndürdü.',
      stale: 'Bu test promptun önceki bir sürümüyle yapıldı; rozete sayılmaz.',
      notSent: 'Gönderilmeyen ayarlarda sağlayıcının varsayılanı kullanıldı.',
      outputLabel: '{model}, çalıştırma {n} çıktısı',
    },
    modelNotes: {
      heading: 'Model notu',
      intro: 'Modele özgü ipuçları. Yukarıdaki ilke tüm modellerde aynı kalır.',
    },
    cautions: {
      heading: 'Kullanmadan önce',
      general:
        'Yapay zekâ akıcı ama yanlış yanıtlar üretebilir. Çıktıyı doğrulamadan kullanmayın ve prompta kişisel veri ya da gizli bilgi eklemeyin.',
    },
    sources: {
      heading: 'Kaynaklar ve ileri okuma',
      intro: 'Bu prompttaki tekniklerle ilgili makaleler, standartlar ve başvuru kaynakları. Sayfadaki metin özgündür.',
      languageNames: { tr: 'Türkçe', en: 'İngilizce' },
    },
    related: {
      heading: 'Benzer promptlar',
    },
    backToLibrary: 'Kütüphaneye dön',
  },
};

export default library;
