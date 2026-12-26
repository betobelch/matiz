import { gerarEscala, lerCor, novaEscala, type Oklch } from '@matiz/cor';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { Amostra } from './Amostra';
import { Tira } from './Tira';

const cor = (hex: string): Oklch => {
  const r = lerCor(hex);
  if (!r.ok) throw new Error(r.erro);
  return r.cor;
};
const escala = gerarEscala(novaEscala('primaria', cor('#7A2553')));
const manual = gerarEscala({
  ...novaEscala('primaria', cor('#7A2553')),
  manuais: { 400: cor('#E0709B') },
});
const viva = gerarEscala(novaEscala('sucesso', { l: 0.8, c: 0.28, h: 145 }));

const meta: Meta<typeof Amostra> = {
  title: 'Interface/Amostras',
  component: Amostra,
  decorators: [
    (Story) => (
      <div style={{ width: 96 }}>
        <Story />
      </div>
    ),
  ],
};
export default meta;
type S = StoryObj<typeof Amostra>;

export const Cartao: S = { args: { tom: escala.tons[4]! } };
export const CorBase: S = { args: { tom: escala.tons.find((t) => t.base)! } };
export const Selecionado: S = { args: { tom: escala.tons[4]!, selecionada: true } };
export const Manual: S = { args: { tom: manual.tons[4]! } };
export const ForaDoGamut: S = { args: { tom: viva.tons.find((t) => t.foraSrgb)! } };

/** Passe o mouse ou use as setas para alargar um tom e ler o código. */
export const EscalaEmTira: StoryObj<typeof Tira> = {
  decorators: [
    (Story) => (
      <div style={{ width: 560, marginLeft: -230 }}>
        <Story />
      </div>
    ),
  ],
  render: () => <Tira escala={escala} nome="Primária" aoEscolher={() => {}} />,
};
