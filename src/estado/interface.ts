import type { Gamut, Modo, Papel, Simulacao, TokenId, Tom } from '@matiz/cor';
import { create } from 'zustand';
import { guardarTexto, lerTexto } from '../features/trabalho/armazenamento';

export type Aba = 'escalas' | 'previa' | 'contraste' | 'tokens';
export type Janela = 'exportar' | 'paletas' | 'imagem' | 'ajuda';

interface Estado {
  tema: Modo;
  modoPrevia: Modo;
  simulacao: Simulacao | null;
  gamut: Gamut;
  aba: Aba;
  papelAberto: Papel;
  tomAberto: Tom | null;
  janela: Janela | null;
  /** Token que a aba de tokens deve mostrar ao abrir. */
  tokenAlvo: TokenId | null;
  atalhosSimples: boolean;
}

export const useInterface = create<Estado>()(() => ({
  tema: 'claro',
  modoPrevia: 'claro',
  simulacao: null,
  gamut: 'srgb',
  aba: 'previa',
  papelAberto: 'primaria',
  tomAberto: null,
  janela: null,
  tokenAlvo: null,
  atalhosSimples: true,
}));

export const mudar = useInterface.setState;

export function trocarTema(tema: Modo) {
  mudar({ tema });
  guardarTexto('matiz:tema', tema);
}

export function trocarAtalhosSimples(atalhosSimples: boolean) {
  mudar({ atalhosSimples });
  guardarTexto('matiz:atalhos', atalhosSimples ? 'sim' : 'nao');
}

export function carregarPreferencias() {
  const salvo = lerTexto('matiz:tema');
  const escuro = window.matchMedia?.('(prefers-color-scheme: dark)').matches;
  const tema: Modo = salvo === 'claro' || salvo === 'escuro' ? salvo : escuro ? 'escuro' : 'claro';
  mudar({ tema, atalhosSimples: lerTexto('matiz:atalhos') !== 'nao' });
}
