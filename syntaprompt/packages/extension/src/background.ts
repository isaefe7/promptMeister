/**
 * Background service worker.
 * - Toolbar button: toggles the panel; on pages without the content script, injects it first (activeTab).
 * - Keyboard shortcut: "improve the prompt in the chat box".
 * - Prompt Meister: the only place that talks to the network (Prompt Meister's Supabase project, host permission in
 *   the manifest). Content scripts ask for lists and prompts; sign-in and sign-out are accepted only from the
 *   extension's own options page, so a password is never typed into a chat site's page.
 */
import { draftToUpm, fresh, getCommunity, getSaved, listCommunity, listSaved, MEISTER, MeisterError, signIn, signOut, type Session } from './meister.js';

chrome.action.onClicked.addListener(async (tab) => {
  if (tab.id === undefined) return;
  try {
    await chrome.tabs.sendMessage(tab.id, { type: 'syntaprompt:toggle' });
  } catch {
    try {
      await chrome.scripting.executeScript({ target: { tabId: tab.id }, files: ['content.js'] });
      await chrome.tabs.sendMessage(tab.id, { type: 'syntaprompt:toggle' });
    } catch {
      // chrome:// pages, the Web Store and similar pages do not allow scripts.
    }
  }
});

/** Keyboard shortcut (manifest "commands"): improve the prompt in the chat box of the active tab. */
chrome.commands.onCommand.addListener(async (command, tab) => {
  if (command !== 'improve-prompt' || tab?.id === undefined) return;
  try {
    await chrome.tabs.sendMessage(tab.id, { type: 'syntaprompt:improve' });
  } catch {
    // no content script on this page (not a chat site): nothing to improve
  }
});

// ---------- Prompt Meister ----------

const SESSION = 'meister-session';

async function session(): Promise<Session | undefined> {
  const s = (await chrome.storage.local.get(SESSION))[SESSION] as Session | undefined;
  if (!s || !MEISTER) return undefined;
  try {
    const next = await fresh(MEISTER, s);
    if (next !== s) await chrome.storage.local.set({ [SESSION]: next });
    return next;
  } catch (err) {
    // A refused refresh token means the session is over; a network error keeps it for the next try.
    if (err instanceof MeisterError && err.code === 'auth') await chrome.storage.local.remove(SESSION);
    throw err;
  }
}

const fromOptionsPage = (sender: chrome.runtime.MessageSender) =>
  sender.id === chrome.runtime.id && !sender.tab && (sender.url ?? '').startsWith(chrome.runtime.getURL('options.html'));

type Request =
  | { type: 'meister:status' }
  | { type: 'meister:list'; source: 'community' | 'saved' }
  | { type: 'meister:get'; source: 'community' | 'saved'; id: string }
  | { type: 'meister:open-options' }
  | { type: 'meister:login'; email: string; password: string }
  | { type: 'meister:logout' };

async function handle(msg: Request, sender: chrome.runtime.MessageSender): Promise<unknown> {
  if (msg.type === 'meister:open-options') {
    await chrome.runtime.openOptionsPage();
    return { ok: true };
  }
  if (!MEISTER) throw new MeisterError('config');
  switch (msg.type) {
    case 'meister:status': {
      const s = (await chrome.storage.local.get(SESSION))[SESSION] as Session | undefined;
      return { configured: true, email: s?.email ?? null };
    }
    case 'meister:list': {
      if (msg.source === 'community') return listCommunity(MEISTER);
      const s = await session();
      if (!s) throw new MeisterError('auth');
      return listSaved(MEISTER, s);
    }
    case 'meister:get': {
      const s = msg.source === 'saved' ? await session() : undefined;
      if (msg.source === 'saved' && !s) throw new MeisterError('auth');
      const row = msg.source === 'community' ? await getCommunity(MEISTER, msg.id) : await getSaved(MEISTER, s!, msg.id);
      if (!row) throw new MeisterError('invalid');
      const upm = draftToUpm(row.draft, row.title);
      if (!upm) throw new MeisterError('invalid');
      return { title: row.title, upm };
    }
    case 'meister:login': {
      if (!fromOptionsPage(sender)) throw new MeisterError('auth');
      const s = await signIn(MEISTER, String(msg.email ?? '').trim(), String(msg.password ?? ''));
      await chrome.storage.local.set({ [SESSION]: s });
      return { email: s.email };
    }
    case 'meister:logout': {
      if (!fromOptionsPage(sender)) throw new MeisterError('auth');
      const s = (await chrome.storage.local.get(SESSION))[SESSION] as Session | undefined;
      if (s) await signOut(MEISTER, s);
      await chrome.storage.local.remove(SESSION);
      return { ok: true };
    }
  }
}

chrome.runtime.onMessage.addListener((msg: unknown, sender, reply) => {
  const type = (msg as { type?: string })?.type;
  if (typeof type !== 'string' || !type.startsWith('meister:')) return false;
  handle(msg as Request, sender)
    .then((data) => reply({ ok: true, data }))
    .catch((err) => reply({ ok: false, error: err instanceof MeisterError ? err.code : 'server' }));
  return true; // reply is sent asynchronously
});
