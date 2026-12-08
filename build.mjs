import { build } from 'esbuild';
import { mkdir, copyFile } from 'node:fs/promises';

const out = 'dist/Parkour.jsplugin';
await mkdir(out, { recursive: true });

await build({
  entryPoints: ['src/main.jsx'],
  outfile: out + '/main.mjs',
  bundle: true,
  platform: 'neutral',
  format: 'esm',
  target: 'es2022',
  define: { 'process.env.NODE_ENV': '"production"' },
});

await copyFile('plugin.yml', out + '/plugin.yml');
