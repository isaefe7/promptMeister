# Prompt Meister web sitesi: tasarım belgesi

> Tarih: 30.11.2026. Onay: kullanıcı yığını (Astro + TypeScript), fontları (Plus Jakarta Sans + JetBrains Mono), logo kaynağını (NotebookLM) ve "mevcut belgelerle kur" yönünü seçti. Kullanıcının andığı `docs/TEKNIK-PLAN.md` ve `docs/ICERIKLER.md` depoda yok; bu belge onların yerini tutar. Kaynaklar: `CLAUDE.md` (çelişkide geçerli olan), `docs/core-documents.md`, `docs/brand.md`, `docs/content-curriculum.md`, `docs/web-sources.md`.

## 1. Amaç ve neden

Prompt Meister'ın ilk web sitesi. İnsanlara YZ'den istedikleri sonucu almayı öğretme misyonunu anlatır. "Prompt vermek yerine öğretmek" fikrini gezilebilen bir Prompt Kütüphanesi önizlemesiyle somut gösterir. Henüz yapılmamış bölümleri (Prompt Laboratuvarı, Arena, Öğren, Soru-Cevap, Topluluk) dürüstçe "Yakında" olarak tanıtır. İletişim ve gizlilik sayfalarıyla güven verir.

Hedef kitle (öncelik sırası yok): YZ öğrenen öğrenciler, geliştiriciler ve araştırmacılar, prompt mühendisleri, B2B teknoloji ekipleri; başlangıç noktası Türkçe topluluk.

## 2. Hedefler, hedef olmayanlar, karşı hedefler

**Hedefler**
- Sayfalar: Ana Sayfa, Özellikler, Prompt Kütüphanesi (liste ve prompt detay sayfaları), Hakkında, İletişim, Gizlilik Politikası, 404.
- Tüm sayfalarda aynı çalışan Navbar ve Footer.
- Etkileşimli bileşenler (bölüm 7): mobil menü, prompt anatomisi gezgini, kütüphane arama ve filtre, prompt kişiselleştirme ve kopyalama, iletişim formu, içindekiler ve kaydırma takibi, SSS.
- 320 px'ten geniş masaüstüne kadar taşmasız ve bozulmasız düzen.
- WCAG 2.2 AA.
- `npm run build` (tip denetimi + derleme) hatasız.

**Hedef olmayanlar**
- Backend, hesap, veritabanı, LLM çağrısı yok. Laboratuvar ve Arena çalışmaz, yalnızca anlatılır.
- Koyu tema, analitik, çerez, bülten yok.
- Ekosistem vizyonu (model/veri seti barındırma, GPU, inference API, Enterprise Hub, SDK/CLI, pazaryeri, sertifikasyon, lisanslama) sitede anılmaz.
- Barındırma ve dağıtım kurulmaz (CLAUDE.md: önce kullanıcıya sorulur).

**Karşı hedefler** (çalışsa bile başarısızlık sayılır)
- Uydurma sayaç, kullanıcı yorumu, model çıktısı ya da kanıtsız "Test edildi" rozeti.
- Hedeflerin (5000+ kullanıcı, %80 ilk deneme) sonuç gibi yazılması.
- Bir sağlayıcının öne çıkarılması.
- promptingguide.ai, kitaplar, videolar ya da rakip kütüphanelerden içerik kopyalanması veya birebir çevrilmesi.
- Logonun yeniden çizilmesi, renklendirilmesi ya da yazısının web fontuyla taklit edilmesi.

## 3. Kısıtlar

- CLAUDE.md'deki içerik, dil, marka, erişilebilirlik ve güvenlik kuralları bağlayıcıdır.
- Node.js 26.13.1 (LTS) ve npm 11.20 kurulu (30.11.2026, winget).
- Astro 7.4.x. Astro 6/7 değişiklikleri: Zod 4 `astro/zod`'dan içe aktarılır; içerik yapılandırması `src/content.config.ts`'dedir ve her koleksiyon bir loader ister; Rust derleyicisi kapanmamış etiketi ve hatalı iç içe yerleşimi (`<p>` içinde `<div>`) hata sayar; `src/fetch.ts` adı ayrılmıştır; `compressHTML` varsayılanı `'jsx'` olduğu için satır içi öğeler arasındaki boşluk silinebilir, bu yüzden `compressHTML: true` kullanılır.
- `astro check`, `@astrojs/check` ve TypeScript ^6 ister (TypeScript 7 desteklenmiyor).
- Logo dosyaları depoda yok ve NotebookLM görsel bağlantıları Google oturumu istiyor. Site logosuz da eksiksiz çalışmalı; dosyalar eklenince logo kendiliğinden görünmeli.

## 4. Yaklaşımlar

| Yaklaşım | Artı | Eksi |
|---|---|---|
| **Astro + TypeScript (seçildi)** | Statik HTML; GitHub Pages dahil her statik barındırmada çalışır. Bileşen tabanlı ortak Navbar/Footer, içerik koleksiyonları ve şema doğrulaması var. Etkileşim küçük TypeScript betikleriyle yapılır, çatı yükü yoktur. Sahibinin HTML/CSS/JS deneyimine en yakın seçenek. | Astro 7 yeni bir ana sürüm; API'ler derlemeyle doğrulanmalı. |
| Vite + düz HTML/CSS/JS | En sade araç zinciri. | Ortak parçalar, `/tr/` yönlendirmesi ve içerik doğrulaması elle yapılır; bakım zorlaşır. |
| Next.js (statik dışa aktarım) | Uygulamaya büyümeye uygun. | React bağımlılığı ve daha çok istemci JS'si; tanıtım sitesi için gereksiz ağırlık. |

Kullanıcı Astro'yu seçti.

## 5. Kararlar

### Kullanıcının verdiği kararlar
- Yığın: Astro + TypeScript, statik çıktı.
- Font: Plus Jakarta Sans (başlık ve gövde) + JetBrains Mono (prompt ve kod). Fontsource değişken paketleriyle siteye gömülür, üçüncü taraf font isteği yapılmaz.
- Logo kaynağı NotebookLM. Görseller oturum istediği için alınamadı; kullanıcıdan dosyaları proje klasörüne bırakması istendi.
- Plan: CLAUDE.md ve `docs/` notlarından çıkarılır.

### Benim kararlarım (kullanıcı düzeltebilir)
- **Kapsam:** tanıtım sitesi + gezilebilir Kütüphane önizlemesi. Kütüphane "Önizleme", diğer bölümler "Yakında" etiketi taşır. Sayfa listesi (Kütüphane dahil) kullanıcının kendi isteğinden geliyor. Bu kapsam ilk mesajda açıkça önerildi ve kullanıcı önerilen seçeneklerin hepsini seçti.
- **Kütüphane içeriği:** özgün Türkçe promptlar. Sahibinin `prompt-hub` şablonları (herkese açık profil deposunda `projects/prompt-hub/`) incelendi. Bu şablonlar İngilizce ve yalnızca öğretmenlere yönelik; model, sürüm, tarih ya da çalıştırma kaydı içermiyor, bu yüzden "Test edildi" rozetine uygun değil. Türkçeye uyarlanmaları sonraki adım olarak kullanıcıya önerilir.
- **İletişim formu:** veri göndermez. Doğrulamadan sonra `mailto:` ile e-posta istemcisini konu ve gövdesi doldurulmuş olarak açar; istemci açılmazsa metni kopyalama seçeneği sunar. Yeni servis eklenmez.
- **Çerez ve depolama:** çerez, `localStorage` ve analitik yok. Kütüphane filtre durumu yalnızca URL sorgu parametrelerinde tutulur.
- **Marka adı eki:** metinde "Prompt Meister" adına ek getirilmez ("Prompt Meister ekibi", "Prompt Meister'da" gibi yapılar da kullanılmaz). Meister'ın/in kararı kullanıcıya kalır.
- **Logo davranışı:** `src/assets/brand/` altında dosya varsa kullanılır. `logo-icon.png` (kaynak: `logom.png`) başlıkta site adıyla birlikte ve favicon olarak; `logo-lockup.jpg` (kaynak: `promptmeister.jpg`, opak açık gri zeminli) yalnızca aynı açık zeminli Footer'da kullanılır. Dosya yoksa başlıkta düz metin site adı görünür. Sahibinin herkese açık profil deposunda siyah zeminli ikon varyantı bulundu (`f63de1.jpg` ile aynı çizim, 1024×1024). Bu dosya `logo-icon-dark.jpg` adıyla eklendi ve `logo-icon.png` yokken yalnızca favicon ve Apple dokunma ikonu için kullanılır. Değiştirilmez, yalnızca küçültülür. Açık başlıkta kullanılmaz, çünkü siyah üzerindeki lacivert ayaklar az görünüyor.
- **Alan adı:** `site: 'https://prompt-meister.com'` (iletişim adresinden çıkarım; canonical ve sitemap için).
- **URL'ler:** `/` → `/tr/` yönlendirmesi. Türkçe slug'lar: `/tr/ozellikler/`, `/tr/prompt-kutuphanesi/`, `/tr/prompt-kutuphanesi/<slug>/`, `/tr/hakkinda/`, `/tr/iletisim/`, `/tr/gizlilik/`. Sondaki eğik çizgi her zaman kullanılır (`trailingSlash: 'always'`). İç bağlantılar `import.meta.env.BASE_URL` farkındadır, bu yüzden site bir alt dizinde de çalışır.
- **Test araçları:** saf mantık (arama normalizasyonu, prompt birleştirme, değişken doğrulama, mailto üretimi) Vitest ile birim testlenir. `npm run build` = `astro check && astro build`.
- **Hukuk:** gizlilik metni KVKK aydınlatma başlıklarını kapsar ama veri sorumlusunun tüzel kimliği bilinmiyor. Metin uydurma bilgi içermez; yayından önce hukuki inceleme gerekir (kullanıcıya bildirilir).

## 6. Bilgi mimarisi ve sayfa içerikleri

Tüm metinler Türkçe ve "siz" hitabıyla yazılır. Teknikler "Türkçe (İngilizce)" biçiminde gösterilir. "prompt" ve "yapay zekâ (YZ)" her sayfada ilk geçtiği yerde açıklanır. Düğmeler kısa emir kipindedir.

**Navbar:** solda logo ve site adı (Ana Sayfa'ya gider). Bağlantılar: Özellikler, Prompt Kütüphanesi, Hakkında, İletişim. Etkin sayfa `aria-current="page"` ve alt çizgiyle gösterilir. 860 px'in altında "Menü" düğmesiyle açılır. Yapışkan konumdadır.

**Footer:** varsa lockup, kısa tanım ve slogan ("Konuşmayı öğrenin, öğrendiklerinizi paylaşın."). Site bağlantıları, İletişim ve Gizlilik Politikası, e-posta adresi, "Bu site çerez ve analitik kullanmaz." notu ve © 2026 Prompt Meister yer alır. Sosyal bağlantı yok, çünkü kanal yok.

**Ana Sayfa (`/tr/`)**
1. Hero: başlık "Yapay zekânın yeni alfabesi"; alt metin "Sadece sormayın, istediğiniz sonucu alın ve paylaşın." çizgisinde; "Kütüphaneyi incele" (CTA) ve "Özellikleri gör" (ikincil). Yanında prompt anatomisi gezgini bulunur (bölüm 7.2, sitenin tek "cesur" öğesi).
2. Sorun: üç sorun. Hazır prompt kopyalamak mantığı öğretmiyor (balık vermek mi, tutmayı öğretmek mi); deneme-yanılma zaman ve kredi kaybettiriyor; modelden bağımsız bir standart yok (Kule-i Babil). Numarasız, çünkü bir sıra değil.
3. Yaklaşım ve özellikler: altı bölüm durum etiketleriyle; Kütüphane "Önizleme", diğerleri "Yakında". Özellikler sayfasına bağlantı.
4. Değer sütunları: Sürdürülebilir AI Okuryazarlığı · Hız ve Maliyet Tasarrufu · Model Agnostik Standardizasyon. "Model agnostik" açıklanır.
5. Kütüphaneden: üç öne çıkan promptun özet kartı ve kütüphane bağlantısı.
6. SSS (`<details>`): prompt nedir; hangi modeller; promptlar test edildi mi (hayır, rozet kuralı); Laboratuvar ve Arena ne zaman (tarih yok, "Yakında"); verilerim (site veri toplamaz); nasıl katkı veririm (şimdilik e-posta).
7. Kapanış bandı: slogan + Kütüphane ve İletişim bağlantıları.

**Özellikler (`/tr/ozellikler/`)**
- Giriş ve dürüstlük notu: şu an yalnızca Kütüphane önizlemesi yayında.
- Altı özellik bölümü (Prompt Kütüphanesi, Prompt Laboratuvarı, Arena, Öğren, Soru-Cevap, Topluluk). Her birinde durum etiketi, ne işe yaradığı, nasıl çalışacağı (3-5 madde) ve kimin için olduğu yazar. CLAUDE.md'deki "Hedeflenen özellikler" tanımına dayanır.
- Öğrenme döngüsü: Öğren → Kütüphane → Laboratuvar → Arena → Soru-Cevap → Topluluk, sonra yeniden Öğren. Gerçek bir sıra olduğu için numaralıdır.
- "Test edildi rozeti ne anlama gelecek": model ve sürüm, parametreler, tarih, birden çok çalıştırma, sonuç ve görünür son test tarihi; model değişince yeniden test.
- Arena'da adil karşılaştırma ilkeleri: aynı prompt ve girdi, eşdeğer parametreler, parametrelerin çıktı yanında gösterilmesi, görünür puanlama ölçütleri.
- Masaüstünde yapışkan içindekiler listesi ve kaydırma takibi.

**Prompt Kütüphanesi (`/tr/prompt-kutuphanesi/`)**
- Giriş ve uyarı: önizlemedeki promptlar henüz test edilmedi; rozet yalnızca kayıtlı kanıtla gösterilecek.
- Arama, Teknik, Kullanım alanı ve Seviye filtreleri, sıralama, sonuç sayısı, boş durum ve "Filtreleri temizle" (bölüm 7.3).
- Özet kartları: başlık, amaç, etiketler, test durumu, detay bağlantısı.

**Prompt detay (`/tr/prompt-kutuphanesi/<slug>/`)**
- Breadcrumb, başlık, özet, etiketler, test durumu, son güncelleme tarihi.
- "Promptu kişiselleştirin": değişken alanları ve canlı güncellenen birleştirilmiş prompt; Kopyala ve Sıfırla düğmeleri; karakter sayısı (bölüm 7.4).
- "Neden işe yarar?": teknik açıklaması.
- Prompt anatomisi: Amaç, Rol, Bağlam, Talimat, Örnekler, Kısıtlar, Çıktı formatı ve varsa Bilgi yoksa (çıkış yolu) bölümleri, ayrı ayrı açıklamalarıyla.
- Test durumu bölümü: kayıt yoksa "Henüz test edilmedi" ve testte nelerin kaydedileceği; kayıt varsa tablo.
- "Model notu": yalnızca veri varsa gösterilir.
- Uyarılar: çıktıyı doğrulamadan kullanmayın; karta özgü uyarılar (kod, sağlık, hukuk vb.).
- Benzer promptlar (aynı ana teknik).

**Hakkında (`/tr/hakkinda/`)**: misyon; çözdüğümüz üç sorun ve üç çözüm; GitHub yaklaşımıyla topluluk fikri; ilkeler (öğretir, model-agnostik, dürüst, özgün, gizliliğe saygılı); neredeyiz (erken aşama, ön kuluçka; bu site ilk adım); hedefler (açıkça "hedef" diye: ilk 12 ayda 5000+ aktif kullanıcı, ilk denemede %80 doğru çıktı); ekip (yalnızca roller: ürün, backend ve YZ entegrasyonu, arayüz ve kullanıcı deneyimi; isim uydurulmaz); vizyon (AI Prompt Sözlüğü); fark (dağınık adımları tek yerde toplamak; rakip adı vermeden ve model barındırmayı anmadan); İletişim çağrısı.

**İletişim (`/tr/iletisim/`)**: e-posta adresi ve kopyalama düğmesi; form (bölüm 7.5); hangi konularda yazılabileceği; formun veri göndermediğini, e-posta istemcisini açtığını söyleyen not ve Gizlilik bağlantısı.

**Gizlilik Politikası (`/tr/gizlilik/`)**: Markdown içerik koleksiyonu.
- Kapsam; veri sorumlusu (Prompt Meister, admin@prompt-meister.com; tüzel kimlik uydurulmaz).
- Siteyi gezerken toplanmayanlar: çerez, analitik, izleme ve tarayıcı depolama yok; fontlar site içinden yüklenir.
- Barındırma sağlayıcısının teknik erişim kayıtları (genel ifadeyle).
- E-postayla iletişimde işlenen veriler, amaç, hukuki sebep (KVKK m.5/2-f), saklama ve aktarım.
- Gelecekteki özellikler: kullanıcı promptları ve etkileşim verisi açık rıza olmadan analiz, model eğitimi ya da lisanslama için kullanılmaz.
- KVKK m.11 hakları; başvuru (e-posta, en geç 30 gün); GDPR notu; değişiklikler; son güncelleme.
- İçindekiler ve kaydırma takibi.

**404:** sade mesaj ve ana bölümlere bağlantılar.

## 7. Etkileşimli bileşenler

Hepsi ilerleyici geliştirme ilkesine uyar: JS olmadan içerik okunur, JS geldiğinde etkileşim eklenir. Kullanıcı veya URL verisi DOM'a yalnızca `textContent` ya da `value` ile yazılır, `innerHTML` kullanılmaz.

1. **Mobil menü:** `aria-expanded` ve `aria-controls` taşıyan düğme. Esc ile kapanır ve odağı düğmeye geri verir. Bağlantıya tıklayınca, dışarıya tıklayınca ya da ekran masaüstü genişliğine geçince kapanır.
2. **Prompt anatomisi gezgini (Ana Sayfa hero):** koyu panelde yapılandırılmış örnek bir prompt (Rol, Bağlam, Görev, Örnek, Kısıtlar, Çıktı formatı; `{{değişken}}` vurgulu). Yanında parça düğmeleri bulunur (`aria-pressed`). Seçilen parça vurgulanır, diğerleri soluklaşır ve açıklama `aria-live` bölgesinde görünür. İkinci tıklama ya da "Tümünü göster" vurguyu kaldırır. Klavyeyle tam kullanılır.
3. **Kütüphane gezgini:** metin arama ve üç `<select>` filtre (seçenekler yalnızca veride bulunan değerlerden üretilir) ile sıralama (Seviyeye göre / A'dan Z'ye, `Intl.Collator('tr-TR')`). Arama `tr-TR` küçük harfe çevirir ve Türkçe harfleri ASCII karşılıklarına indirger (ç→c, ğ→g, ı→i, ö→o, ş→s, ü→u); her sözcük eşleşmelidir. Durum URL'ye yazılır (`?q=&teknik=&alan=&seviye=&sira=`), sayfa açılınca URL'den okunur. Sonuç sayısı `aria-live="polite"`. Boş durumda yönlendirme ve temizle düğmesi çıkar. JS yokken filtre formu gizli kalır, tüm kartlar görünür.
4. **Prompt kişiselleştirici (detay):** her `{{değişken}}` için etiketli alan (kısa metin ya da çok satırlı). Panelde değişkenler `<span data-var>` içindedir: boşken yer tutucu, doluyken değer görünür. "Kopyala" panelin metnini panoya yazar (Clipboard API, olmazsa seçim yedeği). Geri bildirim "Kopyalandı" olur ve canlı bölgeden duyurulur. "Sıfırla" alanları temizler. Karakter sayısı `tr-TR` sayı biçimiyle canlı güncellenir.
5. **İletişim formu:** Konu (seçim), Adınız (isteğe bağlı), Mesaj (10-1500 karakter, sayaçlı). Hatalar alanın altında (`aria-describedby`, `aria-invalid`) ve gönderimde odak ilk hatalı alana gider. Geçerliyse `mailto:` URL'si (`encodeURIComponent`) açılır ve durum mesajı gösterilir. "Metni kopyala" yedeği vardır.
6. **İçindekiler ve kaydırma takibi:** `IntersectionObserver` ile etkin bölüm bağlantısına `aria-current="true"` verilir. Masaüstünde yapışkan, mobilde akış içinde liste olarak durur.
7. **Kopyala düğmesi (genel):** e-posta adresi ve prompt metni için yeniden kullanılır.
8. **SSS:** yerel `<details>/<summary>`, JS gerektirmez.

## 8. Veri modeli: prompt kartı

`src/content/prompts/tr/<slug>.yaml`; `glob` loader; Zod şeması `src/content.config.ts`'de. Alan adları İngilizce, değerler Türkçe.

- `title`, `summary` (tek satır), `purpose` (amaç), `role` (rol), `context` (bağlam), `instructions` (adım listesi), `examples` (isteğe bağlı `{input, output}` listesi), `constraints` (liste), `outputFormat`, `exitPath` (isteğe bağlı: bilgi yoksa ne yapılacağı), `input` (isteğe bağlı: kullanıcı girdisini ayraçla saran şablon, ör. `<metin>\n{{metin}}\n</metin>`).
- `variables`: `{name, label, description, example, multiline}` listesi. Metinlerde kullanılan her `{{name}}` tanımlı, her tanım kullanılmış olmalı; derleme bunu denetler ve aksi durumda hata verir.
- `whyItWorks`: `{summary, points[]}`, yani tekniğin açıklaması.
- `techniques` (en az bir; ilki ana teknik), `useCase`, `level` (`baslangic` | `orta` | `ileri`). Kimlikler `src/data/taxonomy.ts`'de, Türkçe etiketler sözlükte.
- `tests`: test kaydı listesi `{model, version, date, parameters, runs (≥2), result: ok|not-ok|sometimes-ok, notes?}`; varsayılan boş. "Test edildi" rozeti yalnızca kayıt varsa gösterilir ve son test tarihi görünür.
- `modelNotes`: `{model, note}` listesi; varsayılan boş.
- `cautions`: karta özgü uyarılar; varsayılan boş.
- `updated`: tarih.
- `featured`: Ana Sayfa'da gösterilsin mi (boolean).

Birleştirilmiş prompt `src/lib/prompt.ts` ile üretilir. Bölüm başlıkları Markdown (`## Rol` …) ve dile göre sözlükten gelir. Sıra: Rol, Bağlam, Görev (numaralı adımlar), Örnekler, Kısıtlar, Çıktı formatı, Bilgi yoksa, Girdi.

İlk içerik: 10-12 özgün prompt; tekniklere (rol ve bağlam, az örnekli (few-shot), yapılandırılmış çıktı (structured output), düşünce zinciri (chain-of-thought), kaynağa dayandırma (grounding), öz-değerlendirme (self-critique), görev ayrıştırma (task decomposition), prompt injection savunması, üslup uyarlama) ve kullanım alanlarına (eğitim, müşteri desteği, pazarlama, veri analizi, kod, araştırma, iş/operasyon, yaratıcı yazarlık) yayılır. Kişisel veri ve API anahtarı içermez. Jailbreak örneği yok; injection yalnızca savunma bağlamında.

## 9. i18n

- `src/i18n/config.ts`: `locales = ['tr']`, `defaultLocale = 'tr'`.
- Sözlük sayfa başına modüllere bölünür: `src/i18n/tr/{common,home,features,library,about,contact,privacy}.ts` ve `src/i18n/tr/index.ts`. Tip `Dictionary = typeof tr`; ileride `en` aynı tipi sağlar. Ara değerli metinler fonksiyondur (ör. `resultCount: (shown, total) => …`).
- Metin bileşenlere gömülmez. İstemci betiklerine gereken metinler `data-*` öznitelikleriyle geçer.
- `src/i18n/routes.ts`: rota anahtarı → dil başına slug; `pathTo(route, locale, slug?)` base farkındadır.
- Astro `i18n` yapılandırması: `defaultLocale: 'tr'`, `locales: ['tr']`, `routing.prefixDefaultLocale: true`. `/` için `src/pages/index.astro` yönlendirme sayfası (meta refresh + bağlantı + canonical).
- Sayfa dosyaları `src/pages/tr/…` altında, içeriği paylaşılan sayfa bileşenlerinden alan ince sarmalayıcılardır. `en` eklemek yeni sarmalayıcılar ve bir sözlük demektir.

## 10. Görsel tasarım

**Renk** (tek yer: `src/styles/tokens.css`):
- `--color-ink #0B162C`: metin ve başlık.
- `--color-ink-soft #3B5A7A`: ikincil metin ve form/ikincil düğme sınırı.
- `--color-page #F5F5F3`: sayfa zemini.
- `--color-surface #E2E6EB`: bölüm, panel ve Footer zemini.
- `--color-rule #C8D1DC`: yalnızca dekoratif ayırıcı.
- `--color-code-bg #0E2036`: prompt ve kod paneli.
- `--color-cta #2D73AD`: CTA zemini, beyaz metin; hover `#235895`.
- `--color-link #235895`: bağlantı ve odak.
- Koyu panel içi: metin `#E2E6EB` (13,1:1), soluk `#8A9BB0` (5,8:1), değişken ve vurgu `#BBD9F1` (11,2:1), çubuk ve aktif çizgi `#6FABDB` (6,7:1), odak `#BBD9F1`.
- Durum (yalnızca durum mesajı): hata `#B3261E` (5,99:1), başarı `#1E6B40` (5,95:1), uyarı `#8A5300` (5,80:1).
- "Yakında" ve "Önizleme" etiketleri mavi ailededir; yeşil "Test edildi" rozeti bir durum göstergesi sayılır.

**Tipografi:** Plus Jakarta Sans Variable, başlıklar 750-800 ağırlık ve büyük boyda negatif harf aralığı (wordmark'taki sıkı aralığa uyum), gövde 400, 17 px, satır yüksekliği 1,6. JetBrains Mono Variable prompt panelinde ve satır içi kodda kullanılır. Akışkan ölçek `clamp()` ile kurulur. Düzyazı satırı en çok 68 karakterdir. Tümü büyük harf etiket, başlık üstü "eyebrow" etiketi ve tek kelimeyi renklendirme yoktur.

**Düzen:** en çok 72 rem genişlikte kap; kenar boşluğu `clamp(1rem, 4vw, 2rem)` (mobilde 16 px). Metin sola hizalıdır. Bölümler sayfa ve yüzey zemini değişerek ayrılır, her şey karta bölünmez. Köşe yarıçapı hiyerarşiye göredir: etiket 2 px, düğme ve alan 4 px, panel 6 px. Gölge, neon ve glow yoktur.

**Marka dokunuşu:** hero arka planında çok soluk izometrik ızgara (±30° çizgiler, `--color-rule`, dekoratif SVG). Prompt panellerinde 45° kesik köşe (`clip-path`), logodaki yüzeyli geometriye bir selam. Cesaret tek yerde harcanır: hero'daki prompt anatomisi.

**Hareket:** yalnızca kullanıcı eylemine yanıt (menü, vurgu, kopyalandı), 150-200 ms. `prefers-reduced-motion` desteklenir.

## 11. Erişilebilirlik ve kalite tabanı

`lang="tr"`, "İçeriğe geç" bağlantısı, yer işaretleri, sayfa başına bir `h1` ve sıralı başlıklar. Görünür odak (2 px, ofsetli). Dokunma hedefi en az 44 px. Etiketli form alanları ve hata ilişkilendirmesi. Canlı bölgeler. 320 px'te yatay kaydırma olmaz: prompt panelleri `pre-wrap` ve `overflow-wrap: anywhere` kullanır. Uzun Türkçe sözcük ve e-postalar kırılabilir. Renk tek başına bilgi taşımaz.

## 12. Doğrulama

- `npm test` (Vitest): normalizasyon (i/İ, ı/I), arama eşleşmesi, değişken çıkarma ve doğrulama, prompt birleştirme, mailto üretimi.
- `npm run build`: `astro check` ve `astro build` hatasız. `dist/index.html` yönlendirmesi ve tüm rotalar elle kontrol edilir.
- Tarayıcıda 320, 375, 768 ve 1280 px genişlikte her sayfada `scrollWidth <= clientWidth` denetimi ve ekran görüntüsü incelemesi; klavyeyle gezinme.
- Kod incelemesi: erişilebilirlik, CLAUDE.md uyumu (terimler, dürüstlük, palet, gömülü metin), güvenlik (`innerHTML` yok) ve Türkçe dil kalitesi.

## 13. Kurucuya kalanlar

- Bileşen iç yapısı, CSS sınıf adları ve dosya bölünmesi (bölüm 9'daki sözlük bölünmesi dışında).
- Prompt içeriklerinin tam metni (bölüm 8'deki kurallarla).
- SVG ikonların çizimi (logo değil; basit çizgi ikonlar).

## 14. Açık kalanlar (kullanıcıya bildirilecek)

- Logo dosyaları: `logom.png` → `src/assets/brand/logo-icon.png`, `promptmeister.jpg` → `src/assets/brand/logo-lockup.jpg`. Başlık için şeffaf zeminli lockup ya da SVG ileride istenmeli.
- Gizlilik metni için hukuki inceleme ve veri sorumlusunun tüzel kimliği.
- Barındırma (GitHub Pages ya da başka bir hizmet) ve alan adının doğrulanması.
- Marka adı eki (Meister'ın/in).
