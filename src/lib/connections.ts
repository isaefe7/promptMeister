import type { User } from '@supabase/supabase-js';

// Count only alternative methods supported by the application, never stale provider metadata.
export function connectionState(user: Pick<User, 'identities' | 'email' | 'email_confirmed_at'>, provider: string) {
  const identities = user.identities ?? [];
  const identity = identities.find(item => item.provider === provider);
  const alternative = identities.some(item => item.provider !== provider && (
    item.provider === 'google' || item.provider === 'github' ||
    (item.provider === 'email' && user.email && user.email_confirmed_at)
  ));
  return { identity, locked: Boolean(identity && !alternative) };
}
