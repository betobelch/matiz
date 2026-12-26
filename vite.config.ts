import { readFileSync } from 'node:fs';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// O preview local usa a mesma CSP da hospedagem: um bloqueio aparece nos testes.
const csp = /Content-Security-Policy: (.+)/.exec(readFileSync('public/_headers', 'utf8'))![1]!;

export default defineConfig(({ mode }) => ({
  // Caminhos relativos: o mesmo build funciona na raiz de um domínio ou numa subpasta.
  base: './',
  plugins: [react()],
  preview: { headers: { 'Content-Security-Policy': csp } },
  worker: { format: 'es' },
  // "vite build --mode perf" liga o React Profiler no build de produção (scripts/medir.mjs).
  resolve: mode === 'perf' ? { alias: { 'react-dom/client': 'react-dom/profiling' } } : undefined,
  // Sem arquivos embutidos em data: a CSP só aceita fontes do próprio domínio.
  build: { assetsInlineLimit: 0, outDir: mode === 'perf' ? 'dist-perf' : 'dist', target: 'es2023' },
}));
