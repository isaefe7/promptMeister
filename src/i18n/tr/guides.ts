export default {
  "insert": "Örnek yanıtı kullan",
  "nav": {
    "upm": ".upm rehberi",
    "start": "İlk kullanım",
    "workflows": "İş akışları"
  },
  "navTitle": "Laboratuvar rehberleri",
  "upm": {
    "title": ".upm nedir?",
    "desc": "Evrensel Prompt Modülü (Universal Prompt Module, .upm), bir promptun görevini, kurallarını ve adımlarını tek bir metin dosyasında taşır. Dosyayı bir metin düzenleyicide açabilir, düzenleyebilir ve paylaşabilirsiniz."
  },
  "workflows": {
    "title": "İş akışı kütüphanesi",
    "desc": "Bir hedef seçin, adımları inceleyin ve akışı doğrudan Prompt Laboratuvarı’nda açın. Her adım önceki yanıtı kullanır."
  },
  "start": {
    "title": "İlk iş akışınız",
    "desc": "Bir çalışma planını üç adımda hazırlayın. Üyelik gerekmiyor. İlk denemede hazır yanıtı kullanarak bir adımdan diğerine ne aktarıldığını görebilirsiniz."
  },
  "open": "Laboratuvarda aç",
  "download": ".upm indir",
  "view": "Adımları incele",
  "steps": "adım",
  "budget": "Adım başına girdi bütçesi",
  "category": "Konu",
  "all": "Tümü",
  "categories": [
    "Öğrenme",
    "Araştırma ve yazı",
    "Proje"
  ],
  "search": "Akış ara",
  "placeholder": "Ders, rapor, proje…",
  "empty": "Eşleşen akış yok. Başka bir sözcük deneyin veya konuyu değiştirin.",
  "clear": "Filtreleri temizle",
  "why": "Nasıl çalışır?",
  "results": "akış",
  "note": "Örnek görevleri kendi konunuza göre düzenleyin. Açılan akış kendiliğinden çalışmaz. Yanıtları elle ekleyebilir veya cihazınızdaki uyumlu Ollama modelini seçebilirsiniz.",
  "sample": "Ders planı",
  "task": "Olasılık dersi için üç günlük bir çalışma planı hazırla.",
  "rule": "Her gün en fazla 45 dakika ayır.",
  "output": "Gün, konu ve alıştırma sütunlarından oluşan bir tablo ver.",
  "example": "Dosyanın içi",
  "intro": "Bir .upm dosyası yazın",
  "copy": "Örneği kopyala",
  "copied": "Kopyalandı",
  "copyFail": "Metni seçip elle kopyalayın.",
  "parts": [
    [
      "---",
      "İki ayraç arasındaki üst bilgi dosyayı tanımlar. upm sürümü tırnak içinde yazılır. id için kısa, küçük harfli bir ad seçin. name görünen addır."
    ],
    [
      "## @goal",
      "Modelin üreteceği sonucu yazın. Tek görevli bir dosyada bu başlık gereklidir."
    ],
    [
      "## @constraints",
      "Kuralları ayrı satırlara yazın. MUST zorunluluğu, MUST NOT yasağı, SHOULD tercihi belirtir."
    ],
    [
      "## @output",
      "Beklediğiniz biçimi tarif edin. Sütun adlarını vermek sonucu karşılaştırmayı kolaylaştırır."
    ],
    [
      "## @role · ## @context",
      "Bu isteğe bağlı alanlarda rolü ve gerekli arka planı tanımlayın. Değişecek metin için {{konu}} gibi bir alan kullanabilirsiniz. Değeri üst bilgide variables altında tanımlayın ve otomasyondan önce doldurun."
    ]
  ],
  "more": "Birden fazla adım",
  "multi": "Üst bilgideki steps listesi adım kimliklerini içerir. needs önceki adımı gösterir. Her adım # @step kimlik satırıyla başlar ve kendi ## @goal bölümünü içerir. Prompt Meister, x-pm-budgets alanında adımların girdi bütçelerini saklar.",
  "limits": "İş akışı içe aktarma en fazla 20 doğrusal adımı ve adım başına 4.000 karakteri destekler. Dallanma, koşullar ve açık adım referansları desteklenmez. Önceki yanıtı Laboratuvar ekler.",
  "formats": "Hangi dosyayı kaydetmeli?",
  "formatA": "İş akışını paylaşmak için .upm indirin. Akış şablonu görevleri ve bütçeleri taşır. Görev metnine yazdığınız özel bilgileri paylaşmadan önce çıkarın.",
  "formatB": "Kaldığınız yerden devam etmek için proje JSON’unu indirin. Adım sırası, girilen yanıtlar, özet ve elle saklanan sürümler bu dosyada yer alır.",
  "trouble": "Dosya açılmıyorsa",
  "help": "Kodlamayı UTF-8, uzantıyı .upm olarak kontrol edin. Dosyanın .upm.txt ile bitmediğinden emin olun. Üst bilgideki ayraçları ve @goal başlığını örnekle karşılaştırın.",
  "tutorial": [
    [
      "Akışı açın",
      "Aşağıdaki düğme üç hazır görevi Laboratuvar’a yükler. İlk görevde dersin adını ve süreyi değiştirin veya örneği olduğu gibi bırakın."
    ],
    [
      "İlk yanıtı ekleyin",
      "“Promptu hazırla” ile metni görün. “Örnek yanıt” bölümünü açıp “Örnek yanıtı kullan” düğmesine basın. Kendi çalışmanızda modelinizden gelen yanıtı kullanın."
    ],
    [
      "İkinci adımı kontrol edin",
      "“Kaydet ve ilerle” düğmesine basın. Hazırlanan yeni promptta önceki yanıtı ve alıştırma görevini bulun. Girdi bütçesi aşılırsa önceki yanıtı kısaltın veya bütçeyi artırın."
    ],
    [
      "İlerlemeyi saklayın",
      "“Projeyi JSON olarak indir” ile yedek alın. Daha sonra Bağlam yöneticisinde “.upm veya başka dosya aç” ile JSON dosyasını seçin. Aynı tarayıcıda kalacaksanız projeye ad verip otomatik kaydı açabilirsiniz."
    ]
  ],
  "demo": "Örnek yanıt",
  "demoText": "1. gün · Örnek uzayı oluşturma, 45 dakika\n2. gün · Koşullu olasılık, 45 dakika\n3. gün · Bağımsız olaylar ve tekrar, 45 dakika",
  "launch": "Ders akışını başlat",
  "back": "Tüm iş akışları",
  "sampleLabel": "Örnek dosya",
  "items": [
    {
      "title": "Üç günlük ders planı",
      "desc": "Konuyu günlere ayırıp her gün için alıştırma ve cevap anahtarı oluşturun.",
      "steps": [
        "Olasılık dersi için üç günlük bir plan yaz. Her gün en fazla 45 dakika sürsün ve tek bir öğrenme hedefi olsun.",
        "Planı koru. Her güne bir çözümlü örnek ve bir deneme sorusu ekle.",
        "Soruları kontrol et. Planı, soruları ve gerekçeli cevap anahtarını birlikte ver."
      ],
      "category": 0,
      "budget": 1800
    },
    {
      "title": "Deneme sınavı",
      "desc": "Konuları zorluk derecesi artan sorularla tekrar edin.",
      "steps": [
        "Lise düzeyinde fonksiyonlar konusunda ölçülecek beş beceri ve her biri için bir soru taslağı oluştur.",
        "Taslakları kolaydan zora beş sınav sorusuna dönüştür. Çözümleri henüz gösterme.",
        "Her soruyu çöz. Soruları, puanlama ölçütlerini ve yaygın yanlışları ayrı bölümlerde ver."
      ],
      "category": 0,
      "budget": 2400
    },
    {
      "title": "Kaynak karşılaştırması",
      "desc": "İki kaynağın ortak ve çelişen iddialarını kanıtlarıyla ayırın.",
      "steps": [
        "Şu iki kaynak metnindeki iddiaları kaynak adı ve kısa kanıtla eşleştir. Metinler eksikse dur ve iste. A metni {{kaynak_a}}\nB metni {{kaynak_b}}",
        "İddiaları ortak, çelişen ve tek kaynakta geçenler olarak ayır. Kaynak adlarını ve kanıtları koru.",
        "Yalnızca önceki kanıtlara dayanarak bir karşılaştırma tablosu ve açık sorular listesi üret."
      ],
      "category": 1,
      "budget": 4000
    },
    {
      "title": "Toplantıdan rapora",
      "desc": "Notları kararlar, sorumlular ve teslim tarihlerine dönüştürün.",
      "steps": [
        "Şu toplantı notlarından karar ve görevleri çıkar. Belirtilmeyen sorumluları ve tarihleri boş bırak. Notlar: Tasarım cuma günü hazır olacak. Deniz taslağı inceleyecek.",
        "Kararları koru. Görev, sorumlu, tarih ve eksik bilgi sütunlarıyla bir takip tablosu oluştur.",
        "Tabloyu da içeren kısa bir ekip raporu yaz. Eksik bilgileri soru olarak sona ekle."
      ],
      "category": 1,
      "budget": 2000
    },
    {
      "title": "İlk sürümü planla",
      "desc": "Bir ürün fikrini küçük, doğrulanabilir geliştirme görevlerine bölün.",
      "steps": [
        "Ücretsiz bir ders takip uygulamasının ilk sürümü için tek bir kullanıcı ihtiyacı belirle. Kapsam dışı özellikleri ayır.",
        "İhtiyacı ve kapsamı koru. Bağımlılık sırasıyla en fazla beş görev yaz ve her birine kabul ölçütü ekle.",
        "Planı gözden geçir. Her göreve bir test senaryosu ekle ve ilk uygulanacak görevi işaretle."
      ],
      "category": 2,
      "budget": 2400
    },
    {
      "title": "Yarım kalan işe devam",
      "desc": "Yeni sohbete aktarılacak kısa bir durum özeti hazırlayın.",
      "steps": [
        "Şu notları amaç, tamamlananlar ve bekleyenler olarak ayır. Varsayım ekleme. Notlar: Portfolyo sitesi hazırlıyorum. Menü bitti. Mobil görünüm henüz kontrol edilmedi.",
        "Özeti koruyup sıradaki tek işi ve bittiğini nasıl doğrulayacağımızı yaz.",
        "Yeni bir sohbete yapıştırılacak en fazla 100 kelimelik bir devam promptu üret. Amaç, durum ve doğrulama ölçütünü koru."
      ],
      "category": 2,
      "budget": 1200
    }
  ]
};
