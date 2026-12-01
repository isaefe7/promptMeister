# Logo dosyaları

Logo dosyalarının asılları NotebookLM defterinde. Görsel bağlantıları Google oturumu istediği için otomatik indirilemedi. Dosyaları bu klasöre şu adlarla koyun:

| Defterdeki dosya | Bu klasördeki adı | Kullanıldığı yer |
|---|---|---|
| `logom.png` (yalnızca ikon, şeffaf zemin) | `logo-icon.png` | Başlıkta site adının yanında; favicon ve Apple dokunma ikonu |
| `promptmeister.jpg` (yatay lockup, opak açık gri zemin) | `logo-lockup.jpg` | Yalnızca aynı açık zeminli alt bilgide (Footer) |

Şu an klasörde yalnızca `logo-icon-dark.jpg` var: siyah zeminli ikon varyantı (defterdeki `f63de1.jpg` ile aynı çizim). Proje sahibinin herkese açık profil deposundan alındı. `logo-icon.png` yokken yalnızca favicon ve Apple dokunma ikonu için kullanılır. Siyah üzerindeki lacivert ayaklar az göründüğü için açık renkli başlıkta kullanılmaz.

Dosyalar eklenene kadar başlıkta düz metin site adı görünür. Dosyaları ekledikten sonra yeniden derlediğinizde (`npm run build`) logo kendiliğinden kullanılır.

Kurallar (CLAUDE.md): logo yeniden çizilmez, renklendirilmez, esnetilmez, efekt eklenmez. JPG lockup'ın zemini opak olduğu için yalnızca aynı açık zeminde kullanılır. Başlık için şeffaf zeminli bir lockup elde edilirse `logo-lockup-transparent.png` adıyla eklenebilir. O zaman başlıkta ikon ve metin yerine o kullanılır.
