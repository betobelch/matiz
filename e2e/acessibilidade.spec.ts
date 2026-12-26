import { expect, semViolacoes, test } from './apoio';

const JANELAS = [
  ['Exportar', 'Exportar'],
  ['Paletas', 'Paletas'],
  ['Extrair de imagem', 'Extrair cores de uma imagem'],
  ['Atalhos de teclado', 'Atalhos de teclado'],
] as const;

for (const colorScheme of ['light', 'dark'] as const) {
  test.describe(`axe, tema ${colorScheme}`, () => {
    test.use({ colorScheme, contextOptions: { reducedMotion: 'reduce' } });

    test('prévia e ajuste de tom', async ({ page }) => {
      await page.goto('/');
      await semViolacoes(page);
      await page.getByRole('button', { name: /^300/ }).click();
      await semViolacoes(page);
    });

    for (const [aba, titulo] of [
      ['Contraste', 'Matriz de contraste'],
      ['Tokens', 'Tokens semânticos'],
    ] as const) {
      test(`aba ${aba}`, async ({ page }) => {
        await page.goto('/');
        await page.getByRole('tab', { name: aba }).click();
        await expect(page.getByRole('heading', { name: titulo })).toBeVisible();
        await semViolacoes(page);
      });
    }

    test('janelas, com o foco de volta ao fechar', async ({ page }) => {
      await page.goto('/');
      for (const [botao, titulo] of JANELAS) {
        const abrir = page.getByRole('button', { name: botao });
        await abrir.click();
        await expect(page.getByRole('dialog', { name: titulo })).toBeVisible();
        await semViolacoes(page);
        await page.keyboard.press('Escape');
        await expect(page.getByRole('dialog')).toHaveCount(0);
        await expect(abrir).toBeFocused();
      }
    });
  });
}

test('dá para montar e exportar uma paleta só com o teclado', async ({ page }) => {
  await page.goto('/');
  await page.keyboard.press('b');
  await expect(page.getByRole('textbox', { name: 'Cor base' })).toBeFocused();
  await page.keyboard.type('#0B6E4F');
  await page.keyboard.press('Enter');
  const matiz = page.getByRole('slider', { name: 'Matiz', exact: true });
  await matiz.focus();
  const antes = await matiz.inputValue();
  await page.keyboard.press('ArrowRight');
  expect(await matiz.inputValue()).not.toBe(antes);
  const ponto = page.getByRole('slider', { name: 'Luminosidade no tom 50', exact: true });
  await ponto.focus();
  await page.keyboard.press('ArrowDown');
  await expect(ponto).toHaveAttribute('aria-valuenow', '97');
  await expect(page.getByRole('status').first()).toContainText('Escala primária recalculada');
  await ponto.evaluate((e) => (e as SVGElement).blur());
  await page.keyboard.press('e');
  await expect(page.getByRole('dialog', { name: 'Exportar' })).toBeVisible();
});

test('com movimento reduzido não há transição', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  const d = await page
    .getByRole('button', { name: 'Neutra 500' })
    .evaluate((e) => getComputedStyle(e).transitionDuration);
  expect(Math.max(...d.split(',').map(parseFloat))).toBeLessThan(0.001);
});
