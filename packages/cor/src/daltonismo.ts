import { aplicar, limitar, linearSrgb, para8bits, srgbLinear, srgbOklab } from './conversoes';
import { distanciaOk } from './gamut';
import type { Trio } from './tipos';

export const SIMULACOES = ['protanopia', 'deuteranopia', 'tritanopia', 'acromatopsia'] as const;
export type Simulacao = (typeof SIMULACOES)[number];

/** Formas em que dois ou mais matizes se confundem, mas a cor ainda informa. */
export const DICROMACIAS = ['protanopia', 'deuteranopia', 'tritanopia'] as const;

/**
 * Matrizes de Machado, Oliveira e Fernandes (2009), severidade 1,0, aplicadas em RGB linear.
 * Acromatopsia: luminância relativa nos três canais.
 */
export const MATRIZES: Record<Simulacao, readonly [Trio, Trio, Trio]> = {
  protanopia: [
    [0.152286, 1.052583, -0.204868],
    [0.114503, 0.786281, 0.099216],
    [-0.003882, -0.048116, 1.051998],
  ],
  deuteranopia: [
    [0.367322, 0.860646, -0.227968],
    [0.280085, 0.672501, 0.047413],
    [-0.01182, 0.04294, 0.968881],
  ],
  tritanopia: [
    [1.255528, -0.076749, -0.178779],
    [-0.078411, 0.930809, 0.147602],
    [0.004733, 0.691367, 0.3039],
  ],
  acromatopsia: [
    [0.2126, 0.7152, 0.0722],
    [0.2126, 0.7152, 0.0722],
    [0.2126, 0.7152, 0.0722],
  ],
};

export function simular(rgb255: Trio, tipo: Simulacao): Trio {
  const linear = srgbLinear([rgb255[0] / 255, rgb255[1] / 255, rgb255[2] / 255]);
  const s = aplicar(MATRIZES[tipo], linear);
  return para8bits(linearSrgb([limitar(s[0], 0, 1), limitar(s[1], 0, 1), limitar(s[2], 0, 1)]));
}

const memoria = new WeakMap<Trio, Record<Simulacao, Trio>>();
/** As quatro simulações de uma cor em OKLab, guardadas enquanto a cor existir. */
function simularOklab(rgb: Trio): Record<Simulacao, Trio> {
  let r = memoria.get(rgb);
  if (!r) {
    r = {} as Record<Simulacao, Trio>;
    for (const tipo of SIMULACOES) {
      const s = simular(rgb, tipo);
      r[tipo] = srgbOklab([s[0] / 255, s[1] / 255, s[2] / 255]);
    }
    memoria.set(rgb, r);
  }
  return r;
}

export interface Conflito<T extends string = string> {
  a: T;
  b: T;
  simulacao: Simulacao;
  distancia: number;
}

/**
 * Abaixo desta distância em OKLab, duas áreas de cor separadas na tela deixam de ser
 * confiáveis para passar significado. É uma escolha do projeto: quatro vezes o limiar de
 * diferença perceptível (0,02) da CSS Color 4.
 */
export const DISTANCIA_MINIMA = 0.08;

export function acharConflitos<T extends string>(
  cores: readonly { id: T; rgb: Trio }[],
  simulacoes: readonly Simulacao[] = SIMULACOES,
): Conflito<T>[] {
  const conflitos: Conflito<T>[] = [];
  for (const simulacao of simulacoes) {
    const labs = cores.map(({ rgb }) => simularOklab(rgb)[simulacao]);
    cores.forEach((a, i) => {
      for (let j = i + 1; j < cores.length; j++) {
        const distancia = distanciaOk(labs[i]!, labs[j]!);
        if (distancia < DISTANCIA_MINIMA) {
          conflitos.push({ a: a.id, b: cores[j]!.id, simulacao, distancia });
        }
      }
    });
  }
  return conflitos;
}
