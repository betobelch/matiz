import axe from 'axe-core';

/** Violações do axe no elemento. O jsdom não desenha, então contraste fica para o Playwright. */
export async function violacoes(el: Element) {
  const r = await axe.run(el, {
    rules: { 'color-contrast': { enabled: false }, region: { enabled: false } },
  });
  return r.violations.map(
    (v) => `${v.id}: ${v.nodes.map((n) => n.html.slice(0, 120)).join(' | ')}`,
  );
}
