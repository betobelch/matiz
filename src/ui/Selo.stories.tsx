import type { Meta, StoryObj } from '@storybook/react-vite';
import { Selo } from './Selo';

const meta: Meta<typeof Selo> = { title: 'Interface/Selo de contraste', component: Selo };
export default meta;
type S = StoryObj<typeof Selo>;

export const AAA: S = { args: { razao: 9.47, nivel: 'AAA' } };
export const AA: S = { args: { razao: 4.53, nivel: 'AA' } };
export const Falha: S = { args: { razao: 2.31, nivel: 'falha' } };
export const NaoTexto: S = { args: { razao: 3.46, nivel: 'passa' } };
