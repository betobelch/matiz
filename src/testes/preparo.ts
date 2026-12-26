import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterEach, beforeEach } from 'vitest';
import { useAvisos } from '../estado/avisos';
import { paletaExemplo } from '../estado/exemplo';
import { useInterface } from '../estado/interface';
import { iniciarPaleta } from '../estado/paleta';

// O jsdom não implementa parte do <dialog>, e não rola a página.
const faltando = (proto: object, metodos: Record<string, (this: HTMLDialogElement) => void>) => {
  for (const [nome, fn] of Object.entries(metodos)) {
    if (!(nome in proto)) Object.defineProperty(proto, nome, { value: fn });
  }
};
faltando(HTMLDialogElement.prototype, {
  showModal() {
    this.open = true;
  },
  close() {
    this.open = false;
  },
});
faltando(Element.prototype, { scrollIntoView() {} });

const inicial = useInterface.getInitialState();
beforeEach(() => {
  localStorage.clear();
  iniciarPaleta(paletaExemplo());
  useInterface.setState(inicial, true);
  useAvisos.setState({ aviso: null });
});
afterEach(cleanup);
