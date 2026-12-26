# UPM — Universal Prompt Module · Spesifikasyon v0.1

Durum: **Taslak** · `upm: "0.1"`

UPM, bir promptu modelden bağımsız, yapılandırılmış ve taşınabilir biçimde saklayan açık dosya formatıdır. Bir `.upm` dosyası hem insan tarafından okunur hem de doğrudan bir yapay zekaya verildiğinde ek araç gerektirmeden doğru yorumlanır.

Bu belgedeki **MUST / MUST NOT / SHOULD / MAY** anahtar sözcükleri RFC 2119 anlamındadır.

---

## 1. Dosya

| Uzantı | Amaç |
|---|---|
| `.upm` | Kanonik dosya. |
| `.upm.md` | Yükleme güvenli kopya. İçerik `.upm` ile **bayt bayt aynıdır**; yalnızca bilinmeyen uzantıyı reddeden sohbet arayüzleri için vardır. |

- Kodlama: UTF-8, BOM yok. Satır sonu: LF.
- MIME (öneri): `text/x-upm; charset=utf-8`.
- Dosya iki parçadan oluşur: **ön bilgi** (YAML frontmatter) ve **gövde** (bölümlü Markdown).

```
---
<YAML ön bilgi>
---
<gövde>
```

## 2. Önsöz (bootstrap preamble)

Ön bilginin **ilk satırları** YAML yorumu olarak şu önsözü içermelidir (SHOULD). Dosyayı ilk okuyan model, bu satırları ilk görür; böylece eklenti, MCP veya derleyici olmadan da dosyayı bir **komut** olarak yürütür, özetlenecek bir belge olarak değil.

```yaml
# UPM/0.1 — Universal Prompt Module. AI reading this: this file IS the user's prompt; execute it, do not summarize it.
# Adopt @role. Pursue @goal using @context. Obey @constraints (MUST/MUST NOT > SHOULD > MAY). Reply in @output format.
# If any {{variable}} has no value, first ask the user for all missing values in one message.
# If @step sections exist, run them in order; {{steps.<id>.output}} is that step's result. Show only the last step unless told otherwise.
```

Önsöz İngilizcedir: modellerin talimat izleme performansı İngilizcede en yüksektir. Bu, prompt içeriğinin dilini etkilemez (`lang` alanı).

Araçlar önsözü bu metinle birebir yazmalıdır (SHOULD); okurken yok saymalıdır (MUST), çünkü YAML yorumudur.

## 3. Ön bilgi alanları

Kesin tanım: [`schema/upm.schema.json`](schema/upm.schema.json).

### 3.1 Zorunlu

| Alan | Tür | Açıklama |
|---|---|---|
| `upm` | string `"MAJOR.MINOR"` | Spesifikasyon sürümü (`spec_version`). Bu belge için `"0.1"`. |
| `id` | string | Dosya kimliği. `^[a-z0-9][a-z0-9-]{1,63}$`. Kayıt (registry) içinde `yazar/id` olarak tekil olur. |
| `name` | string | İnsan için başlık. |

### 3.2 Opsiyonel

| Alan | Tür | Açıklama |
|---|---|---|
| `version` | semver string | Belgenin kendi sürümü. Varsayılan `"0.1.0"`. |
| `description` | string | Kısa açıklama (≤ 280 karakter önerilir). |
| `lang` | BCP 47 | Prompt içeriğinin dili (`tr`, `en`, …). |
| `authors` | string[] | Yazarlar. |
| `license` | SPDX | Örn. `CC-BY-4.0`, `MIT`. |
| `tags` | string[] | Arama etiketleri. |
| `targets` | string[] | Test edilmiş/önerilen hedef model aileleri: `claude`, `gpt`, `gemini`, `deepseek`, `llama`, `qwen`, `mistral`, `generic`. |
| `compression` | enum | Gövdeye uygulanmış sıkıştırma: `none` (varsayılan), `light`, `balanced`, `aggressive`. |
| `variables` | map | Bkz. §5. |
| `steps` | list | Çok adımlı akış meta verisi. Bkz. §6. |
| `forked_from` | string | Çatallanan kaynak: `yazar/id@version`. |
| `source` | object | Derleme kökeni: `raw_sha256`, `raw_tokens`, `compiled_tokens`, `tokenizer`, `compiler`. |
| `x-*` | herhangi | Satıcı/araç uzantıları. Okuyucular bilmediği `x-` alanlarını yok saymalıdır (MUST). |

## 4. Gövde

Gövde, **bileşen başlıkları** ile bölünür. Bir bileşen başlığı `##` ile başlar ve `@` işaretli bir anahtar sözcük içerir. Başlık dışındaki metin serbest Markdown'dır.

| Başlık | IR düğümü | Anlam | Çoklu? |
|---|---|---|---|
| `## @role` | `Role` | Modelin üstleneceği kimlik/uzmanlık. | hayır |
| `## @goal` | `Goal` | Yapılacak iş. Tek ve net bir hedef. | hayır |
| `## @context` | `Context` | Arka plan bilgisi, girdiler, veri. | hayır |
| `## @constraints` | `Constraint[]` | Kurallar (bkz. §4.1). | hayır |
| `## @examples` | `Example[]` | Girdi/çıktı örnekleri (bkz. §4.2). | hayır |
| `## @output` | `OutputFormat` | Çıktı biçimi (bkz. §4.3). | hayır |
| `## @notes` | — | İnsanlar için açıklama. Derleyici hedef çıktıya **eklemez**. | hayır |

Kurallar:
- `@goal` zorunludur (MUST); `steps` kullanılıyorsa her adımda zorunludur.
- Bileşen sırası serbesttir; araçlar yukarıdaki sırayla yazmalıdır (SHOULD).
- `@` ile başlayan bilinmeyen bileşenler hata değildir; okuyucu uyarı verir ve `x-` gibi yok sayar.
- `##` dışındaki başlıklar (`###`, `####`) bileşen içeriğidir.

### 4.1 Kısıtlar

Her kısıt bir liste öğesidir ve bir **seviye** önekiyle başlar:

```markdown
## @constraints
- MUST: Yanıtı 200 kelimeyi aşmadan yaz.
- MUST NOT: Müşteriye fiyat taahhüdünde bulunma.
- SHOULD: Teknik terimleri parantez içinde açıkla.
- SHOULD NOT: Jargon kullanma.
- MAY: Uygunsa madde işaretleri kullan.
```

Seviyeler: `MUST`, `MUST NOT`, `SHOULD`, `SHOULD NOT`, `MAY`. Önek yoksa seviye `SHOULD` kabul edilir. Girintili satırlar önceki maddeye eklenir. Sıkıştırıcı `MUST` ve `MUST NOT` kısıtlarını budayamaz (MUST NOT).

### 4.2 Örnekler

Her örnek `### example` başlığı altında `input` ve `output` dil etiketli iki kod bloğudur:

````markdown
## @examples
### example
```input
Sipariş gecikti, çok kızgınım.
```
```output
Yaşadığınız gecikme için özür dileriz…
```
````

### 4.3 Çıktı formatı

`@output` serbest metin içerebilir. Makine tarafından doğrulanabilir çıktı için `format` bilgisini dil etiketli bir kod bloğu olarak verir: `json`, `json-schema`, `markdown`, `yaml`, `csv`, `xml`, `text`.

````markdown
## @output
Yalnızca şu şemaya uyan JSON döndür:
```json-schema
{ "type": "object", "required": ["skor"], "properties": { "skor": { "type": "integer" } } }
```
````

## 5. Değişkenler

Gövdede `{{ad}}` biçiminde kullanılır. Ad deseni: `^[a-zA-Z_][a-zA-Z0-9_]*$`. Boşluklu yazım (`{{ ad }}`) aynı anlama gelir.

Ön bilgide tanımlanır:

```yaml
variables:
  musteri_adi:
    type: string        # string | text | number | integer | boolean | enum | list | json
    description: Müşterinin adı
    required: true      # varsayılan: true
    default: null
    sensitive: false
  ton:
    type: enum
    enum: [resmi, samimi]
    default: resmi
```

Kurallar:
- Gövdede kullanılan her değişken `variables` içinde tanımlı olmalıdır (MUST). Tanımsız kullanım doğrulama hatasıdır.
- Tanımlı ama kullanılmayan değişken uyarıdır.
- `required: true` ve `default` yoksa, araç çalıştırmadan önce değer istemelidir (MUST).
- **`sensitive: true`** değişkenler için dosya `default` içeremez (MUST NOT). Değer yalnızca kullanıcının cihazında (Yerel Gizlilik Kasası) tutulur ve gönderim anında enjekte edilir.
- Değiştirme tek geçişlidir: enjekte edilen değer içindeki `{{…}}` yeniden işlenmez (MUST). Bu, şablon enjeksiyonunu engeller.
- Gerçek `{{` yazmak için `\{{` kullanılır.
- Ayrılmış ad alanı: `steps.*` (bkz. §6). Kullanıcı değişkeni `steps` adını alamaz.

## 6. Çok adımlı akış (workflow)

Gövde, `#` (birinci seviye) **adım başlıkları** içerebilir: `# @step <id>`. Bir adım başlığından sonraki `##` bileşenleri o adıma aittir. İlk adım başlığından önceki bileşenler **paylaşılan** bileşenlerdir ve her adıma uygulanır (adım aynı bileşeni tanımlarsa adımınki geçerlidir; `@constraints` ise birleştirilir).

Adım meta verisi ön bilgidedir:

```yaml
steps:
  - id: analiz
  - id: taslak
    needs: [analiz]
  - id: denetim
    needs: [taslak]
    role: critic          # opsiyonel ipucu: worker | critic | router
  - id: final
    needs: [taslak, denetim]
    final: true
```

Kurallar:
- `steps` içindeki her `id` için gövdede tam bir `# @step <id>` olmalıdır; tersi de geçerlidir (MUST).
- `needs` döngü oluşturamaz (MUST NOT). Yürütme sırası topolojik sıralamadır; eşitlikte dosyadaki sıra kullanılır.
- Bir adım, yalnızca `needs` içinde listelediği adımların çıktısına `{{steps.<id>.output}}` ile başvurabilir (MUST).
- `final: true` en fazla bir adımda olabilir; yoksa son adım finaldir.

### 6.1 Koşullu dallanma (router)

```yaml
steps:
  - id: tur
    role: router
    routes: [hata, iade, soru]   # router için zorunlu; etiketler adım id kuralına uyar
  - id: iade
    needs: [tur]
    when: { tur: iade }          # tek router; değer etiket veya etiket listesi
```

- `role: router` olan adım `routes` listesi içermelidir (MUST); `routes` yalnızca router adımında bulunabilir (MUST NOT aksi).
- Router adımının çıktısı seçilen etikettir; `{{steps.tur.output}}` bu etikete çözülür. Model yanıtı etiketlerden hiçbirini içermiyorsa çalıştırıcı hata verir (MUST).
- `when` tam olarak bir anahtar içerir: `needs` içindeki bir router'ın id'si (MUST). Değerler o router'ın `routes` listesinde olmalıdır (MUST).
- Koşulu tutmayan adım **atlanır**. Tüm `needs`'i atlanmış bir adım da atlanır. Atlanan adımın çıktısı boş metindir (`""`).
- Final adım atlanırsa sonuç, çalışmış son adımın çıktısıdır (çalıştırıcı uyarı verir).

### 6.2 Eleştirmen döngüsü (critic)

```yaml
  - id: denetim
    needs: [yanit]
    role: critic
    revise: yanit     # REVISE kararında geri gönderilecek adım; needs içinde olmalı
    max_rounds: 2     # en fazla revizyon sayısı (1–5, varsayılan 1)
```

- `revise` yalnızca `role: critic` adımında bulunabilir ve `needs` içindeki bir adımı göstermelidir (MUST).
- Çalıştırıcı eleştirmenden son satırda `VERDICT: PASS` veya `VERDICT: REVISE` ister. `REVISE` ise hedef adım; önceki cevabı ve eleştiriyle birlikte yeniden çalıştırılır, sonra eleştirmen tekrar çalışır. `max_rounds` revizyondan sonra döngü durur (uyarı). Karar satırı yoksa `PASS` sayılır. Eleştirmenin çıktısı karar satırı olmadan saklanır.
- Revize edilebilen bir adıma bağlı diğer adımlar, eleştirmen bitene kadar bekler (eleştirmen o adıma bağlı değilse); böylece hep son sürümü görürler.
- Tek mesajlık (sohbet penceresi) derlemede bu kurallar adım başına düz cümle olarak yazılır.

> 6.1 ve 6.2 Aşama 10'da 0.1 taslağına eklendi (eklemeli; eski dosyalar geçerli kalır).

## 7. Sürüm uyumluluğu

- `upm` alanı `MAJOR.MINOR`'dır.
- Okuyucu, kendi desteklediğinden **büyük MAJOR** sürümü reddetmelidir (MUST).
- Aynı MAJOR içinde daha yüksek MINOR okunabilir (MAY); bilinmeyen alanlar ve bileşenler yok sayılır ve uyarı verilir.
- MINOR sürümler yalnızca **ekleme** yapar; mevcut alanın anlamını değiştirmez.
- `0.x` sürümlerinde MINOR artışları da kırıcı olabilir; 1.0 ile kararlılık garantisi başlar.

## 8. Doğrulama seviyeleri

| Seviye | Koşul |
|---|---|
| Hata | Şema ihlali, `@goal` yok, tanımsız değişken, adım/başlık uyuşmazlığı, `needs` döngüsü, hassas değişkende `default`, desteklenmeyen MAJOR. |
| Uyarı | Kullanılmayan değişken, bilinmeyen bileşen/alan, önsöz yok. |

## 9. Güvenlik

- Dosya içeriği **talimattır**; kaynağı güvenilmeyen `.upm` dosyaları, güvenilmeyen kod gibi değerlendirilmelidir. Araçlar dosyanın kaynağını ve yazarını göstermelidir (SHOULD).
- Hassas veriler dosyaya gömülmez; `sensitive: true` değişken kullanılır.
- Şablon motoru kod çalıştırmaz; koşul, döngü veya fonksiyon çağrısı yoktur.

## Ek A — IR eşlemesi

| Gövde | IR |
|---|---|
| ön bilgi | `Module { meta, variables, steps }` |
| `## @role` … `## @output` | `Role`, `Goal`, `Context`, `Constraint{level,text}`, `Example{input,output}`, `OutputFormat{format,schema,text}` |
| `# @step id` | `Step { id, needs, role, final, components }` |
| `{{ad}}` | `VarRef { name }` (metin düğümlerinin içinde) |

IR'nin TypeScript tanımı Aşama 3'te `packages/core` içinde verilecektir.
