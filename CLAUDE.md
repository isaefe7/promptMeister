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

**Hedeflenen özellikler** (Topluluk altındaki self-service kayıt dışında hiçbiri henüz yapılmadı; kapsamı ve sırayı kullanıcı belirler). Sunumun arayüz tanımı ana ekranı, Prompt Laboratuvarı'nı ve GPT/Claude/Gemini önizleme panelini anlatıyor; diğer ayrıntılar sunumun çözüm slaytından, rakip analizinden ve iş modeli kanvasından derlendi. Bölüm adları öneridir.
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
- **Eklenen kapsam (kullanıcı 02.12.2026'da istedi):** kullanıcı hesabı (Kayıt Ol `/tr/kayit`, Giriş Yap `/tr/giris`, şifre sıfırlama `/tr/sifre-sifirla` ve `/tr/sifre-yenile`; Navbar'da hesap menüsü ve Çıkış Yap) ile sitenin tamamının İngilizce sürümü (`/en/`, Prompt Kütüphanesi kartları dahil) ve sağ üstte bayraklı dil seçici. Hesap şimdilik yalnızca oturum açmayı sağlar; Topluluk özellikleri hâlâ "Yakında".
- **Hesap formu ve menü (kullanıcı 06.12.2026'da istedi):** kayıtta ad soyad yerine kullanıcı adı (nickname; 3-20 karakter, harf/rakam/`.`/`_`/`-`, Supabase `user_metadata.nickname`), parola tekrar alanı (şifre yenilemede de) ve parolanın kullanıcı adını içermemesi kuralı (büyük/küçük harf ve i/ı/İ/I farkı gözetilmez). Kullanıcı adının benzersizliği denetlenmiyor; bunun için tablo gerekir, önce kullanıcıya sor. Giriş/kayıt yazı alanları iki temada beyaz; Kayıt Ol düğmeleri ve "Parolayı göster" işareti Kayısı `#E8A27C` (`--color-signup`). Navbar'a Laboratuvar, Eğitim, Topluluk eklendi; Özellikler sayfasındaki "Yakında" bölümlerine bağlanır ve "Yakında" etiketi taşır. Gizlilik metnindeki veri listesi kullanıcı adına göre güncellendi. Navbar 82rem altında menü düğmesine katlanır.
- **Hesabım sayfası (kullanıcı 06.12.2026'da istedi):** `/tr/hesabim`, `/en/account` (noindex; hesap menüsünde bağlantı). Profil yalnızca görüntülenir (kullanıcı adı değiştirilemez, kullanıcının kararı). Parola değiştirme mevcut parolayı yeniden doğrular. Hesap silme: e-posta adresini yazarak onay ve (e-posta hesaplarında) parola, sonra Supabase veritabanı fonksiyonu `public.delete_own_account()` (security definer, yalnızca çağıranın kendi kullanıcısını siler; `anon` çağıramaz; son 5 dakikada verilmiş bir erişim belirteci ister, sayfa silmeden hemen önce parola girişi ya da oturum yenilemeyle taze belirteç alır; SQL `supabase/migrations/` altında). Mantık `src/scripts/account.ts`. Oturum yoksa SDK yüklenmez.
- **İçerik ekleri (06.12.2026):** her tekniğin birincil kaynağı `src/data/technique-sources.ts` (makale, OWASP, RFC; sağlayıcı belgesi yok); prompt sayfalarında "Kaynaklar ve ileri okuma", sözlükte "Kaynak:" bağlantısı; prompt şemasında isteğe bağlı `sources`. `/favicon.ico` derlemede marka ikonundan üretilir (`src/pages/favicon.ico.ts`); 48 ve 192 px ikonlar da var.
- **Yığın (kullanıcı 30.11.2026'da seçti):** Astro 7 + TypeScript, statik çıktı, Node.js ≥ 22.23.4. Kendi backend'i ve barındırma yok. Kimlik doğrulama Supabase Auth ile tarayıcıda yapılır (`@supabase/supabase-js`; kullanıcı 02.12.2026'da istedi); Prompt Meister'in Supabase'de tablosu yok; tek veritabanı nesnesi `delete_own_account()` fonksiyonu. Aynı Supabase projesinde başka bir uygulamaya ait görünen `public.user_schedules` tablosu var (06.12.2026'da görüldü: RLS kapalı, `anon` okuyup yazabiliyor; kullanıcıya bildirildi). Tablo eklenirse Row Level Security zorunlu. Çatı, barındırma, veritabanı ya da yeni bir servis eklemeden önce kullanıcıya sor. Proje sahibinin deneyimi (GitHub profiline göre): Python, Flutter/Dart, Supabase, HTML/CSS/JS, GitHub Pages.
- **Ortam:** `.env` (git'e girmez; şablon `.env.example`): `PUBLIC_SUPABASE_URL`, `PUBLIC_SUPABASE_ANON_KEY`. Derlemede istemci koduna gömülür; `service_role` anahtarı asla kullanılmaz. Değerler yoksa auth sayfaları "yapılandırılmadı" mesajı gösterir ve SDK yüklenmez.
- **Komutlar:** `npm install`; `npm run dev` (http://localhost:4321/tr/); `npm test` (Vitest); `npm run build` (`astro check` + `astro build`, çıktı `dist/`); `npm run preview`.
- **Yapı:**
  - Rotalar `src/pages/tr/` ve `src/pages/en/` altında, slug'lar `src/i18n/routes.ts`; sayfa görünümleri `src/views/`.
  - Arayüz metinleri `src/i18n/tr/*.ts` (kaynak) ve `src/i18n/en/*.ts` (aynı yapı, tip denetimli).
  - Promptlar `src/content/prompts/<dil>/*.yaml`; çeviri `translationKey` alanıyla Türkçe dosya adına bağlanır; şema `src/content.config.ts`.
  - Gizlilik metni `src/content/legal/tr/gizlilik.md` ve `src/content/legal/en/privacy.md`.
  - Auth: `src/lib/auth-config.ts`, `supabase.ts`, `auth-validation.ts`, `auth-errors.ts`.
  - Renkler `src/styles/tokens.css`.
- **İletişim:** support@prompt-meister.com (kullanıcı 02.12.2026'da seçti; Cloudflare Email Routing ile; admin@prompt-meister.com da çalışır). İletişim formu veri göndermez; kullanıcının e-posta programını doldurulmuş bir taslakla açar (mailto). Site çerez ve analitik kullanmaz. Cloudflare Web Analytics (RUM) 02.12.2026'dan beri otomatik kurulumla beacon betiği ekliyordu; kullanıcının onayıyla 06.12.2026'da panelden kapatıldı (silinmedi). Yeniden açılmaz; CSP de `static.cloudflareinsights.com` betiğini engeller. Tarayıcı depolaması yalnızca giriş yapan kullanıcının Supabase oturumu için kullanılır (localStorage anahtarı `pm-auth`); oturum yoksa SDK yüklenmez ve Supabase'e istek gitmez.
- **Barındırma (kullanıcı 02.12.2026'da bildirdi):** Cloudflare Workers & Pages, GitHub deposundan yayında. `prompt-meister.com` ve `www.prompt-meister.com` DNS'i Cloudflare'de; e-posta Cloudflare Email Routing ile yönlendirilir. Alan adı: `https://prompt-meister.com`; `astro.config.mjs` içindeki `site`, canonical URL'ler, `sitemap-index.xml` ve `public/robots.txt` bu adı kullanır. Dağıtım ayarı depodaki `wrangler.jsonc` dosyasında (06.12.2026): yalnızca statik `dist/` (Worker betiği ve adaptör yok), bilinmeyen adreste en yakın `404.html` (`/en/` altında İngilizce `en/404.html`, `src/pages/en/404.astro`; derleme sonrası `astro.config.mjs` içindeki küçük entegrasyon taşır; diğerlerinde kök `404.html`), `main` dışındaki dallar `npx wrangler preview` ile önizleme alır (`previews` bloğu). Bu dosya varken Cloudflare'in otomatik kurulumu (`astro add cloudflare`) çalışmaz. Özel alan adları panelde bağlı, dosyada yok. Sonda `/` olmayan sayfa adresleri panelde tanımlı bir Redirect Rule ile 301'le `/` eklenmiş hâline gider (06.12.2026; içinde `.` olan dosya yolları ve `/cdn-cgi/` hariç, sorgu dizesi korunur); kural kaldırılırsa Cloudflare varsayılan 307'ye döner. Önbellek: `/_astro/*` bir yıl (`immutable`), HTML her ziyarette doğrulanır (`public/_headers`). `.env` depoya girmediği için `PUBLIC_SUPABASE_URL` ve `PUBLIC_SUPABASE_ANON_KEY` Cloudflare projesinin derleme ortam değişkenlerinde de tanımlı olmalı; Supabase üyelik ve veritabanı için kullanılmaya devam eder.
- **Açık işler:**
  - Gizlilik metni için hukuki inceleme gerekiyor; veri sorumlusunun tüzel kimliği, Supabase projesinin sunucu bölgesi (06.12.2026'da görüldü: `eu-west-1`, İrlanda) ve yurt dışı aktarım dayanağı eklenmeli. İngilizce metin Türkçenin çevirisidir.
  - Supabase bağlı (06.12.2026): Site URL `https://prompt-meister.com`; izinli yönlendirmeler `/tr/giris/`, `/en/login/`, `/tr/sifre-yenile/`, `/en/reset-password/`, `/tr/`, `/en/` (Google/GitHub dönüşü). Açık: `www.prompt-meister.com` ana adrese yönlendirilmiyor ve izinli listede yok (oradan giriş ve parola sıfırlama kök adrese düşer); e-posta doğrulaması kapalı (`mailer_autoconfirm`), bilerek mi soruldu, yanıt bekleniyor.
  - Gizlilik metninde Cloudflare kayıtlarının saklama süresi ve e-postaların tutulduğu sağlayıcı eksik.

## Web sitesi kuralları

**İçerik**
- Sadece prompt verilmez, öğretilir: her prompt kartı, promptun neden işe yaradığını (teknik/kalıp) açıklar.
- Prompt kartı alanları: amaç, rol, bağlam, talimat, örnekler, kısıtlar, çıktı formatı, `{{değişkenler}}`, neden işe yarar (teknik açıklaması), etiketler (teknik · kullanım alanı · seviye), test edilen modeller.
- "Test edildi" rozeti yalnızca kayıtlı kanıtla gösterilir: model ve sürüm, parametreler, tarih, birden çok çalıştırma, sonuç. "Son test tarihi" görünür. Model değişince yeniden test edilir; bu editoryal bir süreçtir, otomatik test işi kullanıcıya sorulmadan kurulmaz.
- Model-agnostik ve tarafsız: hiçbir sağlayıcı öne çıkarılmaz. Kıyaslamalarda aynı prompt ve girdi, eşdeğer parametreler kullanılır; parametreler çıktının yanında gösterilir. Modele özgü ipuçları "Model notu" olarak ayrılır.
- Dürüst sunum: henüz yapılmamış özellik "Yakında" etiketiyle gösterilir. Sayaçlar ve sosyal kanıtlar gerçek veriden gelir. Hedefler sonuç gibi yazılmaz.
- promptingguide.ai dahil hiçbir sitenin, kitabın, videonun ya da rakip kütüphanenin içeriği kopyalanmaz veya birebir çevrilmez; özgün Türkçe içerik yazılır, kaynağa bağlantı verilir.

**Dil**
- Arayüz Türkçe ve İngilizce (İngiliz İngilizcesi, `en-GB`); Türkçe kaynak dildir, her yeni metin iki dilde birlikte eklenir. Metin koda gömülmez, URL'de dil ön eki kullanılır (`/tr/`, `/en/`). Dil seçici her sayfada sağ üstte, Türk ve Birleşik Krallık bayraklarıyla.
- Türkçe sayfalarda `lang="tr"`, İngilizce sayfalarda `lang="en"` bulunur; çevirisi olan sayfalar hreflang ile bağlanır. Büyük/küçük harf dönüşümü, arama eşleştirmesi ve sıralama `tr-TR` yerel ayarıyla yapılır (i/İ, ı/I).
- Kullanıcıya "siz" diye hitap edilir (sloganlardaki gibi); düğme etiketleri kısa emir kipindedir (ör. "Paylaş", "Kaydet").
- Sabit terimler (her yerde aynen): prompt (çevrilmez), Prompt Kütüphanesi, Prompt Laboratuvarı, Arena, Öğren, Soru-Cevap, Topluluk, yapay zekâ (YZ). "AI" yalnızca özel adlarda ve alıntılarda kalır (AI Prompt Sözlüğü, değer sütunları). Bir teknik ya da jargon her sayfada ilk geçtiğinde açıklanır; teknikler "Türkçe (İngilizce)" yazılır, ör. "düşünce zinciri (chain-of-thought)".
- Kod, dosya adları ve commit mesajları İngilizce.

**Marka ve tasarım**
- Logo dosyalarının asılları NotebookLM defterinde. Yatay lockup (defterde `promptmeister.jpg`): izometrik 3D "M" ikonu, yanında iki satır "Prompt / Meister". Tek başına ikon (ana dosya): defterde `logom.png`. İkisi de repoda (02.12.2026): `src/assets/brand/logo-icon.png` (başlık, favicon, Apple dokunma ikonu) ve `src/assets/brand/logo-lockup.jpg` (Footer ve OpenGraph önizleme görseli); ayrıntılar `src/assets/brand/README.md`. Siyah zeminli ikon varyantı (`logo-icon-dark.jpg`, defterdeki `f63de1.jpg` ile aynı çizim) yalnızca favicon yedeğidir. Logo yeniden çizilmez, renklendirilmez, esnetilmez, efekt eklenmez. JPG lockup'ın zemini opak açık gri; yalnızca aynı açık zeminde kullanılır. SVG ve şeffaf lockup yok.
- Marka adı metinde her zaman "Prompt Meister" diye yazılır. Ekler kesme işaretiyle gelir ve kalın ünlüyle yazılır: "Meister'ın", "Meister'a", "Meister'da" (kullanıcı 02.12.2026'da seçti). Site metinleri şimdilik marka adına ek getirmeyecek biçimde yazılmıştır.
- Palet (kullanıcı 02.12.2026'da seçti; sıcak beş renk: Krem `#F7EBDD`, Espresso `#2F2A28`, Aqua Splash `#85CED1`, Terakota `#C4623F`, Kayısı `#E8A27C`; soğuk lacivert/camgöbeği yüzey tonları kaldırıldı). Koyu temanın zemini 03.12.2026'da kullanıcının isteğiyle espresso yerine açık lacivert oldu. Renkler yalnızca `src/styles/tokens.css` içinde değişken olarak tanımlanır:
  - Açık tema: sayfa `#F7EBDD`, kart ve form `#FCF7F0`, dekoratif kenarlık `#E4D4C1`, kod/prompt bloğu `#EFE1D0`, ana metin `#2F2A28`, ikincil metin `#635A56`. Birincil düğme `#85CED1` zemin üzerinde `#2F2A28` metin. Terakota `#C4623F` vurgu çizgileri, etkin sekme ve odak halkası içindir; bağlantı metni küçük metinde 4,5:1 için koyu terakota `#9A4629` (hover `#7E3820`). Rozet ve kategori etiketleri `#E8A27C` zemin üzerinde `#2F2A28`; yumuşak dolgu `#F4DCCA` (kayısı %20).
  - Koyu tema (açık lacivert): sayfa `#26344F`, kart ve form `#2F3E5B`, kenarlık `#46536F`, kod bloğu ve form alanı/hata kutusu (`--color-field`, 06.12.2026) `#1C2740`, yumuşak dolgu `#45404F`, ana metin `#F7EBDD`, ikincil metin `#C9CDD8`. Birincil düğme ve bağlantılar `#85CED1` (düğme içi `#2F2A28`); vurgu çizgisi açık terakota `#D4704B` (`#C4623F` lacivert kartta 2,6:1 kalır), etiket `#E8A27C`.
  - Durum renkleri (hata, başarı, uyarı) yalnızca durum mesajlarında.
- Koyu tema işletim sistemi tercihini (`prefers-color-scheme`) izler; elle geçiş düğmesi yok (tercih saklamak tarayıcı depolaması gerektirir). Logolar koyu zeminde yeniden renklendirilmez; açık bir plaka üzerinde gösterilir.
- Görünüm modern, teknik ve güven veren: açık temada sıcak krem, koyu temada açık lacivert zemin, aqua ve terakota vurgular, izometrik ve keskin geometri, küçük köşe yarıçapı. Neon, glow ve büyük gölge kullanılmaz.
- Tipografi (kullanıcı 30.11.2026'da seçti): başlık ve gövde Plus Jakarta Sans, prompt ve kod blokları JetBrains Mono. İkisi de siteye gömülüdür (Fontsource), üçüncü taraf font isteği yapılmaz. Başlıklar kalındır (750-800). Türkçe karakter desteği zorunlu.
- Erişilebilirlik: WCAG 2.2 AA, iki temada da. Metin ≥ 4,5:1; büyük metin, form alanı sınırı ve odak göstergesi ≥ 3:1. Kenarlık renkleri (`#E4D4C1`, `#46536F`) yalnızca dekoratiftir (~1,2-1,6:1); form sınırlarında ikincil metin rengi kullanılır. `#85CED1`, `#E8A27C` ve `#C4623F` açık zeminde küçük metin rengi olarak kullanılmaz. Renkli dolgulu kutuların (hata özeti, bilgi paneli) içindeki bağlantılar ana metin renginde ve altı çizili olur; bağlantı ve hata rengi bu dolgularda 4,5:1'in altında kalır. Klavyeyle tam kullanım, mobil uyumlu düzen.

**Güvenlik ve gizlilik**
- HTTP her zaman HTTPS'e yönlenir (Cloudflare "Always Use HTTPS", 06.12.2026). Güvenlik başlıkları (HSTS, nosniff, Referrer-Policy, Permissions-Policy, X-Frame-Options, `frame-ancestors`) `public/_headers` içinde. İçerik Güvenlik Politikası (CSP) Astro'nun `security.csp` özelliğiyle her sayfaya `<meta>` olarak eklenir; `astro.config.mjs` yönergeleri tutar ve `is:inline` betiklerin özetini (hash) derleme sonunda ekler. Yeni bir dış kaynak (font, betik, API) eklenirse `connect-src`/`script-src` güncellenir; satır içi `style="..."`, `eval` ve `innerHTML` kullanılmaz.
- LLM API anahtarları yalnızca sunucuda tutulur; model çağrıları backend üzerinden, kullanıcı başı kota ve rate limit ile yapılır.
- Platformun kendi sistem talimatları kullanıcı girdisinden ayrı tutulur (prompt injection). Model çıktıları ve topluluk içeriği güvenilmeyen veridir; HTML'e dönüştürülmeden önce temizlenir (XSS).
- Topluluk ve Prompt Laboratuvarı içeriği moderasyondan geçer; yöntem belirlenmedi, bu akışı kurmadan önce kullanıcıya sor.
- KVKK/GDPR: kullanıcı promptları ve etkileşim verisi açık rıza olmadan analiz, model eğitimi ya da lisanslama için kullanılmaz. Örneklerde kişisel veri ya da API anahtarı bulunmaz.
