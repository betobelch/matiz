import { act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Profiler } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { App } from './App';
import { useInterface } from './estado/interface';
import { ajustarEscala, sistemaDe, usePaleta } from './estado/paleta';
import { TelaPainel } from './features/previa/TelaPainel';
import { violacoes } from './testes/axe';

const sistema = () => sistemaDe(usePaleta.getState().atual);

describe('aplicativo', () => {
  it('abre com o projeto de exemplo e sem violações no axe, em todas as abas', async () => {
    const { container } = render(<App />);
    const u = userEvent.setup();
    expect(screen.getByLabelText('Nome da paleta')).toHaveValue('Ateliê Jabuticaba');
    expect(await violacoes(container)).toEqual([]);
    await u.click(screen.getByRole('tab', { name: 'Contraste' }));
    await screen.findByText('Matriz de contraste', {}, { timeout: 10_000 });
    expect(await violacoes(container)).toEqual([]);
    await u.click(screen.getByRole('tab', { name: 'Tokens' }));
    await screen.findByText('Tokens semânticos', {}, { timeout: 10_000 });
    expect(await violacoes(container)).toEqual([]);
  }, 30_000);

  it('a prévia muda de cor sem renderizar as telas de novo', () => {
    const rendeu = vi.fn();
    render(<App />);
    render(
      <Profiler id="tela" onRender={rendeu}>
        <TelaPainel />
      </Profiler>,
    );
    const previa = screen.getByTestId('previa');
    const antes = previa.style.getPropertyValue('--mz-acao');
    const no = previa.querySelector('[data-peca="Botão principal"]');
    rendeu.mockClear();
    act(() => ajustarEscala('primaria', { base: { l: 0.45, c: 0.12, h: 200 } }));
    expect(previa.style.getPropertyValue('--mz-acao')).toBe(sistema().claro.acao.hex);
    expect(previa.style.getPropertyValue('--mz-acao')).not.toBe(antes);
    expect(previa.querySelector('[data-peca="Botão principal"]')).toBe(no);
    expect(rendeu).not.toHaveBeenCalled();
    expect(
      screen.getByRole('button', { name: 'Exportar' }).style.getPropertyValue('--acento'),
    ).toBe(sistema().claro.acao.hex);
  });

  it('o inspetor mostra os tokens da peça e leva até a edição', async () => {
    render(<App />);
    const u = userEvent.setup();
    await u.selectOptions(screen.getByLabelText('Elemento'), 'Botão principal');
    const tokens = within(screen.getByTestId('tokens-da-peca'));
    await u.click(tokens.getByRole('button', { name: /texto-sobre-acao/ }));
    expect(await screen.findByLabelText('texto-sobre-acao no modo claro')).toHaveFocus();
  });

  it('atalhos: ajuda, desfazer, abas; e ficam quietos dentro de um campo de texto', async () => {
    render(<App />);
    const u = userEvent.setup();
    act(() => ajustarEscala('primaria', { satClaros: 0.9 }));
    await u.keyboard('{Control>}z{/Control}');
    expect(usePaleta.getState().passado).toHaveLength(0);
    await u.keyboard('{Control>}{Shift>}z{/Shift}{/Control}');
    expect(usePaleta.getState().passado).toHaveLength(1);
    await u.keyboard('m');
    expect(useInterface.getState().modoPrevia).toBe('escuro');
    await u.click(screen.getByLabelText('Nome da paleta'));
    await u.keyboard('2me?');
    expect(useInterface.getState()).toMatchObject({
      aba: 'previa',
      modoPrevia: 'escuro',
      janela: null,
    });
    act(() => (document.activeElement as HTMLElement).blur());
    await u.keyboard('?');
    expect(await screen.findByRole('dialog', { name: 'Atalhos de teclado' })).toBeVisible();
  });

  it('avisa em tela quando salvar falha', async () => {
    render(<App />);
    const gravar = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('x', 'QuotaExceededError');
    });
    await userEvent.keyboard('{Control>}s{/Control}');
    expect(screen.getByRole('alert')).toHaveTextContent('armazenamento do navegador está cheio');
    gravar.mockRestore();
  });

  it('remover e adicionar a cor secundária', async () => {
    render(<App />);
    const u = userEvent.setup();
    await u.click(screen.getByRole('button', { name: 'Secundária' }));
    await u.click(screen.getByRole('button', { name: 'Remover cor' }));
    expect(sistema().derivadas).toContain('secundaria');
    await u.click(screen.getByRole('button', { name: 'Adicionar secundária' }));
    expect(sistema().derivadas).not.toContain('secundaria');
  });
});
