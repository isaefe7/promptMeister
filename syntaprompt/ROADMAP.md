# SyntaPrompt — Yol Haritası

Doğal dildeki dağınık promptları, bilgi kuramı (entropi sıkıştırma) ve yapısal derleme (AST → IR → hedef model sözdizimi) ile taşınabilir, makine için optimize bir dosya formatına dönüştüren ekosistem.

> **Oturumlar arası devam kuralı:** Her aşama tek bir oturuma sığacak şekilde boyutlandırıldı. Her aşama sonunda: testler geçer → commit + push → bu dosyada ilgili kutu `[x]` yapılır ve "Durum Notu" güncellenir. Yeni oturumda şunu yazmak yeterli:
> `ROADMAP.md'yi oku, sıradaki açık aşamayı uygula.`

---

## Temel Mimari Kararlar

| Konu | Karar | Gerekçe |
|---|---|---|
| Dil / çalışma ortamı | **TypeScript** monorepo (pnpm workspaces) | Aynı çekirdek; web, Node CLI, tarayıcı eklentisi ve MCP sunucusunda ortak çalışır. |
| Entropi sıkıştırma servisi | Ayrı, **opsiyonel Python** servisi (Qwen/Llama küçük model, LLMLingua-2 tarzı) | Token olasılığı hesaplamak için model gerekir; çekirdek onsuz da çalışmalı. |
| Dosya gövdesi | **YAML frontmatter + bölümlü Markdown** gövde | İnsan okur, LLM doğal olarak anlar, git diff dostu, JSON Schema ile doğrulanır. |
| Şablon | `{{degisken}}` (Mustache alt kümesi; tip, varsayılan, zorunluluk tanımlı) | Basit, yaygın, güvenli (kod çalıştırmaz). |
| Ekosistemsiz benimsenme | Her dosyada kısa **"kendini tanıtan" önsöz** (bootstrap preamble) | Dosya eklenti olmadan doğrudan ChatGPT/Claude'a yüklense bile model nasıl okuyacağını bilir. Eklenti ve MCP yalnızca kolaylık katmanı. |

### Uzantı adı (kesinleşti)
- **`.upm`** = *Universal Prompt Module* (kanonik). Yükleme güvenli kopya: **`.upm.md`** (bayt bayt aynı içerik).
- Elenenler: `.prompt` (Google Genkit Dotprompt), `.prompt.md` (VS Code Copilot), `.prompty` (Microsoft).

---

## Aşamalar

### Faz 1 — Spesifikasyon ve Veri Standartları
- [x] **Aşama 1 — Spec v0.1**
  `spec/SPEC.md` (alanlar, zorunlu/opsiyonel, `spec_version`, semver uyumluluk kuralları), `spec/schema/upm.schema.json`, `{{degisken}}` sözdizimi, bootstrap önsözü metni, 3 örnek dosya (tek adım, değişkenli, çok adımlı workflow). Uzantı kararı.
- [x] **Aşama 2 — Çekirdek paket iskeleti: okuyucu + doğrulayıcı + şablon motoru**
  `packages/core`: dosya parse (frontmatter + bölümler), JSON Schema doğrulama, değişken çözümleme (tip, varsayılan, eksik değişken hatası), serileştirme (round-trip). Vitest testleri.

### Faz 2 — Derleme Motoru (Prompt Compiler)
- [x] **Aşama 3 — IR tanımı + kural tabanlı Semantik Ayrıştırıcı**
  IR (AST) düğümleri: `Role, Goal, Context, Constraint, Example, OutputFormat, Step, Variable`. TR + EN sezgisel ayrıştırıcı: ham metin → IR (Hedef / Bağlam / Kısıtlar / Çıktı Formatı). Güven skoru.
- [x] **Aşama 4 — Transpiler (IR → hedef model)**
  Hedefler: `claude` (XML etiketleri), `gpt` (system/user ayrımı + markdown), `gemini`, `deepseek` (reasoning modeli: CoT tetikleyicisiz), `generic`. Model profilleri veri dosyası olarak (gelecekteki modeller kod değişmeden eklensin). Golden testler.
- [x] **Aşama 5 — Token sayacı + Sıkıştırma v1 (kural tabanlı)**
  Tokenizer adaptörleri, dolgu/tekrar/nezaket ifadesi budama, "korunan bölgeler" (sayılar, değişkenler, kod, kısıtlar asla budanmaz). Hafif / Dengeli / Agresif seviyeleri. Ham vs derlenmiş token raporu.
- [x] **Aşama 6 — Entropi Sıkıştırma v2 (Python servisi)**
  `services/compressor`: küçük yerel model ile token self-information hesapla, düşük bilgili tokenları buda (LLMLingua-2 yaklaşımı). HTTP API; çekirdek servis yoksa v1'e düşer.
- [x] **Aşama 7 — LLM destekli ayrıştırıcı (opsiyonel)**
  Kural tabanlı ayrıştırıcının düşük güvenli olduğu durumlarda yerel/uzak LLM ile IR çıkarımı; sonuçlar şemayla doğrulanır.
- [x] **Aşama 8 — Değerlendirme düzeneği (eval harness)**
  Ham prompt vs derlenmiş `.upm` çıktılarını LLM-hakem + kurallarla puanlayan kıyas seti. "Derleme gerçekten daha iyi mi?" sorusunun ölçülebilir cevabı. (Diff Arena'nın motoru.)

### Faz 3 — Kullanım ve Taşınabilirlik
- [x] **Aşama 9 — CLI**
  `upm compile | validate | render | count | init`. npm paketi.
- [x] **Aşama 10 — Çok adımlı workflow çalıştırıcısı**
  Adımlar arası çıktı aktarımı (`{{steps.analiz.output}}`), eleştirmen/denetim adımı, koşullu dallanma (sınırlı).
- [x] **Aşama 11 — Web uygulaması MVP**
  Ham metin gir → IR önizleme → hedef model seç → indir. Bağlam bütçesi / maliyet simülatörü paneli. Yerel Gizlilik Kasası (değişkenler yalnızca tarayıcıda, IndexedDB).
- [x] **Aşama 12 — MCP sunucusu**
  `.upm` dosyalarını Claude Desktop / Cursor / VS Code'da araç ve prompt olarak sunar (MCP `prompts` + `tools`).
- [x] **Aşama 13 — Tarayıcı eklentisi (Chrome/Edge, MV3)**
  ChatGPT / Claude / Gemini sayfasına sürükle-bırak → değişken formu → hedef modele derle → sohbet kutusuna enjekte. Kasa ile entegre.

### Faz 4 — Topluluk ve Büyüme
- [x] **Aşama 14 — Kayıt (registry) backend**
  Hesap, yayınlama, arama, etiket. Sürüm geçmişi.
- [ ] **Aşama 15 — Fork & Merge**
  Çatallama, IR düzeyinde anlamsal diff, birleştirme önerisi.
- [ ] **Aşama 16 — Paketler (workflow bundles) + Diff Arena**
  Dikey alan paketleri (hukuk, yazılım mimarisi, akademik), yan yana çıktı kıyas sayfası.

---

## Öncelik Mantığı
Aşama 1–5 tamamlandığında **kullanılabilir bir çekirdek** olur (dosya formatı + derleyici + sıkıştırma). Aşama 9 (CLI) ve 11 (Web) ile son kullanıcıya ulaşır. Eklenti ve topluluk katmanı en sona bırakıldı: format, onlar olmadan da çalışır.

## Durum Notu
- Aşama 0 (yol haritası) tamamlandı.
- Aşama 1 tamamlandı: `spec/SPEC.md`, `spec/schema/upm.schema.json`, `examples/*.upm` (3 örnek: tek adım + hassas değişken, JSON çıktılı kod inceleme, 4 adımlı workflow). Örnekler şema + gövde kurallarıyla doğrulandı.
- Aşama 2 tamamlandı: `packages/core` (`@syntaprompt/core`). API: `parse`, `validate`, `check`, `load`, `render`, `renderStep`, `fill`, `serialize`, `resolveValues`, `missingVariables`, `resolveSteps`, `parseConstraints/Examples/Output`. 57 test (vitest). Şema doğrulama `@cfworker/json-schema` ile (eval yok, MV3 eklentisinde çalışır). Şema `spec/` içinden `pnpm gen:schema` ile `src/schema.generated.ts`'e kopyalanır; senkron testi var.
- Komutlar: `pnpm install`, `pnpm test`, `pnpm typecheck`, `pnpm build`.
- Aşama 3 tamamlandı:
  - `packages/core/src/ir.ts`: `IRModule/IRBlock/IRStep`, `toIR`, `fromIR`, `resolveIR` (adımlar birleşik, yürütme sırasında). Kayıpsız gidiş-dönüş testli.
  - `packages/compiler` (`@syntaprompt/compiler`): `parsePrompt(raw)` → `{ ir, document, upm, confidence, goalSource, units, variables, diagnostics }`. TR/EN sözlük `src/lexicon.ts`; Türkçe harf katlama (`fold`), etiketler, örnek çiftleri, `Adım N` workflow, yer tutucu → değişken, modal → seviye, kibarlık/dolgu budama.
  - Testler: core 63, compiler 17 (`test/fixtures/*.txt` gerçekçi dağınık promptlar).
- Aşama 4 tamamlandı: `packages/compiler/src/transpile.ts` → `compile(upm | document | IR, target, { inputs, stepOutputs, reasoning, languageHint })` → `{ messages, text, steps, warnings, diagnostics }`. 10 profil veri olarak `src/targets/profiles.ts` (`registerProfile` ile yenisi eklenir). Uzun bağlam önce, GPT/açık modellerde görev tekrarı (sandviç), Türkçe modüllere `Respond in Turkish.`, CoT tetikleyici yerel akıl yürüten modellerde ve JSON gibi makine çıktılarında eklenmez. Workflow: adım başına derleme + tek mesajlık birleşik sürüm. Altın çıktılar `test/golden/` (14 dosya). Testler: core 63, compiler 52.
- Aşama 5 tamamlandı: `packages/compiler/src/compress.ts` (`compress(ir, level)`, `compressText`, `compile({ compression })`), `src/tokens.ts` ayrı giriş `@syntaprompt/compiler/tokens` (`countTokens`, `tokenReport`, `recommendLevel`; o200k kesin, diğer aileler oranla tahmini), `src/estimate.ts` bağımlılıksız tahmin. Korunan bölgeler maskeleniyor; MUST/MUST NOT, örnekler, şemalar dokunulmaz; olumsuzluk sayısı değişen alan geri alınır. Testler: core 63, compiler 68. Örnek: ayrıntılı EN prompt, GPT için agresif seviyede ham metinden %19 daha az token.
- Bilinen sınır: ayrıştırıcı "It is important to mention…" gibi cümleleri bağlama koyuyor (kısıt olmalı); Aşama 7 (LLM destekli ayrıştırıcı) ele alabilir.
- Aşama 6 tamamlandı: `services/compressor` (Python, FastAPI, `python -m syntaprompt_compressor`, varsayılan 127.0.0.1:8765). Qwen2.5-0.5B ile kelime başına öz-bilgi (bit); model yüklenemezse frekans puanlayıcısıyla `degraded` çalışır. Güvenlik: korunan bölgeler, olumsuzluk içeren cümle bütünüyle kilitli, cümle sonu kelimesi ve sınır/zıtlık kelimeleri kilitli, önce işlev kelimeleri, içerik kelimesi yalnız < 1 bit ise. TS istemcisi `compressWithEntropy` (önce v1 kurallar, sonra servis, sonuç başına korunan bölge + olumsuzluk kontrolü, servis yoksa v1). Testler: core 63, compiler 73 (+1 gerçek servis testi `SYNTAPROMPT_ENTROPY_URL` ile), Python 10 (+1 gerçek model testi `SYNTAPROMPT_TEST_MODEL` ile). Ortam kurulumu: `services/compressor/README.md`.
- Aşama 7 tamamlandı: `packages/compiler/src/llm/` → `refinePrompt(raw, { client, threshold, force })`. İstemciler: `anthropicClient` (resmi `@anthropic-ai/sdk`, isteğe bağlı peer; `claude-opus-5-5`, effort `low`, yapılandırılmış çıktı `output_config.format`, sunucu taraflı ret yedeği) ve `openAICompatibleClient` (OpenAI, Ollama, vLLM, LM Studio, DeepSeek, Qwen…). Kural tabanlı ayrıştırıcı önce çalışır; LLM yanıtı `STRUCTURE_SCHEMA` + sadakat kontrolünden geçmezse (değişken/sayı/olumsuzluk kaybı, kapsam < 0.85, kesinlik < 0.9, prompt'ta olmayan tek bir kelime, hedef yok) kural sonucu döner. Testler: core 63, compiler 88 (+4 ortam değişkenli gerçek servis/LLM testi).
- Gerçek model denemesi (Qwen2.5-1.5B-Instruct, CPU): 3 prompt'un 3'ü de reddedildi (yazım hatası "Müzkünse", İngilizceye çeviri, geçersiz JSON) → kural sonucu korundu. Bu boyut yetersiz; yerelde ≥7B (ör. Ollama `qwen2.5:7b`) veya Claude önerilir. Claude ile gerçek deneme yapılmadı (API anahtarı yok).
- Aşama 8 tamamlandı: `packages/eval` (`@syntaprompt/eval`, CLI `node packages/eval/dist/cli.js`) + `evals/tasks` (10 TR/EN görev). Kollar `raw`, `compiled`, `compiled+<seviye>`; kural kontrolleri (kelime/satır/madde sınırı, yasaklı/zorunlu desen, JSON şema, dil, etiket); sıra değiştirmeli ikili LLM hakemi; JSON/Markdown rapor. Kullanım: `evals/README.md`.
- İlk ölçüm (Qwen2.5-1.5B-Instruct, CPU, tek örnek, hakemsiz) derlemenin **kötüleştirdiğini** gösterdi (tüm kontrolleri geçme %60 → %40). Neden ayrıştırıcı hatalarıydı: İngilizcede "İnclude", küçük harfli cümlelerin bölünmemesi, "başlasın" kısıtının kaçması, veri etiketlerinin tanınmaması. Düzeltmeden sonra: ham %88 / %60, derlenmiş %87 / %60, derlenmiş+balanced %90 / %70; giriş token'ı +%22–25 (başlık yükü). Sonuç `evals/baselines/qwen2.5-1.5b-instruct.md`. 10 görev × 1 örnek → fark gürültü düzeyinde; sağlam sonuç için ≥7B model veya Claude, `--repeats 3`, hakemli çalıştırma gerekir. Testler: core 63, compiler 92, eval 9.
- Aşama 9 tamamlandı: `packages/cli` (`@syntaprompt/cli`, bin `upm`): `parse`, `validate`, `compile` (`-t`, `-c`, `--var/--vars`, `--step`, `--format text|messages|json`, ham prompt da kabul eder), `fill`, `count`, `export` (`.upm.md`), `init`, `targets`. Çıkış kodları 0/1/2, tanılar stderr'e. Ek: cümle başındaki değişken değeri büyük harfle başlar. Testler: core 63, compiler 93, cli 8, eval 9.
- Aşama 10 tamamlandı: `packages/compiler/src/run.ts` → `runWorkflow(upm | document | IR, { model, target, inputs, compression, concurrency, maxTokens, signal, onEvent })` → `{ output, finalStep, steps[], calls, warnings }`. Adımlar topolojik sırada, bağımsız olanlar paralel (varsayılan 4); her adım başladığında o anki `stepOutputs` ile derlenir. Spec §6.1 router (`role: router`, `routes`, `when: { router: etiket | [etiketler] }`; tutmayan dal ve tüm girdileri atlanan adım atlanır, çıktısı `""`) ve §6.2 eleştirmen döngüsü (`revise`, `max_rounds` 1–5; `VERDICT: PASS|REVISE` son satırı; revize edilen adıma bağlı adımlar eleştirmeni bekler). Doğrulama kodları `E_ROUTER_NO_ROUTES`, `E_ROUTES_NOT_ROUTER`, `E_WHEN_NOT_NEEDED`, `E_WHEN_NOT_ROUTER`, `E_UNKNOWN_ROUTE`, `E_REVISE_NOT_CRITIC`, `E_REVISE_NOT_NEEDED`, `W_MAX_ROUNDS_UNUSED`. Alanlar 0.1 taslağına eklendi (sürüm artırılmadı). Tek mesajlık derleme dal/revizyon kurallarını düz cümle olarak yazar. `ChatModel` (+ `AbortSignal`) `packages/eval`'den `@syntaprompt/compiler`'a taşındı (eval yeniden dışa aktarır). CLI: `upm run` (`--url/--model` veya `--anthropic`, `--json`, `-q`, Ctrl-C → 130). Yeni örnek `examples/destek-talebi.upm` (router + critic). Testler: core 72, compiler 105, cli 10, eval 9.
- Gerçek model denemesi (`upm run examples/destek-talebi.upm`, Qwen2.5-1.5B-Instruct, CPU, 42 s): yönlendirme doğru (`iade`), diğer dallar atlandı, 4 çağrı. Ancak `yanit` adımı taslağı içeriksiz bir selamlamaya indirdi ve denetçi yine de PASS verdi: akış mekanizması çalışıyor, kalite için ≥7B model veya Claude gerekir.
- Aşama 11 tamamlandı: `packages/web` (`@syntaprompt/web`, Vite 8 + TypeScript, çerçevesiz). Üç sütun: Prompt (düzyazı veya `.upm`; dosya aç / sürükle-bırak / iki örnek) → Yapı (ayrıştırıcının her cümleyi hangi bileşene koyduğu ham metin üzerinde renkli; düşük güven noktalı; IR bileşenleri ve workflow adımları, router/koşul/critic notlarıyla; tanılar; değişken formu) → Derlenmiş prompt (10 hedef, 4 sıkıştırma seviyesi, metin / API mesajları, kopyala, indir: derlenmiş, `.upm`, `.upm.md`). Bağlam ve maliyet paneli: seçili hedef için seviye başına token (o200k kesin, diğer aileler yaklaşık) ve ham metne göre fark, bağlam doluluk çubuğu, önerilen seviye, kullanıcı girdiği fiyatla istek/gün/30 gün maliyeti (fiyat tablosu gömülmedi: hızla eskir). Yerel Gizlilik Kasası: değişken değerleri modül id'si başına IndexedDB'de; hassas değişkenler yalnızca açıkça istenirse saklanır; "Kasayı boşalt". Üretim derlemesine CSP eklenir (`connect-src 'none'`): sayfa ağa çıkamaz. Yalnız sistem fontları. Tokenizer (~2 MB) isteğe bağlı ayrı parça; ana paket 201 KB. `recommendLevel` tokenizer'sız `estimate.ts`'e taşındı (`/tokens` yeniden dışa aktarır). Mantık testleri (pipeline, bütçe, kasa — `fake-indexeddb`) + Playwright ile masaüstü/mobil görsel kontrol (konsol hatası yok). Testler: core 72, compiler 105, cli 10, eval 9, web 7.
- Aşama 12 tamamlandı: `packages/mcp` (`@syntaprompt/mcp`, bin `syntaprompt-mcp [dizin…] -t <hedef> -c <seviye> [--no-watch]`, stdio). Resmi `@modelcontextprotocol/sdk` 1.32 + zod 4 (`registerPrompt`/`registerTool`, API Context7 ile doğrulandı). Prompts: dizinlerdeki her geçerli `.upm` (ad = `id`, aynı id → `id-2`; başlık, açıklama, adım sayısı, dosya yolu); değişkenler argüman (varsayılanlı/opsiyonel olanlar zorunlu değil; açıklama + enum + varsayılan ipucu); sonuç hedefe derlenmiş tek kullanıcı mesajı (MCP'de system rolü yok). Dosya değişince yeniden yükler (fs.watch recursive, içerik imzası değişmediyse bildirim yok). Boş dizinde de prompt işleyicileri kurulur (SDK onları ilk kayıtta kurduğu için yer tutucu kaydedilip silinir). Araçlar: `upm_list`, `upm_parse`, `upm_compile` (`source` veya `path`, ham prompt da olur; `step`, `variables`, `format: messages`), `upm_validate`, `upm_count`. Yol araçları sunulan dizinlerle sınırlı (realpath; `..`, mutlak yol, dışarı işaret eden symlink reddedilir). Geçersiz dosyalar stderr'e ve `upm_list`'e. Testler: bellek içi istemci ile 8 test + derlenmiş bin ile stdio duman testi. Testler: core 72, compiler 105, cli 10, eval 9, web 7, mcp 8.
- Not: ayrıştırıcı Türkçe olumsuz emri ("Anlamı değiştirme.") `MUST` seviyesiyle ve fiili olduğu gibi yazar; anlam "değiştirmemelisin" olduğundan doğrudur (`MUST NOT` çift olumsuz olurdu). Testle sabitlendi.
- Aşama 13 tamamlandı: `packages/extension` (MV3; `pnpm --filter @syntaprompt/extension build` → `dist/`, "Load unpacked"). İçerik betiği ChatGPT / Claude / Gemini'de çalışır; sayfaya bırakılan `.upm` (yakalama aşamasında, sitenin yükleyicisinden önce; Alt ile bırakılırsa site dosyayı alır) kapalı shadow root içindeki paneli açar: modül adı/açıklaması, siteye göre önseçili hedef (gpt/claude/gemini), sıkıştırma, değişken formu (zorunlular dolmadan "Sohbete ekle" kapalı), önizleme, Kopyala, son kullanılanlar. Araç çubuğu düğmesi her sayfada paneli açar (`activeTab` + `scripting` ile gerektiğinde enjekte); panelde düz prompt yapıştırılırsa ayrıştırılır. Enjeksiyon: site seçicileri (`src/sites.ts`, veri) → son tıklanan kutu → en büyük görünür düzenlenebilir kutu; textarea için prototip setter + `input` (React), contenteditable için paste olayı → `execCommand('insertText')` → DOM. Kasa `chrome.storage.local`'da (sayfa okuyamaz; içerik betiğinde IndexedDB sayfanın origin'ine ait olacağı için kullanılmadı). Panel tuş olaylarını sayfaya iletmez (Enter mesajı göndermez). Stiller `adoptedStyleSheets` ile (sayfa CSP'sine takılmaz). İzinler: `storage`, `activeTab`, `scripting`; ağ isteği yok; eklenti sayfaları için `connect-src 'none'`. İkonlar derlemede bağımlılıksız PNG yazıcısıyla üretilir. Testler: 6 birim (happy-dom) + `pnpm e2e`: gerçek Chromium'a dev derlemesi yüklenir, sıkı CSP'li yerel sohbet sayfasında bırak → doldur → ekle → kasadan geri yükle, 8/8 kontrol geçti. Gerçek ChatGPT/Claude/Gemini sayfalarında denenmedi (oturum gerekir); seçiciler değişirse yedek yollar devreye girer.
- Eklenti 0.2.0 (07.12.2026): sohbet kutusundaki promptu iyileştirme (kutunun yanında "İyileştir" düğmesi ve Alt+Shift+P; eksik parçalar ve ipuçları, siteye göre yeniden yazım, kutudakini değiştir / geri al, modül olarak sakla; düğme ayarla kapatılabilir), Prompt Meister bağlantısı (onaylı Topluluk promptları; e-posta/parola girişiyle Laboratuvar kayıtları; ağ yalnızca arka plandan ve yalnızca Prompt Meister'ın Supabase projesine; giriş yalnızca eklentinin kendi ayar sayfasında), Tanılama (kutunun nasıl bulunduğu, deneme ekleme, metin içermeyen kopyalanabilir rapor). `pnpm zip` yüklenebilir paket üretir. Uçtan uca test gerçek Prompt Meister projesine karşı da çalışır (kimlik bilgisi olmadan). Gerçek ChatGPT/Claude/Gemini doğrulaması kullanıcının tanılama raporlarına bağlı.
- Faz 3 tamamlandı.
- Aşama 14 tamamlandı (kullanıcı 07.12.2026'da seçti: Prompt Meister'ın Supabase projesi; yeni sürüm incelenirken onaylı sürüm yayında kalır; sabit etiket listesi; CLI/MCP yalnızca okur, yayınlama sitede). Arka uç promptMeister deposunda: `supabase/migrations/20261208090000_community_registry.sql` (hesaplar ve yönetici onayı zaten vardı). Her paylaşım bir sürüm (`community_prompt_versions`), onaylananlar v1, v2… diye numaralanır; adres `@yazar/slug`; 15 sabit etiket, prompt başına en fazla 3; herkese açık okuma `registry_search(sorgu, etiket, limit, offset)` ve `registry_get(yazar, slug, sürüm)` (yalnızca onaylı içerik, kullanıcı kimliği yok). Site: Laboratuvar'da etiket seçerek paylaşma, Topluluk'ta veritabanında arama + etiket filtresi + adres + sürüm geçmişi, yönetimde sürüm inceleme. Bu depoda `packages/registry` (`@syntaprompt/registry`: `searchRegistry`, `getRegistry`, `pullRegistry`, `parseAddress`, Lab taslağı → `.upm` dönüşümü eklentiden buraya taşındı); CLI `upm search [kelimeler] [--tag]`, `upm pull @yazar/slug[@n] [-o dosya|-]` (dosya `x-source`, `version: n.0.0`, `authors`, etiketleri taşır); MCP `registry_search`, `registry_pull` (`.upm` ya da `target` ile derlenmiş; `save: true` ilk sunulan dizine yazar, `--no-registry` kapatır); eklentinin Topluluk listesi kayıt defterinden. Başka proje: `SYNTAPROMPT_REGISTRY_URL` + `SYNTAPROMPT_REGISTRY_KEY`. Testler: core 72, compiler 110, registry 9, cli 13, mcp 11, extension 19, web 7, eval 9; migration PGlite'ta 40 kontrol.
- Sıradaki: **Aşama 15** — Fork & Merge (çatallama, IR düzeyinde anlamsal diff, birleştirme önerisi).
