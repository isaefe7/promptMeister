/**
 * Extension storage (chrome.storage.local: private to the extension, not readable by web pages).
 * Holds the recent modules and the variable vault.
 */
export interface RecentModule {
  id: string;
  name: string;
  source: string;
  usedAt: number;
}

export interface Area {
  get(keys: string[]): Promise<Record<string, unknown>>;
  set(items: Record<string, unknown>): Promise<void>;
  remove(keys: string[]): Promise<void>;
  onChanged?: { addListener(cb: (changes: Record<string, { newValue?: unknown }>) => void): void };
}
import type { LangSetting } from './i18n.js';

const RECENT = 'recent';
const SETTINGS = 'settings';

export interface Settings {
  /** Show the "improve" button next to the chat box. */
  floatButton: boolean;
  /** UI language; "auto" follows the browser. */
  lang: LangSetting;
}

export const DEFAULT_SETTINGS: Settings = { floatButton: true, lang: 'auto' };
const vaultKey = (id: string) => `vault:${id}`;
const MAX_RECENT = 12;

export class Store {
  constructor(private readonly area: Area = chrome.storage.local) {}

  async recent(): Promise<RecentModule[]> {
    return ((await this.area.get([RECENT]))[RECENT] as RecentModule[] | undefined) ?? [];
  }

  async remember(m: Omit<RecentModule, 'usedAt'>, now = Date.now()): Promise<void> {
    const list = (await this.recent()).filter((r) => r.id !== m.id);
    await this.area.set({ [RECENT]: [{ ...m, usedAt: now }, ...list].slice(0, MAX_RECENT) });
  }

  async forget(id: string): Promise<void> {
    await this.area.set({ [RECENT]: (await this.recent()).filter((r) => r.id !== id) });
    await this.area.remove([vaultKey(id)]);
  }

  async values(id: string): Promise<Record<string, string>> {
    return ((await this.area.get([vaultKey(id)]))[vaultKey(id)] as Record<string, string> | undefined) ?? {};
  }

  async saveValues(id: string, values: Record<string, string>): Promise<void> {
    const kept = Object.fromEntries(Object.entries(values).filter(([, v]) => v !== ''));
    if (Object.keys(kept).length) await this.area.set({ [vaultKey(id)]: kept });
    else await this.area.remove([vaultKey(id)]);
  }

  async settings(): Promise<Settings> {
    return { ...DEFAULT_SETTINGS, ...((await this.area.get([SETTINGS]))[SETTINGS] as Partial<Settings> | undefined) };
  }

  async saveSettings(patch: Partial<Settings>): Promise<Settings> {
    const next = { ...(await this.settings()), ...patch };
    await this.area.set({ [SETTINGS]: next });
    return next;
  }

  /** Called when the settings change in another tab or in the panel. */
  onSettings(cb: (s: Settings) => void): void {
    this.area.onChanged?.addListener((changes) => {
      if (changes[SETTINGS]) cb({ ...DEFAULT_SETTINGS, ...(changes[SETTINGS].newValue as Partial<Settings> | undefined) });
    });
  }
}
