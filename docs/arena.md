# Arena yerel geliştirme

19 Aralık 2026 sürümünde bulut bağlantısı varsayılan olarak kapalıdır. Canlı Supabase geçmişindeki 14 sürüm korunur. 20261227173000_arena_quota.sql ve 20261227180000_arena_budget.sql yalnızca yerel geliştirme için eklendi.

## Ücretsiz ve bağlantısız kontrol

1. `npm ci` ve `npm run build` çalıştırın. Worker testleri sahte sağlayıcı ve Auth yanıtlarını kullanır. PGlite, 16 geçişi bellekte çalıştırıp yetkileri ve kota sınırlarını denetler.
2. `npm run test:browser` ile iki dilde Kütüphane aktarımını, elle karşılaştırmayı, yerel model akışını ve oturumsuz bulut ekranını kontrol edin. Tarayıcı testinde tüm dış istekler engellenir veya taklit edilir.
3. `npm run preview:worker` ile http://127.0.0.1:8787/tr/prompt-laboratuvari/#arena adresini açın. `npm run preview` yalnızca statik sayfaları sunar. Worker yapılandırılmadığında /api/arena/ HTTP 503 döndürür.

## Yapılandırma

Yerel Supabase kullanırken proje şemasının ön koşulları için [işletim notlarına](operations.md) bakın. Yerel istemci derlemesinde PM_DEV_SUPABASE_URL ve PM_DEV_SUPABASE_ANON_KEY aynı yerel projeyi göstermelidir. İşlem öncesinde derlemeyi yenileyin.

Worker değişkenleri için .dev.vars.example dosyasını örnek alın. .dev.vars Git dışında kalır. ARENA_SUPABASE_URL alanına sondaki eğik çizgi olmadan yerel adresi, ARENA_SUPABASE_ANON_KEY alanına anonim veya yayımlanabilir anahtarı yazın. service_role kullanılmaz. API anahtarlarını PUBLIC_ önekli değişkenlere veya tarayıcıya koymayın.

Her sağlayıcı için bir model kimliği ve bir sunucu anahtarı gerekir. En az iki sağlayıcı ve ARENA_ENABLED=true gerektiğinden boş yapılandırma dış istek yapmaz. Gerçek anahtarlarla gönderim ücretli olabilir. Yerel geliştirme izni canlı dağıtımı, gerçek anahtar kullanmayı veya ücretli çalıştırmayı kapsamaz.

## İstek akışı

GET /api/arena/ yalnızca yapılandırılmış model adlarını ve ayarları döndürür. POST aynı kökenden gelen JSON içinde prompt ve iki farklı sağlayıcı/model kimliği bekler. Kullanıcı oturumu Authorization başlığından doğrulanır. Supabase reserve_arena(p_microusd) fonksiyonu kişisel kotayı ve ortak bütçeyi tek işlemde günceller. Doğrulanmış hesap başına UTC gününde 5 karşılaştırma ve 30 saniye aralık uygulanır. Her karşılaştırma iki sağlayıcı isteği başlatabilir. İptal ve hatalarda kota otomatik iade edilmez.

İki bulut isteği aynı metin ve 1024 çıktı tokenı sınırıyla çalışır. [Haiku 5.5](https://platform.claude.com/docs/en/models/haiku-5-5/migration-guide) sıcaklık parametresini desteklemediği için bulutta sağlayıcıların varsayılanları kullanılır. Yerel Ollama sıcaklığı 0,2 olarak kalır. En fazla 6000 UTF-16 kod birimi ve 32 KiB JSON kabul edilir. Ayarı reddeden model için otomatik tekrar yoktur. Sağlayıcı hataları ve yarım kalan yanıtlar ayrı gösterilir. API anahtarları, oturum belirteçleri ve promptlar uygulama günlüklerine yazılmaz.

## Ortak günlük bütçe

Varsayılan sınır sıfırdır. Günlük tutar yalnızca veritabanı yöneticisi tarafından pm_internal.arena_budget satırında belirlenir. daily_limit ve reserved alanları mikro ABD doları cinsindendir. Örneğin 1.000.000 birim 1 ABD dolarıdır. Sınırı sıfıra indirmek yeni çağrıları durdurur. Gün değiştiğinde ilk başarılı istekte sayaç UTC esasına göre yenilenir.

Yerel yapılandırmada rastgele 32 baytlık bir anahtarın 64 küçük harfli onaltılık karakterden oluşan gösterimini .dev.vars içinde ARENA_BUDGET_KEY olarak kullanın. Bu metnin UTF-8 baytlarının SHA-256 özetini worker_key_hash alanına bytea türünde yazın. Ham anahtarı SQL komutuna, kaynak koduna veya günlüklere eklemeyin. Worker bu anahtarı yalnızca Supabase kota isteğine x-arena-key başlığıyla ekler. Yapılandırma yapılmadığında bütçe ayrılamaz.

Worker, katalogda fiyatı olan iki model için promptun UTF-8 bayt sayısına 1024 token işlem payı ekler. Her modelin giriş maliyetine 1024 token çıkış tutarını ekleyip sonucu bir üst tam mikro dolara yuvarlar. Bu iki tutarın toplamını ortak bütçeden ayırır. Bütçe veya kişisel kota yetersizse iki sayaç da değişmez. İptal ve sağlayıcı hatalarında ayrılan tutar aynı gün tekrar kullanılamaz.

Bu sınır uygulamanın ayırdığı tutarı denetler. Gerçek sağlayıcı faturası farklı olabilir. Canlı kullanımdan önce sağlayıcı tarafındaki harcama sınırları, veri aktarımı ve gizlilik metni ayrıca değerlendirilmelidir.

## Fiyat önizlemesi

19 Aralık 2026 tarihinde doğrulanan standart metin tarifeleri aşağıdadır. Tutarlar bir milyon token için ABD doları cinsindendir.

| Model | Giriş | Çıkış |
| --- | ---: | ---: |
| [Claude Haiku 5.5](https://platform.claude.com/docs/en/about-claude/pricing) | 0,10 | 0,50 |
| [Gemini 3.1 Flash-Lite](https://ai.google.dev/gemini-api/docs/pricing#gemini-3.1-flash-lite) | 0,25 | 1,50 |
| [GPT-5.4 nano](https://developers.openai.com/api/docs/models/gpt-5.4-nano) | 0,20 | 1,25 |

Bulut modelleri sekmesi herhangi bir bağlantı açmadan iki modelin toplamını hesaplar. Her model için giriş tahmini SyntaPrompt o200k_base sayımına ve model ailesi katsayısına dayanır. Çıkış için tam 1024 token varsayılır. Gerçek token sayısı, sağlayıcının mesaj biçimi, önbellek ve tarife farklılıkları nedeniyle tutar değişebilir. Sunucu farklı bir model adı bildirirse bilinmeyen tarife için tutar gösterilmez. Fiyatları ve tarihini src/lib/arena-pricing.ts içinde güncelleyin.

## Kör değerlendirme

Elle karşılaştırmada iki yanıtı yapıştırıp kör değerlendirmeyi başlatın. Ollama ve bulut modlarında çalıştırmadan önce model adlarını gizlemeyi seçin. İki yanıt geldiğinde değerlendirme penceresi açılır. Tek yanıt geldiğinde sonuçlar doğrudan gösterilir. Yarım kalan metin işaretlenir. Yanıt içerikleri değiştirilmez ve model kendi adını metinde belirtebilir.

Her yanıta uygunluk, doğruluk, eksiksizlik ve biçim açısından 0–2 puan verilir. Tüm ölçütler eşit ağırlıktadır. Sekiz seçim tamamlandığında adları ve toplamları açabilirsiniz. Pencereyi kapatmak puanları siler ve asıl yanıtları korur. Değerlendirme kişiseldir ve Kütüphane test kaydı oluşturmaz.
