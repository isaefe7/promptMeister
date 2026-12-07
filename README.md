# Prompt Meister web sitesi

Prompt Meister, yapay zekâ (YZ) ile konuşmanın mantığını öğreten Türkçe bir topluluk projesi; bu depo projenin web sitesini içerir. Proje kuralları ve özeti [CLAUDE.md](CLAUDE.md) dosyasında. Sitenin tasarımı [docs/superpowers/specs/2026-11-30-website-design.md](docs/superpowers/specs/2026-11-30-website-design.md), uygulama planı [docs/superpowers/plans/2026-11-30-website.md](docs/superpowers/plans/2026-11-30-website.md) içinde.

## Gereksinimler

- Node.js 22.23.4 veya üstü (çift numaralı LTS sürümü önerilir)
- npm
- Hesap sistemi için bir Supabase projesi (isteğe bağlı; yoksa kayıt ve giriş sayfaları "yapılandırılmadı" mesajı gösterir)

## Ortam değişkenleri

`.env.example` dosyasını `.env` olarak kopyalayın ve Supabase projenizin değerlerini yazın (Project Settings > API):

| Değişken | Açıklama |
|---|---|
| `PUBLIC_SUPABASE_URL` | Proje adresi, ör. `https://abcd.supabase.co` |
| `PUBLIC_SUPABASE_ANON_KEY` | Anon (public) anahtar. Derlemede tarayıcı koduna gömülür; bu anahtar herkese açık olacak şekilde tasarlanmıştır. `service_role` anahtarını asla buraya yazmayın. |

`.env` git'e eklenmez. Site Cloudflare Workers & Pages'te derlendiği için aynı iki değişkeni Cloudflare projesinin ortam değişkenlerine (Settings > Variables) de ekleyin. Değerler derleme sırasında okunur; değiştirdikten sonra siteyi yeniden derleyin. Supabase panelinde Authentication > URL Configuration altında site adresini ve şu yönlendirme adreslerini izinli listeye ekleyin: `/tr/giris/`, `/en/login/`, `/tr/sifre-yenile/`, `/en/reset-password/` (yerel geliştirme için `http://localhost:4321` ile de). Veritabanına tablo eklerseniz Row Level Security'yi açın.

## Komutlar

| Komut | Ne yapar |
|---|---|
| `npm install` | Bağımlılıkları kurar |
| `npm run dev` | Geliştirme sunucusunu açar: http://localhost:4321/tr/ (İngilizce: /en/) |
| `npm test` | Birim ve içerik testlerini çalıştırır (Vitest) |
| `npm run build` | Tip denetimi (`astro check`) ve production derlemesi; çıktı `dist/` klasörüne yazılır |
| `npm run preview` | Derlenmiş siteyi yerelde sunar |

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
| `src/lib/syntaprompt/` | SyntaPrompt prompt derleyicisinin kopyası (Prompt Laboratuvarı'nda yapıştır ve modele uyarla). Elle düzenlenmez; `node scripts/sync-syntaprompt.mjs <SyntaPrompt yolu>` ile güncellenir |
| `src/styles/` | Tasarım değişkenleri (`tokens.css`, tüm renkler burada) ve genel stiller |
| `src/assets/brand/` | Logo dosyaları; nasıl ekleneceği klasördeki README'de |

## Yeni prompt eklemek

1. `src/content/prompts/tr/` altına ASCII adlı bir YAML dosyası ekleyin, örneğin `yeni-prompt.yaml`. Mevcut dosyaları örnek alın.
2. Metinde kullandığınız her `{{değişken}}` için `variables` listesinde bir tanım olmalı; tanımlayıp kullanmadığınız değişken de olmamalı.
3. `tests` yalnızca kayıtlı kanıtla doldurulur: model ve sürüm, parametreler, tarih, en az iki çalıştırma ve sonuç (CLAUDE.md).
4. İngilizce çevirisini `src/content/prompts/en/` altına İngilizce dosya adıyla ve `translationKey: <türkçe-dosya-adı>` alanıyla ekleyin.
5. `npm test` ve `npm run build` ile doğrulayın.

## Yeni dil eklemek

`src/i18n/config.ts` içindeki `locales` listesine dili, `src/i18n/routes.ts` içine slug'ları ekleyin. Ardından `src/i18n/<dil>/` sözlüğünü (`Dictionary` tipine uymalı), `src/pages/<dil>/` sarmalayıcılarını ve `src/content/*/<dil>/` içeriklerini oluşturun. `astro.config.mjs` içindeki `i18n.locales` listesini de güncelleyin.
