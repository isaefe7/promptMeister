# Temel belgelerin analizi

> NotebookLM defterindeki üç proje belgesinin özeti ve karşılaştırması (30.11.2026): iş modeli kanvası (`Prompt Meister.docx`), girişim sunumu (`Prompt Meister .pptx`, Bahar 2026) ve rakip analizi kanvası (`Rakip Analizi Kanvası.pdf`, YTÜ Startup Ön Kuluçka). Bu notlar ham inceleme çıktısıdır; CLAUDE.md ile çelişirse CLAUDE.md geçerlidir.

## Girişim sunumu (pptx)

- **Kapak:** "Bu sektöre girmedeki amacımız ne? Şu an neredeyiz? Gelecekteki hedeflerimiz neler?" İletişim: admin@prompt-meister.com.
- **Problem:** YZ'ye "doğru soruyu sorma" konusundaki bilgi eksikliğinden doğan tutarsız veya düşük kaliteli çıktı. Başlıklar (numaralar metin sırasından çıkarıldı): (1) Balık Vermek vs. Balık Tutmak, (2) Deneme-Yanılma Maliyeti (Zaman ve Kredi Kaybı), (3) "Model Agnostik" Standart Eksikliği (Kule-i Babil Problemi).
- **Slogan:** "Konuşmayı öğrenin, öğrendiklerinizi paylaşın."
- **Çözüm:** (1) Kullanıcılar her model için tekerleği yeniden icat etmek zorunda kalmayacak. (2) YZ ile konuşma "mantığını" ve "yeni nesil okuryazarlığı" öğreten yapılandırılmış paketler. (3) Test edilmiş ve pattern hâline getirilmiş profesyonel prompt kütüphanesi. Numarasız ana mesaj: GitHub yaklaşımıyla promptlarını paylaşan, birbirini besleyen ve böylece öğrenmeyi verimli kılan bir topluluk.
- **Değer sütunları ve hedef:** Sürdürülebilir AI Okuryazarlığı, Hız ve Maliyet Tasarrufu, Model Agnostik Standardizasyon. İlk 12 ayda 5000+ aktif kullanıcı ve ilk denemede %80 doğru çıktı oranı.
- **Ürün:** Kullanıcı dostu, arama odaklı arayüz. Ana ekranda topluluk odaklı kategoriler, popüler prompt şemaları ve kullanıcıların kendi istemlerini rafine edebileceği "Prompt Laboratuvarı" bulunur. Farklı LLM'lerin (GPT, Claude, Gemini) çıktılarını yan yana karşılaştıran bir önizleme paneli vardır.
- **Kurucu ekip rolleri:** kurucu ve ürün geliştirici; backend ve YZ entegrasyonu; frontend ve UI/UX uygulaması.
- **İş modeli:** (1) "Öğrenci statüsünde bir gelir tablosu". (2) Eğitim ve sertifikasyon paketleri, prompt paketleri, topluluk desteği ve reklam gelirleri. (3) YZ ajanları için prompt lisanslama, yıllık bakım hizmetleri ve prompt etkileşim verilerinin lisanslanması.
- **Pazar:** TAM yaklaşık 505 milyon $, SAM yaklaşık 200-220 milyon $. SOM: ilk 24 ayın sonunda küresel pazarın %0,5'ine ulaşmak, yaklaşık 750.000 $ - 1 milyon $ işlem hacmi.
- **Rekabet:** Rekabet slaytı metninde Snack Prompt, FlowGPT, PromptBase ve GitHub adları geçiyor; ardından AIPRM, "Community Odaklılık" ve "Model Çeşitliliği" etiketleri geliyor. Bunlar büyük olasılıkla bir konumlandırma grafiğinin rakipleri ve eksenleri, ancak grafik görsel olduğu için doğrulanamadı. İddia edilen avantajlar: kanıtlanmış "ürün bitirme" ve küresel yayıncılık tecrübesi; topluluk destekli ilk AI hub olma ve iş birlikli prompt mühendisliği; modeller arası standardizasyon ve "AI Sözlüğü" yaklaşımıyla paket prompt desteği.
- **Neden şimdi:** Model karmaşası (modeller hızla çeşitleniyor, doğru iletişim kurmak hâlâ bireysel deneme-yanılmaya bağlı; ChatGPT, Claude ve Gemini arasındaki farklar evrensel prompt yazma ihtiyacını zirveye taşıdı), YZ okuryazarlığı ve topluluğundaki boşluk, eğitim boşluğu. "Yeni Alfabe, Yeni Atılım": prompt mühendisliği akademik bir disipline dönüşmeden önce alandaki ilk küresel bilgi paylaşım merkezini kurmak için en doğru an.
- **Gelir ve maliyet tabanı:** Yıllara göre tahmini toplam gelir ve gideri gösteren bir görsel (grafik ya da tablo) var; rakamlar metin olarak çıkmadığı için okunamadı.
- **İstekler (toplam 6.000 $):** 1.500 $ içerik üretim araçları, LMS altyapısı ve akademik kaynak abonelikleri; 2.500 $ API kullanım kredileri, GPU destekli sunucu ve veritabanı yönetimi; 1.000 $ sektörel danışmanlık, veri doğrulama ve marka tescili; 1.000 $ küresel dijital reklam, lansman hazırlığı ve topluluk yönetimi.
- **İsteklerin gerekçesi:** Pazardaki en büyük açık "nasıl yapılacağını öğrenmek"; kullanıcı bağlılığı ancak eğitimle sağlanır. Kullanıcının modeller arasında deneme-yanılmada kaybettiği zaman ve para azaltılmalı. YZ küresel bir pazar, ölçeklenme küresel kullanıcı kitlesiyle mümkün.
- **Vizyon:** Kullanıcıların yalnızca hazır prompt kopyaladığı "mekanik" yapıdan, YZ ile etkileşim mantığını kavradıkları ve YZ okuryazarlıklarını geliştirdikleri bir yapıya geçmek. Projeyi yerel bir araç olmaktan çıkarıp tüm dünyadaki YZ kullanıcılarının "GitHub'ı" niteliğinde küresel bir bilgi paylaşım ve optimizasyon merkezi, yani "AI Prompt Sözlüğü" hâline getirmek.
- **Performans iddiaları:** "Öğretim Tasarımı uzmanlığımızla hazırlanan öğretim tasarımı disiplini"; "sadece depolama değil, teknik optimizasyon sağlayan özgün ve açık kaynak algoritmalar" (ayrıntı verilmiyor); kanıtlanmış "ürün bitirme" ve küresel yayıncılık tecrübesi; "Yapay Zekanın Yeni Alfabesi: sadece sormayın, istediğiniz sonucu alın ve paylaşın."

## İş modeli kanvası (docx)

1. **Müşteri segmentleri:** geliştiriciler ve araştırmacılar (B2C/açık kaynak: YZ mühendisleri, veri bilimciler, akademik araştırmacılar, öğrenciler, hobi amaçlı YZ projesi geliştirenler); şirketler ve girişimler (B2B: ürünlerine YZ yeteneği eklemek ya da kendi model ve veri setlerini güvenli bir ortamda barındırmak isteyen teknoloji şirketleri); üreticiler ve içerik sağlayıcılar (fine-tune edilmiş model, veri seti, prompt şablonu veya demo uygulama paylaşıp görünürlük kazanmak isteyenler).
2. **Değer önermesi:** Topluluk ve geliştiriciler için tek noktadan erişim (modeller, veri setleri ve prompt kütüphaneleri, Git tabanlı versiyon kontrolüyle), canlı demo alanı (kod yazmadan, bilgisayara indirmeden, tarayıcıda model ve prompt testi), itibar ve görünürlük (açık kaynak projelerle profil ve portfolyo). Kurumlar için Enterprise Private Hub (veri gizliliği ve güvenliği standartlarına uygun, şirket içi izole çalışma alanları) ve hızlı canlıya alma (sunucu altyapısıyla uğraşmadan, tek tıkla modeli API olarak çalıştırma).
3. **Kanallar:** açık platform (web arayüzü, SDK, CLI, Python kütüphaneleri); topluluk kanalları (Discord sunucusu, GitHub organizasyonu, X/LinkedIn teknik paylaşımları, blog yazıları); akademik ve ekosistem etkinlikleri (üniversite YZ kulüpleriyle hackathon, veri bilimi yarışmaları, açık kaynak buluşmaları).
4. **Müşteri ilişkileri:** topluluk odaklılık (açık tartışma forumları, Pull-Request tabanlı katkı, şeffaf rozet ve puanlama); self-service (otomatik hesap oluşturma, hazır dokümantasyon, hızlı başlangıç rehberleri); B2B danışmanlık ve SLA (özel hesap yöneticisi, %99,9 çalışma süresi garantili destek).
5. **Gelir akışları:** freemium compute kiralama (platform kullanımı ve CPU tabanlı testler ücretsiz; daha yüksek performanslı GPU çalıştırmak veya modelleri daha hızlı eğitmek isteyenler aylık abonelik ya da saatlik kullanım ücreti öder); serverless inference API (çağrı başına ücret); Enterprise Hub (koltuk başına aylık ya da yıllık); pazaryeri ve komisyon (üçüncü taraf geliştiricilerin optimize model ve premium prompt kütüphanesi satışlarından %15-20).
6. **Temel kaynaklar:** teknik altyapı, veri ve model havuzu, yetenekli ekip.
7. **Temel faaliyetler:** platform ve MLOps geliştirme, topluluk yönetimi ve moderasyon, B2B satış ve iş geliştirme.
8. **Temel ortaklıklar:** bulut ve donanım sağlayıcıları, açık kaynak kütüphaneleri, üniversiteler ve kuluçka merkezleri.
9. **Maliyet yapısı:** compute ve sunucu, bant genişliği, personel ve mühendislik, topluluk ve pazarlama bütçesi.

## Rakip analizi kanvası (pdf)

Başlık: "Açık Kaynak Model Deposu, Prompt Kütüphanesi, Çıktı Kıyaslama Arenası ve YZ Eğitim Q&A Platformu". Prompt Meister için kategori: bütünleşik ekosistem (model + prompt + arena + Q&A).

| | Prompt Meister | Hugging Face | LMSYS Chatbot Arena / OpenRouter | PromptBase / FlowGPT | Stack Overflow / Reddit r/LocalLLaMA |
|---|---|---|---|---|---|
| Kategori | Bütünleşik ekosistem | Doğrudan rakip | Doğrudan / kısmi rakip | Kısmi rakip | Dolaylı rakip |
| Değer önermesi | Model barındırma, çoklu LLM çıktı kıyaslama, doğrulanmış promptlar ve YZ eğitimi Q&A tek çatıda | Açık kaynak ML modelleri, veri setleri ve Spaces demoları için standart depo | LLM yanıtlarını yan yana kör/açık testlerle kıyaslama, tek API ile erişim | Metin ve görsel prompt şablonlarının alınıp satıldığı pazaryeri | Geliştiricilerin teknik sorunlarına topluluk tabanlı çözüm |
| Hedef kitle | AI geliştiricileri, prompt mühendisleri, YZ öğrenen öğrenciler, B2B teknoloji ekipleri | MLOps mühendisleri, veri bilimciler, akademik araştırmacılar, kurumsal AI ekipleri | LLM performansını ölçmek isteyen araştırmacılar ve uygulama geliştiriciler | İçerik üreticileri, pazarlamacılar, tasarımcılar, bağımsız prompt mühendisleri | Yazılımcılar, fine-tuning/LoRA yapan hobiciler ve mühendisler |
| Gelir modeli | Pazaryeri komisyonu (%15-20), Arena kredi paketleri, Freemium Pro abonelik, B2B lisanslama | Pro abonelik, GPU/compute kiralama, Serverless Inference API, Enterprise Hub lisansları | Açık araştırma bağışları (LMSYS), API token komisyonu (OpenRouter) | Prompt satışlarından %20 komisyon, öne çıkarılan ilan ve abonelik | Kurumsal ekip paketleri (Stack Overflow for Teams), reklam, iş ilanları |
| Güçlü yönler | Parçalı araçları tek iş akışında birleştirme; kapalı ve açık modelleri kıyaslama; Türkçe/yerel ve küresel öğrenme topluluğu | Açık kaynak ağ etkisi, Git tabanlı altyapı, sektör standardı kütüphaneler (Transformers) | Tarafsız Elo puanlama, çok geniş model desteği, anlık hız ve maliyet ölçümü | Zengin hazır prompt arşivi, düşük giriş bariyeri, üreticiye doğrudan gelir | Yüksek SEO otoritesi, derin teknik arşiv, hızlı topluluk refleksi (Reddit) |
| Zayıf yönler | Yeni marka bilinirliği oluşturma ihtiyacı; çoklu API kıyaslamalarında başlangıç maliyet yönetimi | Yeni başlayanlar için yüksek teknik karmaşıklık; prompt kütüphanesi ve yapılandırılmış Q&A eksikliği | Model veya veri seti barındırma yok; yapılandırılmış eğitim/Q&A bilgi bankası yok | Model eğitimi, fine-tuning veya teknik geliştirici topluluğu yok; yalnızca yüzeysel prompt odaklı | Dağınık bilgi yapısı; canlı model/prompt test ortamı (playground) yok |

Zayıf yönler satırı PDF'ten karışık sütunlarla çıktı ve yeniden kuruldu.

**Özellik matrisi** (Prompt Meister altı özelliğin hepsine "Var" diyor):

| Özellik | Prompt Meister | Hugging Face | LMSYS / OpenRouter | PromptBase / FlowGPT | Stack Overflow / Reddit |
|---|---|---|---|---|---|
| Açık kaynak model ve veri seti barındırma | Var | Güçlü | Yok | Yok | Yok |
| Kategorize prompt paylaşımı ve pazaryeri | Var | Yok | Yok | Güçlü | Kısıtlı (metin) |
| Yan yana çoklu model çıktı kıyaslama (Arena) | Var | Space bazlı | Güçlü | Yok | Yok |
| YZ eğitimi ve fine-tuning odaklı yapılandırılmış Q&A | Var | Basit forum | Yok | Yok | Güçlü |
| Tek tıkla promptu farklı modellerde test etme | Var | Kısıtlı | Var | Kısıtlı | Yok |
| B2B kurumsal kapalı ekip alanı (Private Hub) | Var | Var | API bazlı | Yok | Var |

**Konumlandırma ve farklılaşma:**
1. **Parçalı iş akışını birleştirme:** Bugün bir YZ geliştiricisi ya da öğrencisi model bulmak için Hugging Face'i, prompt fikri için PromptBase/FlowGPT'yi, çıktı kıyaslamak için LMSYS Arena'yı, eğitim hatalarını çözmek için Reddit/Stack Overflow'u ayrı ayrı kullanıyor. Prompt Meister bu dört adımı tek kullanıcı profili ve veri akışında birleştirerek geçiş maliyetini sıfırlıyor (kaynak bunu hedef olarak değil, şimdiki zamanla anlatıyor).
2. **Etkileşimli öğrenme ve doğrulama döngüsü:** Platformda paylaşılan her prompt veya model doğrudan Çıktı Karşılaştırma Arenası'na bağlı. Kullanıcı gerçek performansı rakip modellerle yan yana görerek doğruluyor, takıldığı noktada Q&A bölümünden topluluk desteği alıyor.

## Belgeler arası karşılaştırma

Üç belgenin çapraz karşılaştırması, belge alıntılarıyla.

### Somut arayüz olarak anlatılanlar

- Arama odaklı, kullanıcı dostu arayüz. pptx: 'kullanıcı dostu ve arama odaklı bir ara yüze sahiptir'
- Ana ekranda topluluk odaklı kategoriler ve popüler prompt şemaları. pptx: 'Ana ekranda; community odaklı kategoriler, popüler prompt şemaları'
- Prompt Laboratuvarı: kullanıcının kendi promptunu rafine ettiği alan. pptx: 'kullanıcıların kendi istemlerini rafine edebileceği bir Prompt Laboratuvarı bulunur'
- Çoklu LLM çıktılarını yan yana gösteren önizleme/kıyaslama paneli. pptx: 'farklı LLM modellerinin (GPT, Claude, Gemini) çıktılarını yan yana karşılaştıran bir önizleme paneli mevcuttur'. PDF: 'Yan Yana Çoklu Model Çıktı Kıyaslama (Arena)' Var; 'hem kapalı hem açık modelleri kıyaslama'
- Tek tıkla bir promptu farklı modellerde test etme. PDF matris: 'Tek Tıkla Promptu Farklı Modellerde Test Etme' Var
- Test edilmiş, kategorize prompt kütüphanesi ve paylaşımı. pptx Çözüm 3: 'Test edilmiş ve pattern haline getirilmiş profesyonel prompt kütüphanesi'. PDF: 'Kategorize Prompt Paylaşımı & Pazaryeri' Var, 'doğrulanmış promptlar'
- Paylaşılan prompttan Arena'ya bağlanan doğrulama döngüsü. PDF: 'Platformda paylaşılan her prompt veya model, doğrudan Çıktı Karşılaştırma Arenası ile bağlantılıdır'
- Yapılandırılmış Q&A bölümü ve tartışma forumları. PDF: 'YZ Eğitimi & Fine-Tuning Odaklı Yapılandırılmış Q&A' Var, 'Q&A bölümünden topluluk desteği alır'. docx: 'Açık tartışma forumları'
- AI okuryazarlığı için yapılandırılmış öğrenme paketleri. pptx Çözüm 2: 'yeni nesil okuryazarlığı öğreten yapılandırılmış paketler sunuyoruz'; bütçede 'LMS altyapısı'
- GitHub yaklaşımıyla topluluk paylaşımı, PR tabanlı katkı, rozet ve puanlama. pptx: 'GitHub Yaklaşımlı Prompt'larını Paylaşan bir Topluluk Kurma'. docx: 'Pull-Request tabanlı katkı mekanizması, şeffaf rozet ve puanlama sistemleri'
- Tek kullanıcı profili ve portfolyo. PDF: 'tek bir kullanıcı profili ve veri akışında'. docx: 'profil ve portfolyo oluşturma'
- Tarayıcıda kod yazmadan test alanı. docx: 'Canlı Demo Alanı: Kod yazmadan veya kendi bilgisayarına indirmeden tarayıcı üzerinden modelleri ve promptları test edebilme' (model testi kısmı ekosistem kapsamına girer)
- Self-service kayıt ve dokümantasyon. docx: 'Otomatik hesap oluşturma, hazır dokümantasyonlar, hızlı başlangıç rehberleri'

### Ekosistem hedefleri

- Hugging Face benzeri açık kaynak model ve veri seti deposu. docx: 'Modeller, veri setleri ve prompt kütüphanelerine Git tabanlı versiyon kontrolü ile kolay erişim'. PDF: 'Açık Kaynak Model Deposu', 'Açık Kaynak Model & Veri Seti Barındırma' Var
- Freemium GPU/compute kiralama. docx: 'daha yüksek performanslı GPU çalıştırmak veya modelleri daha hızlı eğitmek isteyen kullanıcılar aylık abonelik veya saatlik kullanım ücreti öder'
- Tek tıkla deployment ve Serverless Inference API. docx: 'Sunucu altyapısıyla uğraşmadan tek tıkla modelleri API olarak çalıştırma', 'çağrı/istek başına ücret alınır'
- Enterprise (Private) Hub ve SLA. docx: 'şirket içi izole çalışma alanları', 'Koltuk/kullanıcı başına', '%99,9 çalışma süresi garantili destek'. PDF: 'B2B Kurumsal Kapalı Ekip Alanı (Private Hub)'
- SDK, CLI ve Python kütüphaneleri. docx: 'Açık Platform (Web, SDK, CLI): Python kütüphaneleri, komut satırı araçları ve web arayüzü'
- Üçüncü taraf model ve premium prompt pazaryeri. docx: 'özel optimizasyon yapılmış modellerini veya premium prompt kütüphanelerini satan üçüncü taraf geliştiricilerin gelirinden %15-20'
- AI ajanları için prompt lisanslama, yıllık bakım ve etkileşim verisi lisanslama. pptx Ticari Model 3: 'AI Ajanları İçin Prompt Lisanslama, yıllık bakım hizmetleri ve prompt etkileşim verilerini lisanslamak'
- Fine-tune model paylaşımı ve Arena'da doğrulanması. PDF: 'fine-tune edilmiş modelin gerçek performansını rakip modellerle yan yana görerek doğrular'. docx: 'fine-tune edilmiş modelleri, veri setlerini ... paylaşmak'
- Küresel 'AI Prompt Sözlüğü' vizyonu. pptx: 'tüm dünyadaki AI kullanıcılarının GitHub'ı niteliğinde küresel bir bilgi paylaşım ve optimizasyon merkezi olan AI Prompt Sözlüğü'
- Tanımsız özgün optimizasyon algoritmaları. pptx: 'Sadece depolama değil, teknik optimizasyon sağlayan özgün ve açık kaynak algoritmalarımız'
- Diğer para kazanma kalemleri: sertifikasyon, Arena kredi paketleri, Freemium Pro, B2B lisanslama, reklam. pptx Ticari Model 2; PDF Gelir Modeli
- MLOps platformu ve topluluk/etkinlik ekosistemi. docx: 'Platform & MLOps Geliştirme', 'Veri & Model Havuzu', 'Discord sunucusu, GitHub organizasyonu', 'ortak hackathonlar, veri bilimi yarışmaları'

### Kapsam gerilimleri

- Ana kapsam çatışması: Sunum prompt eğitimi, AI okuryazarlığı, prompt kütüphanesi, Prompt Laboratuvarı ve çoklu LLM kıyaslamasını anlatıyor; İş Modeli Kanvası ise Hugging Face benzeri bir model/veri seti/compute hub tarif ediyor. NotebookLM takip yanıtına göre sunum model/veri seti barındırma, Serverless Inference API, SDK/CLI ve Enterprise Hub'ı hiç anmıyor (GPU yalnızca girişimin maliyet kalemi). docx de prompt eğitimi, AI okuryazarlığı, Prompt Laboratuvarı, Arena, GPT/Claude/Gemini ve Q&A'yı anmıyor. Rakip Analizi ikisini 'Bütünleşik Ekosistem (Model + Prompt + Arena + Q&A)' diye birleştiriyor.
- BMC gelir modeli doğrudan rakibinkine çok benziyor: PDF'te Hugging Face'in geliri 'Pro abonelik, GPU/Compute kiralama, Serverless Inference API ve Enterprise Hub lisansları'; docx'in gelir akışları 'Freemium Compute Kiralama', 'Serverless Inference API', 'Enterprise Hub' ve pazaryeri. PDF ise Prompt Meister için geliri 'Pazaryeri komisyonu (%15- 20), Arena kredi paketleri, Freemium Pro abonelik, B2B lisanslama' olarak veriyor. Bu nedenle sitede Hugging Face'ten farklılaşma vurgusu zayıf kalabilir.
- Üç ayrı gelir modeli var. pptx: öğrenci statüsünde gelir tablosu; eğitim/sertifikasyon, prompt paketleri, community desteği ve reklam; AI ajanları için lisans ve etkileşim verisi lisansı. docx: compute, inference API, Enterprise Hub, pazaryeri. PDF: pazaryeri, Arena kredileri, Freemium Pro, B2B lisans. Fiyatlandırma sayfası için tek bir kaynak yok.
- Hedef kitle çatışması: Sunum genel AI kullanıcılarına ve öğrenenlere sesleniyor ('tüm dünyadaki AI kullanıcıları', 'hazır promptları kopyaladığı mekanik yapı'); docx teknik segmentleri hedefliyor (veri bilimciler, akademik araştırmacılar, kendi modelini barındırmak isteyen şirketler). PDF, Hugging Face'i 'Yeni başlayanlar için yüksek teknik karmaşıklık' ile eleştiriyor; oysa docx kapsamı (Git versiyonlama, PR, SDK/CLI, GPU) en az onun kadar teknik. Bu, 'kullanıcı dostu' arayüz vaadiyle çelişiyor.
- Aşama ile iddialar arasındaki gerilim: Sunum arayüzü şimdiki zamanla anlatıyor ('sahiptir', 'bulunur', 'mevcuttur'), PDF de altı yetkinliğin hepsine 'Var' diyor. Buna karşılık 6.000$ talebi ('LMS altyapısı', 'API kullanım kredileri', 'marka tescil işlemleri'), 'Öğrenci statüsünde bir gelir tablosu' ve 'Yeni marka bilinirliği' zayıf yönü erken aşamayı gösteriyor; kapaktaki 'Şu an neredeyiz?' sorusunun metinde karşılığı yok. Sitede planlanan özellikler canlıymış gibi sunulmamalı.
- Yerel ile küresel arasındaki gerilim: PDF 'Türkçe/yerel ve küresel öğrenme topluluğu' diyor; sunum 'projeyi yerel bir araç olmaktan çıkarıp', 'ölçeklenebilirliğin ancak global kullanıcı kitlesiyle mümkün olması', 'Global dijital reklamlar' diyor. Tüm belgeler Türkçe ve belgelerde site dili için açık bir karar yok (karar CLAUDE.md'de: arayüz Türkçe, i18n baştan kurulur).
- Gizlilik ile verinin gelire dönüştürülmesi: docx, Enterprise Private Hub için 'Veri gizliliği ve veri güvenliği standartlarına uygun' diyor; sunum ise gelir olarak 'prompt etkileşim verilerini lisanslamak' istiyor. Bireysel kullanıcı verisi, KVKK/GDPR ya da açık rıza hakkında hiçbir ifade yok.
- Açık/topluluk modeli ile ücretli içerik: 'GitHub yaklaşımlı', 'Açık Kaynak' ve 'Pull-Request tabanlı katkı' ile 'premium prompt kütüphaneleri', 'prompt paketleri' ve 'Prompt Lisanslama' yan yana duruyor. Ücretsiz sınır da farklı tanımlı: docx 'Platform kullanımı ve CPU tabanlı testler ücretsizdir' diyor; PDF 'Arena kredi paketleri' öneriyor ve 'çoklu API kıyaslamalarında başlangıç maliyet yönetimi'ni zayıf yön sayıyor. LLM API maliyetini uzun vadede kimin karşılayacağı belirsiz (sunumdaki 2.500 $ kalemi API kredilerini, GPU destekli sunucuyu ve veritabanı yönetimini birlikte kapsıyor).
- 'Model agnostik' iddiası ile model seçimi: Sunum yalnızca 'GPT, Claude, Gemini'yi sayıyor; PDF ise 'hem kapalı hem açık modelleri kıyaslama' diyor.
- Adlandırma tutarsız: 'önizleme paneli' / 'Çıktı Kıyaslama Arenası' / 'Çıktı Karşılaştırma Arenası' / 'Arena'; 'Prompt Laboratuvarı' (pptx) / 'Canlı Demo Alanı' (docx); 'Q&A' / 'Açık tartışma forumları'; 'AI Prompt Sözlüğü' / 'AI Sözlüğü'; 'community' ile 'topluluk' karışık kullanılıyor. Site için tek bir terim sözlüğü gerekiyor.

### Siteye dair bulunan ipuçları

- Arama odaklı, kullanıcı dostu arayüz (pptx: 'kullanıcı dostu ve arama odaklı bir ara yüze sahiptir').
- Ana ekran: topluluk odaklı kategoriler, popüler prompt şemaları ve Prompt Laboratuvarı (pptx).
- GPT, Claude ve Gemini çıktılarını yan yana gösteren önizleme/kıyaslama paneli ve tek tıkla çoklu model testi; açık modeller de kıyaslanabilmeli (pptx; PDF matris ve güçlü yönler).
- Test edilmiş, pattern hâline getirilmiş, kategorize prompt kütüphanesi; paylaşılan her prompt Arena'ya bağlı olmalı (pptx Çözüm 3; PDF).
- Yapılandırılmış Q&A ve açık tartışma forumları; kullanıcı takıldığı noktada Q&A bölümünden topluluk desteği alır (PDF; docx). Belgelerde otomatik bir yönlendirme tarif edilmiyor.
- Kullanıcı profili ve portfolyo, şeffaf rozet ve puanlama, Pull-Request tabanlı katkı (PDF: 'tek bir kullanıcı profili'; docx).
- Kod yazmadan ve bir şey indirmeden tarayıcıda test (docx 'Canlı Demo Alanı').
- Self-service: otomatik hesap oluşturma, hazır dokümantasyon, hızlı başlangıç rehberleri (docx).
- Öğrenme bölümü: yapılandırılmış paketler, öğretim tasarımı disiplini, LMS altyapısı; ileride eğitim paketleri (pptx Çözüm 2, Performans ve İstekler slaytları). Sertifikasyon yalnızca İş Modeli slaytındaki Ticari Model 2'de geçiyor; CLAUDE.md'ye göre ekosistem vizyonundadır ve sitede istenmeden anılmaz.
- Kanallar ve bağlantılar: web arayüzü (SDK/CLI ekosistem vizyonundadır, sitede istenmeden anılmaz), Discord, GitHub organizasyonu, X/LinkedIn, blog yazıları; hackathon ve etkinlik duyuruları (docx Kanallar).
- Fiyatlandırma ipuçları: docx 'Platform kullanımı ve CPU tabanlı testler ücretsizdir'; PDF 'Freemium Pro abonelik', 'Arena kredi paketleri'; pptx 'reklam gelirleri' (olası reklam alanı). Kesin fiyat yok.
- Kurumsal bölüm (ekosistem vizyonu; CLAUDE.md'ye göre istenmeden geliştirilmez ve sitede istenmeden anılmaz): Enterprise Private Hub, 'Veri gizliliği ve veri güvenliği standartlarına uygun', özel hesap yöneticisi, '%99,9 çalışma süresi garantili destek' (docx).
- Mesaj ve sloganlar: 'KONUŞMAYI ÖĞRENİN, ÖĞRENDİKLERİNİZİ PAYLAŞIN'; 'Yapay Zekanın Yeni Alfabesi: sadece sormayın, istediğiniz sonucu alın ve paylaşın'; 'Yeni Alfabe, Yeni Atılım'; değer sütunları 'Sürdürülebilir AI Okuryazarlığı / Hız ve Maliyet Tasarrufu / Model Agnostik Standardizasyon' (pptx).
- Ölçülecek hedefler: 'İlk 12 ay içinde 5000+ aktif kullanıcı ve %80 oranında ilk denemede doğru çıktı başarı oranı' (pptx). Bunlar hedef; sitede kanıtlanmış sonuç gibi sunulmamalı.
- İletişim: 'admin@prompt-meister.com' (pptx); alan adı prompt-meister.com gibi görünüyor.
- Dil: kaynaklar Türkçe; PDF 'Türkçe/yerel ve küresel öğrenme topluluğu' diyor, pptx küresel hedef koyuyor. Belgelerde sitenin dili için açık bir kural yok; dil kuralları CLAUDE.md'de (arayüz Türkçe, URL'de /tr/ ön eki).
- Üç belgede olmayanlar (logo ve renkler için `brand.md`): renk paleti, tipografi, logo kullanım kuralı, marka tonu rehberi, erişilebilirlik, teknoloji yığını, Prompt Meister için bir SEO planı (SEO yalnızca rakip analizinde Stack Overflow/Reddit'in güçlü yönü olarak geçiyor), KVKK/gizlilik ve çerez politikası. docx'teki 'Times New Roman' tekrarları biçim artığı, marka fontu değil; pptx görselleri okunamadı.

## Belirsiz kalanlar

- Sunumdaki görseller (olası arayüz ekranları, TAM/SAM/SOM ve konumlandırma grafikleri, gelir-gider görseli) metin olarak okunamadı.
- Kapaktaki "Şu an neredeyiz?" sorusunun metinde cevabı yok; ürünün aşaması (fikir, prototip, MVP) belirsiz.
- Ticari Model 1 ("Öğrenci statüsünde bir gelir tablosu") ve "community desteği" gelir kaleminin anlamı belirsiz.
- Problem başlıklarının numaraları ve Ticari Model metinlerinin hangi numaraya ait olduğu metin sırasından çıkarıldı (çözümler kaynakta açıkça "Çözüm 1/2/3" diye etiketli); slayt düzeni görülemedi.
- Site dili, marka tonu, kişisel veri / KVKK politikası ve teknoloji yığını belgelerde geçmiyor.
- Sunumdaki SOM hesabı kendi içinde tutarsız: 505 milyon $ TAM'ın %0,5'i yaklaşık 2,5 milyon $ eder. 750.000 $ - 1 milyon $ aralığı ancak üst ucunda SAM'ın %0,5'ine (1,0-1,1 milyon $) yaklaşıyor.
