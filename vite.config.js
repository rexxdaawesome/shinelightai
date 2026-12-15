import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { viteSingleFile } from 'vite-plugin-singlefile';
import { readFileSync, writeFileSync } from 'node:fs';

// Some hosts refuse a page holding a raw U+FFFD character. The bundle has one
// inside a JS string, so write it as the � escape, which is the same string.
const escapeReplacementChar = () => ({
  name: 'escape-replacement-char',
  apply: 'build',
  closeBundle() {
    const file = 'dist/index.html';
    const html = readFileSync(file, 'utf8');
    if (html.includes('�')) writeFileSync(file, html.replaceAll('�', '\\uFFFD'));
  }
});

export default defineConfig({
  plugins: [react(), viteSingleFile(), escapeReplacementChar()],
  build: { chunkSizeWarningLimit: 2000 }
});
