import { createHash } from 'node:crypto';
import { readdirSync, readFileSync } from 'node:fs';
import { defineConfig } from 'vite';
// Changes whenever any recording changes, so browsers never play an old cached voice.
const hash = createHash('sha1'); for (const f of readdirSync(new URL('./public/voices/', import.meta.url)).sort()) hash.update(f).update(readFileSync(new URL(`./public/voices/${f}`, import.meta.url)));
const VOICES = hash.digest('hex').slice(0, 8);

export default defineConfig({
  define: { __VOICES__: JSON.stringify(VOICES) }, base: './', build: { target: 'es2022', assetsInlineLimit: 0, chunkSizeWarningLimit: 1200 } });
