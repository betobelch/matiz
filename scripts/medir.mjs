// Mede o arraste de controles. Uso: npm run medir, sem outros programas pesados abertos.
// Os quadros vêm do build de produção. Os tempos do React vêm de um build igual com o
// Profiler ligado, que fica mais lento por registrar cada componente.
import { cpus } from 'node:os';
import { chromium } from '@playwright/test';
import { preview } from 'vite';

const SEGUNDOS = 3;
const servir = (outDir, port) =>
  preview({ build: { outDir }, preview: { port, strictPort: true }, logLevel: 'error' });
const servidores = [await servir('dist', 4175), await servir('dist-perf', 4176)];
const navegador = await chromium.launch({ channel: process.env.CI ? undefined : 'chrome' });
const quantil = (v, q) =>
  [...v].sort((a, b) => a - b)[Math.min(v.length - 1, Math.floor(v.length * q))];

async function arrastar(porta, { preparar, controle, vertical }, lentidao) {
  const pagina = await navegador.newPage({ viewport: { width: 1440, height: 900 } });
  await pagina.goto(`http://localhost:${porta}/`);
  await preparar?.(pagina);
  const alvo = controle(pagina);
  await alvo.scrollIntoViewIfNeeded();
  const caixa = await alvo.boundingBox();
  if (lentidao > 1) {
    const cdp = await pagina.context().newCDPSession(pagina);
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: lentidao });
  }
  await pagina.waitForTimeout(500);
  const x = caixa.x + caixa.width / 2;
  const y = caixa.y + caixa.height / 2;
  await pagina.mouse.move(x, y);
  await pagina.mouse.down();
  await pagina.evaluate(() => {
    if (window.medidas) window.medidas.length = 0;
    window.quadros = [];
    let antes = performance.now();
    const contar = (t) => {
      window.quadros.push(t - antes);
      antes = t;
      window.quadro = requestAnimationFrame(contar);
    };
    window.quadro = requestAnimationFrame(contar);
  });
  const fim = Date.now() + SEGUNDOS * 1000;
  for (let i = 0; Date.now() < fim; i++) {
    const onda = Math.sin(i / 25);
    await pagina.mouse.move(
      vertical ? x : x + onda * caixa.width * 0.4,
      vertical ? y + onda * 25 : y,
    );
  }
  const r = await pagina.evaluate(() => {
    cancelAnimationFrame(window.quadro);
    return { react: (window.medidas ?? []).map((m) => m.ms), quadros: window.quadros.slice(2) };
  });
  await pagina.mouse.up();
  await pagina.close();
  return r;
}

const matiz = (p) => p.getByRole('slider', { name: 'Matiz', exact: true });
const CENARIOS = [
  { nome: 'Matiz da cor base, com a prévia aberta', controle: matiz },
  {
    nome: 'Ponto da curva, com a prévia aberta',
    controle: (p) => p.getByRole('slider', { name: 'Luminosidade no tom 500' }),
    vertical: true,
  },
  {
    nome: 'Matiz da cor base, com a matriz aberta',
    controle: matiz,
    preparar: async (p) => {
      await p.getByRole('tab', { name: 'Contraste' }).click();
      await p.getByRole('heading', { name: 'Matriz de contraste' }).waitFor();
    },
  },
];

console.log(`${cpus()[0].model.trim()}, Chrome ${navegador.version()}, ${SEGUNDOS} s por medida\n`);
console.log(
  '| Cenário | CPU | Quadros por segundo | Quadro p95 (ms) | React, mediana (ms) | React, p95 (ms) |',
);
console.log('| --- | --- | --- | --- | --- | --- |');
const n = (v) => v.toFixed(1).replace('.', ',');
for (const lentidao of [1, 4]) {
  for (const c of CENARIOS) {
    const { quadros } = await arrastar(4175, c, lentidao);
    const { react } = await arrastar(4176, c, lentidao);
    const fps = 1000 / (quadros.reduce((a, b) => a + b, 0) / quadros.length);
    console.log(
      `| ${c.nome} | ${lentidao === 1 ? 'normal' : `${lentidao}x mais lenta`} | ${n(fps)} | ${n(quantil(quadros, 0.95))} | ${n(quantil(react, 0.5))} | ${n(quantil(react, 0.95))} |`,
    );
  }
}
await navegador.close();
await Promise.all(servidores.map((s) => s.close()));
