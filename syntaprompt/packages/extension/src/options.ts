/** Options page: Prompt Meister sign-in/out (an extension page, never a chat site) and the panel settings. */
import { messages, resolveLang, type LangSetting, type Messages } from './i18n.js';
import { Store } from './store.js';

type Reply<T> = { ok: true; data: T } | { ok: false; error: string };
const send = <T>(msg: object) => chrome.runtime.sendMessage(msg) as Promise<Reply<T>>;
const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;

let t: Messages['options'] = messages(resolveLang('auto')).options;
let floatText = messages(resolveLang('auto')).floatToggle;

/** Puts the page's text in the chosen language. */
function translate(lang: LangSetting) {
  const m = messages(resolveLang(lang));
  t = m.options;
  floatText = m.floatToggle;
  document.documentElement.lang = resolveLang(lang);
  document.title = t.title;
  document.querySelectorAll<HTMLElement>('[data-i18n]').forEach((el) => {
    const key = el.dataset.i18n!;
    el.textContent = key === 'floatToggle' ? floatText : String(t[key as keyof typeof t] ?? el.textContent);
  });
}

const status = (text: string, kind: 'ok' | 'error' | '' = '') => {
  const el = $('account-status');
  el.textContent = text;
  el.className = kind;
};

async function refresh() {
  const r = await send<{ configured: boolean; email: string | null }>({ type: 'meister:status' });
  if (!r.ok) {
    $('not-configured').hidden = false;
    return;
  }
  $('signed-in').hidden = !r.data.email;
  $('login').hidden = !!r.data.email;
  $('email').textContent = r.data.email ?? '';
}

$('login').addEventListener('submit', async (e) => {
  e.preventDefault();
  const button = $('login').querySelector('button')!;
  button.disabled = true;
  status(t.signingIn);
  const r = await send<{ email: string }>({
    type: 'meister:login',
    email: $<HTMLInputElement>('login-email').value,
    password: $<HTMLInputElement>('login-password').value,
  });
  button.disabled = false;
  $<HTMLInputElement>('login-password').value = '';
  if (r.ok) status(t.signedIn, 'ok');
  else status(t.errors[r.error] ?? t.loginFailed, 'error');
  await refresh();
});

$('logout').addEventListener('click', async () => {
  await send({ type: 'meister:logout' });
  status(t.signedOut, 'ok');
  await refresh();
});

const store = new Store();
const float = $<HTMLInputElement>('float');
const lang = $<HTMLSelectElement>('lang');
void store.settings().then((s) => {
  float.checked = s.floatButton;
  lang.value = s.lang;
  translate(s.lang);
});
float.addEventListener('change', () => void store.saveSettings({ floatButton: float.checked }));
lang.addEventListener('change', () => {
  const value = lang.value as LangSetting;
  translate(value);
  void store.saveSettings({ lang: value });
});

void refresh();
