import type { Meta, StoryObj } from '@storybook/react-vite';
import { Botao } from './Botao';

const meta: Meta<typeof Botao> = {
  title: 'Interface/Botão',
  component: Botao,
  args: { children: 'Exportar' },
};
export default meta;
type S = StoryObj<typeof Botao>;

/** Única peça colorida da ferramenta: usa a primária da paleta em edição. */
export const Principal: S = { args: { variante: 'principal' } };
export const Comum: S = {};
export const Discreto: S = { args: { variante: 'discreto' } };
export const ComIcone: S = { args: { icone: 'copiar', children: 'Copiar' } };
export const SoIcone: S = { args: { icone: 'desfazer', soIcone: true, children: 'Desfazer' } };
export const Desabilitado: S = { args: { disabled: true } };
