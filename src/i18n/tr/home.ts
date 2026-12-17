const home = {
  meta: {
    title: 'Prompt Meister | Yapay zekânın yeni alfabesi',
    description:
      'Prompt yazmayı öğrenin, token kullanımını azaltın ve yarım kalan projeleri yeni bir sohbete taşıyın. Hazır iş akışlarını deneyin ve .upm dosyası olarak paylaşın.',
  },
  hero: {
    title: 'Yapay zekânın yeni alfabesi',
    lead: 'Sadece sormayın, istediğiniz sonucu alın ve paylaşın.',
    intro:
      'Yapay zekâya (YZ) verdiğiniz talimata prompt denir. Bir promptun nasıl çalıştığını örneklerle öğrenin. Uzun bir işi adımlara bölün, her adımın token bütçesini ayarlayın ve sohbet sınırına ulaştığınızda projenize yeni bir sohbette devam edin.',
    primaryCta: 'İş akışlarını keşfet',
    secondaryCta: 'İlk kullanım rehberi',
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
    title: 'Bir işi bitirmek neden zorlaşıyor?',
    lead: 'Bir rapor hazırlarken ilk taslaktan son kontrole kadar aynı bilgileri tekrar tekrar yazmak zorunda kalabilirsiniz.',
    items: [
      {
        title: 'Nereden başlayacağım?',
        text: '“Bir rapor yaz” dediğinizde model hedef kitleyi, elinizdeki kaynakları veya beklediğiniz biçimi bilemez. Bir örnek üzerinden bu ayrıntıları nereye ekleyeceğinizi öğrenebilirsiniz.',
      },
      {
        title: 'Metin uzadıkça yer azalıyor',
        text: 'Modeller metni token denen küçük birimlerle işler. Aynı notları ve talimatları her adımda yeniden göndermek, yeni bilgiler için kalan alanı daraltır.',
      },
      {
        title: 'Sohbet yarıda kalıyor',
        text: 'Kullanım sınırına ulaşıp yeni bir sohbet açtığınızda önceki kararlar oraya kendiliğinden taşınmayabilir. En son neyi bitirdiğinizi ve sırada ne olduğunu yeniden anlatmanız gerekir.',
      },
    ],
  },
  approach: {
    title: 'Ne yapmak istersiniz?',
    lead: 'Bir örneği inceleyin, kendi promptunuzu hazırlayın veya devam eden projeniz için bir araç seçin.',
    items: [
      {
        id: 'library',
        title: 'Prompt Kütüphanesi',
        text: 'Bir örnek seçin. Hangi tekniğin neden işe yaradığını inceleyin ve promptu kendi işinize uyarlayın.',
      },
      {
        id: 'lab',
        title: 'Prompt Laboratuvarı',
        text: 'Rolü, hedefi ve kısıtları adım adım belirleyin. Promptunuzu farklı modellere uyarlayın ve .upm dosyası olarak indirin.',
      },
      {
        id: 'optimize',
        title: 'Token optimizasyonu',
        text: 'Tekrarları bulun, önceki ve sonraki token sayılarını karşılaştırın. Uzun metinleri bütçenize göre parçalara ayırın.',
      },
      {
        id: 'learn',
        title: 'Öğren',
        text: 'Kısa dersler ve örneklerle bir modele hangi bilgileri vermeniz gerektiğini öğrenin.',
      },
      {
        id: 'context',
        title: 'Bağlam yöneticisi',
        text: 'Kararları ve kalan görevleri bir araya getirin. Yeni bir sohbete yapıştırabileceğiniz devam metnini hazırlayın.',
      },
      {
        id: 'community',
        title: 'Topluluk',
        text: 'Başkalarının paylaştığı promptları deneyin. Kendi promptunuzu da incelemeye gönderebilirsiniz.',
      },
    ],
    link: 'Özellikleri ayrıntılı inceleyin',
  },
  pillars: {
    title: 'Çalışırken ne kazanırsınız?',
    lead: 'Bir promptu kurmayı öğrenin, tekrarları azaltın ve çalışmanızı farklı modellere taşıyın.',
    items: [
      {
        title: 'Kendi promptunuzu kurun',
        text: 'Rol, bağlam ve görev gibi parçaların yanıtı nasıl etkilediğini gördüğünüzde bir örneği yeni bir işe uyarlamak kolaylaşır.',
      },
      {
        title: 'Tekrarları azaltın',
        text: 'Bir iş akışında her adım için ayrı bir girdi bütçesi belirleyin. Bir sonraki adıma geçerken önceki yanıtın yalnızca gerekli bölümünü aktarın.',
      },
      {
        title: 'Çalışmanızı taşıyın',
        text: 'Görevleri ve bütçeleri tek bir .upm dosyasında paylaşın. Yanıtlarınızı da saklayıp kaldığınız yerden devam etmek için proje JSON’unu indirin.',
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
          'Prompt, bir yapay zekâ modeline verdiğiniz istek veya talimattır. “Üç günlük bir ders planı hazırla. Her gün 45 dakikayı geçmesin.” ifadesi hem hedefi hem de süre sınırını belirtir.',
        ],
      },
      {
        id: 'models',
        question: 'İş akışları için bir model hesabı gerekiyor mu?',
        answer: [
          'Örnek yanıtla ilk akışı hesap açmadan deneyebilirsiniz. Kendi çalışmanızda kullandığınız modelin yanıtını yapıştırabilir veya bilgisayarınızda uyumlu bir Ollama modeli varsa adımları yerel olarak çalıştırabilirsiniz.',
        ],
        link: { label: 'İlk kullanım rehberini aç' },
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
        id: 'resume',
        question: 'Sohbet limitine ulaşırsam nasıl devam ederim?',
        answer: [
          'Bağlam yöneticisine notlarınızı veya konuşmanızı ekleyin. Özeti kontrol edin, tamamlanan işleri işaretleyin ve devam metnini yeni sohbete yapıştırın. Kullandığınız hizmetin kendi kullanım sınırları geçerlidir.',
        ],
        link: { label: 'Bağlam yöneticisini aç' },
      },
      {
        id: 'data',
        question: 'Çalışmam nerede saklanıyor?',
        answer: [
          'Bağlam yöneticisinde otomatik kaydı açarsanız proje aynı tarayıcı profilinde saklanır. Bu profili kullanan kişiler kayda erişebilir. Cihaz değiştirirken veya site verilerini temizlemeden önce proje JSON’unu indirin. Hesabınıza kaydettiğiniz promptlar ayrı tutulur.',
        ],
        link: { label: 'Gizlilik politikasını oku' },
      },
      {
        id: 'contribute',
        question: 'Promptumu nasıl paylaşabilirim?',
        answer: [
          'Bir .upm dosyası indirip doğrudan paylaşabilirsiniz. Toplulukta yayımlamak için hesabınıza kaydettiğiniz promptu incelemeye gönderin. Onaylanan paylaşımlar herkese görünür. Paylaşmadan önce kişisel bilgileri çıkarın.',
        ],
        link: { label: 'Topluluğu keşfet' },
      },
    ],
  },
  closing: {
    text: 'Bir iş akışını deneyin veya görevlerinizi tek bir .upm dosyasında nasıl paylaşacağınızı öğrenin.',
    startLink: 'İlk akışımı dene',
    guideLink: '.upm rehberi',
  },
};

export default home;
