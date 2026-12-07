# Prompt testi (kanıt kaydı)

Prompt Kütüphanesi'ndeki bir kartı bir modelde birkaç kez çalıştırır ve gönderilen promptu, model sürümünü, ayarları ve her çıktıyı `src/content/prompt-tests/` altına bir kanıt dosyası olarak yazar. Hükmü siz verirsiniz; hükümsüz (`pending`) dosya sitede görünmez. Tasarım: `docs/superpowers/specs/2026-12-07-prompt-test-evidence-design.md`.

Hiçbir şey kendiliğinden çalışmaz: zamanlayıcı ya da CI işi yoktur, test yalnızca komutu yazdığınızda yapılır.

## Kurulum

1. `.env.prompt-test.example` dosyasını `.env.prompt-test` adıyla kopyalayın ve yalnızca kullandığınız sağlayıcıların anahtarlarını girin (`OPENAI_API_KEY`, `ANTHROPIC_API_KEY`, `GEMINI_API_KEY`). Dosya git'e girmez, site derlemesi onu okumaz, betik anahtarları yazdırmaz ve dosyaya kaydetmez.
2. Yerel açık model için [Ollama](https://ollama.com) kurup modeli indirin (`ollama pull <model>`); anahtar gerekmez. Ollama başka bir adreste çalışıyorsa `OLLAMA_HOST` girin.

## Kullanım

```
npm run prompt-test -- <kart-anahtarı> --model <sağlayıcı>:<model-kimliği> [--locale tr|en] [--runs 3] [--dry-run] [--yes]
```

- `<kart-anahtarı>`: kartın Türkçe dosya adı, ör. `problemi-adim-adim-coz`. `--locale en` aynı kartın İngilizce hâlini test eder (iki dil ayrı test edilir).
- `--model`: `openai:…`, `anthropic:…`, `gemini:…` ya da `ollama:…`. Model kimliğini her seferinde siz yazarsınız.
- `--runs`: 2–10, varsayılan 3.
- `--dry-run`: hiçbir istek göndermeden gönderilecek promptu, ayarları ve çağrı sayısını gösterir (anahtar gerekmez).
- Gerçek çalıştırmadan önce özet gösterilir ve `y` beklenir; `--yes` bu soruyu atlar.

Ayarlar her modelde aynıdır: `temperature 0.7`, en çok `4096` çıktı token'ı. Bir model bir ayarı reddederse (ör. bazı modeller `temperature` kabul etmez) betik onu çıkarıp yeniden dener ve kayda gerçekte gönderileni yazar. Herhangi bir çalıştırma başarısız olursa dosya yazılmaz.

## Hüküm ve yayın

1. Yazılan dosyayı açın, `input` ve `runs[].output` alanlarını okuyun.
2. `verdict` alanını `ok` (çalıştı), `sometimes-ok` (bazen çalıştı) ya da `not-ok` (çalışmadı) yapın; isterseniz `notes` alanına kısa bir not yazın. Çıktıları elle düzenlemeyin.
3. Dosyayı commit edin. Sayfada test tablosu, girdi ve tüm çıktılar görünür; kart "Test edildi" rozetini alır (başarısız sonuç da rozet alır, sonuç yanında yazılır).

Kartın prompt metni sonradan değişirse eski testler "promptun önceki bir sürümüyle yapıldı" diye işaretlenir ve rozete sayılmaz; kartı yeniden test edin. Model güncellendiğinde de yeniden test edin.
