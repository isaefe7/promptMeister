# Prompt Meister

Bu depo Prompt Meister web sitesi için.
Kaynak: NotebookLM "Prompt Meister" defteri (`022b00fa-aa89-46a6-a3bf-eed4437ef77b`). Defterde iş modeli kanvası, Bahar 2026 girişim sunumu, YTÜ Startup Ön Kuluçka rakip analizi, logo görselleri, web kaynakları (proje sahibinin GitHub profili dahil) ile prompt mühendisliği kitapları ve videoları var. Özet, defterin 30.11.2026 tarihli hâline dayanır. Ayrıntılı inceleme notları `docs/` altında: `core-documents.md` (üç proje belgesi), `brand.md` (logo, renk, kontrast), `content-curriculum.md` (teknikler, öğrenme yolu, içerik ilkeleri), `web-sources.md` (web ve video kaynakları). Notlar çelişirse bu dosya geçerlidir.

## Proje özeti

**Amaç.** İnsanlara YZ'den istedikleri sonucu almayı öğretmek. İnsanlar YZ'ye "doğru soruyu sormayı" bilmedikleri için tutarsız veya düşük kaliteli çıktı alıyor. Sunum bunu üç soruna ayırıyor:
1. Balık vermek mi, balık tutmayı öğretmek mi: hazır prompt kopyalamak, mantığı öğrenmenin yerini tutmuyor.
2. Deneme-yanılma maliyeti: zaman ve kredi kaybı.
3. Model-agnostik standart eksikliği ("Kule-i Babil problemi").

Sunumdaki üç çözüm: (1) kullanıcı her model için tekerleği yeniden icat etmek zorunda kalmaz; (2) YZ ile konuşmanın "mantığını" ve "yeni nesil okuryazarlığı" öğreten yapılandırılmış paketler; (3) test edilmiş, kalıp (pattern) hâline getirilmiş profesyonel bir prompt kütüphanesi. Çatı fikir: promptlarını GitHub yaklaşımıyla paylaşan, birbirini besleyen bir topluluk. Uzun vadeli vizyon, dünyadaki YZ kullanıcılarının "GitHub'ı" olacak küresel bir **AI Prompt Sözlüğü**.
- Sloganlar: "Konuşmayı öğrenin, öğrendiklerinizi paylaşın" · "Yapay Zekânın Yeni Alfabesi: Sadece sormayın, istediğiniz sonucu alın ve paylaşın"
- Değer sütunları: Sürdürülebilir AI Okuryazarlığı · Hız ve Maliyet Tasarrufu · Model Agnostik Standardizasyon
- Hedefler (gerçekleşmiş sonuç değil): ilk 12 ayda 5000+ aktif kullanıcı, ilk denemede %80 doğru çıktı.

**Hedef kitle** (kaynaklarda öncelik sırası yok):
- Rakip analizi: YZ geliştiricileri, prompt mühendisleri, YZ öğrenen öğrenciler, B2B teknoloji ekipleri.
- İş modeli kanvası: geliştiriciler ve araştırmacılar (YZ mühendisleri, veri bilimciler, akademisyenler, öğrenciler, hobi geliştiricileri); şirketler ve girişimler (B2B); prompt şablonu (ekosistemde model ve veri seti) paylaşıp görünürlük kazanmak isteyen üreticiler.
- Vizyon dünyadaki tüm YZ kullanıcıları; başlangıç noktası Türkçe/yerel topluluk.

**Hedeflenen özellikler** (hiçbiri henüz yapılmadı; kapsamı ve sırayı kullanıcı belirler). Sunumun arayüz tanımı ana ekranı, Prompt Laboratuvarı'nı ve GPT/Claude/Gemini önizleme panelini anlatıyor; diğer ayrıntılar sunumun çözüm slaytından, rakip analizinden ve iş modeli kanvasından derlendi. Bölüm adları öneridir.
- Arama odaklı ana ekran: topluluk kategorileri ve popüler prompt şemaları.
- **Prompt Laboratuvarı:** kullanıcı kendi promptunu rafine eder; kod yazmadan, tarayıcıda.
- **Arena:** aynı promptun GPT, Claude, Gemini ve açık model çıktıları yan yana, tek tıkla. Paylaşılan her prompt Arena'ya bağlıdır.
- **Prompt Kütüphanesi:** test edilmiş, kategorilere ayrılmış promptlar.
- **Öğren:** YZ okuryazarlığı için öğretim tasarımıyla hazırlanmış yapılandırılmış paketler.
- **Soru-Cevap:** YZ eğitimi odaklı yapılandırılmış soru-cevap; kullanıcı takıldığı yerde topluluktan destek alır.
- **Topluluk:** paylaşım, sürüm geçmişi, PR tabanlı katkı, şeffaf rozet ve puanlama, profil/portfolyo, self-service kayıt.

**Ekosistem vizyonu (istenmeden geliştirilmez, sitede istenmeden anılmaz):** model ve veri seti barındırma, GPU/compute kiralama, serverless inference API, Enterprise Private Hub, SDK/CLI, pazaryeri (%15-20 komisyon), sertifikasyon, prompt lisanslama.

**Rakipler.** Rakip analizinde: Hugging Face (doğrudan), LMSYS Chatbot Arena / OpenRouter (doğrudan/kısmi), PromptBase / FlowGPT (kısmi), Stack Overflow / Reddit (dolaylı). Sunum ayrıca Snack Prompt, AIPRM ve GitHub ile kıyaslıyor. Fark: rakiplerde dağınık duran model bulma, prompt fikri, çıktı kıyaslama ve soru-cevap adımlarını tek profilde birleştirmek (model barındırma ekosistem vizyonunda kalır); yeni başlayana uygun, yapılandırılmış ve canlı test edilebilir bilgi sunmak.

## Durum

Durum değişince (kapsam, yığın, logo, kurulum/test komutları) bu bölüm aynı değişiklikte güncellenir.
- Erken aşama (ön kuluçka). Sitenin ilk sürümü 30.11.2026'da kuruldu. Tasarım: `docs/superpowers/specs/2026-11-30-website-design.md`; uygulama planı: `docs/superpowers/plans/2026-11-30-website.md`.
- **Kapsam (kullanıcı 30.11.2026'da onayladı):** tanıtım sitesi ve Prompt Kütüphanesi önizlemesi. Sayfalar: Ana Sayfa, Özellikler, Prompt Kütüphanesi (liste ve prompt detay), Hakkında, İletişim, Gizlilik Politikası, 404. Prompt Laboratuvarı, Arena, Öğren, Soru-Cevap ve Topluluk "Yakında" olarak anlatılır, çalışmaz. Bunları geliştirme kararı ve özelliklerin sırası kullanıcıya aittir.
- **Yığın (kullanıcı 30.11.2026'da seçti):** Astro 7 + TypeScript, statik çıktı, Node.js ≥ 22.23.4. Backend, veritabanı ve barındırma yok. Çatı, barındırma, veritabanı ya da yeni bir servis eklemeden önce kullanıcıya sor. Proje sahibinin deneyimi (GitHub profiline göre): Python, Flutter/Dart, Supabase, HTML/CSS/JS, GitHub Pages.
- **Komutlar:** `npm install`; `npm run dev` (http://localhost:4321/tr/); `npm test` (Vitest); `npm run build` (`astro check` + `astro build`, çıktı `dist/`); `npm run preview`.
- **Yapı:**
  - Rotalar `src/pages/tr/` altında; sayfa görünümleri `src/views/`.
  - Arayüz metinleri `src/i18n/tr/*.ts`.
  - Promptlar `src/content/prompts/tr/*.yaml`; şema `src/content.config.ts`.
  - Gizlilik metni `src/content/legal/tr/gizlilik.md`.
  - Renkler `src/styles/tokens.css`.
- **İletişim:** admin@prompt-meister.com. İletişim formu veri göndermez; kullanıcının e-posta programını doldurulmuş bir taslakla açar (mailto). Site çerez, analitik ve tarayıcı depolaması kullanmaz.
- **Açık işler:**
  - Gizlilik metni için hukuki inceleme gerekiyor; veri sorumlusunun tüzel kimliği eklenmeli.
  - Barındırma belirlenmedi. Alan adı doğrulandı (02.12.2026): `https://prompt-meister.com`; `astro.config.mjs` içindeki `site`, canonical URL'ler, `sitemap-index.xml` ve `public/robots.txt` bu adı kullanır.

## Web sitesi kuralları

**İçerik**
- Sadece prompt verilmez, öğretilir: her prompt kartı, promptun neden işe yaradığını (teknik/kalıp) açıklar.
- Prompt kartı alanları: amaç, rol, bağlam, talimat, örnekler, kısıtlar, çıktı formatı, `{{değişkenler}}`, neden işe yarar (teknik açıklaması), etiketler (teknik · kullanım alanı · seviye), test edilen modeller.
- "Test edildi" rozeti yalnızca kayıtlı kanıtla gösterilir: model ve sürüm, parametreler, tarih, birden çok çalıştırma, sonuç. "Son test tarihi" görünür. Model değişince yeniden test edilir; bu editoryal bir süreçtir, otomatik test işi kullanıcıya sorulmadan kurulmaz.
- Model-agnostik ve tarafsız: hiçbir sağlayıcı öne çıkarılmaz. Kıyaslamalarda aynı prompt ve girdi, eşdeğer parametreler kullanılır; parametreler çıktının yanında gösterilir. Modele özgü ipuçları "Model notu" olarak ayrılır.
- Dürüst sunum: henüz yapılmamış özellik "Yakında" etiketiyle gösterilir. Sayaçlar ve sosyal kanıtlar gerçek veriden gelir. Hedefler sonuç gibi yazılmaz.
- promptingguide.ai dahil hiçbir sitenin, kitabın, videonun ya da rakip kütüphanenin içeriği kopyalanmaz veya birebir çevrilmez; özgün Türkçe içerik yazılır, kaynağa bağlantı verilir.

**Dil**
- Arayüz Türkçe. i18n baştan kurulur: metin koda gömülmez, URL'de dil ön eki kullanılır (`/tr/`, ileride `/en/`).
- Türkçe sayfalarda `lang="tr"` bulunur. Büyük/küçük harf dönüşümü, arama eşleştirmesi ve sıralama `tr-TR` yerel ayarıyla yapılır (i/İ, ı/I).
- Kullanıcıya "siz" diye hitap edilir (sloganlardaki gibi); düğme etiketleri kısa emir kipindedir (ör. "Paylaş", "Kaydet").
- Sabit terimler (her yerde aynen): prompt (çevrilmez), Prompt Kütüphanesi, Prompt Laboratuvarı, Arena, Öğren, Soru-Cevap, Topluluk, yapay zekâ (YZ). "AI" yalnızca özel adlarda ve alıntılarda kalır (AI Prompt Sözlüğü, değer sütunları). Bir teknik ya da jargon her sayfada ilk geçtiğinde açıklanır; teknikler "Türkçe (İngilizce)" yazılır, ör. "düşünce zinciri (chain-of-thought)".
- Kod, dosya adları ve commit mesajları İngilizce.

**Marka ve tasarım**
- Logo dosyalarının asılları NotebookLM defterinde. Yatay lockup (defterde `promptmeister.jpg`): izometrik 3D "M" ikonu, yanında iki satır "Prompt / Meister". Tek başına ikon (ana dosya): defterde `logom.png`. İkisi de repoda (02.12.2026): `src/assets/brand/logo-icon.png` (başlık, favicon, Apple dokunma ikonu) ve `src/assets/brand/logo-lockup.jpg` (Footer ve OpenGraph önizleme görseli); ayrıntılar `src/assets/brand/README.md`. Siyah zeminli ikon varyantı (`logo-icon-dark.jpg`, defterdeki `f63de1.jpg` ile aynı çizim) yalnızca favicon yedeğidir. Logo yeniden çizilmez, renklendirilmez, esnetilmez, efekt eklenmez. JPG lockup'ın zemini opak açık gri; yalnızca aynı açık zeminde kullanılır. SVG ve şeffaf lockup yok.
- Marka adı metinde her zaman "Prompt Meister" diye yazılır. Ekler kesme işaretiyle gelir ve kalın ünlüyle yazılır: "Meister'ın", "Meister'a", "Meister'da" (kullanıcı 02.12.2026'da seçti). Site metinleri şimdilik marka adına ek getirmeyecek biçimde yazılmıştır.
- Palet (logodan tahmin edildi, geçici; renkler tek yerde değişken olarak tanımlanır): ana renk ve metin `#0B162C`, ikincil metin `#3B5A7A`, sayfa zemini `#F5F5F3`, bölüm/kart zemini `#E2E6EB`, dekoratif ayırıcı `#C8D1DC`, prompt/kod bloğu zemini `#0E2036`. Vurgu: ana eylem (CTA) düğmesi zemini `#2D73AD` (üstünde beyaz metin), bağlantı ve odak `#235895`. Mavi dışı renkler (kırmızı, turuncu, yeşil vb.) yalnızca durum mesajlarında kullanılır.
- Koyu tema istenmeden eklenmez: koyu zemin için logo varyantı yok ve `#235895` koyu zeminde okunmuyor.
- Görünüm modern, teknik ve güven veren: soğuk lacivert tonlar, izometrik ve keskin geometri, küçük köşe yarıçapı. Neon, glow ve büyük gölge kullanılmaz.
- Tipografi (kullanıcı 30.11.2026'da seçti): başlık ve gövde Plus Jakarta Sans, prompt ve kod blokları JetBrains Mono. İkisi de siteye gömülüdür (Fontsource), üçüncü taraf font isteği yapılmaz. Başlıklar kalındır (750-800). Türkçe karakter desteği zorunlu.
- Erişilebilirlik: WCAG 2.2 AA. Metin ≥ 4,5:1; büyük metin, form alanı sınırı ve odak göstergesi ≥ 3:1. `#C8D1DC` açık zeminde yalnızca dekoratiftir (1,2-1,4:1); form ve odak sınırlarında `#3B5A7A` kullanılır. `#2D73AD` küçük metin rengi olarak kullanılmaz. Klavyeyle tam kullanım, mobil uyumlu düzen.

**Güvenlik ve gizlilik**
- LLM API anahtarları yalnızca sunucuda tutulur; model çağrıları backend üzerinden, kullanıcı başı kota ve rate limit ile yapılır.
- Platformun kendi sistem talimatları kullanıcı girdisinden ayrı tutulur (prompt injection). Model çıktıları ve topluluk içeriği güvenilmeyen veridir; HTML'e dönüştürülmeden önce temizlenir (XSS).
- Topluluk ve Prompt Laboratuvarı içeriği moderasyondan geçer; yöntem belirlenmedi, bu akışı kurmadan önce kullanıcıya sor.
- KVKK/GDPR: kullanıcı promptları ve etkileşim verisi açık rıza olmadan analiz, model eğitimi ya da lisanslama için kullanılmaz. Örneklerde kişisel veri ya da API anahtarı bulunmaz.
