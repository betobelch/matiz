// Grava docs/matiz.gif usando a ferramenta de verdade. Uso: npm run build && npm run gif
import { chromium } from '@playwright/test';
import sharp from 'sharp';
import { preview } from 'vite';

const L = 1440;
const A = 900;
const servidor = await preview({ preview: { port: 4177 }, logLevel: 'error' });
const navegador = await chromium.launch({ channel: process.env.CI ? undefined : 'chrome' });
const p = await navegador.newPage({ viewport: { width: L, height: A }, locale: 'pt-BR' });
await p.goto('http://localhost:4177/');
await p.evaluate(() => document.fonts.ready);
const quadros = [];
const tempos = [];
const foto = async (ms) => {
  quadros.push(
    await sharp(await p.screenshot())
      .resize(960)
      .removeAlpha()
      .raw()
      .toBuffer(),
  );
  tempos.push(ms);
};
const arrastar = async (alvo, passos, dx, dy) => {
  await alvo.scrollIntoViewIfNeeded();
  const c = await alvo.boundingBox();
  const [x, y] = [c.x + c.width / 2, c.y + c.height / 2];
  await p.mouse.move(x, y);
  await p.mouse.down();
  for (let i = 1; i <= passos; i++) {
    await p.mouse.move(x + (dx * i) / passos, y + (dy * i) / passos);
    await foto(70);
  }
  await p.mouse.up();
  await foto(700);
};
await foto(1200);
await arrastar(p.getByRole('slider', { name: 'Matiz', exact: true }), 16, 40, 0);
await arrastar(p.getByRole('slider', { name: 'Luminosidade no tom 500' }), 8, 0, -22);
await p.getByText('Escuro', { exact: true }).click();
await foto(1100);
await p.getByText('Produto', { exact: true }).click();
await p.getByTestId('previa').getByText('Adicionar ao carrinho').click();
await foto(1400);
await p.getByRole('tab', { name: 'Contraste' }).click();
await p.getByRole('heading', { name: 'Matriz de contraste' }).scrollIntoViewIfNeeded();
await p.waitForTimeout(400);
await p.locator('#painel-aba').evaluate((e) => (e.scrollTop = 1130));
await foto(1700);
await p.getByRole('button', { name: 'Exportar' }).click();
await p.getByRole('radio', { name: 'Tailwind CSS' }).check();
await foto(1700);

const altura = Math.round((A * 960) / L);
await sharp(Buffer.concat(quadros), {
  raw: { width: 960, height: altura * quadros.length, channels: 3, pageHeight: altura },
})
  .gif({ delay: tempos, loop: 0, colours: 128, effort: 8 })
  .toFile('docs/matiz.gif');
await navegador.close();
await servidor.close();
console.log(`docs/matiz.gif, ${quadros.length} quadros`);
