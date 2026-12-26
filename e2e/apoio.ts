import AxeBuilder from '@axe-core/playwright';
import { expect, test as base, type Page } from '@playwright/test';

/** Todo teste falha se a página registrar erro, inclusive bloqueio da CSP. */
export const test = base.extend({
  page: async ({ page }, usar) => {
    const erros: string[] = [];
    page.on('console', (m) => m.type() === 'error' && erros.push(m.text()));
    page.on('pageerror', (e) => erros.push(e.message));
    await usar(page);
    expect(erros).toEqual([]);
  },
});
export { expect };

export async function semViolacoes(page: Page) {
  const r = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'])
    // Amostras e prévia mostram as cores do usuário, inclusive as que reprovam de propósito.
    .exclude('[data-testid="previa"]')
    .exclude('[data-testid="detalhe-contraste"] > div')
    .exclude('[class*="_exemplo_"]')
    .exclude('[class*="_dupla_"]')
    .analyze();
  expect(
    r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.html.slice(0, 140)).join('\n  ')}`),
  ).toEqual([]);
}

/** Códigos dos 11 tons da escala aberta. */
export const codigos = async (page: Page) =>
  (
    await page
      .getByRole('region', { name: 'Escala primária' })
      .locator('[aria-pressed]')
      .allTextContents()
  ).map((t) => /#[0-9A-F]{6}/.exec(t)![0]);

export const corNaPrevia = (page: Page, peca: string) =>
  page
    .getByTestId('previa')
    .locator(`[data-peca="${peca}"]`)
    .first()
    .evaluate((e) => getComputedStyle(e).backgroundColor);
