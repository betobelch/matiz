import { create } from 'zustand';

interface Aviso {
  id: number;
  texto: string;
  tipo: 'info' | 'erro';
  /** Avisos invisíveis vão só para leitores de tela. */
  visivel: boolean;
}

export const useAvisos = create<{ aviso: Aviso | null }>()(() => ({ aviso: null }));

let id = 0;
const publicar = (texto: string, tipo: Aviso['tipo'], visivel: boolean) =>
  useAvisos.setState({ aviso: { id: ++id, texto, tipo, visivel } });

export const avisar = (texto: string) => publicar(texto, 'info', true);
export const avisarErro = (texto: string) => publicar(texto, 'erro', true);
/** Conta a mudança para leitores de tela sem ocupar a tela de quem já a viu. */
export const anunciar = (texto: string) => publicar(texto, 'info', false);
export const dispensarAviso = () => useAvisos.setState({ aviso: null });
