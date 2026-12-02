# Marka analizi

> NotebookLM defterindeki 8 görselin incelemesi (30.11.2026). Bilgiler NotebookLM'in yapay zekâ açıklamalarına dayanır, piksel düzeyinde doğrulanmadı; renk kodları tahminidir. Bu notlar ham inceleme çıktısıdır; CLAUDE.md ile çelişirse CLAUDE.md geçerlidir.

## Ana logo

En olası ana logo 'promptmeister.jpg'. Birebir kopyası 'promptmeister - Kopya.jpg', dar kırpılmış ve düşük çözünürlüklü türevi 'promptmeister - Kopya.png'. Logo yatay bir lockup: solda izometrik, yüzeyli (faceted) 3D 'M' ikonu; sağda iki satır, sola hizalı, kalın sans-serif 'Prompt' / 'Meister' yazısı. Yazı gece laciverti (yaklaşık #07132B–#0B162C), zemin açık soğuk gri (yaklaşık #E2E6EB). Ana logo sayılmasının nedeni, marka adını taşıyan tek tam logo olması ve kopyalar arasında en temiz sürüm olması. Yalnızca ikon gereken yerler (favicon, uygulama ikonu, avatar) için en olası ana dosya 'logom.png'. Nedenleri: büyük olasılıkla şeffaf zemin (sorgular arasında tutarsız), 1024×1024, desatüre arduvaz/lacivert palet; ayrıca dosya adı 'logom' = 'benim logom' (çıkarım). Logo varyantları üç grup. (1) Lockup: promptmeister.jpg ve iki türevi. (2) Lacivert/arduvaz ikon: logom.png (büyük olasılıkla şeffaf), A_vector-based… (kırık beyaz zemin), f63de1.jpg (siyah zemin); üçü aynı çizim, yalnızca zeminleri farklı. (3) Parlak/doygun mavi ikon: retouch_2025040919032478.png (şeffaf, sıkı kırpım). Belirsiz kalan üç nokta var. Birincisi, lockup'taki M tekil ikonlardan biraz farklı çizilmiş (daha dar, kısa orta gövde, uçta parlak mavi vurgu), hangisinin kanonik olduğu belli değil. İkincisi, final renk yönü onaylı değil: 7 logo görselinin 6'sı lacivert/arduvaz, yalnızca biri parlak mavi. Bu yüzden lacivert/arduvaz yönü ana yön kabul ediliyor; bu bir çıkarım ve sıklığa dayanıyor. Üçüncüsü, vektör (SVG) ana dosya ve şeffaf zeminli lockup hiç yok.

## Görseller

### `promptmeister.jpg`

- **Rol:** ana logo adayı
- **Ne gösteriyor:** Yatay logo (lockup). Solda izometrik, yüzeyli (faceted) 3D 'M' ikonu, sağda iki satır hâlinde sola hizalı 'Prompt' / 'Meister' yazısı var. Kompozisyon kare tuvalde (1:1, NotebookLM'e göre 512×512) ortalanmış, zemin opak açık soğuk gri radyal degrade. İkon, yazı bloğundan biraz daha uzun. İkon ile yazı arasındaki boşluk yaklaşık bir ikon sütunu genişliğinde. Karşılaştırma sorgusuna göre buradaki M, tekil ikonlardan biraz farklı çizilmiş: daha dar ve sıkışık, orta gövdesi daha kısa, ucunda parlak mavi vurgu var, iç şeritte güçlü açık degrade var.
- **Görünen metin:** Prompt / Meister (iki satır, title case, ikisi de aynı kalınlık ve lacivert renkte)
- **Stil:** Wordmark kalın (Bold), düşük kontrastlı, neredeyse monolinear bir geometrik-hümanist sans-serif. Harf aralığı sıkı, yazım title case. Ayırt edici glifler: kare i noktası, altta sağa kıvrılan kancalı t, dik ayaklı ve orta tepesi taban çizgisine inen M. İkon izometrik 3D. Kontur ve dış gölge yok, ışık sol üstten geliyor, palet soğuk ve desatüre lacivert-arduvaz.
- **Renkler:** #E2E5EC→#D6DBE3 zemin (radyal degrade); #07132B yazı (gece laciverti); #8A9BB0–#9AA9BC üst çatı yüzleri; #B9C3D0–#D2D8E0 iç diyagonal şerit; #2D4563→#0B1A33 sol dış ayak; #061226–#1C3454 sağ ayak/gövde; #0A1931→#2A5C8A orta uç (parlak mavi vurgu); #040B18 iç gölge üçgeni

### `promptmeister - Kopya.jpg`

- **Rol:** logo varyantı
- **Ne gösteriyor:** promptmeister.jpg ile görsel olarak birebir aynı lockup: aynı kırpım, aynı 1:1 kare tuval (512×512), aynı opak açık gri radyal degrade zemin. Dosya adındaki 'Kopya' ibaresine ve görsel aynılığa göre yinelenen bir dosya.
- **Görünen metin:** Prompt / Meister
- **Stil:** promptmeister.jpg ile aynı. Kalın, sıkı aralıklı, sola hizalı iki satırlı sans-serif wordmark ve izometrik 3D M ikonu.
- **Renkler:** #E4E7EC→#D9DDE4 zemin; #0B162C yazı; #8B9CB0–#98A8BC üst yüzler; #C2CBD6–#D4DCE6 iç şerit; #3A4F6B→#0D1B33 sol ayak; #081226–#0E1F3A sağ ayak; #3A6B9C–#4A7FB3 orta uç vurgusu

### `promptmeister - Kopya.png`

- **Rol:** logo varyantı
- **Ne gösteriyor:** Aynı lockup'ın dar kırpılmış, geniş yatay sürümü (yaklaşık 2.4:1, NotebookLM'e göre 320×132 px). Alfa kanalı var ama tüm pikseller opak, yani zemin açık gri degrade olarak duruyor. Yumuşak ve hafif bulanık; düşük çözünürlüklü bir türev. Tasarım farkı yok.
- **Görünen metin:** Prompt / Meister
- **Stil:** Lockup ile aynı tasarım. Header için çözünürlüğü yetersiz.
- **Renkler:** #E2E6EB→#CFD5DD zemin; #071426–#0A1A2F yazı; #8A9BB0–#9FB0C4 üst yüzler; #C8D1DC→#8C9BAE iç şerit; #07162B→#19365A dış ayaklar; #040E1C iç gölge; #246094–#2D73AD orta uç vurgusu

### `logom.png`

- **Rol:** ana logo adayı
- **Ne gösteriyor:** Yalnızca ikon, metin yok. İzometrik 3D 'M' monogramı kare tuvalde (1:1, 1024×1024) dengeli boşluklarla ortalanmış. İki karşılaştırma sorgusu zemini şeffaf (RGBA) olarak bildirdi; tekil sorgu ise zeminin beyaz göründüğünü ama şeffaf mı opak mı olduğunun ayırt edilemediğini söyledi. Geometri ve renkler A_vector… ve f63de1.jpg ile aynı. Çıkarım: 'logom' Türkçede 'benim logom' demek, yani sahibi bu dosyayı logo olarak görüyor. İkon için en olası ana (master) dosya bu.
- **Görünen metin:** Yok
- **Stil:** İzometrik/aksonometrik 3D, 8 düz poligon yüz. İnce doğrusal gradyanlar var; kontur, dış gölge ve parlama yok. Işık sol üstten geliyor, palet desatüre çelik mavisi ve lacivert. Vektör görünümlü.
- **Renkler:** Şeffaf zemin (RGBA, NotebookLM'in bildirdiği); #9BB3C9→#7C97B2 sol üst yüz; #88A2BC–#7690AB sağ üst yüz; #A5B9CC / #A2B6C9 iç açık yüzler; #3B5A7A→#132944 sol dış ayak; #081B33→#163252 sağ gövde; #071A32→#234061 orta gövde; #041428 iç girinti

### `A_vector-based_digital_graphic_design_of_a_logo_fe.png`

- **Rol:** logo varyantı
- **Ne gösteriyor:** logom.png ile aynı M ikonu (aynı geometri ve palet). Kare tuvalde (1:1, 1024×1024) ortalanmış, zemin düz ve opak kırık beyaz. Metin yok. Çıkarım: dosya adı kesilmiş bir görsel üretim prompt'una benziyor, yani ikonun yapay zekâ ile üretilmiş ham çıktısı olabilir.
- **Görünen metin:** Yok
- **Stil:** İzometrik 3D, 8 yüz (sağ üst yüzde ince bir dikiş var). Kontur ve gölge yok, ince gradyanlar var. Mimari ve kurumsal görünüm.
- **Renkler:** #F5F5F3 zemin (kırık beyaz); #9AB0C4→#6D89A3 sol üst yüz; #728FA8–#8BA3B9 sağ üst yüz; #9BB0C2 / #95AABF iç açık yüzler; #46627E→#102A44 sol ayak; #061E35→#23405C orta gövde; #051D35→#173450 sağ yüz; #031B32 iç girinti

### `f63de1.jpg`

- **Rol:** logo varyantı
- **Ne gösteriyor:** Aynı M ikonu, saf siyah opak zemin üzerinde (1:1, 1024×1024). Koyu zemin sunumu ya da dışa aktarımı. Lacivert ayaklar siyah üzerinde düşük kontrastlı, yalnızca açık üst yüzler belirgin kalıyor. Metin yok.
- **Görünen metin:** Yok
- **Stil:** Logo ile aynı izometrik 3D yapı. Açık üst yüzler siyah zeminde yüksek kontrastlı; teknik ve metalik bir hava veriyor.
- **Renkler:** #000000 zemin; #A7B8C9→#8CA2B8 sol üst yüz; #889FB7→#738CA6 sağ üst yüz; #9FB1C4 / #9AB0C7 iç açık yüzler; #4B6784→#1B2F47→#28425E sol ayak; #0E2036–#152942→#243D59 sağ ayak; #0B192B iç girinti

### `retouch_2025040919032478.png`

- **Rol:** logo varyantı
- **Ne gösteriyor:** Aynı M geometrisi, daha parlak ve doygun bir mavi paletle yeniden renklendirilmiş. Zemin şeffaf (RGBA). İkon sınırına sıkı kırpılmış dikey tuval (723×861, yaklaşık 5:6). Kenarlarda hafif açık renkli bir saçak ve yüzeyler arasında 1 px'lik ince çizgiler var; bunlar rötuş ya da kesme izi. Çıkarım: dosya adı 9 Nisan 2025 tarihli bir mobil rötuş uygulaması çıktısına benziyor. Alternatif renk varyantı.
- **Görünen metin:** Yok
- **Stil:** Aynı izometrik 3D yapı, tek renkli (monokrom) mavi skala. Daha genç ve enerjik. Işık sol üstten geliyor; kontur ve gölge yok.
- **Renkler:** Şeffaf zemin; #BBD9F1 sol üst yüz; #ACCEEC sağ üst yüz; #CCE0EF iç açık yüzler; #6FABDB→#5F90C9→#4C79AF sol ayak; #2B609D→#4781C5 orta gövde; #235895 iç girinti / sağ üst; #4871A7 sağ alt

### `grafik.jpg`

- **Rol:** grafik (marka öğesi değil)
- **Ne gösteriyor:** Kavramsal çizgi grafik; marka öğesi değil. Dikey eksen 'Rate of Change', yatay eksen 'Time' (sağa ok). Hafif ve doğrusal yükselen 'Human Adaptability' çizgisi ile önce düz gidip sonra üstel yükselen 'Technology' eğrisi kesişiyor. 'We are here' oku Technology eğrisindeki siyah elmas işaretçiyi gösteriyor. İnsan uyumu çizgisinden kesikli bir eğri ayrılıp bu işaretçiye yükseliyor ve 'Learning faster and governing smarter' notuyla etiketli. Beyaz zemin, yaklaşık 4:3 yatay. Başlık, lejant ve kaynak satırı yok; Prompt Meister öğesi de yok. Mesajı: teknoloji insanın uyum hızını aşıyor, daha hızlı öğrenmek ve daha akıllı yönetmek gerekiyor. Çıkarım: AI okuryazarlığı misyonunun 'neden'ini anlatmak için kullanılmış olabilir.
- **Görünen metin:** Rate of Change | Time | Human Adaptability | Technology | Learning / faster and / governing / smarter | We are here
- **Stil:** Minimalist, siyah-gri tek renkli çizim. Etiketler italik ve dar (condensed) sans-serif, 'We are here' ise dik yazılmış. Tik ve sayı değeri yok. El yazısı değil.
- **Renkler:** #FFFFFF zemin; #B3B3B3 eksenler; #1A1A1A–#222222 eğriler, işaretçi, oklar ve metin

## Güncel palet: Aqua Splash (02.12.2026)

Kullanıcı 02.12.2026'da sitenin renk sistemini PANTONE 14-4812 TCX Aqua Splash (`#85CED1`, sRGB 133, 206, 209) merkezli yeni palete geçirdi ve bir koyu tema ekletti. Bu bölüm geçerli paleti anlatır; aşağıdaki "Palet önerisi", "Kontrast oranları" ve "Tasarım kuralı önerileri" bölümleri logodan çıkarılmış ilk önerilerdir ve tarihsel kayıt olarak kalır. Renklerin tek kaynağı `src/styles/tokens.css`; her değişkenin yanında kontrast oranı yazılıdır. Bileşenler yalnızca `var(--color-*)` değişkenlerini kullanır, hex değer yazmaz.

**Açık tema (varsayılan)**

| Değişken | Değer | Kullanım |
|---|---|---|
| `--color-page` | `#F5FAFA` | Sayfa zemini |
| `--color-surface` | `#FFFFFF` | Kart, bölüm, panel ve Footer zemini |
| `--color-field` | `#FFFFFF` | Form alanı ve küçük yükseltilmiş yüzeyler |
| `--color-accent-soft` | `#E6F4F5` | Seçili/etkin durum zemini, satır içi kod ve değişken zemini |
| `--color-rule` | `#D2E4E6` | Yalnızca dekoratif ayırıcı ve kenarlık (1,25:1); bir form alanının ya da düğmenin tek sınırı olamaz |
| `--color-ink` | `#0D2129` | Ana metin |
| `--color-ink-soft` | `#435E66` | İkincil metin; form alanı ve ikincil düğme sınırı |
| `--color-cta` / `--color-cta-hover` | `#85CED1` / `#6BC0C4` | Ana eylem düğmesi zemini |
| `--color-on-cta` | `#081C21` | Aqua Splash dolgulu düğme ve rozet metni |
| `--color-cta-border` | `#16696E` | Ana düğmenin açık zemindeki sınırı (≥ 3:1) |
| `--color-link` / `--color-link-hover` | `#16696E` / `#0F4E52` | Bağlantı, ikon, kart hover kenarlığı, etkin durum çerçevesi |
| `--color-focus` | `#16696E` | Odak halkası |
| `--color-highlight` / `--color-on-highlight` | `#D97757` / `#081C21` | İkincil (turuncu) vurgu: "Yakında" rozeti ve öne çıkarma zemini |

**Koyu tema** (`prefers-color-scheme: dark`; yalnızca renkler değişir)

| Değişken | Değer | Not |
|---|---|---|
| `--color-page` | `#091318` | Sayfa zemini |
| `--color-surface` | `#102027` | Kart, bölüm ve Footer zemini |
| `--color-field` | `#0B171C` | Form alanı |
| `--color-accent-soft` | `#143038` | Seçili/etkin durum zemini |
| `--color-rule` | `#1D353E` | Yalnızca dekoratif |
| `--color-ink` / `--color-ink-soft` | `#ECF6F7` / `#99B3BA` | Ana ve ikincil metin |
| `--color-cta`, `--color-link`, `--color-focus`, `--color-cta-border` | `#85CED1` | Ana vurgu, bağlantı ve odak; düğme içi metin `#081C21` |
| `--color-cta-hover` / `--color-link-hover` | `#A6DDDF` / `#B5E3E5` | Hover tonları |
| `--color-highlight` | `#E88D6F` | İkincil vurgu; üstündeki metin `#081C21` |
| `--color-logo-plate` | `#F5FAFA` | Başlıktaki ikonun arkasındaki açık plaka (logo yeniden renklendirilmez) |
| `--color-lockup-plate` | `#DBE0E6` | Footer'daki JPG lockup'ın arkasındaki plaka; görselin kendi opak zemininden örneklendi (açık temada şeffaf) |
| `--color-error` / `--color-success` / `--color-warning` | `#FF8A80` / `#7DD3A0` / `#F2B661` | Yalnızca durum mesajları |

Prompt ve kod paneli (`--color-code-*`) iki temada da koyu kalır: zemin açık temada `#0D2129`, koyu temada `#0A181D`; metin `#E3F1F2`, soluk metin `#8FAAB1`, değişken ve vurgu `#85CED1`, panel içi odak `#85CED1`.

**Kullanım kuralları**

- `#85CED1` açık zeminde hiçbir zaman metin rengi değildir (`#F5FAFA` üzerinde 1,70:1). Açık zeminde bağlantı ve ikonlar `#16696E`'dir.
- Ana düğme: `--color-cta` zemin, `--color-on-cta` metin, `--color-cta-border` sınır. İkincil düğme: `--color-ink-soft` sınır; hover'da `--color-accent-soft` zemin ve `--color-link` sınır.
- Hover ve etkin durum kenarlıkları `--color-link` (≥ 3:1), seçili durum zeminleri `--color-accent-soft`. Seçili durum yalnızca renkle değil, ikon ya da kalın çerçeveyle de gösterilir.
- Turuncu ikincil vurgu yalnızca zemin olarak kullanılır ("Yakında" rozeti, öne çıkarma); üstündeki metin `--color-on-highlight`. Açık zeminde küçük metin rengi olarak kullanılmaz (beyazda 3,12:1). "Test edildi" gibi durum rozetleri durum renklerini (`--color-success`, `--color-warning`) korur; "Önizleme" rozeti Aqua Splash dolgulu ve `#081C21` metinlidir.
- Logo görselleri yeniden renklendirilmez. Koyu temada ikon `--color-logo-plate`, JPG lockup `--color-lockup-plate` plakası üzerinde durur.
- İzometrik ızgara dokusu (`.iso-grid`) `--color-rule` ile çizilir, iki temada da silik kalır. `.bevel` panelleri yalnızca kesik köşe şeklidir, renk taşımaz.

**Kontrast oranları (WCAG, yeniden hesaplandı)**

| Ön plan | Zemin | Oran | Sonuç |
|---|---|---|---|
| `#0D2129` | `#F5FAFA` | 15,74:1 | metin geçer |
| `#435E66` | `#F5FAFA` | 6,58:1 | metin geçer |
| `#435E66` | `#FFFFFF` | 6,93:1 | metin geçer |
| `#16696E` | `#F5FAFA` | 6,08:1 | metin geçer |
| `#16696E` | `#FFFFFF` | 6,40:1 | metin geçer |
| `#081C21` | `#85CED1` | 9,80:1 | metin geçer (iki tema) |
| `#85CED1` | `#F5FAFA` | 1,70:1 | kalır: açık zeminde metin değil |
| `#081C21` | `#D97757` | 5,61:1 | metin geçer |
| `#D97757` | `#FFFFFF` | 3,12:1 | küçük metin kalır: yalnızca zemin |
| `#D2E4E6` | `#F5FAFA` | 1,25:1 | yalnızca dekoratif |
| `#ECF6F7` | `#091318` | 17,08:1 | metin geçer |
| `#ECF6F7` | `#102027` | 15,18:1 | metin geçer |
| `#99B3BA` | `#091318` | 8,51:1 | metin geçer |
| `#99B3BA` | `#102027` | 7,56:1 | metin geçer |
| `#85CED1` | `#091318` | 10,51:1 | metin geçer |
| `#85CED1` | `#102027` | 9,34:1 | metin geçer |
| `#081C21` | `#E88D6F` | 7,07:1 | metin geçer |
| `#1D353E` | `#091318` | 1,46:1 | yalnızca dekoratif |
| `#E3F1F2` | `#0D2129` | 14,31:1 | metin geçer (kod paneli) |
| `#8FAAB1` | `#0D2129` | 6,75:1 | metin geçer (kod paneli) |
| `#85CED1` | `#0D2129` | 9,27:1 | metin geçer (kod paneli) |
| `#DBE0E6` | `#102027` | 12,57:1 | lockup plakası koyu Footer'da belirgin |

## Palet önerisi

Logodan çıkarılan ilk öneri; 02.12.2026'dan beri geçerli değil (yukarıdaki "Güncel palet" bölümüne bakın). Kullanım sütunundaki oranlar yuvarlanmış ilk tahminlerdir; yeniden hesaplanmış değerler bir sonraki tabloda.

| Ad | Değer | Kullanım |
|---|---|---|
| Gece Laciverti (Midnight Navy), ana renk | `#0B162C` | Wordmark rengi (okunan aralık #07132B–#0B1A2F). Açık temada başlık, gövde metni ve birincil buton zemini; koyu temada sayfa zemini. Hesaplanan kontrast #E2E6EB üzerinde ~14:1, beyaz üzerinde ~18:1. |
| Derin Lacivert (Deep Navy) | `#0E2036` | İkonun koyu yüzleri (aralık #051D35–#1C3454). Koyu temada kart ve yüzey, footer, prompt/kod bloğu zemini. Üzerinde #E2E6EB metin ~13:1. |
| Arduvaz Mavisi (Slate Blue) | `#3B5A7A` | İkonun sol ayak tonu (aralık #2D4563–#4B6784). Açık temada ikincil metin (#E2E6EB üzerinde ~5.7:1), kenarlık, ikincil buton; koyu temada kenarlık. |
| Çelik Gri-Mavi (Steel Blue-Gray) | `#8A9BB0` | İkonun üst yüzleri (aralık #6E8096–#9FB0C4). Koyu temada ikincil metin (#0B162C üzerinde ~6.3:1), ikon ve ayırıcı. Açık zeminde metin olarak kullanılmamalı (~2.3:1). |
| Gümüş Buz Grisi (Silver Ice) | `#C8D1DC` | Lockup'taki iç şerit yüzeyi (aralık #B9C3D0–#D4DCE6). Açık temada kenarlık, ayırıcı, devre dışı öğe. |
| Soğuk Açık Gri (Cool Light Gray) | `#E2E6EB` | Logonun sunum zemini (aralık #D6DBE3–#E4E7EC). Açık temada bölüm ve kart zemini; koyu temada birincil metin rengi. |
| Kırık Beyaz (Off-White) | `#F5F5F3` | İkon görselinin zemini. Açık temada sayfa zemini (CLAUDE.md'de sabit). |
| Serulean Vurgu (Cerulean Accent) | `#2D73AD` | Lockup'taki M'nin orta ucundaki tek doygun ton (aralık #246094–#4A7FB3). Önerilen kullanım (çıkarım): beyaz metinli CTA butonu (~5:1) ve aktif durum. #E2E6EB üzerinde küçük metin için yetersiz (~4.0:1). |
| Kobalt Mavi (Cobalt) | `#235895` | Parlak varyantın (retouch) en koyu tonu. Açık temada bağlantı metni, hover ve odak halkası (beyaz üzerinde ~7.2:1, #E2E6EB üzerinde ~5.8:1). |
| Gök Mavisi (Sky Blue) | `#6FABDB` | Retouch varyantında sol ayağın üst tonu. Koyu temada vurgu ve CTA zemini, üzerine lacivert metin (#0B162C ile ~7.3:1); illüstrasyon ve grafiklerde vurgu. |
| Açık Gök Mavisi (Pale Sky) | `#BBD9F1` | Retouch varyantının açık yüzleri (aralık #ACCEEC–#CCE0EF). Koyu temada bağlantı ve vurgu metni (#0B162C üzerinde ~12:1); açık temada bilgi kutusu ve vurgu zemini. |

## Kontrast oranları

WCAG formülüyle yeniden hesaplandı. Renkler tahmini olduğu için nihai renklerle tekrar kontrol edilmeli. Eşikler: normal metin 4,5:1; büyük metin, arayüz bileşeni ve odak göstergesi 3:1.

| Ön plan | Zemin | Oran | Normal metin (4,5) | Bileşen / büyük metin (3) |
|---|---|---|---|---|
| `#0B162C` | `#FFFFFF` | 18,02:1 | geçer | geçer |
| `#0B162C` | `#F5F5F3` | 16,51:1 | geçer | geçer |
| `#0B162C` | `#E2E6EB` | 14,38:1 | geçer | geçer |
| `#3B5A7A` | `#FFFFFF` | 7,17:1 | geçer | geçer |
| `#3B5A7A` | `#F5F5F3` | 6,57:1 | geçer | geçer |
| `#3B5A7A` | `#E2E6EB` | 5,72:1 | geçer | geçer |
| `#8A9BB0` | `#F5F5F3` | 2,60:1 | kalır | kalır |
| `#8A9BB0` | `#E2E6EB` | 2,26:1 | kalır | kalır |
| `#8A9BB0` | `#0B162C` | 6,35:1 | geçer | geçer |
| `#8A9BB0` | `#0E2036` | 5,78:1 | geçer | geçer |
| `#C8D1DC` | `#F5F5F3` | 1,41:1 | kalır | kalır |
| `#C8D1DC` | `#E2E6EB` | 1,23:1 | kalır | kalır |
| `#FFFFFF` | `#2D73AD` | 5,04:1 | geçer | geçer |
| `#2D73AD` | `#F5F5F3` | 4,62:1 | geçer | geçer |
| `#2D73AD` | `#E2E6EB` | 4,02:1 | kalır | geçer |
| `#235895` | `#FFFFFF` | 7,24:1 | geçer | geçer |
| `#235895` | `#F5F5F3` | 6,63:1 | geçer | geçer |
| `#235895` | `#E2E6EB` | 5,77:1 | geçer | geçer |
| `#235895` | `#0E2036` | 2,27:1 | kalır | kalır |
| `#235895` | `#0B162C` | 2,49:1 | kalır | kalır |
| `#E2E6EB` | `#0E2036` | 13,10:1 | geçer | geçer |
| `#E2E6EB` | `#0B162C` | 14,38:1 | geçer | geçer |
| `#0B162C` | `#6FABDB` | 7,31:1 | geçer | geçer |
| `#BBD9F1` | `#0B162C` | 12,28:1 | geçer | geçer |

## Tipografi

Wordmark kalın (Bold), düşük kontrastlı, neredeyse monolinear bir geometrik-hümanist sans-serif. x-yüksekliği yüksek (cap yüksekliğinin ~%70–75'i). Harf aralığı ve satır aralığı sıkı, yazım title case, iki satır ('Prompt' / 'Meister') ve sola hizalı. Ayırt edici glifler: kare (keskin köşeli) i noktası; altta sağa kıvrılıp düz kesimle biten kancalı t; dik ayaklı ve orta tepesi taban çizgisine inen M; açık açıklıklı e. Harfler özel çizim değil, standart bir font gibi görünüyor. Font adı tespit edilemedi: NotebookLM'in tahminleri sorgudan sorguya değişti (Outfit, Plus Jakarta Sans, DM Sans, Figtree, Montserrat, Fira Sans, PT Sans), yani güvenilir değil. Web için öneri (çıkarım): başlıklarda wordmark'a yakın kalın bir geometrik-hümanist sans kullanılabilir (ör. Plus Jakarta Sans, Inter ya da DM Sans, 700–800 ağırlık); gövdede aynı ailenin 400–500 ağırlıkları. Türkçe karakter desteği zorunlu (ç ğ ı İ ö ş ü). Prompt ve kod örnekleri için monospace bir font önerilir (ör. JetBrains Mono). Logo yazısı web fontuyla yeniden yazılmamalı, görsel ya da SVG olarak kullanılmalı.

## Genel his

Modern, mimari, teknik, kesin ve güven veren, hafif otoriter bir kurumsal-teknoloji havası. Soğuk ve desatüre lacivert-arduvaz-çelik mavisi paleti ile keskin izometrik 3D geometri 'yapı/inşa' ve uzmanlık hissi veriyor. Çıkarım: blok blok kurulan prompt metaforuna uyuyor. Sıcak renk, organik form, gölge ya da parlama yok; minimal ve ciddi. Parlak mavi 'retouch' varyantı daha genç ve enerjik bir alternatif sunuyor. 'grafik.jpg' yalın siyah-beyaz bir dille aciliyet mesajı veriyor: teknoloji insanın uyum hızını aşıyor ve 'daha hızlı öğrenmek, daha akıllı yönetmek' gerekiyor. Çıkarım: bu mesaj AI okuryazarlığı misyonuyla örtüşüyor.

## Tasarım kuralı önerileri

CLAUDE.md bu önerilerden ikisini daralttı: koyu tema ancak istenirse eklenir; `#C8D1DC` yalnızca dekoratif ayırıcıdır, form alanı ve odak sınırlarında `#3B5A7A` kullanılır.

- Birincil renk Gece Laciverti #0B162C. Açık temada başlık, gövde metni ve birincil buton bu renkte olmalı; wordmark ile aynı ton olduğu için marka tutarlılığı sağlar.
- Zeminler nötr ve soğuk olmalı. Açık tema: sayfa #F5F5F3 (CLAUDE.md), bölüm ve kart #E2E6EB, kenarlık #C8D1DC. Koyu tema: sayfa #0B162C, yüzey ve kart #0E2036, kenarlık #3B5A7A.
- Tek vurgu ailesi mavi. Açık temada bağlantı ve odak #235895, CTA zemini #2D73AD üzerine beyaz metin. Koyu temada bağlantı #BBD9F1, CTA #6FABDB üzerine #0B162C metin. Kırmızı, turuncu ve yeşil gibi mavi dışı renkler yalnızca durum mesajlarında kullanılmalı.
- Metin kontrastı en az WCAG AA (≥4.5:1) olmalı. #8A9BB0 yalnızca koyu zeminde ikincil metin olarak kullanılmalı; açık zeminde ikincil metin #3B5A7A. #2D73AD küçük metin rengi olarak hiç kullanılmamalı (CLAUDE.md; #E2E6EB üzerinde yaklaşık 4,0:1). Oranlar tahmini hex değerlerinden hesaplandı, bu bir çıkarım.
- Header'da yatay lockup kullanılmalı: solda M ikonu, sağda iki satır 'Prompt / Meister', sola hizalı. Mobil header, favicon, uygulama ikonu ve sosyal medya avatarında yalnızca M ikonu kullanılmalı (logom.png tabanlı).
- Logo yeniden renklendirilmemeli, esnetilmemeli, döndürülmemeli; üzerine gölge, kontur ya da parlama eklenmemeli. 3D yüzey yapısı ve oranlar korunmalı. Logonun çevresinde en az ikon sütunu genişliği kadar boş alan bırakılmalı (öneri).
- Opak gri zeminli JPG lockup başka renkli zeminlere konmamalı, gri kutu görünür. 'promptmeister - Kopya.png' (320×132, bulanık) header'da kullanılmamalı. Şeffaf zeminli PNG ve SVG lockup gerekirse kullanıcıdan istenmeli; logo yeniden çizilmez (CLAUDE.md).
- Koyu tema için ayrı bir logo varyantı gerekli. Lacivert ikon koyu zeminde kayboluyor (f63de1.jpg'de siyah üzerinde düşük kontrast). Koyu temada parlak mavi 'retouch' varyantı ya da açık tonlu bir varyant kullanılmalı ve wordmark #E2E6EB veya #FFFFFF olmalı. Bu varyant kaynaklarda yok; gerekirse kullanıcıdan istenmeli, logo yeniden renklendirilmez (CLAUDE.md).
- Logo için vektör ana dosya (SVG) gerekli; kullanıcıdan istenmeli, logo yeniden çizilmez (CLAUDE.md). Mevcut dosyaların hepsi raster: en büyüğü 1024×1024, lockup yalnızca 512×512. Favicon 32/180/512 px; header logosu ~32–40 px yükseklikte, retina için @2x.
- Marka adı metinde her zaman 'Prompt Meister' yazılmalı: iki kelime, ikisi de büyük harfle başlar. 'promptmeister' ya da 'prompt-meister' gibi bitişik veya tireli yazımlar yalnızca alan adı (iletişim adresine göre prompt-meister.com), kullanıcı adı ve dosya adı gibi teknik bağlamlarda kullanılmalı.
- Görsel dil logodan türemeli: izometrik ve yüzeyli geometri, keskin köşeler, düz yüzeyler, ince doğrusal gradyanlar. İllüstrasyon ve ikonlarda bu dil sürdürülmeli; büyük drop-shadow, neon ya da glow kullanılmamalı. Köşe yarıçapı küçük tutulmalı (öneri 4–8 px, çıkarım).
- Tipografi: başlıklar kalın (700–800) ve düşük kontrastlı sans-serif, gövde 400–500. Türkçe karakter desteği zorunlu. Prompt ve kod blokları monospace fontla #0E2036 zemin üzerinde gösterilmeli.
- 'grafik.jpg' bir 'Neden Prompt Meister?' bölümünde kullanılacaksa önce kaynağı ve kullanım hakkı doğrulanmalı (görselde kaynak satırı yok). CLAUDE.md'ye göre başkasının içeriği kopyalanmaz ya da birebir çevrilmez; aynı fikir özgün bir görselle anlatılır ve kaynağa bağlantı verilir.

## Belirsizlikler ve eksikler

- source_get_content sekiz görselin hepsi için yalnızca bir lh3.googleusercontent.com görsel URL'si ve dahili kimlik döndürdü, ham içerik vermedi. Bu URL'ler açılmadı. Tüm görsel bilgiler NotebookLM'in yapay zekâ açıklamalarından (source_describe ve notebook_query) geliyor; piksel düzeyinde doğrulanmadı.
- notebook_query yanıtlarında sources_used ve citations alanları boş döndü. Hangi bilginin hangi görsele ait olduğu, source_ids filtresine ve yanıtlarda anılan dosya adlarına dayanıyor.
- Hex değerleri NotebookLM'in görsel tahminleri ve sorgular arasında kanal başına ~10–20 birim sapıyor (ör. wordmark #07132B / #0B162C / #071426–#0A1A2F). Kesin değerler orijinal tasarım dosyasından alınmalı. Kontrast oranları bu tahminlerden hesaplandı (yeniden hesaplanmış değerler "Kontrast oranları" tablosunda); nihai renklerle tekrar kontrol edilmeli.
- Piksel boyutları ve şeffaflık bilgisini (1024×1024; 512×512; 320×132; 723×861; RGBA) NotebookLM bildirdi ve iki sorguda tutarlıydı, ama bağımsız olarak doğrulanmadı. logom.png için tekil sorgu 'beyaz görünüyor, şeffaf mı ayırt edilemiyor' dedi; iki karşılaştırma sorgusu ise 'şeffaf RGBA' dedi.
- Wordmark fontu tespit edilemedi. NotebookLM'in tahminleri tutarsız (Outfit, Plus Jakarta Sans, DM Sans, Figtree, Montserrat, Fira Sans, PT Sans); orijinal font bilgisi gerekli.
- Kaynaklarda vektör (SVG, Adobe Illustrator .ai ya da PDF) logo yok; dosyaların hepsi raster. Şeffaf zeminli lockup, koyu tema için açık renkli wordmark, tek satırlı yatay sürüm ve favicon için sadeleştirilmiş ikon da yok.
- Lockup'taki M ile tekil ikonlardaki M arasında çizim farkı bildirildi: lockup'taki daha dar, orta gövdesi daha kısa, ucunda parlak mavi vurgu ve iç şeritte güçlü degrade var. Hangisinin kanonik olduğu belirsiz; tasarımcı kararı gerekli.
- Final renk yönü belgelenmemiş. Lacivert/arduvaz yönü (6 görsel) ile parlak/doygun mavi yönü (yalnızca retouch_2025040919032478.png) arasında onay bilgisi yok.
- Dosya adlarından çıkarımlar (okunan bilgi değil, yorum): 'A_vector-based_digital_graphic_design_of_a_logo_fe…' kesilmiş bir görsel üretim prompt'una benziyor, yani ikon yapay zekâ ile üretilmiş olabilir; özgünlük ve marka tescili kontrol edilmeli. 'retouch_20250409…' 9 Nisan 2025 tarihli bir mobil rötuşa işaret ediyor. 'logom' 'benim logom' demek. 'Kopya' yinelenen dosya anlamında.
- grafik.jpg bir marka öğesi değil ve görünür bir kaynak satırı yok. İnceleme ajanının kendi bilgisine dayanan, doğrulanmamış bir çıkarım (kaynakta yok): kavram, Eric 'Astro' Teller'ın Thomas Friedman'ın 'Thank You for Being Late' kitabındaki grafiğine çok benziyor. Sitede kullanmadan önce kaynak ve kullanım hakkı doğrulanmalı.
- Görsellerde yapay zekâya yönelik talimat metni bulunmadı.
