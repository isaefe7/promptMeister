import { describe, expect, it } from 'vitest';
import { connectionState } from './connections';

const user = (...providers: string[]) => ({
  identities: providers.map(provider => ({ provider, id: provider, identity_id: provider, user_id: 'test' })),
  email: 'example@example.org',
  email_confirmed_at: '2026-01-01',
});

describe('linked accounts', () => {
  it('locks the only sign-in method', () => {
    expect(connectionState(user('google'), 'google').locked).toBe(true);
    expect(connectionState(user('github', 'phone'), 'github').locked).toBe(true);
  });
  it('requires a confirmed email alternative', () => {
    const account = user('google', 'email');
    expect(connectionState({ ...account, email_confirmed_at: undefined }, 'google').locked).toBe(true);
    expect(connectionState(account, 'google').locked).toBe(false);
  });
  it('allows a second social provider and finds the correct identity', () => {
    const state = connectionState(user('github', 'google'), 'google');
    expect(state.locked).toBe(false);
    expect(state.identity?.provider).toBe('google');
  });
  it('does not use duplicates or stale metadata as alternatives', () => {
    const stale = { ...user('google', 'google'), app_metadata: { providers: ['google', 'email'] } };
    expect(connectionState(stale, 'google').locked).toBe(true);
    expect(connectionState(stale, 'github').identity).toBeUndefined();
  });
});
