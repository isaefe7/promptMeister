# Prompt testi kanıt kayıtları: tasarım belgesi

> Tarih: 07.12.2026. Kullanıcı kararları: bir sonraki adım "test kanıt kayıtları"; ziyaretçi modelin ürettiği çıktıları kendisi görebilmeli; testler kullanıcının kendi bilgisayarındaki bir betikle (yaklaşım 2) çalışır; sağlayıcılar OpenAI, Anthropic, Google Gemini ve yerelde Ollama ile açık model. Kullanıcı geri kalan kararları bıraktı ("her şeye sen karar ver"); bu belgede **[karar]** ile işaretli maddeler o yetkiyle verilmiştir.

## 1. Amaç ve neden

Prompt Kütüphanesi "test edilmiş promptlar" vaat ediyor, ama 12 kartın hiçbirinde test kaydı yok; hepsi "Henüz test edilmedi" gösteriyor. CLAUDE.md kuralı: "Test edildi" rozeti yalnızca kayıtlı kanıtla (model ve sürüm, parametreler, tarih, birden çok çalıştırma, sonuç) gösterilir.

Bugünkü şemadaki test kaydı (`src/content.config.ts`, `testRecord`) yalnızca tek kelimelik bir sonuç tutuyor. Kullanıcının isteği bundan fazlası: ziyaretçi, gönderilen promptu ve modelin her çalıştırmada ürettiği çıktıyı kendi gözüyle görüp sonucu kendisi yargılayabilmeli. Rozet bir iddia değil, incelenebilir bir kanıt olmalı.

## 2. Hedefler, hedef olmayanlar, anti-hedefler

**Hedefler**
- Kullanıcı, tek bir komutla bir kartın bir dildeki hâlini bir modelde N kez çalıştırıp kanıt dosyası üretir.
- Kanıt dosyası; gönderilen promptun tam metnini, API'nin döndürdüğü model sürümünü, parametreleri, tarihi ve her çalıştırmanın tam çıktısını içerir.
- Kullanıcı çıktıları okuyup hükmü (`ok` / `sometimes-ok` / `not-ok`) ve isteğe bağlı notu kendisi yazar; hüküm verilmeden kayıt sitede görünmez.
- Prompt detay sayfası her test için girdiyi ve tüm çıktıları açılır bir bölümde gösterir; mevcut rozet, "Son test tarihi" ve kütüphane filtresi bu kayıtlardan beslenir.

**Hedef olmayanlar**
- Arena (ziyaretçinin kendi promptunu modellerde çalıştırması). Bu iş sitede model çağrısı yapmaz.
- Otomatik puanlama ya da modelle hüküm verme. Hüküm editoryaldir, insan verir.
- Zamanlanmış, CI'da ya da sunucuda çalışan test. Betik yalnızca kullanıcı yazınca çalışır.

**Anti-hedefler (çalışsa bile başarısızlık sayılır)**
- API anahtarının depoya, kanıt dosyasına, derleme çıktısına ya da sohbete sızması.
- Model çıktısının HTML/Markdown olarak yorumlanıp sayfaya işlenmesi (XSS; CLAUDE.md: model çıktısı güvenilmeyen veridir).
- Bir sağlayıcının öne çıkarılması (sıralama, renk, varsayılan model).
- Promptun metni değiştikten sonra eski testin yeni metin için kanıt gibi gösterilmesi.

## 3. Kısıtlar

- Statik Astro sitesi, kendi backend'i yok; sitede model çağrısı ve API anahtarı olmaz.
- CLAUDE.md: "otomatik test işi kullanıcıya sorulmadan kurulmaz" — kullanıcı bu betiği onayladı (07.12.2026); zamanlayıcı/CI eklenmez.
- Model-agnostik ve tarafsız; kıyaslamada aynı prompt ve girdi, eşdeğer parametreler; parametreler çıktının yanında gösterilir.
- Her yeni arayüz metni TR ve EN birlikte (`src/i18n/tr`, `src/i18n/en`); kod, dosya adları ve commit mesajları İngilizce.
- WCAG 2.2 AA, klavyeyle kullanım, satır içi `style` ve `innerHTML` yok.
- Node.js ≥ 22.23.4 (yerelde 26.13.1); `src/lib/prompt.ts` hiçbir şey içe aktarmıyor, Node'un TypeScript tip ayıklamasıyla doğrudan yüklenebilir.

## 4. Değerlendirilen yaklaşımlar

1. **Elle çalıştırma.** Kullanıcı promptu sohbet uygulamalarına yapıştırır, çıktıları dosyaya kopyalar. Anahtar ve maliyet yok; ama sohbet uygulamalarında sıcaklık gibi parametreler ayarlanamaz ya da görünmez ("eşdeğer parametre" kuralı zayıflar) ve 12 kart × 2 dil × 4 model × N çalıştırma kopyalamak çok yavaştır.
2. **Kullanıcının bilgisayarında çalışan test betiği (seçilen).** Sağlayıcı API'lerini kullanıcının yerel anahtarlarıyla çağırır, parametreleri sabitler ve kaydeder, kanıt dosyası yazar; hükmü kullanıcı verir. Kural gereği parametrelerin kaydedildiği ve testlerin tekrarlanabildiği tek seçenek. Bedeli: API anahtarları ve küçük çalıştırma maliyeti.
3. **Sunucuda çalışan test (Supabase Edge Function).** Fiilen Arena'nın altyapısı; kota, hız sınırı ve backend getirir. Bu adım için fazla ağır.

Kullanıcı 2'yi seçti.

## 5. Tasarım

### 5.1 Komut

`package.json`'a betik: `"prompt-test": "node --env-file-if-exists=.env.prompt-test scripts/prompt-test.ts"`.

```
npm run prompt-test -- <translationKey> --locale <tr|en> --model <sağlayıcı>:<model-kimliği> [--runs 3] [--dry-run] [--yes]
```

- `<translationKey>`: kartın Türkçe dosya adı (ör. `problemi-adim-adim-coz`); `--locale en` ile aynı anahtarı taşıyan İngilizce kart seçilir.
- `--model`: `openai:<id>`, `anthropic:<id>`, `gemini:<id>`, `ollama:<id>`. **[karar]** Betikte model kimliği gömülü değildir; hangi modelin test edileceğini her seferinde kullanıcı yazar (eskiyen ve bir sağlayıcıyı varsayılan yapan kimlikler olmaz).
- `--runs`: varsayılan 3, en az 2 (şema kuralı), en çok 10.
- `--dry-run`: hiçbir API çağrısı yapmadan gönderilecek promptu, parametreleri, çağrı sayısını ve tahmini token sayısını yazdırır.
- Onay: çağrıdan önce aynı özet yazdırılır ve `y` beklenir; `--yes` bu soruyu atlar.

### 5.2 Gönderilen girdi

- **[karar]** Prompt metni, sitedeki "kopyala" ile aynı fonksiyonla kurulur: `assemblePrompt(toPromptParts(kart), <dilin common.prompt.labels>)`, ardından `fillTemplate(metin, değerler)` ile her `{{değişken}}` kartın `variables[].example` değeriyle doldurulur. Böylece girdi herkese açık ve tekrarlanabilir; örnek değerler zaten sitede yayımlı olduğu için kişisel veri içermez.
- **[karar]** Metin tek bir kullanıcı (user) mesajı olarak gönderilir, sistem mesajı kullanılmaz. Kart tek parça, modelden bağımsız bir metindir; dört sağlayıcıda da aynı biçim eşdeğer kalır.
- Gönderilen metnin SHA-256 özeti kanıt dosyasına yazılır (§5.5 "eskimiş test").
- Kartın etiket sözlüğü betik tarafından `src/i18n/<dil>/` altından okunur; içe aktarma zinciri Node'da yüklenemiyorsa (ör. `.ts` uzantısız göreli içe aktarmalar) uygulayıcı etiketleri ve birleştirmeyi Node'da çalışan, testli bir köprü modülüyle sağlar; amaç sitedekiyle bayt bayt aynı metin. Bunu bir birim testi doğrular (aynı kart için site birleştirmesi = betik birleştirmesi).

### 5.3 Parametreler (test standardı) **[karar]**

- `temperature: 0.7` — sağlayıcıların tipik varsayılanına yakın; çalıştırmalar arası değişkenliği görünür kılar ("bazen çalıştı" hükmü anlamlı olur). `0` seçilmedi: gerçek kullanımı temsil etmez ve tekrarlı çalıştırmayı anlamsızlaştırır.
- Azami çıktı: `4096` token (dört sağlayıcıda da aynı adla ifade edilir: OpenAI `max_completion_tokens`, Anthropic `max_tokens`, Gemini `maxOutputTokens`, Ollama `num_predict`).
- Diğer örnekleme ayarları (top_p, top_k, seed) gönderilmez; sağlayıcı varsayılanı kullanılır ve kayıtta "gönderilmedi" sayılır.
- Bir model bir parametreyi reddederse (ör. bazı akıl yürütme modelleri `temperature` kabul etmez) betik o parametreyi çıkarıp yeniden dener ve kayda **gerçekte gönderileni** yazar; sayfa da onu gösterir. Eşdeğerlik böylece dürüstçe görünür kalır.
- Çalıştırmalar sıralı yapılır (aynı anda değil); 429/5xx yanıtında üstel bekleme ile en çok 2 yeniden deneme. Herhangi bir çalıştırma sonunda başarısızsa **dosya yazılmaz** (yarım kanıt yok) ve hata gösterilir.

### 5.4 Sağlayıcı bağdaştırıcıları

Her biri tek fonksiyon: `run(prompt, params) → { output, version, inputTokens, outputTokens, finishReason, latencyMs }`; yalnızca `fetch`, yeni bağımlılık yok.

| Sağlayıcı | Uç nokta | Anahtar (`.env.prompt-test`) | Sürüm alanı |
|---|---|---|---|
| OpenAI | `POST https://api.openai.com/v1/chat/completions` | `OPENAI_API_KEY` | yanıttaki `model` |
| Anthropic | `POST https://api.anthropic.com/v1/messages` | `ANTHROPIC_API_KEY` | yanıttaki `model` |
| Gemini | `POST https://generativelanguage.googleapis.com/v1beta/models/<id>:generateContent` (anahtar `x-goog-api-key` başlığında, URL'de değil) | `GEMINI_API_KEY` | yanıttaki `modelVersion` |
| Ollama | `POST <OLLAMA_HOST veya http://localhost:11434>/api/chat` (`stream: false`) | — | `/api/tags` listesindeki modelin özeti (digest) ile `<id>@<digest ilk 12>` |

Uygulayıcı istek/yanıt alanlarını uygulama sırasında sağlayıcıların güncel belgeleriyle doğrular.

### 5.5 Kanıt dosyası ve koleksiyon

Yer: `src/content/prompt-tests/<dil>/<translationKey>/<YYYY-MM-DD>-<sağlayıcı>-<model-slug>.yaml`. Aynı gün aynı model yeniden test edilirse sona `-2`, `-3` eklenir (eski dosya ezilmez).

```yaml
prompt: problemi-adim-adim-coz   # translationKey
locale: tr
provider: openai                 # openai | anthropic | gemini | ollama
model: <kullanıcının yazdığı kimlik>
version: <API'nin döndürdüğü sürüm>
date: 2026-12-07
parameters: { temperature: 0.7, max_output_tokens: 4096 }   # gerçekte gönderilenler
promptSha256: <64 hex>
input: |                         # gönderilen metnin tamamı
  ...
runs:                            # en az 2
  - output: |
      ...
    inputTokens: 412
    outputTokens: 388
    finishReason: stop
    latencyMs: 5321
verdict: pending                 # pending | ok | sometimes-ok | not-ok
notes: ""                        # isteğe bağlı, kullanıcının kısa açıklaması
```

- Yeni Astro koleksiyonu `promptTests` (`src/content.config.ts`), Zod şemasıyla; `runs.length >= 2`, `promptSha256` 64 hex, `verdict` enum.
- **[karar]** Prompt şemasındaki satır içi `tests` alanı kaldırılır (12 kartta da boş). `isTested` ve `lastTestDate` artık bu koleksiyondan, kartın `translationKey` + dili ile eşleşen kayıtlardan hesaplanır; böylece rozet, "Son test tarihi", kütüphane "yalnızca test edilenler" filtresi ve Özellikler sayfasındaki "henüz test yok" notu tek kaynaktan beslenir. Bu fonksiyonlar senkron kullanılıyorsa uygulayıcı çağıranları uyarlar.
- **Görünürlük kuralı:** `verdict: pending` kayıt sitede hiç görünmez ve rozet kazandırmaz. **[karar]** `ok`, `sometimes-ok` ve `not-ok` kayıtların üçü de rozeti ve "yalnızca test edilenler" filtresini kazandırır: rozet "başarılı" değil "kanıtlı test edildi" demektir, sonuç tabloda ve kartın test bölümünde yazılı durur. Başarısız bir testi gizlemek dürüst sunum kuralına aykırı olur. Derleme, bekleyen dosyaları listeleyen bir uyarı yazar (hata değil).
- **Eskimiş test [karar]:** Derlemede kartın güncel metni (§5.2 ile aynı yoldan) hashlenir. Kaydın `promptSha256` değeri farklıysa test "promptun önceki bir sürümüyle yapıldı" diye işaretlenir: tabloda ve açılır bölümde bu not görünür, kayıt **rozet ve "Son test tarihi" için sayılmaz**. Böylece prompt düzenlenince rozet kendiliğinden düşer ve yeniden test gerekir (CLAUDE.md'deki "model değişince yeniden test" ilkesinin prompt tarafı).
- Eşleşen kartı olmayan kayıt (yanlış anahtar ya da dil) derlemeyi hatayla durdurur.

### 5.6 Sitede görünüm

Prompt detay sayfasındaki "Test durumu" bölümü (`TestRecords.astro`) korunur; değişenler:

```
Test durumu                              Son test tarihi: 7 Aralık 2026
Model                 Sürüm            Tarih    Parametreler         Çalıştırma  Sonuç   Not
OpenAI · <id>         <sürüm>          7 Ara    temperature: 0.7     3           Çalıştı …
                                                max_output_tokens: 4096
▸ OpenAI · <id> — girdiyi ve 3 çıktıyı göster
    Gönderilen prompt                      [JetBrains Mono, kod bloğu zemini, kaydırılabilir]
    Çalıştırma 1 · girdi 412 / çıktı 388 token · bitiş: stop
    [çıktı, düz metin, white-space: pre-wrap]
    Çalıştırma 2 · …
```

- Model sütunu "Sağlayıcı · model kimliği" gösterir. **[karar]** Sıralama tarihe göre yeniden eskiye, aynı tarihte sağlayıcı adına göre alfabetik (`tr-TR` karşılaştırması); hiçbir sağlayıcıya renk ya da öncelik verilmez.
- Tablonun altında her kayıt için bir `<details>`; özet satırı kaydı adıyla anar, böylece JavaScript olmadan çalışır ve klavyeyle açılır. İçinde gönderilen prompt ve her çalıştırma ayrı, numaralı başlıklarla.
- Çıktılar Astro'nun varsayılan kaçışlı ifadesiyle (`{output}`) düz metin olarak basılır; `set:html`, Markdown işleme ve `innerHTML` kullanılmaz. Uzun bloklar yatayda kaydırılabilir bölge (`tabindex="0"`, `role="region"`, erişilebilir ad).
- Eskimiş kayıtta satırda ve açılır bölümde uyarı metni (durum rengi, yalnızca durum mesajı olarak).
- Hiç yayımlanmış kayıt yoksa mevcut "Bu prompt henüz test edilmedi" görünümü aynen kalır.
- `finishReason` `length` ise çalıştırma başlığında "çıktı sınırda kesildi" notu görünür (ziyaretçinin kesik çıktıyı başarısızlık sanmaması için).
- Yeni metinler (açılır bölüm başlıkları, "Gönderilen prompt", "Çalıştırma n", token etiketleri, bitiş nedeni, eskimiş test uyarısı, kesildi notu, parametrenin gönderilmediği notu) TR ve EN sözlüklere birlikte eklenir. Jargon ilk geçtiğinde açıklanır (ör. "token: modelin metni böldüğü küçük parçalar").

### 5.7 Güvenlik

- Anahtarlar yalnızca `.env.prompt-test` dosyasında; `.gitignore`'daki `.env.*` kuralı bunu zaten dışarıda bırakıyor. **[karar]** Ayrı dosya, çünkü Astro `.env`'i derlemede okur; anahtarlar sitenin ortamına hiç girmez. Yeni şablon `.env.prompt-test.example` (yalnızca değişken adları, boş değerler); `.gitignore`'a `!.env.prompt-test.example` satırı eklenir, yoksa `.env.*` kuralı şablonu da dışarıda bırakır.
- Betik anahtar değerini hiçbir zaman yazdırmaz, loglamaz, dosyaya yazmaz; hata mesajlarında istek başlıkları gösterilmez. Kanıt dosyasını yazmadan önce, yüklü anahtar değerlerinden herhangi biri dosya içeriğinde geçiyorsa dosya yazılmaz ve hata verilir.
- Gemini anahtarı URL'de değil başlıkta gönderilir (sunucu loglarında URL'ye düşmesin).
- Sitenin CSP'si, `connect-src`'si ve istemci kodu değişmez: model çağrısı yalnızca kullanıcının bilgisayarındaki betikten yapılır.
- Kanıt dosyaları yayımlanmadan önce kullanıcı tarafından okunur (hüküm verme adımı); bu, çıktıda uygunsuz içerik olup olmadığının da editoryal denetimidir.

### 5.8 Testler (Vitest)

- Argüman ayrıştırma (geçersiz model biçimi, `--runs < 2`, bilinmeyen anahtar/dil).
- Girdi kurulumu: betiğin birleştirdiği metin = sitenin `assemblePrompt` + `fillTemplate` sonucu (en az bir değişkenli kart, iki dil).
- Bağdaştırıcılar: `fetch` sahte (mock) yanıtlarıyla istek biçimi (uç nokta, başlıklar, parametre adları, anahtarın URL'de olmaması) ve yanıt ayrıştırma; parametre reddinde yeniden deneme ve "gerçekte gönderilen" kaydı; 429 yeniden denemesi; başarısız çalıştırmada dosya yazılmaması.
- Dosya adı ve çakışmada `-2` eki; anahtar sızıntısı denetimi.
- Koleksiyon mantığı: `pending` gizlenir; eskimiş kayıt rozet saymaz; `isTested`/`lastTestDate`; eşleşmeyen kayıt hatası.
- Gerçek API çağrısı yapan test yoktur.

### 5.9 Belgeler

- CLAUDE.md "Durum" bölümüne yeni madde (komut, dosya yeri, hüküm ve eskime kuralı, `.env.prompt-test`); "Komutlar" satırına `npm run prompt-test`; "İçerik ekleri" maddesindeki "`tests` alanı ... boştur" cümlesi yeni yapıya göre güncellenir.
- `scripts/` altında ya da README'de kısa kullanım notu: anahtar alma, kuru çalıştırma, hüküm verme, commit.
- Gizlilik metni değişmez: betik ziyaretçi verisi işlemez, kanıtlarda kişisel veri yoktur (girdi kartın yayımlı örnek değerleri).

## 6. Uygulayıcıya bırakılanlar

- Betiğin modül düzeni (`scripts/prompt-test.ts` + `scripts/prompt-test/` altında bağdaştırıcılar) ve Node'da TypeScript yükleme ayrıntıları.
- Etiket sözlüğünün betikte nasıl yükleneceği (§5.2'deki eşitlik testi şartıyla).
- Tahmini token için mevcut `gpt-tokenizer` bağımlılığının kullanımı (tahmin olarak etiketlenir).
- `<details>` ve kaydırılabilir bölgelerin stil ayrıntıları (mevcut `tokens.css` değişkenleriyle).
- Uyarı ve hata mesajlarının betik çıktısındaki dili: İngilizce (geliştirici aracı).

## 7. İlk veri

Bu iş yalnızca altyapıyı kurar. Gerçek kanıt dosyalarını kullanıcı kendi anahtarlarıyla üretir; uygulama sırasında sahte ya da örnek kanıt dosyası depoya eklenmez (testler kendi geçici verisini kullanır). Uygulama, gerçek bir çalıştırma olmadan da doğrulanabilir olmalı: Ollama ile yerel bir deneme ya da `--dry-run`.
