import { useEffect } from 'react';
import { mudar, useInterface } from '../../estado/interface';
import { desfazer, refazer } from '../../estado/paleta';
import { compartilhar } from './compartilhar';
import { salvarAtual } from './salvarAtual';

export const ATALHOS: readonly { teclas: readonly string[]; faz: string; simples?: boolean }[] = [
  { teclas: ['Ctrl', 'Z'], faz: 'Desfazer' },
  { teclas: ['Ctrl', 'Shift', 'Z'], faz: 'Refazer' },
  { teclas: ['Ctrl', 'S'], faz: 'Salvar a paleta neste navegador' },
  { teclas: ['1'], faz: 'Ver a prévia', simples: true },
  { teclas: ['2'], faz: 'Ver o contraste', simples: true },
  { teclas: ['3'], faz: 'Ver os tokens', simples: true },
  { teclas: ['M'], faz: 'Alternar a prévia entre claro e escuro', simples: true },
  { teclas: ['B'], faz: 'Ir para a cor base da escala aberta', simples: true },
  { teclas: ['E'], faz: 'Exportar', simples: true },
  { teclas: ['L'], faz: 'Copiar o link da paleta', simples: true },
  { teclas: ['?'], faz: 'Abrir esta ajuda', simples: true },
];

const SIMPLES: Record<string, () => void> = {
  '1': () => mudar({ aba: 'previa' }),
  '2': () => mudar({ aba: 'contraste' }),
  '3': () => mudar({ aba: 'tokens' }),
  m: () => mudar((s) => ({ modoPrevia: s.modoPrevia === 'claro' ? 'escuro' : 'claro' })),
  b: () => document.getElementById(`base-${useInterface.getState().papelAberto}`)?.focus(),
  e: () => mudar({ janela: 'exportar' }),
  l: () => void compartilhar(),
  '?': () => mudar({ janela: 'ajuda' }),
};

export function tratarTecla(e: KeyboardEvent) {
  const alvo = e.target as HTMLElement;
  const texto =
    alvo instanceof HTMLTextAreaElement ||
    alvo instanceof HTMLSelectElement ||
    (alvo instanceof HTMLInputElement && !['range', 'checkbox', 'radio'].includes(alvo.type));
  const { janela, atalhosSimples } = useInterface.getState();
  const tecla = e.key.toLowerCase();

  if ((e.ctrlKey || e.metaKey) && !e.altKey) {
    if (tecla === 's') {
      e.preventDefault();
      salvarAtual();
    } else if (!texto && (tecla === 'z' || tecla === 'y')) {
      // Num campo de texto, Ctrl+Z continua desfazendo a digitação.
      e.preventDefault();
      if (tecla === 'y' || e.shiftKey) refazer();
      else desfazer();
    }
    return;
  }
  if (texto || janela || e.altKey || !atalhosSimples) return;
  const acao = SIMPLES[tecla];
  if (!acao) return;
  e.preventDefault();
  acao();
}

export function useAtalhos() {
  useEffect(() => {
    window.addEventListener('keydown', tratarTecla);
    return () => window.removeEventListener('keydown', tratarTecla);
  }, []);
}
