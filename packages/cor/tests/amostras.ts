import type { Trio } from '../src';

/** Sequência fixa de cores sRGB de 8 bits: aleatória na aparência, igual em toda execução. */
export function amostras(quantidade: number): Trio[] {
  let s = 20261226;
  const proximo = () => {
    s = (Math.imul(s ^ (s >>> 15), 2246822519) + 3266489917) >>> 0;
    return (s >>> 8) & 255;
  };
  return Array.from({ length: quantidade }, () => [proximo(), proximo(), proximo()] as Trio);
}
export const unidade = (rgb: Trio): Trio => [rgb[0] / 255, rgb[1] / 255, rgb[2] / 255];
