# Prompt Meister web sitesi

Prompt Meister, yapay zekâ (YZ) ile konuşmanın mantığını öğreten Türkçe bir topluluk projesi; bu depo projenin web sitesini içerir. Proje kuralları ve özeti [CLAUDE.md](CLAUDE.md) dosyasında. Sitenin tasarımı [docs/superpowers/specs/2026-11-30-website-design.md](docs/superpowers/specs/2026-11-30-website-design.md), uygulama planı [docs/superpowers/plans/2026-11-30-website.md](docs/superpowers/plans/2026-11-30-website.md) içinde.

## Gereksinimler

- Node.js 22.23.4 veya üstü (çift numaralı LTS sürümü önerilir)
- npm

## Komutlar

| Komut | Ne yapar |
|---|---|
| `npm install` | Bağımlılıkları kurar |
| `npm run dev` | Geliştirme sunucusunu açar: http://localhost:4321/tr/ |
| `npm test` | Birim ve içerik testlerini çalıştırır (Vitest) |
| `npm run build` | Tip denetimi (`astro check`) ve production derlemesi; çıktı `dist/` klasörüne yazılır |
| `npm run preview` | Derlenmiş siteyi yerelde sunar |

## Yapı

| Yol | İçerik |
|---|---|
| `src/pages/tr/` | Türkçe rotalar. Her biri `src/views/` içindeki bir görünümü saran ince bir dosyadır. |
| `src/views/` | Sayfa görünümleri |
| `src/components/` | `layout` (Navbar, Footer, logo, head), `ui` (düğme, rozet, içindekiler…), `prompt` ve `library` (prompt kartları, kütüphane gezgini, kişiselleştirici), sayfaya özgü bileşenler |
| `src/i18n/` | Dil ayarları, rotalar ve `tr/` altında sayfa başına metin sözlükleri. Arayüz metni bileşenlere gömülmez. |
| `src/content/prompts/tr/` | Prompt Kütüphanesi kartları (YAML). Şema: `src/content.config.ts` |
| `src/content/legal/tr/` | Gizlilik Politikası (Markdown) |
| `src/lib/` | Saf mantık (arama, prompt birleştirme, filtre durumu, mailto) ve testleri |
| `src/styles/` | Tasarım değişkenleri (`tokens.css`, tüm renkler burada) ve genel stiller |
| `src/assets/brand/` | Logo dosyaları; nasıl ekleneceği klasördeki README'de |

## Yeni prompt eklemek

1. `src/content/prompts/tr/` altına ASCII adlı bir YAML dosyası ekleyin, örneğin `yeni-prompt.yaml`. Mevcut dosyaları örnek alın.
2. Metinde kullandığınız her `{{değişken}}` için `variables` listesinde bir tanım olmalı; tanımlayıp kullanmadığınız değişken de olmamalı.
3. `tests` yalnızca kayıtlı kanıtla doldurulur: model ve sürüm, parametreler, tarih, en az iki çalıştırma ve sonuç (CLAUDE.md).
4. `npm test` ve `npm run build` ile doğrulayın.

## Yeni dil eklemek

`src/i18n/config.ts` içindeki `locales` listesine dili, `src/i18n/routes.ts` içine slug'ları ekleyin. Ardından `src/i18n/<dil>/` sözlüğünü (`Dictionary` tipine uymalı), `src/pages/<dil>/` sarmalayıcılarını ve `src/content/*/<dil>/` içeriklerini oluşturun. `astro.config.mjs` içindeki `i18n.locales` listesini de güncelleyin.
