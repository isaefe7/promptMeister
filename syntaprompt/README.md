# SyntaPrompt

> Prompt Meister deposunun içinde bağımsız bir pnpm çalışma alanı (26.12.2026'da `isaefe7/SyntaPrompt` deposundan taşındı).
> Komutları bu klasörde çalıştırın. `packages/core` ya da `packages/compiler` değişince depo kökünde
> `node scripts/sync-syntaprompt.mjs` ile sitedeki kopyayı güncelleyin.

Doğal dildeki promptları taşınabilir, model için optimize edilmiş `.upm` dosyalarına derleyen açık standart ve araç seti.

- Entropi tabanlı semantik sıkıştırma
- AST / Ara Temsil (IR) tabanlı yapısal derleme
- Çapraz model uyarlama (Claude, GPT, Gemini, DeepSeek, açık kaynak modeller)

Plan ve ilerleme: [ROADMAP.md](ROADMAP.md)

## Web uygulaması

```bash
pnpm install && pnpm --filter @syntaprompt/web dev      # http://localhost:5173
pnpm --filter @syntaprompt/web build                     # statik dosyalar: packages/web/dist
```

Prompt yaz → cümlelerin hangi bileşene gittiğini renkli gör → hedef modeli ve sıkıştırmayı seç → kopyala veya indir
(`.upm`, `.upm.md`, derlenmiş metin, API mesajları). Bağlam/maliyet paneli token sayılarını gösterir; fiyatları sen girersin.
Değişken değerleri yalnızca tarayıcının IndexedDB'sinde durur; derlenmiş sayfa CSP ile hiçbir yere bağlanamaz (`connect-src 'none'`).

## MCP sunucusu

Bir klasördeki `.upm` dosyalarını Claude Desktop, Claude Code, Cursor veya VS Code'da prompt olarak sunar
(değişkenler = argümanlar, çıktı hedef modele derlenmiş). Kurulum: [packages/mcp/README.md](packages/mcp/README.md).

## Tarayıcı eklentisi

ChatGPT, Claude veya Gemini sayfasına bir `.upm` bırak → değişkenleri doldur → o sitenin modeline derlenmiş prompt
sohbet kutusuna girer. Kurulum: [packages/extension/README.md](packages/extension/README.md).

## Topluluk kayıt defteri

Prompt Meister Laboratuvarı'nda paylaşılıp yönetici onayından geçen promptların bir adresi (`@yazar/slug`) ve
numaralı sürümleri var. `upm search özet` ile aranır, `upm pull @yazar/slug` ile `.upm` olarak indirilir; MCP
sunucusunda `registry_search` / `registry_pull`. Ayrıntı: [packages/registry/README.md](packages/registry/README.md).

## Hızlı başlangıç

```bash
pnpm install && pnpm build
node packages/cli/dist/bin.js parse prompt.txt -o prompt.upm
node packages/cli/dist/bin.js compile prompt.upm -t claude
node packages/cli/dist/bin.js run examples/destek-talebi.upm --url http://localhost:11434/v1 --model qwen2.5:7b \
  --var talep="Ürünü iade etmek istiyorum" --var urun=Notik
```

Paketler: `packages/core` (format, doğrulama, şablon), `packages/compiler` (ayrıştırıcı, transpiler, sıkıştırma, LLM ayrıştırıcı, workflow çalıştırıcısı `runWorkflow`),
`packages/cli` (`upm` komutu), `packages/registry` (Topluluk kayıt defteri istemcisi), `packages/web` (web uygulaması), `packages/mcp` (MCP sunucusu), `packages/extension` (tarayıcı eklentisi), `packages/eval` (değerlendirme), `services/compressor` (entropi sıkıştırma servisi).
