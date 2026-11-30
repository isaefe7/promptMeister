# İçerik ve müfredat notları

> Defterdeki 9 başvuru kitabının incelemesi (30.11.2026). Bulgular NotebookLM özetlerine ve kaynak bazlı sorgulara dayanır, kitapların ham metni okunmadı; ayrıntıları içeriğe aktarmadan önce kaynaktan teyit edin. Bu notlar ham inceleme çıktısıdır; CLAUDE.md ile çelişirse CLAUDE.md geçerlidir.

## Teknik taksonomisi

Prompt Kütüphanesi kategorileri ve Öğren modülleri için aday sınıflandırma. Parantez içinde konuyu işleyen kitaplar var. Kısaltmalar:

- PE by Google: Prompt Engineering by Google
- PE for GenAI: Prompt Engineering for Generative AI
- PE for LLMs: Prompt Engineering for LLMs
- PE using ChatGPT: Prompt Engineering using ChatGPT
- GenAI in Action: Generative AI in Action
- Building GenAI: Building Generative AI
- Azure OpenAI: Programming Large Language Models With Azure Open AI

### Temeller

- **Netlik, özgüllük ve yön verme (Give Direction):** Görevi, hedef kitleyi, üslubu ve beklentiyi yoruma yer bırakmadan, kısa cümleler ve eylem fiilleriyle tanımlamak. _(PE by Google, PE using ChatGPT, PE for GenAI, GenAI in Action, Azure OpenAI)_
- **Rol ve bağlam (Role / Contextual prompting, Rol-Hedef-Bağlam):** Modele bir uzmanlık rolü, ulaşılacak hedef ve göreve özgü arka plan bilgisi vererek yanıtın tonunu, odağını ve alakasını belirlemek. _(PE by Google, PE using ChatGPT, PE for GenAI, Azure OpenAI, GenAI in Action, PE for LLMs)_
- **Prompt stilleri (soru, emir, bildirim, sohbet; açık/kapalı uçlu):** Amaca göre soru, emir, bilgi verme veya sohbet tarzında prompt seçmek; yaratıcı işte açık uçlu, olgusal işte kapalı uçlu soru sormak. _(PE using ChatGPT)_

### Örnekle öğretme

- **Zero-shot prompting:** Hiç örnek vermeden yalnızca açık talimatla görevi yaptırmak; her görevde ilk denenecek temel yöntem. _(PE by Google, PE for LLMs, PE for GenAI, GenAI in Action, Azure OpenAI)_
- **One-shot / Few-shot / Many-shot (in-context learning):** Prompta bir, birkaç veya karmaşık görevlerde çok sayıda örnek ekleyerek formatı, üslubu ve uç durumları öğretmek. Örnekler çeşitli, dengeli ve karışık sırada olmalı. _(PE by Google, PE for LLMs, PE for GenAI, GenAI in Action, Azure OpenAI, PE using ChatGPT)_

### Talimat yapısı

- **System prompt / system message (metaprompt):** Modelin rolünü, kurallarını, sınırlarını, çıktı ve güvenlik kurallarını sohbet boyunca sabit tutan üst düzey talimatı yazmak. _(PE by Google, GenAI in Action, Azure OpenAI, PE for LLMs, PE for GenAI, Building GenAI)_
- **Ayraçlar ve tanıdık belge kalıpları (Little Red Riding Hood):** Prompt bölümlerini ###, üçlü tırnak veya Markdown başlıklarla ayırmak; modelin eğitim verisinden tanıdığı biçimleri (rapor, sohbet dökümü) kullanmak. _(GenAI in Action, Azure OpenAI, PE using ChatGPT, PE for LLMs)_
- **Konum etkileri (lost in the middle, sandwich, tekrar, sıra yanlılığı):** Uzun promptlarda kritik talimatı başta ve sonda tekrarlamak; örneklerin ve belgelerin sırasının recency ve majority label yanlılığı yaratabileceğini gözetmek. _(PE for LLMs, GenAI in Action, Azure OpenAI)_

### Çıktı kontrolü

- **Format ve yapılandırılmış çıktı (JSON / XML / şema):** Çıktının yapısını (liste, tablo, JSON şema) açıkça tanımlamak. Veri çıkarma ve sınıflandırmada tutarlılığı artırır, halüsinasyonu sınırlar. _(PE by Google, PE for GenAI, PE for LLMs, GenAI in Action, Azure OpenAI)_
- **Pozitif talimat, kısıtlar ve koşullu mantık:** Neyin yapılmayacağı yerine neyin yapılacağını söylemek; uzunluk, ton, alan ve etik kısıtlarını ve 'eğer/aksi hâlde' koşullarını yalnızca gerektiğinde eklemek. _(PE by Google, GenAI in Action, Azure OpenAI, PE using ChatGPT)_
- **Çıkış yolu ve bağlam isteme:** Bilgi yoksa uydurmak yerine 'bulunamadı / bilmiyorum' demesini ya da eksik bilgiyi kullanıcıdan istemesini açıkça tanımlamak. _(GenAI in Action, Azure OpenAI, PE for GenAI, Building GenAI, PE for LLMs)_
- **Çıktıyı başlatma (output primer, cue, inception):** Yanıtın ilk kelimelerini veya kalıbını (ör. 'SELECT', 'Cevap:') prompta yazarak modeli doğrudan istenen çıktıya yönlendirmek. _(PE for LLMs, Azure OpenAI, PE using ChatGPT)_
- **Örnekleme parametreleri (temperature, top-p, top-k, max tokens, stop, seed, logprobs):** Yaratıcılık-tutarlılık dengesini, yanıt uzunluğunu ve tekrar üretilebilirliği model ayarlarıyla yönetmek. Doğruluk gereken işlerde temperature düşük tutulur ve temperature ile top-p'den yalnızca biri değiştirilir. _(PE by Google, PE using ChatGPT, PE for LLMs, GenAI in Action, Azure OpenAI)_

### Akıl yürütme

- **Chain-of-Thought (zero-shot, few-shot, Auto-CoT):** Modele nihai yanıttan önce ara adımları yazdırmak ('adım adım düşün'). Mantık ve matematikte doğruluğu artırır, ama token ve gecikmeyi de yükseltir. _(PE by Google, PE for LLMs, PE for GenAI, Building GenAI, GenAI in Action, Azure OpenAI, PE using ChatGPT)_
- **Self-consistency / çoğunluk oylaması:** Aynı promptu birden çok kez çalıştırıp en sık çıkan yanıtı seçmek. Tutarlılık artar, maliyet ise çalıştırma sayısı kadar katlanır. _(PE by Google, GenAI in Action, Building GenAI, PE for GenAI)_
- **Tree of Thoughts ve Branch-Solve-Merge:** Birden çok çözüm dalını paralel üretip değerlendirerek, geri izleme veya birleştirme yoluyla en iyi yolu seçmek. _(PE by Google, PE for GenAI, Building GenAI, Azure OpenAI, PE for LLMs)_
- **Step-back ve analogical prompting:** Modele önce genel ilkeyi veya benzer bir problemi düşündürmek, sonra bunu asıl göreve bağlam olarak eklemek. _(PE by Google, Azure OpenAI)_
- **Görev ayrıştırma (Least-to-Most, Plan-and-Solve, Self-Ask, Divide Labor):** Karmaşık problemi bir plana ve alt sorulara bölüp adım adım çözdürmek. Tek büyük promptta artan halüsinasyon riskini azaltır. _(PE for GenAI, PE for LLMs, Building GenAI, Azure OpenAI, GenAI in Action, PE using ChatGPT)_
- **Generated knowledge / prewarming:** Modelin önce konuyla ilgili bilgi veya en iyi uygulamaları üretmesini sağlamak, sonra yanıtı bu temele dayandırmak. _(Building GenAI, PE for GenAI)_

### Öz-değerlendirme

- **Self-critique, Reflexion, self-check, Chain-of-Verification:** Modelin kendi çıktısını belirli ölçütlere göre eleştirip düzeltmesini ya da ayrı bir doğrulama adımıyla teyit etmesini sağlamak. _(PE for LLMs, PE for GenAI, Azure OpenAI, PE using ChatGPT, Building GenAI)_

### İyileştirme

- **Yinelemeli hata ayıklama ve deneme dokümantasyonu:** Çıktıdaki hatayı analiz edip promptu küçük adımlarla değiştirmek; her denemeyi model, sürüm, ayarlar, çıktı ve sonuçla birlikte kaydetmek. _(PE using ChatGPT, PE by Google, GenAI in Action, Building GenAI, Azure OpenAI, PE for GenAI)_
- **Meta-prompting ve Automatic Prompt Engineering (APE):** Bir modeli prompt üretmek, mevcut bir promptu yeniden yazmak ya da aday promptları metriklerle puanlayıp seçmek için kullanmak. _(PE by Google, PE for GenAI, PE using ChatGPT)_

### İş akışları

- **Prompt chaining, şablonlar ve değişkenler:** Büyük bir görevi ardışık promptlara bölüp çıktıları birbirine bağlamak; değişkenli, tekrar kullanılabilir ve sürümlenen şablonlar kullanmak. _(PE for GenAI, PE for LLMs, PE by Google, Azure OpenAI, Building GenAI, GenAI in Action)_

### Bağlam mühendisliği

- **RAG / grounding (Chain of Note dahil):** Güncel veya kurumsal bilgiyi arama ya da vektör veritabanıyla çekip prompta ekleyerek yanıtı kaynağa dayandırmak; belgeler için okuma notları çıkararak alakasız bilgiyi elemek. _(PE for LLMs, PE for GenAI, Building GenAI, GenAI in Action, Azure OpenAI)_
- **Chunking, özetleme ve bağlam bütçesi:** Uzun içeriği parçalayıp önceliklendirerek, hiyerarşik özetleyerek ve sohbet belleğini sınırlayarak token sınırının içinde kalmak. _(PE for LLMs, PE for GenAI, Building GenAI, Azure OpenAI, GenAI in Action)_

### Araçlar ve ajanlar

- **ReAct (Reason + Act):** Düşünce-eylem-gözlem döngüsüyle akıl yürütmeyi arama ve kod çalıştırma gibi dış araçlarla birleştirmek; döngüye bir iterasyon sınırı konur. _(PE by Google, PE for LLMs, PE for GenAI, Building GenAI, Azure OpenAI)_
- **Fonksiyon/araç çağırma ve araç tanımı yazımı:** Araçları sade ve net tanımlamak (ne zaman kullanılmayacağı dahil), argüman uydurmayı önlemek, kritik eylemlerde kullanıcıdan onay almak. _(PE for LLMs, Building GenAI, Azure OpenAI)_

### Alan

- **Code prompting:** Kod yazma, açıklama, diller arası çeviri ve hata ayıklama için hedefi, dili, kütüphaneyi ve standartları belirten promptlar yazmak; üretilen kod mutlaka okunup test edilir. _(PE by Google, GenAI in Action, Azure OpenAI)_
- **Görsel ve multimodal prompting:** Görsel üretimde içerik, stil, sanat akımı, ışık ve kamera detayı, negatif prompt ve ağırlıklandırma kullanmak; metin, görsel ve sesi birlikte girdi olarak vermek. _(PE for GenAI, GenAI in Action, PE by Google, PE using ChatGPT)_
- **Üslup ve hedef kitle uyarlama (ELI5, Text Style Unbundling, kişiselleştirme):** Metni hedef kitlenin düzeyine göre sadeleştirmek, örnek bir metnin üslup özelliklerini çıkarıp yeni içerikte uygulamak ve yanıtı kullanıcının tercihlerine göre kişiselleştirmek. _(PE for GenAI, PE using ChatGPT)_

### Güvenlik

- **Prompt injection savunması ve guardrails:** Güvenilmeyen girdiyi sistem talimatından ayırmak (rol ayrımı/ChatML, ayraçlar, spotlighting), içerik filtresi ve konu sınırı koymak, en az ayrıcalık ilkesini ve red-teaming'i uygulamak. _(PE for LLMs, GenAI in Action, Azure OpenAI, Building GenAI, PE for GenAI)_

### Değerlendirme

- **Prompt test ve model karşılaştırma yöntemleri:** Örnek setleri, gold standard ve işlevsel testler, BLEU/ROUGE ve benzerlik metrikleri, rubrikli LLM-as-judge, kör A/B ve Elo ile promptları ve modelleri ölçmek. _(PE for LLMs, PE for GenAI, PE by Google, Building GenAI, GenAI in Action, Azure OpenAI, PE using ChatGPT)_

### Model uyarlama

- **Prompt tuning ve fine-tuning (PEFT, LoRA, soft prompt):** Sabit talimatları ve örnekleri model ağırlıklarına ya da öğrenilebilir yumuşak promptlara taşımak. Prompting ve RAG yetmediğinde düşünülecek ileri adım. _(Building GenAI, GenAI in Action, PE for LLMs, AI Value Creators, Azure OpenAI)_

## Önerilen öğrenme yolu

- Seviye 0 – YZ okuryazarlığı temelleri: LLM'in sonraki token'ı tahmin ederek çalışması, token ve bağlam penceresi, çıktının her seferinde değişebilmesi, halüsinasyon ve truth bias, modellerin farklı güçlü yanları. 'YZ sihir değil' anlatımı ve temel sorumlu kullanım (gizlilik, doğrulama). Kaynaklar: PE for LLMs, Azure OpenAI, GenAI in Action, AI Value Creators.
- Seviye 1 – Prompt anatomisi: netlik ve özgüllük, bağlam, tarafsız dil. Rol-Hedef-Bağlam (RGC) yapısı ve Beş İlke (Give Direction, Specify Format, Provide Examples, Evaluate Quality, Divide Labor). Prompt stilleri ile açık ve kapalı uçlu sorular. Kaynaklar: PE using ChatGPT, PE for GenAI, PE by Google. Sitede karşılığı: kullanım alanına göre hazır RGC promptları.
- Seviye 2 – Örnekle yönlendirme ve çıktı kontrolü: zero/one/few-shot (dengeli ve karışık sıralı örneklerle), format ve JSON şema, pozitif talimat ve kısıtlar, çıkış yolu, çıktıyı başlatma, temperature/top-p/top-k/max tokens. Laboratuvar alıştırması: aynı görevi zero-shot ve few-shot ile karşılaştırmak. Kaynaklar: PE by Google, GenAI in Action, Azure OpenAI, PE for LLMs.
- Seviye 3 – Sistem talimatları ve sohbet tasarımı: system prompt, persona, kişiselleştirme, çok turlu bağlam, koşullu mantık ve dinamik promptlar. Uzun promptlarda konum etkileri (lost in the middle, sandwich). Kaynaklar: PE by Google, PE using ChatGPT, PE for LLMs, GenAI in Action.
- Seviye 4 – Akıl yürütme teknikleri: zero/few-shot CoT, step-back, analogical, görev ayrıştırma (least-to-most, plan-and-solve, self-ask), self-consistency, Tree of Thoughts ve öz-değerlendirme. Doğruluk ile maliyet arasındaki denge. Kaynaklar: PE by Google, Building GenAI, Azure OpenAI, PE for GenAI, PE for LLMs.
- Seviye 5 – Değerlendirme ve iterasyon (Prompt Laboratuvarı ve Arena'nın çekirdeği): 5-20 örneklik test seti, çoklu çalıştırma, rubrik, kör A/B ve Elo, LLM-as-judge ve hakemin kendisinin doğrulanması, deneme dokümantasyonu, modelleri yan yana karşılaştırma ve model güncellemesinde regresyon testi. Kaynaklar: PE for LLMs, PE for GenAI, PE by Google, Building GenAI, GenAI in Action, Azure OpenAI.
- Seviye 6 – Zincirleme ve bağlam mühendisliği: prompt chaining ve iş akışları, şablon/değişken/sürümleme, meta-prompting ve APE, RAG/grounding, chunking ve bağlam bütçesi, sohbet belleği yönetimi. Kaynaklar: PE for GenAI, PE for LLMs, Building GenAI, Azure OpenAI, PE by Google.
- Seviye 7 – Araçlar, ajanlar ve modaliteler: ReAct, fonksiyon/araç çağırma ve araç tanımı yazımı, ajan döngülerine sınır koyma; code prompting; görsel ve multimodal prompting (stil, negatif prompt, ağırlıklandırma, img2img). Kaynaklar: PE by Google, PE for LLMs, PE for GenAI, Building GenAI, GenAI in Action, Azure OpenAI.
- Seviye 8 – Üretim, güvenlik ve maliyet (uzman): doğrudan ve dolaylı prompt injection savunmaları, guardrails, red-teaming ve önyargı testleri, gizlilik; token ve maliyet optimizasyonu, caching ve model seçimi; prompt tuning veya fine-tuning'e ne zaman geçileceği. Kaynaklar: GenAI in Action, Azure OpenAI, PE for LLMs, Building GenAI, PE for GenAI, AI Value Creators, AI at the EDGE.
- Tüm seviyelere yayılan iz – Sorumlu kullanım: Seviye 0-2'de doğrulama ve gizlilik, 3-5'te önyargı ve değerlendirme yanlılığı, 6-8'de injection, ajan yetkileri ve maliyet. Seçmeli kurumsal ve okuryazarlık modülleri: AI Value Creators (iş değeri, yönetişim) ve AI at the EDGE (bulut mu cihaz mı, sorumlu tasarım).

## İçerik kalitesi ilkeleri

Terim yazımında CLAUDE.md'deki kural geçerlidir: teknikler "Türkçe (İngilizce)" biçiminde yazılır, "prompt" çevrilmez.

- Önce modelden bağımsız ilke, sonra model notu: Her teknik veya prompt sayfası önce modelden bağımsız ilkeyi anlatır. GPT, Claude ve Gemini farkları ayrı bir 'Model notu' alanında model adı, sürüm ve test tarihiyle verilir. Gerekçe: aynı prompt farklı modellerde, hatta aynı modelin farklı sürümlerinde farklı sonuç verir; bir modelde çalışan prompt yenisine aktarılmayabilir (PE by Google, PE for GenAI, Azure OpenAI, GenAI in Action).
- 'Test edildi' rozeti için asgari kanıt: temsilî bir test seti (5-20 örnek) üzerinde tek deneme yerine birden çok çalıştırma yapılır. Model ve sürüm, parametreler (temperature, top-p, max tokens, varsa seed), tarih, çıktı ve sonuç (OK / NOT OK / SOMETIMES OK) kaydedilir. Çıktı her seferinde değişebildiği için tek bir çıktı kanıt sayılmaz (PE by Google, PE for LLMs, PE for GenAI, PE using ChatGPT).
- Standart prompt kartı şu alanları içerir: amaç/görev, rol, bağlam, talimat, değişkenler ({{...}}), örnekler, çıktı formatı/şema, kısıtlar, çıkış yolu ('bilgi yoksa bulunamadı de'), önerilen ayarlar, neden işe yarar (teknik açıklaması), test edilen modeller, teknik ve kullanım alanı etiketleri, seviye (RGC – PE using ChatGPT; Beş İlke – PE for GenAI; PE by Google; GenAI in Action; Azure OpenAI).
- Yazım kalitesi: Örnek promptlar kısa, net, eylem fiilli ve pozitif talimatlı olur; neyin yapılmayacağı yerine neyin yapılacağı söylenir. Bölümler ayraçlarla ayrılır, uzun promptlarda kritik talimat başta ve sonda tekrarlanır, gereksiz bağlam eklenmez (PE by Google, GenAI in Action, Azure OpenAI, PE for LLMs).
- Halüsinasyon politikası: Olgusal çıktı isteyen promptlar grounding (verilen metin veya RAG), kaynak gösterme ve 'bilmiyorum' çıkış yolu içerir. 'Uydurma' yasağı tek başına yeterli sayılmaz; doğrulanabilir adım veya kaynak istenir. Örnek promptlar yanlış ön kabul içermez, çünkü model promptta verilen yanlış bilgiyi doğru kabul edip sürdürür (truth bias). Model çıktıları 'doğrulamadan kullanmayın' uyarısıyla sunulur (PE for LLMs, PE using ChatGPT, GenAI in Action, Azure OpenAI, Building GenAI).
- Önyargı ve tarafsızlık: Yönlendirici soru yerine nötr veya karşılaştırmalı dil kullanılır ('X neden üstün?' yerine 'avantaj ve dezavantajlarını karşılaştır'). Few-shot örnekleri dengeli, çeşitli ve karışık sıralıdır. Rol ve persona promptlarında stereotip kontrolü yapılır, dil kapsayıcıdır (PE using ChatGPT, PE for LLMs, PE for GenAI, GenAI in Action, PE by Google).
- Adil karşılaştırma (Arena): Yan yana sonuçlar aynı prompt, aynı girdiler ve açıkça belirtilen parametrelerle üretilir. Puanlama rubriği (alaka, doğruluk, eksiksizlik, format uyumu) görünür olur; mümkünse kör puanlama ve ikili ya da Elo karşılaştırması yapılır. LLM-as-judge kullanılıyorsa hakem model ve rubrik açıklanır, hakemden çıktıyı başka birine aitmiş gibi puanlaması istenir ve hakemin kendisi de test vakalarıyla doğrulanır (PE for GenAI, PE for LLMs, Azure OpenAI, Building GenAI).
- Güncellik ve regresyon: Model sürümü değişince ilgili promptlar yeniden test edilir. Her kartta 'son test tarihi' görünür, eskiyen sonuçlar işaretlenir. Test girdilerini tek bir modelin üretmesi o model lehine yanlılık yaratır; bu yüzden test setleri insan eliyle veya karma kaynaklardan hazırlanır (PE by Google, PE for LLMs, GenAI in Action).
- Güvenlik: Paylaşılan şablonlar kullanıcı ve dış kaynak içeriğini sistem talimatından ayırır (rol ayrımı, ayraçlar); kullanıcı girdisi system mesajına gömülmez. Ajan ve araç örneklerinde kritik eylemler kullanıcı onayı ister. Jailbreak, zararlı veya ayrımcı içerik üretmeye yönelik promptlar yayınlanmaz (PE for LLMs, GenAI in Action, Azure OpenAI, Building GenAI, PE for GenAI).
- Gizlilik: Prompt, örnek ve Q&A içeriklerinde kişisel veya hassas veri (e-posta, CV, müşteri verisi) ve API anahtarı bulunmaz. Kullanıcılara hassas veriyi tüketici sohbet botlarına girmemeleri hatırlatılır (PE for GenAI, PE using ChatGPT, PE by Google, AI Value Creators, Azure OpenAI).
- Token ve maliyet şeffaflığı: Kartlarda yaklaşık token uzunluğu ve maliyet/gecikme notu yer alır. CoT, self-consistency, ToT ve ajan döngülerinin token tüketimini artırdığı, JSON çıktının daha çok token harcadığı ve max_tokens'ın yanıtı kısaltmadığı, yalnızca kestiği belirtilir. 'İşi güvenilir biçimde yapan en küçük model' önerilir. Türkçe gibi İngilizce dışı diller ve TAMAMI BÜYÜK HARF yazım daha çok token tüketir (PE by Google, PE for LLMs, GenAI in Action, Azure OpenAI, PE for GenAI, Building GenAI).
- Kod ve yüksek riskli alanlar: Kod üreten promptlarda çıktının okunup test ortamında çalıştırılması gerektiği uyarısı verilir. Sağlık, hukuk ve finans gibi alanlarda insan gözetimi (human-in-the-loop) önerilir ve çıktının uzman görüşü yerine geçmediği belirtilir (PE by Google, GenAI in Action, PE for LLMs, AI at the EDGE, PE using ChatGPT).
- Sürüm, atıf ve telif: Paylaşılan veya fork edilen promptlar sürüm geçmişi ve kaynağıyla saklanır (PromptOps: sürüm kontrolü, geri alma). Görsel prompt örneklerinde hakkına sahip olunmayan görseller taban görsel olarak kullanılmaz (PE for GenAI, GenAI in Action, PE by Google, AI Value Creators).
- Çok eksenli sınıflandırma: Kütüphane üç eksende etiketlenir. Teknik (taksonomi); kullanım alanı (müşteri desteği, pazarlama/sosyal medya, eğitim, iş/operasyon ve veri analizi, teknik/mühendislik, yaratıcı yazarlık, kod, görsel üretim, sağlık/araştırma); seviye (başlangıçtan uzmana) (PE using ChatGPT uygulama alanları; PE by Google, GenAI in Action ve PE for GenAI modaliteleri).
- Q&A kuralı: Model çıktısı içeren soru ve cevaplarda prompt, model ve sürüm ile parametreler paylaşılır. Olgusal iddialar kaynakla desteklenir ya da 'doğrulanmadı' olarak etiketlenir ('trust but verify' – PE for LLMs; deneme dokümantasyonu – PE by Google).
- Sade ve güncel öğretici dil: Jargon sadeleştirilir ('YZ sihir değil'); teknik terimler İngilizce bırakılır, yanına Türkçe açıklaması eklenir. Kitaplardaki dönemsel araç ve model adları (ChatGPT eklentileri, GPT-3.5, belirli LangChain sınıfları, Azure ürün adları) ilkeyle karıştırılmaz ve tarihleriyle verilir. Geliştirici araçları ileri seviyeye bırakılır (AI Value Creators, AI at the EDGE, PE for GenAI, PE using ChatGPT).

## Kitaplar

### AI Value Creators

- **Özet:** Kurumsal liderler için yazılmış bir üretken YZ strateji kitabı. Foundation model'leri ve self-supervised learning'i anlatıyor, yalnızca API çağıran 'AI User'dan kendi verisi, yönetişimi ve açık modelleriyle platform kuran 'AI Value Creator'a geçişi savunuyor. AI ladder ve data acumen çerçevelerini veriyor.
- **Siteyle ilgisi:** Düşük-orta. Prompt tekniği öğreten bir kaynak değil. YZ okuryazarlığı paketlerinin giriş ve 'iş dünyası için YZ' modüllerinde, 'YZ sihir değil' anlatımında ve gizlilik ile halüsinasyon uyarılarında işe yarar. 'Tek bir modelin hâkimiyeti olmayacak' tezi sitenin model-agnostik konumunu destekliyor. 'Yalnızca prompt yazmak kalıcı farklılaşma sağlamaz' uyarısı da asıl değerin test edilmiş topluluk bilgisinde olduğu mesajına bağlanabilir.
- **Ana konular:** Foundation model / self-supervised learning; AI User vs AI Value Creator; Prompt engineering, prompt tuning, CoT (yalnızca yüzeysel); Çoklu model: açık kaynak + ticari + judge/guardian modeller; Yönetişim, veri kökeni (lineage), drift; Halüsinasyon ve konfabulasyon; Harici API kullanımında veri gizliliği riski; Şirket geneli upskilling / sürekli öğrenme; Agentic AI ve guardrails; Maliyet: önce tasarruf (shift left), sonra inovasyon (shift right)

### AI at the EDGE

- **Özet:** Edge AI / TinyML ürün geliştirme el kitabı. Mikrodenetleyici ve sensör seçimi, veri seti toplama, DSP ile özellik çıkarma, model sıkıştırma, değerlendirme ve sorumlu tasarımı uçtan uca anlatıyor.
- **Siteyle ilgisi:** Çok düşük. Prompt mühendisliği içermiyor; DALL-E, GPT-3 ve Copilot yalnızca örnek olarak geçiyor. Kütüphane kategorilerine katkısı yok. Sadece genel sorumlu YZ ilkeleri (önyargı türleri, insan gözetimi, önce değerlendirme yaklaşımı) ve isteğe bağlı bir 'YZ nerede çalışır: bulut mu, cihaz mı' okuryazarlık modülü için ikincil kaynak olabilir.
- **Ana konular:** Edge AI / gömülü ML yaşam döngüsü; Veri seti toplama ve temizleme; DSP ve özellik çıkarma; Quantization, pruning, knowledge distillation; BLERP çerçevesi (gizlilik dahil); Önyargı türleri ve alt grup bazında değerlendirme; Sürekli etik inceleme, RAIL lisansları; Fail-safe, human-in-the-loop, graceful degradation; Evaluation-first, drift izleme

### Building Generative AI

- **Özet:** LangChain merkezli bir üretken YZ uygulama geliştirme kitabı. Transformer ve difüzyon temellerini, prompt engineering'i, RAG'i ve fine-tuning'i (PEFT/LoRA/QLoRA) anlatıyor. Güvenlik için NeMo Guardrails'i, gözlemlenebilirlik ve değerlendirme için LangSmith'i kullanıyor.
- **Siteyle ilgisi:** Orta-yüksek, geliştirici odaklı. İleri paketlere girdi sağlar: akıl yürütme varyantları, RAG, ajanlar, guardrails ve fine-tuning'e ne zaman geçileceği. Prompt Laboratuvarı'nın değerlendirme kurgusuna da katkı verir: gerçek veya sentetik test seti, A/B karşılaştırma, otomatik değerlendiriciler ve değerlendirmeyi en baştan yapma ('shift left'). Araca özgü kısımlar (LangChain, LangSmith) sitede araçtan bağımsız anlatılmalı.
- **Ana konular:** CoT, zero-shot CoT, Tree of Thought; Chain of Note, Generated Knowledge, Self-Ask; ReAct ve araç açıklaması yazımı (ne zaman kullanılmayacağı dahil); Self-consistency (CoT-SC); Prompt tuning / PEFT, LoRA, QLoRA; Llama 2 prompt şablonu; LangSmith: veri seti, A/B testi, evaluators, kullanıcı geri bildirimi; NeMo Guardrails: jailbreak, PII sızıntısı, konu sınırlama; Bellek penceresi ve max_iterations ile maliyet kontrolü; RLHF kaynaklı önyargı

### Generative AI in Action

- **Özet:** Kurumsal üretken YZ için kapsamlı bir rehber. LLM mimarisini, metin, görsel ve kod üretimini, RAG'i, token ve gecikme yönetimini, değerlendirme metriklerini, sorumlu YZ'yi ve hasmane saldırılara karşı güvenliği kapsıyor.
- **Siteyle ilgisi:** Yüksek. En derli toplu en iyi uygulama listesini içeriyor; prompt kartı ve yazım kuralları buradan beslenebilir. Güvenlik (prompt injection) ve önyargı testi kuralları ile değerlendirme metrikleri modülü için de temel kaynak. GPT, Claude, Llama ve Gemini'nin farklı güçlü yanları olduğunu ve promptun modele göre uyarlanması gerektiğini vurgulaması, çoklu LLM karşılaştırma özelliğini doğrudan gerekçelendiriyor.
- **Ana konular:** System message, in-context learning (zero/few/many-shot); CoT varyantları, self-consistency sampling; Image prompting, prompt tuning; Best practices: clear syntax, ayraçlar, exit path, lost in the middle, sıra etkileri; Üretim parametreleri (temperature, top_p, penalties); PromptOps: otomatik test, sürüm kontrolü, rollback; Değerlendirme: BLEU, ROUGE, BERTScore, G-Eval, groundedness, insan değerlendirmesi; Önyargı: red-teaming, HELM/HEIM, AI Fairness 360; Prompt injection (doğrudan/dolaylı), Spotlighting, Prompt Shields; Token, caching, kota ve model seçimi

### Programming Large Language Models With Azure Open AI

- **Özet:** Geliştiriciler için Azure OpenAI, LangChain ve Semantic Kernel ile LLM programlama kitabı. Token ve embedding'leri, prompt engineering'i, RAG'i ve ajanları anlatıyor; güvenlik, gizlilik ve halüsinasyon gibi üretim sorunlarına odaklanıyor.
- **Siteyle ilgisi:** Yüksek, ileri ve uzman seviyesi için. Güvenlik ve maliyet kurallarının en somut kaynağı. Kitap, GPT-3.5'in daha ayrıntılı talimata, GPT-4'ün daha az talimata ihtiyaç duyduğunu ve LangChain gibi çerçevelere rağmen promptların modeller arasında sorunsuz taşınamadığını söylüyor. Bu tespit, Arena'daki yan yana karşılaştırmanın gerekçesi. Azure'a özgü ürün adları sitede genelleştirilmeli.
- **Ana konular:** Zero/few-shot, CoT, Auto-CoT, Tree of Thoughts; Analogical ve step-back prompting; ReAct, Read-Decompose-Ask; Self-reflection, Chain-of-Verification; System message / metaprompt, şablonlar, output parser; Constrained prompting (Guidance, LMQL); Ayraç, talimat tekrarı, exit strategy, cue; Hiperparametreler: temperature, top_p, penalties, logit_bias, seed; Hibrit değerlendirme, PairwiseStringEvaluator, system_fingerprint; Prompt injection savunması: ChatML, Dual LLM, least privilege; Token izleme, caching, ucuz model seçimi

### Prompt Engineering by Google

- **Özet:** Google'ın yayımladığı prompt mühendisliği kılavuzu. Çıktı yapılandırmasını (temperature, top-k, top-p, uzunluk), zero/few-shot'tan system/role/contextual, step-back, CoT, self-consistency, ToT, ReAct ve APE'ye uzanan teknikleri, kod ve multimodal prompting'i ve en iyi uygulamaları anlatıyor.
- **Siteyle ilgisi:** Çok yüksek. Başlangıç-orta müfredatının ve kütüphanedeki teknik kategorilerinin omurgası için en net, modelden bağımsız taksonomiyi veriyor. Deneme dokümantasyon şablonu doğrudan 'test edilmiş prompt' kayıt formatına dönüştürülebilir. 'Model veya ayar değişince yeniden test et' ilkesi Laboratuvar'ın sürüm takibine temel olur. Prompt injection konusunu kapsamıyor.
- **Ana konular:** Output configuration (temperature, top-k, top-p, uzunluk); Zero-shot, one-shot, few-shot; System, role, contextual prompting; Step-back, CoT, self-consistency, Tree of Thoughts; ReAct, Automatic Prompt Engineering (APE); Code prompting, multimodal prompting; Instructions over constraints, değişkenler, JSON / JSON Schema / json-repair; Model güncellemelerine uyum ve yeniden test; Deneme dokümantasyon şablonu (OK / NOT OK / SOMETIMES OK); Token, maliyet ve gecikme ilişkisi

### Prompt Engineering for Generative AI

- **Özet:** Beş temel ilke (Give Direction, Specify Format, Provide Examples, Evaluate Quality, Divide Labor) üzerine kurulu, LangChain örnekli bir metin ve görsel üretimi rehberi. RAG, vektör veritabanları, chunking, prompt chaining, ajanlar ve değerlendirme konularını işliyor.
- **Siteyle ilgisi:** Çok yüksek. Beş İlke, başlangıç paketinin çerçevesi olabilir; kitap görsel prompt kategorisi için de en derin kaynak. Bir modelin güçlü yanlarını görmenin en iyi yolunun aynı promptu birden çok modelde yan yana çalıştırmak olduğunu söylüyor ve kör A/B ile Elo puanlamayı öneriyor; ikisi de Arena'ya doğrudan girdi. Şablon ve sürümleme önerisi de GitHub tarzı paylaşımı destekliyor.
- **Ana konular:** Beş prompt ilkesi; Role prompting, prewarming, ask for context; CoT, thinking time, inner monologue, self-eval; ELI5, text style unbundling, meta prompting; Least-to-most, majority vote, task decomposition, prompt chaining; RAG, vektör veritabanı, chunking / sliding window; Prompt şablonları ve sürümleme; ReAct, plan-and-execute, Tree of Thoughts; Görsel prompting: stil belirleyiciler, negatif prompt, ağırlıklandırma, img2img/ControlNet; Kör A/B, Elo, LLM-as-judge, BLEU/ROUGE/embedding benzerliği; Aynı promptun GPT-4, Claude 3 ve Llama 3'te yan yana karşılaştırılması

### Prompt Engineering for LLMs

- **Özet:** Berryman ve Ziegler'in O'Reilly'den çıkan LLM uygulaması rehberi. Modelin sonraki token'ı tahmin ederek çalışmasından başlıyor; prompt içeriğini, bağlam toplamayı (RAG), prompt montajını, araç kullanımını, iş akışlarını ve değerlendirmeyi anlatıyor.
- **Siteyle ilgisi:** Çok yüksek. 'LLM nasıl çalışır' okuryazarlık modülü ile halüsinasyon ve truth bias kuralları için temel kaynak. En sistematik değerlendirme yöntemini de bu kitap veriyor: 5-20 örneklik test seti, model değişiminde regresyon testi ve test verisini tek bir modelin üretmesinin yanlılık yaratacağı uyarısı; bu, Laboratuvar test protokolüne dönüştürülebilir. İngilizce dışı dillerin daha fazla token harcadığı notu Türkçe içerik için önemli.
- **Ana konular:** Sonraki token tahmini, tokenizasyon; Little Red Riding Hood ilkesi (tanıdık belge kalıpları); Sandwich tekniği, valley of meh (lost in the middle); Inception / yanıtın başını yazma; Truth bias, make-believe promptlar; CoT, ReAct, Plan-and-Solve, Reflexion, Branch-Solve-Merge; RAG (lexical/neural), snippetizing, greedy prompt assembly, hiyerarşik özetleme; Araçlar, yapılandırılmış çıktı, LLM iş akışları; temperature, stop, logprobs / logit_bias kalibrasyonu; Değerlendirme: example suites, unit vs regression, gold standard, LLM-as-judge, SOMA, A/B, kabul oranı; Güvenlik: kullanıcı içeriği system mesajına konmaz, ChatML, kritik eylemde uygulama katmanında onay; Token bütçesi; İngilizce dışı diller ve BÜYÜK HARF yazımın token maliyeti

### Prompt Engineering using ChatGPT

- **Özet:** ChatGPT/GPT-4 odaklı, başlangıç-orta seviye bir rehber (11 bölüm ve ekler). İyi bir promptun anatomisini (netlik, özgüllük, bağlam, tarafsızlık), prompt stillerini, Rol-Hedef-Bağlam (RGC) yapısını, kısıtları, yaratıcı ve multimodal promptları, hata ayıklamayı, parametreleri, koşullu mantığı, eklentileri ve GPT'leri, gerçek dünya uygulamalarını ve etiği anlatıyor.
- **Siteyle ilgisi:** Yüksek, başlangıç kitlesi için. Başlangıç paketleri ve kullanım alanına göre ayrılmış kütüphane kategorileri için doğrudan örnek kaynağı. RGC yapısı prompt kartı şablonuna, tarafsız dil ilkesi önyargı politikasına temel olur. Zayıf yanları: prompt injection ve maliyet konularını kapsamıyor, tek modele (ChatGPT) odaklanıyor ve eklentilerle ilgili bölümleri dönemsel.
- **Ana konular:** Prompt anatomisi: netlik, özgüllük, bağlam, tarafsızlık; Rol-Hedef-Bağlam (RGC); Soru / emir / bildirim / sohbet stilleri; açık ve kapalı uçlu sorular; Önceki sohbet turları ve kişiselleştirme; Kısıtların birleştirilmesi, etik kısıtlar; Yaratıcı ve multimodal promptlar; Hata ayıklama ve yinelemeli iyileştirme; Temperature, top-p, max tokens; koşullu mantık; dinamik promptlar; Meta-prompt, Prompt Professor, eklentiler ve GPT Builder; Uygulama alanları: müşteri desteği, sosyal medya/pazarlama, eğitim, iş, mühendislik, sağlık; Önyargı ve etik

## Belirsizlikler ve eksikler

- Bulgular, NotebookLM'in yapay zekâyla ürettiği source_describe özetlerine ve her kaynağa ayrı sorulan notebook_query yanıtlarına dayanıyor. Kitapların ham metni okunmadı. Yanıtlardaki alıntılar tek tek doğrulanmadı; yalnızca PE using ChatGPT'nin içindekiler bölümü ve örnek alıntıları görüldü. Araç adı veya sayı gibi ayrıntılar CLAUDE.md'ye girmeden önce kaynaktan teyit edilmeli.
- NotebookLM yanıtlarındaki atıf (citation) metinleri ayrıca incelenmedi.
- AI at the EDGE prompt mühendisliği içermiyor. AI Value Creators ise konuya yalnızca yüzeysel değiniyor (prompt engineering, prompt tuning ve CoT yalnızca adıyla geçiyor). Bu iki kitabın kütüphaneye ve müfredata katkısı sınırlı; sorumlu YZ ve okuryazarlık bağlamında kullanılabilirler.
- Konu bazında boşluklar: prompt injection PE by Google ve PE using ChatGPT'de hiç yok, Building GenAI'da terim olarak geçmiyor (jailbreak ve guardrails ele alınıyor). Token/maliyet konusu PE using ChatGPT'de neredeyse yok. Modeller arası taşınabilirlik AI Value Creators, AI at the EDGE ve PE using ChatGPT'de ele alınmıyor.
- Hiçbir kitap Türkçe prompting, Türkçe model performansı veya Türkçe terminolojiyi ele almıyor. Tek istisna, PE for LLMs'in İngilizce dışı dillerin daha fazla token tükettiğini söyleyen notu. Türkçe terim sözlüğü ve Türkçe test setleri ayrıca hazırlanmalı.
- Topluluk moderasyonu, Q&A kalite kuralları, prompt lisanslama ve atıf (GitHub tarzı paylaşım), oyunlaştırma ile eğitim paketlerinin öğretim ve ölçme-değerlendirme yöntemi kitaplarda yok. Önerilen öğrenme yolu, kitapların bölüm sıralarından sentezlendi. Bu konular çekirdek proje dokümanlarından gelmeli.
- Kitapların çoğu geliştirici veya kurum odaklı (LangChain, LangSmith, Azure). Başlangıç kitlesine doğrudan uygun olanlar esasen PE using ChatGPT ve PE by Google.
- Model ve araç adları döneme bağlı: GPT-3.5/GPT-4, ChatGPT eklentileri (kitabın kendisi eklentilerin kaldırıldığından söz ediyor), belirli LangChain sınıfları ve Azure ürün adları. Web araması yapılmadığı için bunların güncelliği doğrulanmadı.
- Defterde bu 9 kitap dışında başka kaynaklar da var; NotebookLM yanıtlarında 'İstem Mühendisliği Kılavuzu' adı geçti. Bu kaynaklar `core-documents.md`, `brand.md` ve `web-sources.md` dosyalarında inceleniyor.
- Kaynak metinlerde yapay zekâya yönelik bir talimat tespit edilmedi.
