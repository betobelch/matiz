// Gera examples/ com o mesmo código que o app usa para exportar.
import { mkdirSync, writeFileSync } from 'node:fs';
import { createServer } from 'vite';

const vite = await createServer({
  server: { middlewareMode: true },
  appType: 'custom',
  logLevel: 'error',
});
const { FORMATOS } = await vite.ssrLoadModule('/src/features/exportacao/formatos.ts');
const { paletaExemplo } = await vite.ssrLoadModule('/src/estado/exemplo.ts');
const { montarSistema } = await vite.ssrLoadModule('/packages/cor/src/index.ts');
const paleta = paletaExemplo();
mkdirSync('examples', { recursive: true });
for (const f of FORMATOS) {
  writeFileSync(`examples/${f.arquivo}`, f.gerar(paleta.nome, montarSistema(paleta), {}));
  console.log(`examples/${f.arquivo}`);
}
await vite.close();
