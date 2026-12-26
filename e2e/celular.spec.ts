import { codigos, expect, semViolacoes, test } from './apoio';

test('no celular tudo cabe na largura e as escalas viram uma aba', async ({ page }) => {
  await page.goto('/');
  for (const aba of ['Prévia', 'Escalas', 'Contraste', 'Tokens']) {
    await page.getByRole('tab', { name: aba }).click();
    await expect(page.getByRole('tab', { name: aba })).toHaveAttribute('aria-selected', 'true');
    await page.waitForTimeout(200);
    const sobra = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    expect(sobra, aba).toBeLessThanOrEqual(0);
    await semViolacoes(page);
  }
  await page.getByRole('tab', { name: 'Escalas' }).click();
  await page.getByRole('textbox', { name: 'Cor base' }).fill('#0B6E4F');
  await page.getByRole('textbox', { name: 'Cor base' }).press('Enter');
  expect(await codigos(page)).toContain('#0B6E4F');
});
