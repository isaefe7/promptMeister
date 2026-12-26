# Prompt Meister web sitesi

Prompt Meister, yapay zekâ (YZ) ile konuşmanın mantığını öğreten Türkçe bir topluluk projesi; bu depo projenin web sitesini içerir. Proje kuralları ve özeti [CLAUDE.md](CLAUDE.md) dosyasında. Sitenin tasarımı [docs/superpowers/specs/2026-11-30-website-design.md](docs/superpowers/specs/2026-11-30-website-design.md), uygulama planı [docs/superpowers/plans/2026-11-30-website.md](docs/superpowers/plans/2026-11-30-website.md) içinde.

## Gereksinimler

- Node.js 22.23.4 veya üstü (çift numaralı LTS sürümü önerilir)
- npm
- Hesap sistemi için bir Supabase projesi (isteğe bağlı; yoksa kayıt ve giriş sayfaları "yapılandırılmadı" mesajı gösterir)

## Ortam değişkenleri

`.env.example` dosyasını yerel Supabase kullanacaksanız `.env` olarak kopyalayın. Yerel hesap işlemleri için yalnızca `PM_DEV_SUPABASE_URL` ve `PM_DEV_SUPABASE_ANON_KEY` kullanılır. Bunlar yoksa geliştirme ve yerel derleme Supabase bağlantısı olmadan çalışır. Mevcut üretim değerlerini yerel değişkenlere taşımayın.

Cloudflare Workers Builds ana dalında `PUBLIC_SUPABASE_URL` ve `PUBLIC_SUPABASE_ANON_KEY` derleme değişkenleri gereklidir. İstemciye yalnızca herkese açık anahtar verin. Önizlemeler, dağıtım, veritabanı geçmişi ve e-posta kontrolleri için [işletim notlarına](docs/operations.md) bakın.

## Komutlar

| Komut | Ne yapar |
|---|---|
| `npm ci` | Bağımlılıkları kurar |
| `npm run dev` | Geliştirme sunucusunu açar: http://localhost:4321/tr/ (İngilizce: /en/) |
| `npm test` | Birim ve içerik testlerini çalıştırır (Vitest) |
| `npm run build` | Testler, tip denetimi, statik derleme ve çıktı doğrulaması; çıktı `dist/` klasörüne yazılır |
| `npm run test:browser` | Derlenmiş siteyi yüklü Chrome ile çevrimdışı sınar. Önce `npm run build` çalıştırın. |
| `npm run preview` | Derlenmiş siteyi yerelde sunar |

## Bağlam yönetimi

Bağlam yöneticisinde (15.12.2026) altı bölüm arasında geçiş src/scripts/context-nav.ts ile yapılır. #context adresi ve düzenlenen içerik korunur. Kayıtlı iş akışı açıldığında ilgili adıma dönülür. npm run test:browser mobil geçişleri ve geri yüklemeyi doğrular.

Başlangıç, iş akışları ve .upm belgeleri (15.12.2026) src/views/GuideView.astro üzerinden iki dilde sunulur. Katalog src/i18n/tr/guides.ts ve src/i18n/en/guides.ts içinde. src/lib/guide-files.ts ile üretilen dosyalar /modules/ altında sunulur. Laboratuvar yalnızca tanımlı akış kimliklerini açar. Modeli çalıştırmak için kullanıcı eylemi gerekir.

UPM ve Ollama (15.12.2026) Bağlam, optimizasyon ve akış .upm kabul eder. src/lib/upm-bridge.ts SyntaPrompt ile doğrular. Akış şablonunda x-pm-budgets uzantısı bütçeleri taşır. Adım listesi doğrusal olmalıdır. Otomasyon isteğe bağlıdır. Yerel Ollama servisini 127.0.0.1:11434 adresinde çalıştırın, bir metin modeli yükleyin ve İş akışı bölümünde Yerel modelleri bul seçeneğini kullanın. Gerekirse OLLAMA_ORIGINS için sadece kullandığınız site kökenine izin verin. Proje model indirmez. Yanıt yarım kalırsa akış durur. npm run test:browser çevrimdışıdır.

İş akışı (15.12.2026) #context bölümünde görevlerden veya şablondan en fazla 20 adım üretir. Elle yanıt girişi ve isteğe bağlı yerel Ollama çalıştırması desteklenir. Adım promptu güncel hedef, kısıtlar, kararlar ve son yanıtı içerir. Otomatik kayıt ve proje JSON dosyası güncel akışı ve yanıtları içerir. Özet sürümleri iş akışını geri almaz. Şablonlar yalnızca görevleri ve bütçeleri taşır. npm run build ve npm run test:browser ile doğrulanır.

Proje takibi (15.12.2026) #context bölümünde isteğe bağlıdır. Projeler yalnızca otomatik kayıt açıldığında tarayıcının siteye özel dosya alanında (OPFS) saklanır. Ham sohbet hariçtir. Son üç otomatik özet cihazda kalır. JSON yalnızca mevcut çalışmayı ve elle alınan sürümleri taşır. Sekmeler arası yazma Web Locks ve revizyon kontrolüyle korunur. Görevler next ve done alanlarındaki satırlardır.

Anlamsal özet (15.12.2026) #context bölümünde kullanıcı başlatınca çalışır. MiniLM ve tokenizer dosyaları Hugging Face üzerinden sabit revizyondan indirilir ve SHA-256 ile kontrol edilir. ONNX Runtime Web ve tokenizer uygulamayla birlikte derlenir. Çıkarım Web Worker içinde yereldir. src/lib/semantic.ts eşikleri ve cümle seçimini yönetir. npm run test:browser çevrimdışı geri dönüşü sınar.


Bağlam yöneticisi (15.12.2026) Laboratuvar’da #context bölümündedir. TXT, Markdown ve desteklenen JSON sohbetleri sekmede işlenir. Başlık ve görev kuralları src/lib/context.ts içinde. Devam metni o200k_base bütçesine göre hazırlanır. JSON indirmesi düzenlenen özeti ve en fazla 10 sürümü saklar. Ham sohbet ayrı bir alan olarak dışa aktarılmaz. npm run build ve npm run test:browser ile doğrulanır.

## Token optimizasyonu

Yerelde [Türkçe](http://localhost:4321/tr/prompt-laboratuvari/#optimize) veya [İngilizce](http://localhost:4321/en/prompt-lab/#optimize) Laboratuvar’ı açın. Örneği deneyin, uyarlanmış taslağı alın veya 100.000 karaktere kadar UTF-8 TXT/Markdown dosyası seçin. Optimizasyon metni ayrı tutulur ve hesaba kaydedilmez. Tarayıcı modeli çağırmaz.

Tekrar tespiti en az 12 karakterlik birebir aynı düz metin satırlarını bulur. Nezaket kalıplarını kısaltma isteğe bağlıdır. Metni kullanmadan önce düzenlemeleri inceleyin. Parçalar bağımsız istekler içindir. Toplu TXT indirmesindeki ayraçlar ve ek talimatlar parça sayımına dahil değildir. Bir isteğin fiyatı, konuşma geçmişi ve yanıt rezervinin tama yakın kullanılacağı varsayımıyla hesaplanır.

Model kapasiteleri API için örnek değerlerdir ve sohbet aboneliği limitlerini göstermez. GPT profilleri o200k_base sayımı, diğerleri bu sayım üzerinden yaklaşık katsayı kullanır. Model bağlantıları ve değerler `src/lib/optimizer.ts` içinde. Yeni model eklerken sağlayıcının giriş ve çıkış sınırlarını doğrulayın.

## Yapı

| Yol | İçerik |
|---|---|
| `src/pages/tr/`, `src/pages/en/` | Türkçe ve İngilizce rotalar. Her biri `src/views/` içindeki bir görünümü saran ince bir dosyadır. |
| `src/views/` | Sayfa görünümleri |
| `src/components/` | `layout` (Navbar, Footer, logo, head), `ui` (düğme, rozet, içindekiler…), `prompt` ve `library` (prompt kartları, kütüphane gezgini, kişiselleştirici), sayfaya özgü bileşenler |
| `src/i18n/` | Dil ayarları, rotalar ve `tr/`, `en/` altında sayfa başına metin sözlükleri. Arayüz metni bileşenlere gömülmez. |
| `src/content/prompts/<dil>/` | Prompt Kütüphanesi kartları (YAML). Çeviriler `translationKey` ile Türkçe dosya adına bağlanır. Şema: `src/content.config.ts` |
| `src/content/lessons/<dil>/` | Öğren bölümü yapılandırılmış eğitim paketleri (YAML). Çeviriler `translationKey` ile bağlanır. |
| `src/content/legal/<dil>/` | Gizlilik Politikası (Markdown) |
| `src/lib/` | Saf mantık (arama, prompt birleştirme, Prompt Laboratuvarı kalite kontrolü, filtre durumu, mailto, auth doğrulama) ve testleri; tarayıcıdaki Supabase istemcisi `supabase.ts` |
| `src/lib/syntaprompt/` | SyntaPrompt prompt derleyicisinin kopyası (Prompt Laboratuvarı'nda yapıştır ve modele uyarla). Elle düzenlenmez; kaynağı `syntaprompt/packages/` içindedir, `node scripts/sync-syntaprompt.mjs` ile güncellenir |
| `syntaprompt/` | SyntaPrompt araç seti (26.12.2026'da ayrı depodan taşındı): `.upm` belirtimi, derleyici, `upm` CLI, MCP sunucusu, tarayıcı eklentisi, değerlendirme ve sıkıştırma servisi. Siteden bağımsız bir pnpm çalışma alanıdır; site derlemesine girmez. Kullanım: [syntaprompt/README.md](syntaprompt/README.md) |
| `src/styles/` | Tasarım değişkenleri (`tokens.css`, tüm renkler burada) ve genel stiller |
| `src/assets/brand/` | Logo dosyaları; nasıl ekleneceği klasördeki README'de |

## Yeni prompt eklemek

1. `src/content/prompts/tr/` altına ASCII adlı bir YAML dosyası ekleyin, örneğin `yeni-prompt.yaml`. Mevcut dosyaları örnek alın.
2. Metinde kullandığınız her `{{değişken}}` için `variables` listesinde bir tanım olmalı; tanımlayıp kullanmadığınız değişken de olmamalı.
3. `tests` yalnızca kayıtlı kanıtla doldurulur: model ve sürüm, parametreler, tarih, en az iki çalıştırma ve sonuç (CLAUDE.md).
4. İngilizce çevirisini `src/content/prompts/en/` altına İngilizce dosya adıyla ve `translationKey: <türkçe-dosya-adı>` alanıyla ekleyin.
5. `npm run build` ile doğrulayın.

## Yeni dil eklemek

`src/i18n/config.ts` içindeki `locales` listesine dili, `src/i18n/routes.ts` içine slug'ları ekleyin. Ardından `src/i18n/<dil>/` sözlüğünü (`Dictionary` tipine uymalı), `src/pages/<dil>/` sarmalayıcılarını ve `src/content/*/<dil>/` içeriklerini oluşturun. `astro.config.mjs` içindeki `i18n.locales` listesini de güncelleyin.
