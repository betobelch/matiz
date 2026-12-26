import { CURVA_PADRAO, gerarEscala, lerCor, novaEscala, type Curva } from '@matiz/cor';
import { act, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { violacoes } from '../testes/axe';
import { Amostra } from './Amostra';
import { CampoCor } from './CampoCor';
import { Deslizante } from './Deslizante';
import { Dialogo } from './Dialogo';
import { EditorCurva } from './EditorCurva';
import { Segmentos } from './Segmentos';
import { Selo } from './Selo';
import { Tira } from './Tira';

const base = lerCor('#7A2553');
if (!base.ok) throw new Error();
const escala = gerarEscala(novaEscala('primaria', base.cor));

describe('CampoCor', () => {
  const montar = () => {
    const aoMudar = vi.fn();
    const Campo = () => {
      const [cor, setCor] = useState(base.cor);
      return (
        <CampoCor
          rotulo="Cor base"
          cor={cor}
          amostra="#7A2553"
          aoMudar={(c) => {
            aoMudar(c);
            setCor(c);
          }}
        />
      );
    };
    render(<Campo />);
    return { aoMudar, campo: screen.getByLabelText<HTMLInputElement>('Cor base') };
  };

  it('aceita os quatro formatos e mostra no formato digitado', async () => {
    const { campo } = montar();
    const u = userEvent.setup();
    for (const [texto, visto] of [
      ['#00ff00', '#00FF00'],
      ['rgb(47, 93, 208)', 'rgb(47 93 208)'],
      ['hsl(0 100% 50%)', 'hsl(0 100% 50%)'],
      ['oklch(60% 0.1 200)', 'oklch(60% 0.1 200)'],
    ] as const) {
      await u.clear(campo);
      await u.type(campo, `${texto}{Enter}`);
      expect(campo).toHaveValue(visto);
    }
  });

  it('explica o erro, liga a mensagem ao campo e não muda a cor', async () => {
    const { campo, aoMudar } = montar();
    const u = userEvent.setup();
    await u.clear(campo);
    await u.type(campo, 'azulado{Enter}');
    expect(screen.getByRole('alert')).toHaveTextContent('Use HEX');
    expect(campo).toHaveAccessibleDescription(/Use HEX/);
    expect(campo).toBeInvalid();
    expect(aoMudar).not.toHaveBeenCalled();
    await u.type(campo, '{Escape}');
    expect(campo).toHaveValue('#7A2553');
  });

  it('trocar o formato converte o texto sem mudar a cor', async () => {
    const { campo, aoMudar } = montar();
    await userEvent.selectOptions(screen.getByLabelText('Formato de cor base'), 'rgb');
    expect(campo).toHaveValue('rgb(122 37 83)');
    expect(aoMudar).not.toHaveBeenCalled();
  });
});

describe('EditorCurva', () => {
  it('move os pontos pelo teclado e respeita os vizinhos', async () => {
    let atual: Curva = CURVA_PADRAO;
    const Editor = () => {
      const [curva, setCurva] = useState<Curva>(CURVA_PADRAO);
      atual = curva;
      return <EditorCurva curva={curva} tons={escala.tons} aoMudar={setCurva} />;
    };
    render(<Editor />);
    const u = userEvent.setup();
    const ponto = screen.getByRole('slider', { name: 'Luminosidade no tom 500' });
    act(() => ponto.focus());
    await u.keyboard('{ArrowUp}');
    expect(atual[2]).toBeCloseTo(CURVA_PADRAO[2] + 0.01, 5);
    await u.keyboard('{Shift>}{ArrowDown}{/Shift}');
    expect(atual[2]).toBeCloseTo(CURVA_PADRAO[2] - 0.04, 5);
    await u.keyboard('{End}');
    expect(atual[2]).toBeLessThan(atual[1]);
    expect(ponto).toHaveAttribute('aria-valuetext', `${Math.round(atual[2] * 100)}%`);
  });
});

describe('Tira', () => {
  it('tem uma parada de Tab, anda com as setas e escolhe o tom', async () => {
    const aoEscolher = vi.fn();
    render(<Tira escala={escala} nome="Primária" aoEscolher={aoEscolher} />);
    const u = userEvent.setup();
    await u.tab();
    expect(screen.getByRole('button', { name: /^Primária 500/ })).toHaveFocus();
    await u.keyboard('{ArrowRight}{ArrowRight}');
    expect(screen.getByRole('button', { name: /^Primária 700/ })).toHaveFocus();
    await u.keyboard('{Enter}');
    expect(aoEscolher).toHaveBeenCalledWith(700);
    await u.keyboard('{Home}{End}');
    expect(screen.getByRole('button', { name: /^Primária 950/ })).toHaveFocus();
  });
});

describe('Deslizante e Dialogo', () => {
  it('informa o valor formatado', () => {
    const aoMudar = vi.fn();
    render(
      <Deslizante
        rotulo="Matiz"
        valor={20}
        min={0}
        max={360}
        passo={1}
        formatar={(n) => `${n}°`}
        aoMudar={aoMudar}
      />,
    );
    const c = screen.getByRole('slider', { name: 'Matiz' });
    expect(c).toHaveAttribute('aria-valuetext', '20°');
    fireEvent.change(c, { target: { value: '45' } });
    expect(aoMudar).toHaveBeenCalledWith(45);
  });

  it('a janela tem nome e fecha pelo botão', async () => {
    const aoFechar = vi.fn();
    render(
      <Dialogo titulo="Exportar" aoFechar={aoFechar}>
        conteúdo
      </Dialogo>,
    );
    expect(screen.getByRole('dialog', { name: 'Exportar' })).toBeVisible();
    await userEvent.click(screen.getByRole('button', { name: 'Fechar' }));
    expect(aoFechar).toHaveBeenCalledOnce();
  });
});

it('componentes de interface sem violações no axe', async () => {
  const { container } = render(
    <main>
      <h1>Teste</h1>
      <Tira escala={escala} nome="Primária" aoEscolher={() => {}} />
      <Amostra tom={escala.tons[5]!} />
      <Selo razao={4.5} nivel="AA" />
      <Selo razao={2} nivel="falha" />
      <Segmentos
        rotulo="Modo"
        valor="a"
        aoMudar={() => {}}
        opcoes={[
          { valor: 'a', nome: 'A' },
          { valor: 'b', nome: 'B' },
        ]}
      />
      <CampoCor rotulo="Cor" cor={base.cor} amostra="#7A2553" aoMudar={() => {}} />
      <EditorCurva curva={CURVA_PADRAO} tons={escala.tons} aoMudar={() => {}} />
    </main>,
  );
  expect(await violacoes(container)).toEqual([]);
});
