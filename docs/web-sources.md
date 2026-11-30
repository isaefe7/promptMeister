# Web ve video kaynakları

> Defterdeki 4 web sayfası ve 3 YouTube videosunun incelemesi (30.11.2026). Video ayrıntılarının bir kısmı NotebookLM özetlerinden ve otomatik transkriptlerden geliyor. "Neden defterde" alanları kaynağın değil incelemenin yorumudur. Bu notlar ham inceleme çıktısıdır; CLAUDE.md ile çelişirse CLAUDE.md geçerlidir.

## Kaynaklar

### Proje sahibinin GitHub profil README'si

- **Tür:** web / GitHub profil deposu
- **Özet:** Proje sahibinin profil deposu. README'de 'global bir Prompt Hub platformu kurma ve üretken YZ prompting üzerine kitap yazma' vizyonu, teknoloji odakları ve öne çıkan projeler yer alıyor. Depoda ayrıca index.html, iki dilli (EN/TR) portfolio/, projects/ ve .github/workflows klasörleri var; commit'lerde Claude ortak katkıcı olarak görünüyor.
- **Neden defterde:** Ekip yetkinliğini ve ürün vizyonunun kökenini belgeliyor. 'prompt-hub' projesi (öğretmenler ve öğretim tasarımcıları için test edilmiş prompt şablon kütüphanesi) Prompt Meister kütüphanesinin prototipi niteliğinde. Ayrıca site teknoloji yığını için yetkinlik sinyali veriyor.
- **Öne çıkanlar:**
  - Vizyon cümlesi ('global Prompt Hub platformu') Prompt Meister misyonuyla birebir örtüşüyor; Hakkımızda sayfası ve pitch için kullanılabilir.
  - prompt-hub (Markdown, Python): öğretmen ve öğretim tasarımcısı odaklı test edilmiş şablonlar. Son commit 22 şablon ekliyor; görünen kategoriler: assessment, differentiation, content, 'd…' (gerisi kesik).
  - lesson-plan-assistant (Python, LLM API, pytest): Claude'dan ders planı isteyip çıktıyı kodla doğrulayan, onarım döngülü, 31 çevrimdışı testli CLI. 'Test edilmiş prompt' yaklaşımı için teknik bir örnek.
  - ders-saati (Flutter, Dart, Supabase): XLS/CSV/JSON/XML içe aktaran ders programı uygulaması; Supabase ve veri içe aktarma deneyimi.
  - Diğer projeler: election-database (SQL Server, T-SQL; Chen diyagramından şemaya), web-development-coursework (HTML, CSS, JavaScript), arduino-distance-meter (Arduino, C++, IoT).
  - Portfolyo GitHub Pages'te, dil yolu ön ekiyle iki dilli yayında (/portfolio/ ve /portfolio/tr/).
  - Depo dil dağılımı: Dart %28,1, HTML %25,8, CSS %13, Python %9,5, C++ %8,9, CMake %6,5.
  - 'Tech Stack & Skills' rozetleri görsel olduğu için metinde okunamadı.

### NVIDIA RAG Blueprint fork'u (proje sahibinin GitHub hesabında)

- **Tür:** web / GitHub deposu (fork)
- **Özet:** NVIDIA-AI-Blueprints/rag deposunun proje sahibinin hesabındaki fork'u: NVIDIA NIM mikroservisleriyle kurumsal Retrieval-Augmented Generation (RAG) hattı için referans çözüm. Çok modlu doküman alımı, hibrit arama, reranking, LangGraph tabanlı Agentic RAG, guardrail'ler, RAGAS değerlendirmesi, kaynak atıflı yanıtlar ve örnek arayüz içeriyor. README'de Ekim 2026 tarihli kullanımdan kaldırma notu var: aktif bakım yok, yeni üretim kullanımı önerilmiyor.
- **Neden defterde:** Sitenin anlamsal arama, Soru-Cevap ve öğrenme asistanı gibi 'kaynağa dayalı yanıt' özellikleri için teknik yapı taşı ve referans mimari. Fork'ta sahibine ait commit görünmüyor (upstream'den 1 commit geride), yani öğrenme ve referans amacıyla tutuluyor.
- **Öne çıkanlar:**
  - Kullanımdan kaldırma notu (Ekim 2026): yalnızca referans olarak kullanılmalı, üretimde temel alınmamalı.
  - Akış: alım/çıkarım, (opsiyonel guardrail), sorgu işleme ve yeniden yazma (reflection), embedding ile vektör DB araması, reranking, LLM yanıtı (opsiyonel doğrulama), atıflı yanıt.
  - Arama özellikleri: çoklu koleksiyon, hibrit (dense + sparse) arama, reranking, query decomposition, dinamik filtre, özel metadata.
  - Orkestrasyon LangChain ile yapılıyor; vektör DB varsayılan olarak Elasticsearch, alternatifi Milvus. OpenAI uyumlu API, çok turlu ve çok oturumlu sohbet destekleniyor.
  - Güvenlik: opsiyonel NemoGuard içerik güvenliği ve konu kontrolü (topic control) modelleri.
  - Kalite ölçümü: RAGAS değerlendirme betikleri ve 'reranker açık/kapalı' gibi A/B karşılaştırmaları.
  - Altyapı ağır: GPU, NIM mikroservisleri, Docker Compose/Kubernetes/Helm/OpenShift. Erken aşamadaki bir site için fazla.
  - Depoda CLAUDE.md, AGENTS.md ve skills/ (agentskills.io spesifikasyonu) var; kodlama asistanlarına uygun depo düzenine örnek (dosya içerikleri kaynakta yok).
  - Diller: Python %73, TypeScript %15,4, Jupyter %10,3. Lisans Apache 2.0; modeller ayrıca NVIDIA ve Llama lisanslarına tabi.

### Hugging Face – The AI community building the future (ana sayfa)

- **Tür:** web / rakip ana sayfası
- **Özet:** ML topluluğunun model, veri seti ve uygulama (Spaces) paylaştığı platformun ana sayfası. Sayfa Ctrl+K kısayollu global arama, 'Bu hafta trend' model/Spaces/veri seti listeleri, kısa değer önerisi kartları, Team & Enterprise ve işlem gücü fiyatlandırması, '400.000+ kurum' sosyal kanıtı ve açık kaynak kütüphane vitrininden oluşuyor.
- **Neden defterde:** Rakip analizinde doğrudan rakip olarak geçiyor. Topluluk odaklı hub bilgi mimarisi, keşif ve trend mekanikleri, profil-portfolyo kurgusu ve freemium gelir modeli için kıyas kaynağı.
- **Öne çıkanlar:**
  - Üst menü: Models, Datasets, Spaces, Docs, Enterprise, Pricing. 'More' altında Tasks, HuggingChat, Collections, Languages, Organizations; Community altında Blog, Posts, Daily Papers, Learn, Discord, Forum.
  - Hero: tek cümlelik slogan, açıklama ve iki CTA ('Explore AI Apps' / 'Browse 2M+ models'). Her içerik türü için sayaçlı 'Browse' bağlantıları var (2M+ model, 1M+ uygulama, 500k+ veri seti).
  - 'Trending this week': her türden 5 öğe; kartlarda son güncelleme, indirme ve beğeni sayısı gösteriliyor.
  - Değer önerileri: iş birliği platformu, açık kaynak yığınla hız, tüm modaliteler, 'Build your portfolio' (profilini paylaş).
  - Gelir modeli: ücretsiz topluluk katmanı, PRO, Team & Enterprise (kullanıcı başı aylık 20$'dan başlıyor; SSO, denetim kayıtları, öncelikli destek) ve kullandıkça ödenen GPU (saatlik 0,60$'dan başlıyor).
  - Inference Providers: 45.000+ modele tek bir birleşik API ile, hizmet ücreti olmadan erişim. Çoklu model karşılaştırma altyapısı için emsal.
  - Güven öğeleri: model ve takipçi sayılı kurum kartları, popülerlik sayılarıyla açık kaynak kütüphaneler; footer'da Changelog, Service Status ve Brand assets.
  - Tema seçici (System theme) var.
  - Arayüz İngilizce ve ML mühendislerine yönelik; ana sayfada prompt'lar ayrı ve öne çıkan bir içerik türü olarak yer almıyor. Prompt Meister için Türkçe, teknik olmayan kullanıcıya uygun ve prompt merkezli bir konumlanma boşluğu var.

### İstem Mühendisliği Kılavuzu | Prompt Engineering Guide (promptingguide.ai/tr)

- **Tür:** web / açık kaynak rehber-dokümantasyon (Türkçe sürüm)
- **Özet:** DAIR.AI'nin açık kaynak Prompt Engineering Guide'ının Türkçe sürümü. Giriş kavramlarından tekniklere, uygulamalara, 'Prompt Hub' örnek prompt kataloğuna, model sayfalarına, risklere, araştırma bulgularına, ajanlara ve rehberlere uzanan hiyerarşik bir doküman sitesi. İstem mühendisliğini LLM'lerin yetenek ve sınırlarını anlamayı sağlayan bir disiplin olarak tanımlıyor; son güncelleme 1 Şubat 2026.
- **Neden defterde:** Öğrenme paketleri için müfredat ve teknik taksonomisi referansı; Türkçe yerelleştirme ve terminoloji kıyası. Kendi 'Prompt Hub' bölümü olduğu için aynı zamanda içerik rakibi ve kıyas noktası.
- **Öne çıkanlar:**
  - Bilgi mimarisi sırası: Giriş (LLM Ayarları, Temeller, Bir İstemin Unsurları, Genel İpuçları, Örnek İstemler), Teknikler, Uygulamalar, Prompt Hub, Modeller, Riskler ve Kötüye Kullanımlar, Araştırma, Makaleler/Araçlar/Notlar/Veri Kümeleri, Agents, Guides.
  - Teknikler basitten karmaşığa sıralı: Sıfır-Örnekli, Az-Örnekli, Düşünce Zinciri (CoT), Öz-Tutarlılık, Üretilmiş Bilgi, Prompt Chaining, Düşünce Ağacı (ToT), RAG, ART, APE, Aktif-İstem, DSP, PAL, ReAct, Reflexion, Çok Modlu CoT, Grafik İstemi, meta-prompting.
  - Prompt Hub görev kategorileri: Classification, Coding, Creativity, Evaluation, Information Extraction, Image Generation, Mathematics, Question Answering, Reasoning, Text Summarization, Truthfulness, Adversarial Prompting (prompt injection, prompt leaking, jailbreaking).
  - Terminoloji: prompt için 'istem', zero-shot için 'Sıfır-Örnekli', few-shot için 'Az-Örnekli', RAG için 'Veri Alımı Artırılmış Üretim' kullanılıyor.
  - Yerelleştirme tutarsız: birçok menü öğesi İngilizce ya da ham slug olarak kalmış (Prompt Chaining, meta-prompting, context-caching, finetuning-gpt4o, synthetic_rag, agents, courses, guides ve Prompt Hub kategorilerinin tamamı).
  - Dokümantasyon kalıpları: sol kenar çubuğu, CTRL K arama, dil ve tema (System) seçici, 'Edit this page' (GitHub'daki MDX kaynağı, ör. pages/index.tr.mdx), 'Give us feedback' (GitHub issue), 'Last updated on' tarihi, URL'de dil ön eki (/tr/).
  - Riskler bölümü (Düşmanca İstemler, Gerçeklik, Önyargılar) YZ okuryazarlığı ve güvenli kullanım modülleri için hazır başlıklar sunuyor.
  - Gelir modeli: DAIR.AI Academy kurs banner'ı ve indirim kodu, Services ve sponsorluk. Bu, ücretli eğitim paketi modeline bir emsal. Telif DAIR.AI'ye ait, içerik birebir kopyalanmamalı.

### Prompt Engineering Full Course

- **Tür:** youtube / pratik video kurs (güncel)
- **Özet:** Tim adlı geliştirici-eğitmenin ChatGPT ve Cursor üzerinde canlı örneklerle anlattığı pratik kurs; GPT-5.2'ye ve 'ajan çağı'na değindiği için güncel. Tezi şu: aynı model, talimatın netliğine, bağlamına ve yapısına göre parlak ya da işe yaramaz görünebilir; modele komut vermek yerine rol, hedef kitle, ton, format ve kısıtlarla yön vermek gerekir. Temel ve ileri teknikler, sık yapılan hatalar ve sesli dikteyle hızlı prompt yazımı işleniyor.
- **Neden defterde:** Başlangıç ve orta seviye öğrenme paketleri ile Laboratuvar egzersizleri için içerik kaynağı. 'Kötü prompt / iyi prompt' karşılaştırması ve röportaj tarzı prompting gibi ürün özelliğine dönüşebilecek kalıplar sunuyor.
- **Öne çıkanlar:**
  - Kurs 'kötü prompt / iyi prompt' çiftleriyle açılıyor (ör. B2B LinkedIn reklamı) ve farkı modelin değil talimatın yarattığını vurguluyor.
  - Temel bileşenler: rol, hedef kitle, ton, format/çıktı ve uzunluk. Prompt ayraçlar (---) ve madde işaretleriyle yapılandırılıyor; bağlam karışmasın diye yeni sohbet açılıyor.
  - Temel teknikler: few-shot (biçim ve sınıflandırma için 1-3 örnek), Chain-of-Thought (akıl yürütme modellerinde artık çoğunlukla varsayılan), JSON şemasıyla yapılandırılmış çıktı, kısıtlar ve negatif talimatlar, yinelemeli iyileştirme, röportaj tarzı prompting.
  - İleri stratejiler: system ve user prompt ayrımı (ChatGPT custom instructions), prompt chaining, yeni oturumda öz-değerlendirme ('bunu ben yazdım' çerçevesiyle), temperature (düşük değer tutarlı ve biçimli, yüksek değer yaratıcı çıktı verir).
  - Sık hatalar: belirsizlik, tek prompt'ta çok görev, yetersiz bağlam veya örnek, formatın uygulanmaması, modelin hafızası olduğunu varsaymak.
  - LLM'ler sonraki token'ı tahmin eder ve varsayılan olarak hafızaları yoktur; arayüzler arka planda bağlam ekler.
  - Sesli dikte aracı (transkriptte 'Whisper Flow') öneriliyor; sunucu bu firmayla uzun vadeli ortaklığını açıkça belirtiyor, yani sponsorlu bir tavsiye.
  - Örneklerin bulunduğu dosya bülten aboneliği karşılığında ücretsiz veriliyor (lead magnet kalıbı).

### Prompt Engineering Tutorial - Master ChatGPT and LLM Responses

- **Tür:** youtube / temel seviye video kurs
- **Özet:** freeCodeCamp.org kanalında, transkriptte 'Anu Kubo' diye geçen eğitmenin (büyük olasılıkla Ania Kubów; kaynakta doğrulanmadı) verdiği, kodlama gerektirmeyen bir giriş kursu. YZ ve dilbilime giriş, ELIZA'dan GPT-4'e dil modelleri tarihi, prompt mühendisliği zihniyeti, token maliyeti, altı en iyi uygulama, zero/few-shot, halüsinasyonlar ve metin gömmeleri (embeddings) işleniyor. GPT-4 dönemine ait olduğu için model adları ve API örnekleri eskimiş.
- **Neden defterde:** YZ okuryazarlığı paketinin temel modülleri (LLM nedir, token, halüsinasyon, embedding) için içerik kaynağı. Güncel bir prompt kütüphanesi tutmayı mesleğin görevlerinden biri olarak andığı için ürün tezini de destekliyor.
- **Öne çıkanlar:**
  - Altı en iyi uygulama: ayrıntılı ve net talimat, persona, format belirtme, yinelemeli prompting, cevabı yönlendirmekten kaçınma, geniş konularda kapsamı daraltma.
  - Persona ile etkileşimli İngilizce öğretmeni örneği: tek bir prompt'la düz düzeltmeden etkileşimli öğrenmeye geçiliyor. Eğitim senaryosu için güçlü bir vitrin örneği.
  - Token: İngilizcede yaklaşık 4 karakter ya da 0,75 kelime; ücretlendirme token başına; tokenizer aracı gösteriliyor.
  - Halüsinasyon: modelin veriyi yanlış yorumlayıp 'yaratıcı' bağlantılar kurması (Deep Dream ve uydurulan tarihî figür yanıtı örnekleri).
  - Embeddings: metnin anlamsal vektöre dönüştürülmesi ('food' için 'foot' değil 'burger' döner). OpenAI Create Embedding API ve Node.js örneği var; anlamsal arama için kavramsal temel.
  - Tarihçe: ELIZA (1964-66, MIT, Weizenbaum), SHRDLU (1970'ler), GPT-1/2/3 (2018-2020; GPT-3 175 milyar+ parametre), GPT-4, BERT.
  - Meslek iddiaları: Bloomberg'e göre yıllık 335.000$'a varan maaş ve kodlama şartı olmaması; görevler arasında güncel prompt kütüphanesi tutmak da sayılıyor.
  - Eskimiş öğeler: GPT-4 'en yeni model' olarak anılıyor ve eski OpenAI SDK sözdizimi kullanılıyor; içerik kullanılırsa güncellenmeli.

### Prompting 101 | Code w/ Claude

- **Tür:** youtube / konferans oturumu (Anthropic)
- **Özet:** Anthropic Applied AI ekibinden Hannah ve Christian'ın 'Code w/ Claude' etkinliğinde, Anthropic Console'da bir prompt'u canlı ve adım adım geliştirdiği oturum. Amaç, İsveççe bir araç kaza tutanağından ve el çizimi krokiden kusur tespiti yapmak. İlk sürüm olayı kayak kazası sanıyor; bağlam, sabit arka plan bilgisi, sıralı talimatlar, XML yapısı ve çıktı formatı eklendikçe güvenilir ve ayrıştırılabilir bir karara ulaşılıyor.
- **Neden defterde:** Model sağlayıcısından birinci elden en iyi uygulamalar. 'Test edilmiş prompt' metodolojisi (deneysel, yinelemeli, test vakalarına dayalı) ve sitedeki prompt şablonu/kartı yapısı için doğrudan referans.
- **Öne çıkanlar:**
  - 10 maddelik bir çerçeve üzerinden anlatılan yapı: görev bağlamı ve rol, ton bağlamı, arka plan verisi-doküman-görsel, örnekler (few-shot), konuşma geçmişi, ayrıntılı adım adım talimat ve anlık görev hatırlatması, önemli kurallar, çıktı formatı, prefill.
  - Sürüm evrimi: v1 minimal (kayak kazası sanıyor); v2 görev ve ton bağlamı ekliyor (araç kazası olduğunu anlıyor ama emin değil); v3 sabit form bilgisini system prompt'a koyuyor (Araç B kusurlu); v4 sıralı talimat (önce form, sonra kroki) ve XML bölümleri ekliyor; son sürüm kurallar ve final verdict etiketiyle bitiyor.
  - Sabit bağlam system prompt'a konuyor (prompt caching ile uyumlu), değişken girdiler user prompt'ta kalıyor.
  - XML etiketleri ayraç olarak kullanılıyor; Claude'un XML yapısıyla ince ayarlandığı belirtiliyor. Son kararı bir etiketle sarmak uygulamada ayrıştırmayı kolaylaştırıyor.
  - Halüsinasyonu önlemek için: yalnızca emin olunca karar vermek, her olgusal iddia için kanıt göstermek, belirsizlik varsa bunu söylemek.
  - Prefill: yanıtı '{', '[' ya da bir XML etiketiyle başlatarak giriş metnini atlatmak ve formatı zorlamak.
  - Extended thinking (Claude 3.7/4), modelin akıl yürütmesini inceleyip system prompt'u iyileştirmek için kullanılabiliyor.
  - Demoda Claude Sonnet 4 ve temperature 0 kullanılıyor. Prompt mühendisliği 'deneysel bir bilim' olarak tanımlanıyor; hatalı vakalar test setine eklenmeli.

## Proje sahibinin ilgili deneyimi

GitHub profiline göre, yalnızca siteyi kurmakla ilgili mesleki bilgiler:
- Odak: üretken YZ ve LLM'ler, prompt mühendisliği, öğretim tasarımı. Profilde hedef olarak küresel bir Prompt Hub platformu kurmak ve prompting üzerine kitap yazmak geçiyor.
- Diller ve çatılar: Python (LLM API entegrasyonu, pytest), Dart/Flutter, HTML/CSS/JavaScript, SQL (SQL Server/T-SQL, şema tasarımı), C++ (Arduino/IoT).
- Araçlar: Supabase, GitHub Pages, GitHub Actions (Actions yalnızca .github/workflows klasörünün varlığından çıkarım); Claude ile YZ destekli geliştirme.
- Siteyle doğrudan ilgili projeler: prompt-hub (öğretmenler ve öğretim tasarımcıları için test edilmiş prompt şablonları), lesson-plan-assistant (Claude çıktısını kodla doğrulayan, onarım döngülü ve testli CLI), ders-saati (Flutter ve Supabase ile ders programı uygulaması).

## Teknik ipuçları

- Arama ve Soru-Cevap için RAG kalıbı: embedding ile vektör arama, hibrit (anahtar kelime + anlamsal) arama, reranking ve yanıtlarda kütüphane ya da ders içeriğine atıf (NVIDIA RAG Blueprint akışı). Blueprint Ekim 2026'da kullanımdan kaldırıldı ve GPU, NIM ve Kubernetes gerektiriyor; yalnızca mimari referans olarak kullanılmalı.
- Hafif uygulama önerisi (kaynakta yok, çıkarım): sahibinin Supabase deneyimi göz önüne alınarak Postgres tam metin araması ve pgvector ile hibrit prompt araması ve atıflı Soru-Cevap kurulabilir. Embedding'ler benzer prompt önerisi ve kopya tespiti için de kullanılabilir (freeCodeCamp'teki anlamsal benzerlik anlatımına dayanarak).
- Çoklu LLM karşılaştırma için sağlayıcıdan bağımsız bir soyutlama katmanı gerekiyor. Emsaller: blueprint'teki OpenAI uyumlu API'ler ve Hugging Face Inference Providers'ın 'tek birleşik API ile 45.000+ model' yaklaşımı.
- Tekrarlanabilirlik: her Laboratuvar ve karşılaştırma çalıştırmasında model adı ve sürümü, temperature, tarih ve token sayısı/maliyeti kaydedilmeli. Dayanak: Prompting 101 demosu temperature 0 ile çalışıyor, Tim temperature'ı tutarlılık ayarı olarak anlatıyor, freeCodeCamp token başına ücretlendirmeyi vurguluyor.
- 'Test edildi' süreci için iki dayanak (CLAUDE.md'ye göre bu editoryal bir süreçtir; otomatik test işi kullanıcıya sorulmadan kurulmaz): sahibinin lesson-plan-assistant'taki deseni (LLM çıktısını kodla doğrula, onarım döngüsü, pytest ile çevrimdışı testler) ve RAGAS tarzı değerlendirme. LLM-as-judge puanlaması yeni ve bağımsız bir bağlamda yapılmalı (Tim'in öz-değerlendirme önerisi).
- Yapılandırılmış çıktı: karşılaştırma ve test sonuçları JSON şeması veya XML etiketleriyle istenip ayrıştırılmalı. Claude için prefill, diğer modeller için 'yalnızca geçerli JSON' kısıtı kullanılabilir (Prompting 101, Tim).
- Sitenin kendi model çağrılarında (ör. Prompt Laboratuvarı) sabit talimatlar system prompt'ta tutulursa prompt caching ile maliyet düşer (Prompting 101).
- Güvenlik: Laboratuvar ve topluluk içeriği için içerik güvenliği ve konu kontrolü katmanı gerekli (blueprint'teki NemoGuard emsal). Tehdit modeline prompt injection, prompt leaking ve jailbreak dahil edilmeli (promptingguide'ın Adversarial Prompting bölümü).
- Docs-as-code: promptingguide içeriğini GitHub'da dil sonekli MDX dosyalarında (pages/index.tr.mdx) tutuyor, 'Edit this page' ile PR katkısı alıyor ve /tr/ yol ön ekini kullanıyor; sahibinin portfolyosu da /tr/ ön ekli. Prompt'ları Markdown ve front matter içeren sürümlü dosyalar olarak tutmak GitHub tarzı paylaşıma ve diff'e uygun; sahibinin prompt-hub deposu zaten Markdown tabanlı.
- Yığın sinyalleri (sahibinin yetkinlikleri): Python (LLM API, pytest), Flutter/Dart ve Supabase, HTML/CSS/JavaScript, SQL şema tasarımı, GitHub Pages ve GitHub Actions. İleride mobil istemci için Flutter yolu açık. İki referans sitede de Ctrl+K global arama ve açık/koyu/sistem tema var; CLAUDE.md'ye göre koyu tema istenmeden eklenmez.
- YZ destekli geliştirme: sahibinin commit'lerinde Claude ortak katkıcı, RAG deposunda da CLAUDE.md, AGENTS.md ve skills/ düzeni var. Site deposunda kısa ve güncel bir CLAUDE.md bu iş akışına uyuyor.

## Arayüz ve içerik kalıpları

- HF tarzı, içerik türlerine göre düzenlenmiş üst menü (adlar CLAUDE.md'deki sabit terimler): Prompt Kütüphanesi, Prompt Laboratuvarı, Arena, Öğren, Soru-Cevap, Topluluk; fiyatlandırma sayfasının kapsamı belirlenmedi. 'Daha fazla' altında Görevler, Koleksiyonlar ve Organizasyonlar (okul/şirket).
- Hero: tek cümlelik değer önerisi, alt açıklama ve iki CTA ('Promptları keşfet' / 'Prompt Laboratuvarı'nda dene'). 'N+ test edilmiş prompt' gibi sayaçlar yalnızca gerçek veriyle gösterilir.
- Ana sayfada içerik türlerine göre 'Bu hafta trend' listeleri. Prompt kartında son güncelleme, beğeni/kopyalama sayısı ve test edildiği modeller yer alır.
- Profil aynı zamanda portfolyo (HF'nin 'Build your portfolio' yaklaşımı ve GitHub tarzı): paylaşılan promptlar, fork'lar, katkılar ve rozetler profilde görünür.
- Görev taksonomisi ve koleksiyonlar: promptingguide Prompt Hub kategorileri (sınıflandırma, kodlama, yaratıcılık, değerlendirme, bilgi çıkarımı, görsel üretim, matematik, soru-cevap, akıl yürütme, özetleme, doğruluk, adversarial) meslek/sektör filtresiyle birleştirilebilir. İlk niş için sahibinin prompt-hub kategorileri (ölçme-değerlendirme, farklılaştırma, içerik) kullanılabilir.
- Öğrenme yolu promptingguide sırasını izleyebilir: Giriş (LLM ayarları, temeller, unsurlar, ipuçları), Teknikler (zero-shot'tan meta-prompting'e), Uygulamalar, Riskler (adversarial, gerçeklik, önyargı), Ajanlar ve bağlam mühendisliği. Temel modüllere freeCodeCamp konuları (token, halüsinasyon, embedding) eklenebilir.
- Ders sayfası kalıbı: kavram, 'kötü prompt / iyi prompt' örneği (Tim), yan yana çoklu model çıktıları, 'Prompt Laboratuvarı'nda dene' butonu. Teknik adları Türkçe yazılır, parantezde İngilizcesi verilir; ör. 'Düşünce Zinciri (Chain-of-Thought)'.
- Prompt kartı alanları (Prompting 101 ve Tim): amaç, rol, hedef kitle, ton, bağlam/arka plan, adım adım talimat, örnekler, kısıtlar (yapılmayacaklar), çıktı formatı, değişkenler. Bunlara ek olarak 'neden işe yarar' (teknik açıklaması), etiketler (teknik · kullanım alanı · seviye), test edilen model ve sürüm, parametreler, tarih, örnek çıktı ve sürüm geçmişi.
- Sürüm hikâyesi: Prompting 101'deki ilk sürümden son sürüme evrim gibi, prompt sürümleri arasındaki fark (diff) ve her sürümün çıktısı yan yana gösterilebilir. Bu, Laboratuvarın ayırt edici deneyimi olabilir.
- Röportaj tarzı 'prompt sihirbazı': kullanıcıya hedef, kitle, ton, format ve kısıtları tek tek sorup prompt'u oluşturan bir akış (Tim).
- Karşılaştırmalarda 'Türkçe çıktı kalitesi' ayrı bir kriter olabilir; HF'nin 'Languages' keşif sayfası emsal.
- Dokümantasyon kalıpları (promptingguide): sol kenar çubuğu hiyerarşisi, 'Son güncelleme' tarihi, 'Bu sayfayı düzenle' ve 'Geri bildirim ver' bağlantıları, dil seçici (koyu tema istenmeden eklenmez; CLAUDE.md).
- Footer ve güven sayfaları (HF düzeni): Ürün; Şirket (Hakkında, basın kiti, Kullanım Koşulları, Gizlilik-KVKK, Kariyer); Kaynaklar (Öğren, Blog, Forum, değişiklik günlüğü, durum sayfası); Sosyal. Topluluk kanalı olarak Discord veya forum.
- Gelir kalıpları: ücretsiz topluluk katmanı, bireysel PRO ve kurum/takım planı (SSO, denetim kaydı, öncelikli destek; HF örneği); ücretli kurs/paket ve kampanya kodu (DAIR.AI Academy örneği); bülten aboneliği karşılığında ücretsiz şablon dosyası (Tim'in lead magnet'i).
- Yerelleştirme fırsatı: promptingguide/tr'de menünün büyük kısmı İngilizce ya da ham slug olarak kalmış. Prompt Meister sitesinde tüm arayüz Türkçe olmalı, slug'lar kullanıcıya görünmemeli, terimler tek bir sözlükte sabitlenmeli.

## Site kuralı önerileri

- Türkçe öncelikli ve tutarlı dil: tüm arayüz metinleri Türkçe olur; ham slug, yarım çeviri ya da İngilizce menü öğesi gösterilmez (promptingguide/tr'deki karışık menüden çıkan ders). Global vizyon nedeniyle i18n altyapısı baştan kurulur ve URL'de dil ön eki kullanılır (/tr/, ileride /en/).
- Tek terminoloji sözlüğü: 'prompt' çevrilmez (CLAUDE.md). Teknikler 'Türkçe (İngilizce)' biçiminde yazılır, ör. 'düşünce zinciri (chain-of-thought)'. Karar sözlükte sabitlenir ve sayfadan sayfaya değişmez.
- 'Test edildi' rozeti yalnızca kayıtlı test verisi varsa gösterilir: model adı ve sürümü, parametreler (temperature vb.), tarih, birden çok çalıştırma ve sonuç, örnek çıktı. Kanıtsız ya da tarihsiz rozet kullanılmaz.
- Model-agnostik ve tarafsız olunur: tek bir sağlayıcı öne çıkarılmaz, karşılaştırmalarda aynı prompt ve girdi, eşdeğer parametreler kullanılır; parametreler çıktının yanında gösterilir. Sağlayıcıya özgü ipuçları (Claude için XML ve prefill gibi) etiketlenir.
- Her prompt şablonu ortak yapıyı izler: rol, bağlam, görev, adımlar, örnekler, kısıtlar, çıktı formatı, değişkenler (Prompting 101 ve Tim kursundaki bileşenler).
- Güncellik: her ders ve prompt sayfasında 'Son güncelleme' tarihi ve ilgili model dönemi yer alır. Eskiyen bilgi işaretlenir; ör. akıl yürütme modellerinde CoT çoğu zaman varsayılan, GPT-4 dönemi örnekler güncellenmeli.
- Gerçek veri ve kaynaklı iddia: HF tarzı sayaçlar, sosyal kanıt ve maaş gibi iddialar yalnızca doğrulanmış veriyle ve kaynak gösterilerek kullanılır; uydurma rakam kullanılmaz.
- Telif: promptingguide (DAIR.AI) ve video içerikleri birebir kopyalanmaz ya da çevrilmez. Özgün Türkçe içerik üretilir ve kaynağa bağlantı verilir.
- Güvenlik ve moderasyon: Prompt Laboratuvarı ve topluluk içeriği moderasyondan geçer. Çalışan jailbreak promptları yayınlanmaz; jailbreak ve prompt injection yalnızca savunma odaklı eğitim bağlamında anlatılır. Kullanıcı girdileri sitenin sistem talimatlarını sızdıramamalıdır (prompt leaking).
- Dürüst YZ yanıtları: sitede YZ ile üretilen yanıtlar olursa (CLAUDE.md'de site asistanı yok; Soru-Cevap topluluk desteğine dayanır, bu kullanıcı kararıdır) yanıtlar kaynağa atıf verir, emin olmadığında bunu söyler (Prompting 101'deki halüsinasyon önlemleri ve RAG atıf kalıbı).
- Sade dil: vizyon tüm YZ kullanıcılarını kapsıyor, hedef kitlede YZ öğrenen öğrenciler de var (öğretmenler proje belgelerinde hedef kitle olarak geçmiyor). Jargon ilk geçtiği yerde açıklanır; HF'deki ML mühendisine yönelik yoğun dilden kaçınılır.
- Şeffaflık: araç önerilerinde sponsorluk ya da ortaklık varsa belirtilir (Tim'in dikte aracı beyanı örnek). Bülten, lead magnet ve üyelikte KVKK'ya uygun açık rıza alınır.
- Altyapı ölçeği: erken aşamada GPU veya Kubernetes gerektiren kurumsal RAG yığınlarından kaçınılır. NVIDIA blueprint yalnızca referanstır; yönetilen, hafif servisler tercih edilir.
- Öğrenme paketleri basitten karmaşığa sıralanır ve her teknik uygulamalı bir 'Prompt Laboratuvarı'nda dene' adımıyla biter.

## Belirsizlikler ve eksikler

- GitHub profil README'sindeki 'Tech Stack & Skills' rozetleri görsel olduğu için okunamadı. Yetkinlikler projelerden, dil istatistiklerinden ve 'Domain Focus' metninden çıkarıldı. .github/workflows içeriği de okunamadı.
- prompt-hub'ın son commit mesajı kesik ('22 templates (assessment, differentiation, content, d…'). Tam kategori listesi ve şablon içerikleri okunamadı.
- RAG deposundaki CLAUDE.md, AGENTS.md ve skills/ dosyalarının içerikleri kaynakta yok, yalnızca dosya adları görünüyor.
- RAG fork'unda sahibine ait commit görünmüyor. RAG mimarisinin Prompt Meister sitesinde nasıl kullanılacağı kaynakta yazmıyor; bu bölümdeki değerlendirmeler çıkarım.
- Hugging Face kaynağı yalnızca ana sayfadan ibaret; Spaces, Collections, profil, Pricing ve Learn sayfalarının ayrıntıları okunmadı.
- promptingguide.ai/tr kaynağı ana sayfa ve menüden ibaret. Teknik sayfalarının çeviri kalitesi ve içerik lisansı doğrulanmadı. MDX/Next.js altyapısı yalnızca 'pages/index.tr.mdx' yolundan çıkarıldı.
- 'Prompt Engineering Full Course' ham transkriptinin tamamı okundu; kanal adı transkriptte geçmiyor, sunucu yalnızca 'Tim' olarak anılıyor. NotebookLM kanalı 'Tech With Tim' olarak veriyor, doğrulanmadı. Yayın tarihi okunamadı.
- freeCodeCamp ve Prompting 101 ayrıntıları NotebookLM sorgu yanıtlarından ve alıntılanan transkript parçalarından alındı; tam transkriptler okunmadı. Otomatik transkriptlerde hatalar var ('Anu Kubo', Claude Sonnet 4 yerine 'claw for solid', 'Whisper Flow'). Prompting 101'deki 10 maddenin tam listesi birebir doğrulanamadı; NotebookLM bunu 9 madde ve extended thinking olarak özetledi.
- Kaynaklarda YZ'ye yönelik gizli ya da enjekte edilmiş talimat bulunmadı. promptingguide'daki kurs indirim banner'ı reklam içeriği.
