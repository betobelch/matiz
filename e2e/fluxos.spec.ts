import { readFileSync } from 'node:fs';
import sharp from 'sharp';
import { codigos, corNaPrevia, expect, test } from './apoio';

test('criar paleta, ajustar a escala pela curva e desfazer', async ({ page }) => {
  await page.goto('/');
  const base = page.getByRole('textbox', { name: 'Cor base' });
  await base.fill('rgb(31 107 168)');
  await base.press('Enter');
  const criada = await codigos(page);
  expect(criada).toHaveLength(11);
  expect(criada).toContain('#1F6BA8');
  await expect.poll(() => corNaPrevia(page, 'Botão principal')).toBe('rgb(31, 107, 168)');

  // Arraste de verdade no ponto do meio da curva.
  const ponto = page.getByRole('slider', { name: 'Luminosidade no tom 500' });
  const c = (await ponto.boundingBox())!;
  await page.mouse.move(c.x + c.width / 2, c.y + c.height / 2);
  await page.mouse.down();
  await page.mouse.move(c.x + c.width / 2, c.y + c.height / 2 - 20, { steps: 8 });
  await page.mouse.up();
  const ajustada = await codigos(page);
  expect(ajustada).not.toEqual(criada);

  await page.keyboard.press('Control+z');
  expect(await codigos(page)).toEqual(criada);
  await page.keyboard.press('Control+Shift+z');
  expect(await codigos(page)).toEqual(ajustada);
});

test('ajustar um tom à mão e devolver à curva', async ({ page }) => {
  await page.goto('/');
  const antes = await codigos(page);
  await page.getByRole('button', { name: /^300/ }).click();
  const campo = page.getByRole('textbox', { name: 'Cor do tom 300' });
  await campo.fill('#FFAACC');
  await campo.press('Enter');
  expect(await codigos(page)).toEqual(antes.map((h, i) => (i === 3 ? '#FFAACC' : h)));
  await expect(page.getByText('1 tom manual')).toBeVisible();
  await page.getByRole('button', { name: 'Voltar à curva' }).click();
  expect(await codigos(page)).toEqual(antes);
});

test('conferir o contraste em WCAG e APCA, com a matriz calculada no worker', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('tab', { name: 'Contraste' }).click();
  await expect(
    page.getByRole('button', { name: /Primária com Neutra: \d+ tons de distância/ }),
  ).toBeVisible();
  expect(page.workers()).toHaveLength(1);

  await page.getByRole('combobox', { name: /^Texto/ }).selectOption('neutra');
  await page.getByRole('button', { name: /^Texto 950 em fundo 50:.*AAA/ }).click();
  const detalhe = page.getByTestId('detalhe-contraste');
  await expect(detalhe).toContainText('neutra 950 em neutra 50');
  await expect(detalhe).toContainText('AAA');
  await page.keyboard.press('ArrowUp');
  await expect(detalhe).toContainText('neutra 900 em neutra 50');
  await page.getByText('APCA', { exact: true }).first().click();
  await expect(
    page.getByRole('button', { name: /^Texto 950 em fundo 50: 10\d corrido/ }),
  ).toBeVisible();
});

test('exportar: baixa um CSS que o navegador entende, nos dois temas', async ({
  page,
  context,
}) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.goto('/');
  const acao = await corNaPrevia(page, 'Botão principal');
  await page.getByRole('button', { name: 'Exportar' }).click();
  const baixando = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Baixar' }).click();
  const arquivo = await baixando;
  expect(arquivo.suggestedFilename()).toBe('tokens.css');
  const css = readFileSync(await arquivo.path(), 'utf8');

  for (const formato of [
    'Tailwind CSS',
    'W3C Design Tokens',
    'Variáveis do Figma',
    'SCSS',
    'TypeScript',
  ]) {
    await page.getByRole('radio', { name: formato }).check();
    await page.getByRole('button', { name: 'Copiar' }).click();
    const copiado = await page.evaluate(() => navigator.clipboard.readText());
    // O Windows troca as quebras de linha ao copiar.
    expect(copiado.replaceAll('\r\n', '\n').trim()).toBe(
      (await page.getByLabel('Código gerado').textContent())!.trim(),
    );
  }

  const outra = await context.newPage();
  await outra.setContent(
    `<style>${css} b { color: var(--acao) } i { color: var(--fundo) }</style><b>a</b><i>b</i>`,
  );
  const cor = (tag: string) => outra.locator(tag).evaluate((e) => getComputedStyle(e).color);
  expect(await cor('b')).toBe(acao);
  const claro = await cor('i');
  await outra.locator('html').evaluate((e) => (e.dataset.tema = 'escuro'));
  expect(await cor('i')).not.toBe(claro);
});

test('o link compartilhado abre igual em outro navegador', async ({ page, context, browser }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.goto('/');
  await page.getByLabel('Nome da paleta').fill('Padaria do Zé');
  await page.getByRole('textbox', { name: 'Cor base' }).fill('oklch(0.6 0.15 40)');
  await page.getByRole('textbox', { name: 'Cor base' }).press('Enter');
  await page.getByLabel('Rotação de matiz nos tons claros').fill('25');
  await page.getByRole('tab', { name: 'Tokens' }).click();
  await page.getByLabel('fundo no modo claro', { exact: true }).selectOption('primaria.50');
  await page.getByRole('button', { name: 'Compartilhar' }).click();
  await expect(page.getByText('Link copiado').last()).toBeVisible();
  const link = await page.evaluate(() => navigator.clipboard.readText());

  const outro = await browser.newContext();
  const nova = await outro.newPage();
  await nova.goto(link);
  await expect(nova.getByLabel('Nome da paleta')).toHaveValue('Padaria do Zé');
  expect(await codigos(nova)).toEqual(await codigos(page));
  await nova.getByRole('tab', { name: 'Tokens' }).click();
  await expect(nova.getByLabel('fundo no modo claro', { exact: true })).toHaveValue('primaria.50');
  expect(new URL(nova.url()).hash).toBe('');
  // Abrir um link não apaga o que estava na tela: dá para desfazer.
  await nova.getByRole('button', { name: 'Desfazer' }).click();
  await expect(nova.getByLabel('Nome da paleta')).toHaveValue('Ateliê Jabuticaba');
  await outro.close();
});

test('link estragado mostra aviso e mantém a paleta', async ({ page }) => {
  await page.goto('/#p=1.AAAA');
  await expect(page.getByText('O link está incompleto').last()).toBeVisible();
  await expect(page.getByLabel('Nome da paleta')).toHaveValue('Ateliê Jabuticaba');
});

test('paletas salvas: salvar, recarregar, abrir e excluir', async ({ page }) => {
  await page.goto('/');
  await page.getByLabel('Nome da paleta').fill('Minha marca');
  await page.keyboard.press('Control+s');
  await expect(page.getByText('Paleta Minha marca salva').last()).toBeVisible();
  await page.getByRole('textbox', { name: 'Cor base' }).fill('#0B6E4F');
  await page.getByRole('textbox', { name: 'Cor base' }).press('Enter');
  const mudada = await codigos(page);
  await page.waitForTimeout(500);
  await page.reload();
  expect(await codigos(page)).toEqual(mudada);
  await page.getByRole('button', { name: 'Paletas' }).click();
  await page.getByRole('button', { name: 'Abrir Minha marca' }).click();
  expect(await codigos(page)).toContain('#7A2553');
  await page.getByRole('button', { name: 'Paletas' }).click();
  await page.getByRole('button', { name: 'Excluir Minha marca' }).click();
  await page.getByRole('button', { name: 'Excluir de vez' }).click();
  await expect(page.getByRole('button', { name: 'Abrir Minha marca' })).toHaveCount(0);
});

test('extrair cores de imagem no worker, sem nenhuma requisição para fora', async ({ page }) => {
  const externas: string[] = [];
  page.on('request', (r) => {
    if (!r.url().startsWith('http://127.0.0.1') && !/^(blob|data):/.test(r.url()))
      externas.push(r.url());
    if (r.method() !== 'GET') externas.push(`${r.method()} ${r.url()}`);
  });
  const faixa = (cor: string, left: number, width: number) => ({
    input: { create: { width, height: 400, channels: 3 as const, background: cor } },
    left,
    top: 0,
  });
  const png = await sharp({
    create: { width: 600, height: 400, channels: 3, background: '#F4EBDD' },
  })
    .composite([faixa('#C8452D', 300, 200), faixa('#22406B', 500, 100)])
    .png()
    .toBuffer();
  await page.goto('/');
  await page.getByRole('button', { name: 'Extrair de imagem' }).click();
  const campo = page.getByLabel(/Solte um logo/);
  await campo.setInputFiles({ name: 'logo.png', mimeType: 'image/png', buffer: png });
  await expect(page.getByLabel(/^Usar #/)).toHaveCount(3);
  await page.getByLabel('Usar #C8452D como').selectOption('primaria');
  await page.getByRole('button', { name: 'Fechar', exact: true }).click();
  expect(await codigos(page)).toContain('#C8452D');

  await page.getByRole('button', { name: 'Extrair de imagem' }).click();
  await campo.setInputFiles({
    name: 'logo.svg',
    mimeType: 'image/svg+xml',
    buffer: Buffer.from(
      '<svg xmlns="http://www.w3.org/2000/svg" width="90" height="30"><path fill="#0A7" d="M0 0h45v30H0z"/><path fill="#112" d="M45 0h45v30H45z"/></svg>',
    ),
  });
  await expect(page.getByLabel(/^Usar #/)).toHaveCount(2);
  await campo.setInputFiles({ name: 'x.png', mimeType: 'image/png', buffer: Buffer.from('nada') });
  await expect(page.getByRole('alert').filter({ hasText: 'Não foi possível abrir' })).toBeVisible();
  expect(externas).toEqual([]);
});

test('simulação de daltonismo filtra escalas e prévia; clique na prévia mostra o token', async ({
  page,
}) => {
  await page.goto('/');
  await page.getByLabel('Visão').selectOption('acromatopsia');
  const previa = page.getByTestId('previa');
  await expect(previa).toHaveCSS('filter', /sim-acromatopsia/);
  // Confere o resultado na tela: todo pixel da prévia fica cinza.
  const { data, info } = await sharp(await previa.screenshot())
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  let maior = 0;
  for (let i = 0; i < data.length; i += info.channels) {
    maior = Math.max(
      maior,
      Math.abs(data[i]! - data[i + 1]!),
      Math.abs(data[i + 1]! - data[i + 2]!),
    );
  }
  expect(maior).toBeLessThanOrEqual(3);

  await page.getByLabel('Visão').selectOption('');
  await previa.getByText('Novo pedido').click();
  await expect(page.getByTestId('tokens-da-peca')).toContainText('texto-sobre-acao');
  await page.getByText('Escuro', { exact: true }).click();
  await expect(previa).toHaveAttribute('aria-label', /modo escuro/);
});

test('a cor da ferramenta é a primária em edição', async ({ page }) => {
  await page.goto('/');
  const exportar = page.getByRole('button', { name: 'Exportar' });
  await expect(exportar).toHaveCSS('background-color', 'rgb(122, 37, 83)');
  await page.getByRole('textbox', { name: 'Cor base' }).fill('#0B6E4F');
  await page.getByRole('textbox', { name: 'Cor base' }).press('Enter');
  await expect(exportar).toHaveCSS('background-color', 'rgb(11, 110, 79)');
});
