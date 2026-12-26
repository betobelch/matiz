import type { Preview } from '@storybook/react-vite';
import '../src/estilo.css';
import { useTemaDaFerramenta } from '../src/features/previa/aplicar';
import { mudar } from '../src/estado/interface';
import { Filtros } from '../src/features/previa/Filtros';

const preview: Preview = {
  parameters: { layout: 'centered', a11y: { test: 'error' } },
  globalTypes: {
    tema: {
      description: 'Tema da ferramenta',
      toolbar: { icon: 'contrast', items: ['claro', 'escuro'], dynamicTitle: true },
    },
  },
  initialGlobals: { tema: 'claro' },
  decorators: [
    function ComTema(Story, { globals }) {
      mudar({ tema: globals.tema === 'escuro' ? 'escuro' : 'claro' });
      useTemaDaFerramenta();
      return (
        <main style={{ padding: 24, minWidth: 320 }}>
          <Filtros />
          <Story />
        </main>
      );
    },
  ],
};
export default preview;
