// Copied from SyntaPrompt by scripts/sync-syntaprompt.mjs. Do not edit; change SyntaPrompt and sync.
import { BUILTIN_PROFILES } from './profiles.js';
import type { TargetProfile } from './types.js';

const registry = new Map<string, TargetProfile>(BUILTIN_PROFILES.map((p) => [p.id, p]));

export function getProfile(id: string): TargetProfile {
  const p = registry.get(id);
  if (!p) throw new Error(`Unknown target "${id}". Known: ${[...registry.keys()].join(', ')}.`);
  return p;
}

export function listProfiles(): TargetProfile[] {
  return [...registry.values()];
}

/** Adds or replaces a profile (e.g. a new model loaded from JSON). */
export function registerProfile(profile: TargetProfile): void {
  registry.set(profile.id, profile);
}
