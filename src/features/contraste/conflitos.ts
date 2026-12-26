import { acharConflitos, type Conflito, type TokensCalculados } from '@matiz/cor';
import { NOME_PAPEL, NOME_SIMULACAO } from '../../nomes';

export const SEMANTICAS = ['sucesso', 'alerta', 'erro', 'informacao'] as const;
export type Semantica = (typeof SEMANTICAS)[number];

const memoria = new WeakMap<TokensCalculados, Conflito<Semantica>[]>();

/** Pares de cores semânticas que se confundem em alguma simulação. */
export function conflitosDe(tokens: TokensCalculados): Conflito<Semantica>[] {
  let c = memoria.get(tokens);
  if (!c) {
    c = acharConflitos(SEMANTICAS.map((id) => ({ id, rgb: tokens[id].rgb })));
    memoria.set(tokens, c);
  }
  return c;
}

export const descreverConflito = (c: Conflito<Semantica>) =>
  `${NOME_PAPEL[c.a]} e ${NOME_PAPEL[c.b].toLowerCase()} se confundem para quem tem ${NOME_SIMULACAO[c.simulacao].toLowerCase()}`;
