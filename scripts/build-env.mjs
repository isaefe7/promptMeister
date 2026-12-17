// @ts-check
/** @param {Record<string, string | undefined>} env */
export function buildTarget(env) {
  const branch = env.WORKERS_CI_BRANCH;
  if (env.WORKERS_CI && !branch) throw new Error('Missing Workers build branch');
  const production = branch === 'main';
  const local = !branch && !env.CI;
  const url = production ? env.PUBLIC_SUPABASE_URL : local ? env.PM_DEV_SUPABASE_URL : '';
  const key = production ? env.PUBLIC_SUPABASE_ANON_KEY : local ? env.PM_DEV_SUPABASE_ANON_KEY : '';
  if (!production && !url && !key) return { mode: local ? 'local' : 'preview', url: '', key: '' };
  if (!url || !key?.trim() || key.startsWith('BURAYA_')) throw new Error('Incomplete Supabase build configuration');
  // Refuse server credentials before Vite can inline them in public assets.
  const clientKey = key.trim();
  if (clientKey.startsWith('sb_secret_')) throw new Error('Server key cannot be bundled');
  if (clientKey.startsWith('eyJ')) {
    const claims = JSON.parse(Buffer.from(clientKey.split('.')[1] ?? '', 'base64url').toString());
    if (claims.role !== 'anon') throw new Error('Expected an anonymous client JWT');
  } else if (production && !/^sb_publishable_[A-Za-z0-9_-]+$/.test(clientKey)) {
    throw new Error('Expected a publishable Supabase key');
  }
  const target = new URL(url);
  if (target.username || target.password) throw new Error('Unexpected URL credentials');
  if (production ? target.protocol !== 'https:' : !['localhost', '127.0.0.1'].includes(target.hostname)) {
    throw new Error('Expected HTTPS for production or a local Supabase instance for development');
  }
  return { mode: production ? 'production' : 'local', url: target.origin, key: key.trim() };
}
