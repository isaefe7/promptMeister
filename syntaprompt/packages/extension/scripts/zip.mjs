/** Packs dist/ into syntaprompt-extension-<version>.zip (for "Load unpacked" after unzipping, or a store upload). */
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const here = (p) => fileURLToPath(new URL(p, import.meta.url));
const { version } = JSON.parse(readFileSync(here('../dist/manifest.json'), 'utf8'));
const out = here(`../syntaprompt-extension-${version}.zip`);
execFileSync('python3', ['-c', `
import os, sys, zipfile
src, out = sys.argv[1], sys.argv[2]
with zipfile.ZipFile(out, 'w', zipfile.ZIP_DEFLATED) as z:
    for root, _, files in os.walk(src):
        for f in sorted(files):
            p = os.path.join(root, f)
            z.write(p, os.path.relpath(p, src))
`, here('../dist'), out]);
console.log(out);
