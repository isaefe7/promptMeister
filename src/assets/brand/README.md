# Logo dosyaları

Logo dosyalarının asılları NotebookLM defterinde. Proje sahibi 02.12.2026'da defterdeki iki dosyayı bu klasöre ekledi; dosyalar aşağıdaki adlarla kullanılır:

| Defterdeki dosya | Bu klasördeki adı | Kullanıldığı yer |
|---|---|---|
| `logom.png` (yalnızca ikon, şeffaf zemin, 1024×1024) | `logo-icon.png` | Başlıkta site adının yanında; favicon ve Apple dokunma ikonu |
| `promptmeister.jpg` (yatay lockup, opak açık gri zemin, 512×512) | `logo-lockup.jpg` | Alt bilgide (Footer, aynı açık zemin) ve sosyal medya önizleme kartında (OpenGraph `og:image`) |
| `f63de1.jpg` (siyah zeminli ikon) | `logo-icon-dark.jpg` | Kullanılmıyor; `logo-icon.png` yoksa yalnızca favicon ve Apple dokunma ikonu için yedek |

`logo-icon-dark.jpg` proje sahibinin herkese açık profil deposundan alındı. Siyah üzerindeki lacivert ayaklar az göründüğü için açık renkli başlıkta kullanılmaz.

Dosyalar `src/lib/brand.ts` içinde adlarıyla bulunur. Bir dosya eksikse site yine derlenir: başlıkta ve alt bilgide düz metin site adı görünür.

Kurallar (CLAUDE.md): logo yeniden çizilmez, renklendirilmez, esnetilmez, efekt eklenmez. JPG lockup'ın zemini opak olduğu için yalnızca aynı açık zeminde kullanılır. Alt bilgide kare tuvalin yalnızca orta yarısı gösterilir (`object-fit: cover`); boş zemin kırpılır, logo ölçeklenmez. Başlık için şeffaf zeminli bir lockup elde edilirse `logo-lockup-transparent.png` adıyla eklenebilir. O zaman başlıkta ikon ve metin yerine o kullanılır.
