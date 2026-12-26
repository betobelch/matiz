import { FOLGA_CURVA, gerarEscala, novaEscala } from './escala';
import { escalaDerivada } from './semanticas';
import { normalizar } from './texto';
import {
  ehRef,
  hexDaRef,
  mapearTokens,
  rgbDaRef,
  TOKENS,
  type Escalas,
  type MapaTokens,
  type Ref,
  type TokenId,
} from './tokens';
import {
  PAPEIS,
  TONS,
  type ConfigEscala,
  type Curva,
  type Modo,
  type Oklch,
  type Papel,
  type Tom,
  type Trio,
} from './tipos';

/** Estado completo do trabalho: é o que se salva, se compartilha e se desfaz. */
export interface Paleta {
  nome: string;
  escalas: readonly ConfigEscala[];
  /** Só os tokens que o usuário trocou; os outros seguem o mapeamento automático. */
  tokens: Record<Modo, Partial<MapaTokens>>;
}

export interface TokenCalculado {
  ref: Ref;
  hex: string;
  rgb: Trio;
  editado: boolean;
}
export type TokensCalculados = Record<TokenId, TokenCalculado>;

export interface Sistema {
  escalas: Escalas;
  /** Papéis que o usuário não definiu e que vêm da primária. */
  derivadas: readonly Papel[];
  claro: TokensCalculados;
  escuro: TokensCalculados;
}

export function novaPaleta(nome: string, primaria: Oklch): Paleta {
  return { nome, escalas: [novaEscala('primaria', primaria)], tokens: { claro: {}, escuro: {} } };
}

function resolver(
  escalas: Escalas,
  modo: Modo,
  trocas: Partial<MapaTokens>,
  semSecundaria: boolean,
): TokensCalculados {
  const mapa = mapearTokens(escalas, modo);
  // Sem cor secundária, o destaque aponta direto para a primária, e não para uma cópia dela.
  if (semSecundaria) mapa.destaque = mapa.destaque.replace('secundaria', 'primaria') as Ref;
  return Object.fromEntries(
    TOKENS.map((id) => {
      const ref = trocas[id] ?? mapa[id];
      const token: TokenCalculado = {
        ref,
        hex: hexDaRef(ref, escalas),
        rgb: rgbDaRef(ref, escalas),
        editado: trocas[id] !== undefined,
      };
      return [id, token];
    }),
  ) as TokensCalculados;
}

export function montarSistema(paleta: Paleta): Sistema {
  const primaria = paleta.escalas.find((e) => e.papel === 'primaria');
  if (!primaria) throw new Error('A paleta precisa de uma cor primária.');
  const derivadas: Papel[] = [];
  const escalas = Object.fromEntries(
    PAPEIS.map((papel) => {
      const propria = paleta.escalas.find((e) => e.papel === papel);
      if (!propria) derivadas.push(papel);
      return [papel, gerarEscala(propria ?? escalaDerivada(papel, primaria))];
    }),
  ) as unknown as Escalas;
  const semSecundaria = derivadas.includes('secundaria');
  return {
    escalas,
    derivadas,
    claro: resolver(escalas, 'claro', paleta.tokens.claro, semSecundaria),
    escuro: resolver(escalas, 'escuro', paleta.tokens.escuro, semSecundaria),
  };
}

// Validação de dados que vêm de fora: link compartilhado e armazenamento do navegador.

const objeto = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v);
const entre = (v: unknown, min: number, max: number): v is number =>
  typeof v === 'number' && Number.isFinite(v) && v >= min && v <= max;

function lerOklch(v: unknown): Oklch | null {
  if (!objeto(v) || !entre(v.l, 0, 1) || !entre(v.c, 0, 0.5) || !entre(v.h, 0, 360)) return null;
  return normalizar({ l: v.l, c: v.c, h: v.h });
}

function lerCurva(v: unknown): Curva | null {
  if (!Array.isArray(v) || v.length !== 5 || !v.every((n) => entre(n, 0, 1))) return null;
  const curva = v as unknown as Curva;
  const desce = curva.every((n, i) => i === 0 || curva[i - 1]! - n >= FOLGA_CURVA - 1e-6);
  return desce ? curva : null;
}

function lerEscala(v: unknown): ConfigEscala | null {
  if (!objeto(v) || !PAPEIS.includes(v.papel as Papel)) return null;
  const base = lerOklch(v.base);
  const curva = lerCurva(v.curva);
  if (!base || !curva || typeof v.ancorar !== 'boolean' || !objeto(v.manuais)) return null;
  if (!entre(v.satClaros, 0, 1.5) || !entre(v.satEscuros, 0, 1.5)) return null;
  if (!entre(v.rotClaros, -60, 60) || !entre(v.rotEscuros, -60, 60)) return null;
  const manuais: Partial<Record<Tom, Oklch>> = {};
  for (const [chave, valor] of Object.entries(v.manuais)) {
    const tom = TONS.find((t) => String(t) === chave);
    const cor = lerOklch(valor);
    if (!tom || !cor) return null;
    manuais[tom] = cor;
  }
  const { satClaros, satEscuros, rotClaros, rotEscuros, ancorar } = v as unknown as ConfigEscala;
  const papel = v.papel as Papel;
  return { papel, base, curva, satClaros, satEscuros, rotClaros, rotEscuros, ancorar, manuais };
}

function lerTrocas(v: unknown): Partial<MapaTokens> | null {
  if (!objeto(v)) return null;
  const trocas: Partial<MapaTokens> = {};
  for (const [id, ref] of Object.entries(v)) {
    if (!(TOKENS as readonly string[]).includes(id) || !ehRef(ref)) return null;
    trocas[id as TokenId] = ref;
  }
  return trocas;
}

export const NOME_MAXIMO = 60;

/** Devolve a paleta validada, ou null se qualquer parte estiver fora do esperado. */
export function lerPaleta(v: unknown): Paleta | null {
  if (!objeto(v) || typeof v.nome !== 'string' || !Array.isArray(v.escalas) || !objeto(v.tokens)) {
    return null;
  }
  if (v.escalas.length > PAPEIS.length) return null;
  const escalas = v.escalas.map(lerEscala);
  if (escalas.some((e) => e === null)) return null;
  const validas = escalas as ConfigEscala[];
  const papeis = new Set(validas.map((e) => e.papel));
  if (papeis.size !== validas.length || !papeis.has('primaria')) return null;
  const claro = lerTrocas(v.tokens.claro);
  const escuro = lerTrocas(v.tokens.escuro);
  if (!claro || !escuro) return null;
  return { nome: v.nome.slice(0, NOME_MAXIMO), escalas: validas, tokens: { claro, escuro } };
}
