#!/usr/bin/env node
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { main } from './main.js';

const controller = new AbortController();
process.once('SIGINT', () => controller.abort(new Error('cancelled')));

process.exitCode = await main(process.argv.slice(2), {
  stdout: (t) => process.stdout.write(t),
  stderr: (t) => process.stderr.write(t),
  read: (p) => readFileSync(p === '-' ? 0 : p, 'utf8'),
  write: (p, c) => writeFileSync(p, c, 'utf8'),
  exists: (p) => existsSync(p),
  env: process.env,
  signal: controller.signal,
});
