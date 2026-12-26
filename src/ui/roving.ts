import type { KeyboardEvent } from 'react';

/**
 * Navegação por setas em grupos de botões: só um entra na ordem do Tab.
 * O grupo marca cada item com data-item e a posição com data-l e data-c.
 */
export function navegar(e: KeyboardEvent<HTMLElement>) {
  const atual = (e.target as HTMLElement).closest<HTMLElement>('[data-item]');
  if (!atual) return;
  const l = Number(atual.dataset.l ?? 0);
  const c = Number(atual.dataset.c ?? 0);
  const achar = (linha: number, coluna: number) =>
    e.currentTarget.querySelector<HTMLElement>(`[data-l="${linha}"][data-c="${coluna}"]`);
  const colunas = e.currentTarget.querySelectorAll(`[data-l="${l}"]`).length;
  const acoes: Record<string, () => HTMLElement | null> = {
    ArrowRight: () => achar(l, c + 1),
    ArrowLeft: () => achar(l, c - 1),
    ArrowDown: () => achar(l + 1, c),
    ArrowUp: () => achar(l - 1, c),
    Home: () => achar(l, 0),
    End: () => achar(l, colunas - 1),
  };
  const destino = acoes[e.key]?.();
  if (!destino) return;
  e.preventDefault();
  destino.focus();
}
