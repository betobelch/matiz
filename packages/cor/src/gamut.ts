import {
  limitar,
  oklabOklch,
  oklchOklab,
  oklchP3,
  oklchSrgb,
  p3Oklab,
  srgbOklab,
} from './conversoes';
import type { Gamut, Oklch, Trio } from './tipos';

const FOLGA = 1e-4;
const JND = 0.02;
const EPSILON = 1e-4;

const canais = (cor: Oklch, gamut: Gamut) => (gamut === 'srgb' ? oklchSrgb(cor) : oklchP3(cor));
const cabe = (rgb: Trio) => rgb.every((n) => n >= -FOLGA && n <= 1 + FOLGA);
const cortar = (rgb: Trio): Trio => [
  limitar(rgb[0], 0, 1),
  limitar(rgb[1], 0, 1),
  limitar(rgb[2], 0, 1),
];

export const dentroDoGamut = (cor: Oklch, gamut: Gamut) => cabe(canais(cor, gamut));

/** Distância euclidiana em OKLab (deltaEOK da CSS Color 4). */
export function distanciaOk(a: Trio, b: Trio): number {
  return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
}

export interface Ajuste {
  /** Canais de 0 a 1 no gamut pedido. */
  rgb: Trio;
  cor: Oklch;
  ajustada: boolean;
}

/**
 * Leva a cor para dentro do gamut reduzindo a saturação, com luminosidade e matiz fixos.
 * Algoritmo "CSS Gamut Mapping to an RGB Destination" da CSS Color 4: busca binária na
 * saturação, com corte local quando a diferença fica abaixo do perceptível.
 */
export function ajustarAoGamut(cor: Oklch, gamut: Gamut = 'srgb'): Ajuste {
  const direto = canais(cor, gamut);
  if (cabe(direto)) return { rgb: cortar(direto), cor, ajustada: false };
  if (cor.l >= 1) return { rgb: [1, 1, 1], cor: { l: 1, c: 0, h: cor.h }, ajustada: true };
  if (cor.l <= 0) return { rgb: [0, 0, 0], cor: { l: 0, c: 0, h: cor.h }, ajustada: true };

  const oklab = gamut === 'srgb' ? srgbOklab : p3Oklab;
  const erro = (atual: Oklch, rgb: Trio) => distanciaOk(oklab(rgb), oklchOklab(atual));
  const pronto = (rgb: Trio): Ajuste => ({ rgb, cor: oklabOklch(oklab(rgb)), ajustada: true });

  let cortada = cortar(direto);
  if (erro(cor, cortada) < JND) return pronto(cortada);

  let min = 0;
  let max = cor.c;
  let minCabe = true;
  while (max - min > EPSILON) {
    const c = (min + max) / 2;
    const atual = { ...cor, c };
    const rgb = canais(atual, gamut);
    if (minCabe && cabe(rgb)) {
      min = c;
      continue;
    }
    cortada = cortar(rgb);
    const e = erro(atual, cortada);
    if (e >= JND) {
      max = c;
    } else if (JND - e < EPSILON) {
      break;
    } else {
      minCabe = false;
      min = c;
    }
  }
  return pronto(cortada);
}
