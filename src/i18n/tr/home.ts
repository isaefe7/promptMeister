const home = {
  meta: {
    title: 'Prompt Meister | Yapay zekânın yeni alfabesi',
    description:
      'Yapay zekâ (YZ) ile konuşmanın mantığını öğrenin: promptların neden işe yaradığını anlatan, Türkçe ve modelden bağımsız bir öğrenme projesi.',
  },
  hero: {
    title: 'Yapay zekânın yeni alfabesi',
    lead: 'Sadece sormayın, istediğiniz sonucu alın ve paylaşın.',
    intro:
      'Bu sitede yapay zekâ (YZ) derken, yazdığınız metne yanıt üreten sohbet ve dil modellerini kastediyoruz. Bu modellere yazdığınız isteğe ya da talimata prompt denir. Burada hazır prompt ezberlemek yerine, iyi bir promptun hangi parçalardan oluştuğunu ve her parçanın neden işe yaradığını öğrenirsiniz.',
    primaryCta: 'Kütüphaneyi incele',
    secondaryCta: 'Özellikleri gör',
  },
  anatomy: {
    title: 'Bir promptun anatomisi',
    intro:
      "İyi bir prompt, her biri ayrı bir işi gören parçalardan oluşur. Aşağıdaki örnekte bir öğrenci, yaklaşan sınavı için YZ'den bir çalışma planı istiyor.",
    caption: 'Örnek prompt: sınav için çalışma planı',
    legend: {
      token: '{{ }}',
      text: 'Süslü parantez içindeki alanlar değişkendir: promptu kullanırken bunların yerine kendi bilgilerinizi yazarsınız.',
    },
    controlsLabel: 'Parçalar',
    hint: 'Bir parça seçin: panelde vurgulanır, ne işe yaradığı burada görünür.',
    allShown: 'Tüm parçalar gösteriliyor.',
    explanationsTitle: 'Parçalar ne işe yarar?',
    parts: [
      {
        id: 'rol',
        label: 'Rol',
        lines: ['Sen, üniversite öğrencilerine sınav hazırlığında yardım eden deneyimli bir eğitim koçusun.'],
        explanation: 'Modelin hangi uzmanlıkla ve hangi tonda yanıt vereceğini belirler.',
      },
      {
        id: 'baglam',
        label: 'Bağlam',
        lines: [
          '{{ders}} dersinin final sınavına {{gün_sayısı}} gün kaldı. Hafta içi günde en fazla iki saat ayırabiliyorum. En çok zorlandığım konu {{zor_konu}}.',
        ],
        explanation: 'Durumunuzu anlatır; böylece plan herkese uyan bir şablon yerine size göre kurulur.',
      },
      {
        id: 'gorev',
        label: 'Görev',
        lines: [
          'Sınava kadar her gün için bir çalışma planı hazırla. Zorlandığım konuya daha fazla zaman ayır ve son günü genel tekrara bırak.',
        ],
        explanation: 'Modelden tam olarak ne istediğinizi ve hangi öncelikle istediğinizi tek yerde söyler.',
      },
      {
        id: 'ornek',
        label: 'Örnek',
        lines: ['Planın her satırı şuna benzesin:', '| 3. gün | {{zor_konu}} | 90 dk | Konu özetini çıkar, 15 soru çöz |'],
        explanation:
          'Tek bir örnek satır, beklediğiniz ayrıntı düzeyini uzun açıklamalardan daha net gösterir; bu tekniğe az örnekli prompt (few-shot prompting) denir.',
      },
      {
        id: 'kisitlar',
        label: 'Kısıtlar',
        lines: [
          '- Günlük çalışma süresi iki saati geçmesin.',
          '- Her hafta en az bir gün dinlenmeye ayrılsın.',
          '- Dersin konularını bilmiyorsan uydurma, önce bana sor.',
        ],
        explanation: 'Sınırları çizer ve bilgi eksik olduğunda modelin uydurmak yerine size sormasını sağlar.',
      },
      {
        id: 'cikti',
        label: 'Çıktı formatı',
        lines: [
          'Gün, Konu, Süre ve Yapılacak iş sütunlarından oluşan bir tablo yaz. Tablonun altına en fazla üç maddelik kısa bir öneri listesi ekle.',
        ],
        explanation:
          'Yanıtın yapısını önceden belirler, böylece sonucu okumak ve yeniden kullanmak kolaylaşır; bu tekniğe yapılandırılmış çıktı (structured output) denir.',
      },
    ],
  },
  problems: {
    title: "YZ'den istediğiniz sonucu almak neden zor?",
    lead: 'Çoğu zaman sorun modelde değil, isteği nasıl yazdığımızda. Üç engel öne çıkıyor.',
    items: [
      {
        title: 'Hazır prompt, mantığı öğretmiyor',
        text: 'Başkasının promptunu kopyalamak bir kez işe yarayabilir. Ama neden işe yaradığını bilmezseniz yeni bir işte yine baştan başlarsınız: balığı hazır almak, balık tutmayı öğrenmenin yerini tutmaz.',
      },
      {
        title: 'Deneme-yanılma pahalı',
        text: 'İsteği, sonuç istediğiniz gibi çıkana kadar yeniden yazmak zaman alır. Ücretli araçlarda her yeni deneme kullanım kredisi de harcar.',
      },
      {
        title: 'Ortak bir dil yok',
        text: 'Her model için ayrı ipuçları dolaşıyor ve bir modelde öğrendiğiniz şey ötekine kolayca taşınmıyor. Bu dağınıklığa Kule-i Babil sorunu diyoruz.',
      },
    ],
  },
  approach: {
    title: 'Ezber değil, mantık',
    lead: 'Hazır prompt dağıtmak yerine, iyi bir promptun neden işe yaradığını öğretmeyi amaçlıyoruz. Bunu altı bölümle yapmayı planlıyoruz; şu an Prompt Kütüphanesi, Öğren, Prompt Laboratuvarı ve Topluluk önizleme olarak yayında.',
    items: [
      {
        id: 'library',
        title: 'Prompt Kütüphanesi',
        text: 'Kategorilere ayrılmış promptlar. Her birinde hangi tekniğin kullanıldığı ve promptun neden işe yaradığı açıklanır.',
      },
      {
        id: 'lab',
        title: 'Prompt Laboratuvarı',
        text: 'Kendi promptunuzu kod yazmadan, doğrudan tarayıcıda adım adım iyileştireceğiniz çalışma alanı.',
      },
      {
        id: 'arena',
        title: 'Arena',
        text: 'Aynı promptun farklı modellerdeki çıktılarını, aynı girdi ve eşdeğer ayarlarla yan yana karşılaştıracağınız alan.',
      },
      {
        id: 'learn',
        title: 'Öğren',
        text: 'YZ ile konuşmanın mantığını adım adım anlatan, öğretim tasarımıyla hazırlanmış yapılandırılmış paketler.',
      },
      {
        id: 'qa',
        title: 'Soru-Cevap',
        text: 'Takıldığınız yerde topluluktan destek alacağınız, YZ eğitimine odaklı bir soru ve yanıt alanı.',
      },
      {
        id: 'community',
        title: 'Topluluk',
        text: 'Laboratuvar’da hazırladığınız promptları paylaştığınız, yönetici onayından sonra herkesin görebildiği alan. Sürüm geçmişi ve katkı önerileri yakında.',
      },
    ],
    link: 'Özellikleri ayrıntılı inceleyin',
  },
  pillars: {
    title: 'Üç değer sütunu',
    lead: 'Yaptığımız her işi bu üç ilkeye göre tartıyoruz.',
    items: [
      {
        title: 'Sürdürülebilir AI Okuryazarlığı',
        text: 'Tek seferlik tarifler yerine kalıcı bir beceri: bir promptu parçalarına ayırmayı ve neden işe yaradığını anlamayı öğrenirsiniz. Araçlar değişse de bu YZ okuryazarlığı sizde kalır.',
      },
      {
        title: 'Hız ve Maliyet Tasarrufu',
        text: 'İyi kurulmuş bir prompt, istediğiniz sonuca daha az denemeyle ulaşmanıza yardım eder. Daha az deneme, daha az zaman ve daha az kullanım kredisi demektir.',
      },
      {
        title: 'Model Agnostik Standardizasyon',
        text: 'Model agnostik, belirli bir modele ya da sağlayıcıya bağlı olmayan demektir. Öğrettiğimiz kalıplar tek bir araca göre değil, farklı modellerde aynı mantıkla kullanılabilecek biçimde hazırlanır.',
      },
    ],
  },
  library: {
    title: "Prompt Kütüphanesi'nden seçmeler",
    lead: 'Her prompt, ne işe yaradığını ve neden işe yaradığını anlatan açıklamalarla gelir. Önizlemedeki promptlar henüz test edilmedi.',
    leadTested:
      'Her prompt, ne işe yaradığını ve neden işe yaradığını anlatan açıklamalarla gelir. Test edilenler, tüm çıktılarıyla birlikte kayıtlı kanıt taşır.',
    empty: 'Şu an öne çıkarılmış bir prompt yok. Tüm promptları kütüphanede bulabilirsiniz.',
    link: 'Tüm promptları gör',
  },
  faq: {
    title: 'Sık sorulan sorular',
    items: [
      {
        id: 'what',
        question: 'Prompt nedir?',
        answer: [
          'Prompt, bir YZ modeline yazdığınız istek ya da talimattır. Ne istediğinizi, hangi bağlamda ve hangi biçimde istediğinizi ne kadar açık yazarsanız, aldığınız yanıt o kadar isabetli olur. Sayfanın başındaki örnekte iyi bir promptun parçalarını tek tek inceleyebilirsiniz.',
        ],
      },
      {
        id: 'models',
        question: 'Promptlar hangi modellerle çalışır?',
        answer: [
          'Promptlar tek bir modele göre değil, genel ilkelere göre yazılır; bu ilkeleri metinle çalışan sohbet modellerinin çoğunda aynı mantıkla uygulayabilirsiniz. Bir modele özgü bir ipucu gerektiğinde, prompt sayfasında ayrıca “Model notu” başlığıyla belirtilir.',
          'Çıktılar modelden modele değişebilir. Önemli işlerde sonucu mutlaka kendiniz kontrol edin.',
        ],
      },
      {
        id: 'tested',
        question: 'Promptlar test edildi mi?',
        answer: [
          'Henüz hayır. Önizlemedeki promptların hiçbiri şu an test edilmiş değil; bu yüzden kartlarda “Henüz test edilmedi” yazıyor.',
          '“Test edildi” rozeti yalnızca kayıtlı bir kanıt olduğunda gösterilecek: modelin adı ve sürümü, kullanılan ayarlar (parametreler), test tarihi, birden çok çalıştırma ve sonuç. Son test tarihi her zaman görünecek; model değiştiğinde test yenilenecek.',
        ],
      },
      {
        id: 'schedule',
        question: 'Arena, Soru-Cevap ve Topluluk ne zaman açılacak?',
        answer: [
          'Henüz bir tarih yok. Prompt Kütüphanesi, Öğren, Prompt Laboratuvarı ve Topluluk önizlemeleri yayında; diğer iki bölüm “Yakında” olarak işaretli ve hazır olana kadar çalışıyormuş gibi gösterilmeyecek.',
        ],
        link: {
          before: 'Nasıl çalışacaklarını ',
          label: 'Özellikler',
          after: ' sayfasında okuyabilirsiniz.',
        },
      },
      {
        id: 'data',
        question: 'Verilerim toplanıyor mu?',
        answer: [
          'Bu site çerez ve analitik kullanmaz. Siteyi kullanmak için hesap açmanız gerekmez; hesap açarsanız kayıtta verdiğiniz ad, e-posta ve parola ile güvenlik için giriş zamanları ve IP adresi gibi teknik kayıtlar işlenir; oturum bilgisi de yalnızca giriş yaptığınızda tarayıcınızda saklanır. Kütüphanedeki arama ve filtreler yalnızca tarayıcınızda çalışır. Prompt Laboratuvarı’na yazdıklarınız yalnızca tarayıcınızda işlenir; giriş yapıp kaydetmeyi seçerseniz hesabınızda saklanır ve yalnızca size görünür. Sayfaları açtığınızda barındırma hizmeti IP adresi gibi teknik erişim kayıtları tutabilir; bu kayıtlar yalnızca sitenin güvenliği ve işletimi için kullanılır.',
        ],
        link: {
          before: 'Barındırma hizmetinin tuttuğu teknik kayıtlar dahil ayrıntılar için ',
          label: 'Gizlilik Politikası',
          after: ' sayfasına bakın.',
        },
      },
      {
        id: 'contribute',
        question: 'Nasıl katkı verebilirim?',
        answer: [
          'Şimdilik e-postayla. Bir prompt öneriniz, bir düzeltmeniz ya da bir fikriniz varsa bize yazın. Topluluk bölümü açıldığında katkılar doğrudan site üzerinden yapılabilecek.',
        ],
        link: {
          before: 'E-posta adresimizi ve yazabileceğiniz konuları ',
          label: 'İletişim',
          after: ' sayfasında bulabilirsiniz.',
        },
      },
    ],
  },
  closing: {
    text: 'Kütüphanedeki bir promptu inceleyerek başlayın ya da aklınızdaki soruyu bize yazın.',
    libraryLink: 'Promptları incele',
    contactLink: 'Bize yaz',
  },
};

export default home;
