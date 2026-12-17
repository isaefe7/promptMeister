import { expect, it } from 'vitest';
import { buildTarget } from './build-env.mjs';
import { readFileSync } from 'node:fs';
import { OTP_LENGTH } from '../src/lib/auth-validation';

const settings = { PUBLIC_SUPABASE_URL: 'https://example.supabase.co', PUBLIC_SUPABASE_ANON_KEY: 'sb_publishable_example' };
it('isolates pull requests, local builds and branch previews from production', () => {
  for (const env of [{}, { CI: 'true' }, { WORKERS_CI_BRANCH: 'preview' }]) {
    expect(buildTarget({ ...settings, ...env })).toMatchObject({ url: '', key: '' });
  }
});
it('rejects incomplete production connections', () => {
  expect(() => buildTarget({ WORKERS_CI_BRANCH: 'main' })).toThrow();
  expect(() => buildTarget({ WORKERS_CI: '1' })).toThrow();
  expect(buildTarget({ ...settings, WORKERS_CI_BRANCH: 'main' }).url).toBe(settings.PUBLIC_SUPABASE_URL);
});
it('refuses privileged keys before a browser bundle can include them', () => {
  const production = { ...settings, WORKERS_CI_BRANCH: 'main' };
  const token = (role: string) => 'eyJ0.' + Buffer.from(JSON.stringify({ role })).toString('base64url') + '.test';
  for (const key of ['sb_secret_test', token('service_role'), token('authenticated'), 'unknown']) {
    expect(() => buildTarget({ ...production, PUBLIC_SUPABASE_ANON_KEY: key })).toThrow();
  }
  expect(buildTarget({ ...production, PUBLIC_SUPABASE_ANON_KEY: token('anon') }).mode).toBe('production');
});
it('allows an explicit local database only on loopback', () => {
  const local = { PM_DEV_SUPABASE_URL: 'http://127.0.0.1:54321', PM_DEV_SUPABASE_ANON_KEY: 'dev' };
  expect(buildTarget(local).url).toBe(local.PM_DEV_SUPABASE_URL);
  expect(() => buildTarget({ ...local, PM_DEV_SUPABASE_URL: settings.PUBLIC_SUPABASE_URL })).toThrow();
  expect(buildTarget({ ...local, WORKERS_CI_BRANCH: 'demo' }).url).toBe('');
});
it('keeps both signup email instructions consistent with the OTP form', () => {
  const html = readFileSync('supabase/templates/confirm-signup.html', 'utf8');
  expect(html).toContain('{{ .Token }}');
  expect(html.split('<table')[0]).not.toContain('.Token');
  expect(html).toContain(OTP_LENGTH + ' haneli');
  expect(html).toContain(OTP_LENGTH + '-digit');
});
