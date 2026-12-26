# @syntaprompt/extension

Chrome / Edge extension (Manifest V3) for ChatGPT, Claude and Gemini.

## What it does

- **Improve the prompt in the chat box.** While you type, an "{ } Improve" button sits at the top-right corner of
  the message box (or press **Alt+Shift+P**). The panel shows which parts your prompt has (role, task, context,
  constraints, examples, output format), gives a tip for each missing one, and rewrites the prompt in the layout
  of the site's model. **Replace the box text** replaces the text in the box; **Undo** puts your text back;
  **Keep as module** keeps it in the recent list. You still press send yourself.
- **Drop a `.upm` file** on the page: the panel opens with the module's variables, the site's model preselected,
  and **Insert into chat** puts the compiled prompt into the box. Hold **Alt** while dropping to attach the file instead.
- **Prompt Meister:** the panel lists approved Community prompts and, after you sign in, the prompts you saved in
  the Prompt Meister Lab; opening one loads it like a module.
- **Diagnostics:** shows how the extension found the message box on this page, with a test insert and
  a report to copy. The report never contains what you typed, only its length.

- **English and Turkish.** The panel, the button and the options page follow the browser's language (Turkish for
  `tr`, English otherwise); **Options → Language** picks one.

## Privacy and permissions

- Permissions: `storage`, `activeTab`, `scripting`, and a host permission for Prompt Meister's Supabase project
  only. The content script runs on the three chat sites; on other pages it is injected when you click the button.
- Network: only the background service worker makes requests, and only to Prompt Meister's Supabase project, and
  only when you open the Prompt Meister lists or sign in. Nothing you type in a chat box is sent anywhere by the
  extension. The publishable key in the build is public by design (the website ships it too); Row Level Security
  decides what it can read.
- Sign-in happens on the extension's own options page (right-click the toolbar icon → Options). The background
  refuses sign-in from any other sender, so a password is never typed into a chat site's page. E-mail and
  password accounts only, for now; accounts made with Google or GitHub can still use the Community list.
- `chrome.storage.local` keeps recent modules, variable values (sensitive ones only when you tick the box), the
  settings, and the Prompt Meister session. Web pages cannot read it.
- The panel and the button live in closed shadow roots. Keystrokes in the panel do not reach the page.

## Build and load

```bash
pnpm --filter @syntaprompt/extension build      # → packages/extension/dist
pnpm --filter @syntaprompt/extension zip        # → packages/extension/syntaprompt-extension-<version>.zip
```

Chrome: `chrome://extensions` → Developer mode → Load unpacked → `dist` (or the unzipped folder).
Edge: `edge://extensions`, same steps. Shortcut: `chrome://extensions/shortcuts`.

To build against another Supabase project: `MEISTER_URL=… MEISTER_KEY=… pnpm build`; set both empty to build
without Prompt Meister.

## Tests

```bash
pnpm test    # unit tests (happy-dom)
pnpm e2e     # dev build + real Chromium: a local chat-like page with a strict CSP (drop, fill, insert, improve,
             # undo, diagnostics) and the real Prompt Meister project without credentials (Community list,
             # saved prompts asking to sign in, a wrong password refused, a page unable to trigger sign-in)
```

## When a site does not work

Chat sites change their markup. The message box selectors live in `src/sites.ts`; when none matches, the
extension uses the box you last clicked, then the largest visible editable box. Open the panel → **Tanılama**,
click into the message box first, then copy the report and send it with the site's name.
