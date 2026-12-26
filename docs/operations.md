# Derleme ve hizmet kontrolleri

17 Aralık 2026 tarihinde kontrol edilen yapı. Yerel değişiklikler GitHub'a gönderilmeden canlı davranış değişmez.

## Derleme akışı

- Node 24 ile temiz kurulum için `npm ci`, ardından `npm run build` çalıştırın. Komut Vitest, Astro tip kontrolü, statik derleme ve çıktı doğrulamasını sırayla çalıştırır. Başarısız adım sonraki adımları durdurur. Ücretli model çağrısı veya üretime SQL yazımı yoktur.
- GitHub Actions, ana dala gönderimde, çekme isteğinde ve elle başlatıldığında aynı komutu çalıştırır. İş akışı dağıtım yapmaz. GitHub'da zorunlu birleştirme kontrolü ayarlanmadı.
- Cloudflare Workers Builds üzerinde gözlenen tek tetikleyici `main` dalında `npm run build`, ardından `npx wrangler deploy` çalıştırıyor. Wrangler yapılandırmasındaki previews alanı tek başına yeni dal tetikleyicisi oluşturmaz. Yerelde `npm run preview` son derlemeyi sunar.
- Workers Builds tarafından sağlanan [ortam değişkenleri](https://developers.cloudflare.com/workers/ci-cd/builds/configuration/) ile dal ve commit seçilir. Yerel ortamda WORKERS_CI değişkenlerini tanımlamayın. Kaynak sürümü derleyiciye iletildiyse dağıtım sonrasında /build.json içindeki commit değerini GitHub ile karşılaştırın. Derlemeden sonra iki dilin ana sayfasını, Laboratuvar'ı, kayıt sayfasını ve 404 yanıtını kontrol edin.
- Bir sürüm sorun çıkarırsa Cloudflare'de son doğrulanmış sürüme dönün. GitHub'da sorunlu değişiklikleri geri alan bir düzeltme hazırlayıp test edin. Web sürümünü geri almak veritabanını değiştirmez.

| Ortam | Hesap ve kayıt bağlantısı |
|---|---|
| Cloudflare main | Build variables altında PUBLIC_SUPABASE_URL ve PUBLIC_SUPABASE_ANON_KEY gereklidir. Eksik ikili derlemeyi durdurur. |
| GitHub CI ve main dışı Workers dalları | Supabase bağlantısı kapalı. Statik kartlar ve yerel Laboratuvar kullanılabilir. |
| Yerel | Varsayılan olarak bağlantısız. İsteğe bağlı PM_DEV_SUPABASE_URL ve PM_DEV_SUPABASE_ANON_KEY yalnızca localhost veya 127.0.0.1 üzerindeki yerel bir Supabase için kullanılır. |

## Tarayıcı ve arama motoru kontrolleri

Derleme tüm dizine açık sayfaların kanonik adreslerini, açıklamalarını, tek ana başlığını, JSON-LD verisini, iki yönlü dil bağlantılarını ve site haritasını doğrular. Özel hesap sayfaları site haritasında yer almamalıdır.

GitHub üzerinde derlemeden sonra `npm run test:browser` çalışır. Yerelde Google Chrome yüklü olmalıdır. Playwright Core yerel derlemeyi ağ erişimi olmadan açar. Türkçe açık tema ve İngilizce koyu temada 320 piksel genişlikte Laboratuvar ve Topluluk sayfalarını denetler. Token paketi yalnızca maliyet bölümünde istenmeli, Topluluk derleyiciyi indirmemelidir. Klavye odağı, Escape ve axe-core kontrolleri manuel erişilebilirlik testlerinin bir bölümünü kapsar. Cloudflare derlemesi Chrome gerektirmez.

## Veritabanı geçmişi

15 Aralık 2026'da canlı geçmişte bulunan 10 kaydın sürüm numaraları ve SQL metinleri yerel dizine alındı. Mevcut iki özelliğin eksik geçmiş satırları, lab_prompts (20261207150000) ve community_sharing (20261207160000), tek işlemde eklendi. Bunlar yerel sürüm kimlikleridir. İlk uygulama saatleri bilinmiyor. Uygulama SQL'i üretimde tekrar çalıştırılmadı. Önceki 10 satır korundu.

İlk 12 sürüm uzlaştırıldı. 17 Aralık 2026 tarihli restrict_prompt_rpc_access ile geçmiş 13 sürüme ulaştı. `supabase/checks/history.json` dosyası sürüm, ad ve SQL karşılaştırma özetini içerir. Satır sonları LF olarak normalleştirilir ve sondaki satır sonları hesaba katılmaz. Yeni geçişler son sürümün arkasına eklenir. Eski dosyalar değiştirilmez.

`npm test` bu geçmişi denetler ve tüm geçişleri bellekteki PGlite üzerinde çalıştırır. Test için asgari Auth, Storage ve diğer uygulamaya ait user_schedules tablosu temsili olarak oluşturulur. Bağımsız bir Supabase kurulumu için diğer uygulamanın ön koşulları ayrıca ele alınmalıdır. Canlı veritabanı bu testlere bağlanmaz. Beş tablonun sütunları ve 11 fonksiyonun normalleştirilmiş gövdesi baseline.sql ile karşılaştırılır. Uzlaştırma sırasında üç tablo için ayrıca 48 katalog kaydı karşılaştırıldı. Bu bir tam veritabanı yedeği değildir.

### Bekleyen geçiş: topluluk kayıt defteri

`20261226090000_community_registry.sql` canlı veritabanına henüz uygulanmadı. Önce geçişi uygulayın, sonra siteyi yayımlayın: yeni Topluluk sayfası `registry_search` olmadan çalışmaz. Eski site geçişten sonra da çalışır. Uygulandıktan sonra dosya adını canlı geçmişteki sürüm numarasıyla eşleştirin ve `supabase/checks/history.json` dosyasına ekleyin.

## Güvenlik kontrolleri

13. geçiş, altı ayrıcalıklı fonksiyonu pm_internal şemasına taşır. Bu şema Data API listesine eklenmemelidir. Dışarıdaki fonksiyonlar çağıranın yetkilerini kullanır. Ziyaretçi yalnızca kullanıcı adının uygunluğunu sorabilir. Yönetici tablosu doğrudan istemci erişimine kapalıdır. Topluluk okuma kuralları ziyaretçi ve üye için ayrılmıştır. Testlerde yazar, başka üye, yönetici ve ziyaretçi verileri yerel olarak üretilir.

Derleme sunucu anahtarlarını reddeder. Yeni parola formları en az 12 karakter ister. Bu uygulama kuralı mevcut parolalarla girişi değiştirmez. Sızdırılan parolaları denetleyen Supabase özelliği ücretli plan gerektirir. Ortak Auth sunucusundaki parola politikası diğer uygulamaları etkilediğinden değiştirilmedi.

css-what sürümü npm audit bulgusu nedeniyle 8.1.0 olarak sabitlendi. Üst paketler bu sürümü desteklediğinde geçici sabitlemeyi kaldırıp paket denetimini ve derlemeyi tekrarlayın.

## E-posta akışı

- Supabase kayıt ekranı altı haneli kod bekliyor. Yerel şablon `supabase/templates/confirm-signup.html`. Test iki dildeki kod uzunluğunu ve Token alanını denetler. 17 Aralık 2026 tarihinde Supabase panelinde iki dil, konu ve gövde kontrol edildi. Doğrulama kodu konu satırından ve önizleme metninden kaldırıldı.
- Kayıt ve yeniden gönderim dönüşleri /tr/giris/ ve /en/login/ yollarına, parola sıfırlama /tr/sifre-yenile/ ve /en/reset-password/ yollarına gitmeli. Yerel testte yalnızca yerel posta kutusu kullanın. Her dilde kodu doğrulayın, yeniden gönderim ve parola sıfırlamayı ayrı ayrı deneyin.
- Resend alanı doğrulanmış ve gönderim açık. 6–15 Aralık sorgusunda 1 gönderim, 1 teslim, 0 hata ve 0 geri dönme görüldü. Bu sayılar belirli bir Auth akışının teslimini kanıtlamaz.
- Cloudflare Email Routing 15 Aralık 2026'da Google ve Cloudflare göndericileri tek SPF kaydında birleştirildikten sonra ready durumuna geçti. Admin ve destek yönlendirmeleri etkin. MX kayıtları değişmedi. [Alan adı yapılandırması](https://developers.cloudflare.com/email-service/configuration/domains/). Gerçek ileti gönderilmedi.
