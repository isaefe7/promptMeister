const learn = {
  meta: {
    title: 'Öğren',
    description:
      'Yapay zekâ (YZ) okuryazarlığını adım adım kazandıran yapılandırılmış öğrenme paketleri: YZ nasıl çalışır, prompt anatomisi, örnekle yönlendirme ve güvenli akıl yürütme.',
  },
  title: 'Öğren',
  lead: 'Hazır prompt kopyalamak günü kurtarır; mantığını kavramak ise her görevde ve her modelde işinize yarar. Paketler temelden ileriye doğru sırayla ilerler ve her konuyu Prompt Kütüphanesi’ndeki gerçek şablonlara bağlar.',
  notice: {
    title: 'Öğren önizlemesi: ilk dört temel paket yayında',
    body: 'Bu önizleme, YZ okuryazarlığının temel omurgasını oluşturan ilk dört paketi içerir. Paketleri sırayla okuyabilir, her paketin sonundaki karşılaştırma ve alıştırmayla öğrendiklerinizi hemen sınayabilirsiniz.',
  },
  list: {
    intro: 'İlk paketle başlayın veya öğrenmek istediğiniz adımı seçin.',
    targets: 'Hedefler ve teknikler',
    about: 'Öğrenme yolu hakkında',
    summaries: {
      'yz-nasil-yanit-uretir': 'YZ’nin neden bilgi uydurabildiğini öğrenin ve yanıtı bir kaynağa dayandırmayı deneyin.',
      'prompt-anatomisi': 'Rol, bağlam ve görev gibi altı parçayı birleştirerek tekrar kullanabileceğiniz bir prompt yazın.',
      'ornekle-yonlendirme-ve-cikti-kontrolu': 'Örneklerle istediğiniz biçimi gösterin ve yanıtı tablo ya da JSON olarak alın.',
      'akil-yurutme-degerlendirme-ve-guvenlik': 'Bir görevi adımlara bölün, sonucu ölçütlerle sınayın ve metne gizlenmiş komutları ayırt edin.',
    },
    heading: 'Öğrenme yolu',
    packageNumber: (order: string) => `Paket ${order}`,
    objectivesLabel: 'Bu pakette',
    openCta: 'Paketi aç',
    techniquesLabel: 'Ele alınan teknikler',
  },
  howToUse: {
    heading: 'Bu paketlerden en iyi nasıl yararlanırsınız?',
    steps: [
      {
        title: 'Sırayla ilerleyin',
        body: 'İlk paket YZ’nin metni nasıl ürettiğini ve neden yanıldığını anlatır; sonraki paketler bu temelin üzerine prompt parçalarını ve teknikleri kurar.',
      },
      {
        title: 'Zayıf ve güçlü promptu karşılaştırın',
        body: 'Her pakette aynı görevin belirsiz bir promptla ve yapılandırılmış bir promptla nasıl değiştiğini yan yana görürsünüz.',
      },
      {
        title: 'Kütüphanede hemen deneyin',
        body: 'Paketin sonundaki örnek prompt kartlarını açıp değişkenleri kendi işinize göre doldurarak tekniği uygulamaya dökün.',
      },
    ],
  },
  detail: {
    packageBadge: (order: string) => `Paket ${order}`,
    updated: 'Son güncelleme',
    tocTitle: 'Bu pakette',
    objectivesHeading: 'Ne öğreneceksiniz?',
    comparison: {
      tocLabel: 'Önce / sonra karşılaştırması',
      scenarioLabel: 'Senaryo',
      weakHeading: 'Zayıf prompt',
      weakIssuesHeading: 'Neden yetersiz kalır?',
      strongHeading: 'Yapılandırılmış prompt',
      strongReasonsHeading: 'Neyi değiştirdik ve neden işe yarar?',
    },
    practice: {
      tocLabel: 'Kendinizi deneyin',
      heading: 'Kendinizi deneyin',
      intro: 'Aşağıdaki örnek promptu inceleyin, ardından seçeneklerden birine tıklayarak açıklamayı açın.',
      sampleLabel: 'İncelenecek prompt',
      correctBadge: 'Doğru tespit',
      incorrectBadge: 'Tekrar düşünün',
    },
    responsible: {
      heading: 'Sorumlu kullanım notu',
    },
    techniques: {
      tocLabel: 'Teknikler ve kaynaklar',
      heading: 'Ele alınan teknikler ve birincil kaynaklar',
      sourcesHeading: 'Kaynaklar ve ileri okuma',
      sourcesIntro: 'Bu pakette anlatılan tekniklerin tanımlandığı birincil çalışmalar:',
      languageNames: {
        tr: 'Türkçe',
        en: 'İngilizce',
      },
    },
    related: {
      tocLabel: 'Örnek promptlar',
      heading: 'Prompt Kütüphanesi’nde uygulayın',
      intro: 'Bu paketteki ilkeleri doğrudan kullanan prompt şablonları:',
      libraryCta: 'Tüm kütüphaneyi incele',
    },
    pager: {
      label: 'Paket geçişi',
      previous: 'Önceki paket',
      next: 'Sonraki paket',
      backToAll: 'Tüm paketlere dön',
    },
  },
};

export default learn;
