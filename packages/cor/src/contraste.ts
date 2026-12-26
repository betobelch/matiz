import { paraLinear } from './conversoes';
import type { Trio } from './tipos';

// A mesma cor é comparada com dezenas de outras: a parte cara é feita uma vez.
const luminancias = new WeakMap<Trio, number>();

/** Luminância relativa da WCAG 2.2, a partir de canais de 0 a 255. */
export function luminancia(rgb: Trio): number {
  let y = luminancias.get(rgb);
  if (y === undefined) {
    y =
      0.2126 * paraLinear(rgb[0] / 255) +
      0.7152 * paraLinear(rgb[1] / 255) +
      0.0722 * paraLinear(rgb[2] / 255);
    luminancias.set(rgb, y);
  }
  return y;
}

/** Razão de contraste da WCAG 2.x, de 1 a 21. */
export function contrasteWcag(a: Trio, b: Trio): number {
  const [x, y] = [luminancia(a), luminancia(b)];
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}

export type Nivel = 'AAA' | 'AA' | 'falha';
export interface Resultado {
  normal: Nivel;
  grande: Nivel;
}

/** A comparação usa o valor exato: 4,499 não passa em AA mesmo aparecendo como 4,50. */
export const niveisWcag = (razao: number): Resultado => ({
  normal: razao >= 7 ? 'AAA' : razao >= 4.5 ? 'AA' : 'falha',
  grande: razao >= 4.5 ? 'AAA' : razao >= 3 ? 'AA' : 'falha',
});

/** Trunca em vez de arredondar, para o texto nunca prometer mais do que o cálculo. */
export const formatarRazao = (razao: number) =>
  (Math.floor(razao * 100 + 1e-9) / 100).toFixed(2).replace('.', ',');

// Constantes do APCA 0.0.98G-4g (SAPC-APCA, Myndex).
const LIMIAR_PRETO = 0.022;
const luminanciaApca = (rgb: Trio) => {
  const y =
    0.2126729 * (rgb[0] / 255) ** 2.4 +
    0.7151522 * (rgb[1] / 255) ** 2.4 +
    0.072175 * (rgb[2] / 255) ** 2.4;
  return y >= LIMIAR_PRETO ? y : y + (LIMIAR_PRETO - y) ** 1.414;
};

/**
 * Contraste APCA em Lc. A ordem importa: positivo para texto escuro em fundo claro,
 * negativo para texto claro em fundo escuro.
 */
export function contrasteApca(texto: Trio, fundo: Trio): number {
  const t = luminanciaApca(texto);
  const f = luminanciaApca(fundo);
  if (Math.abs(f - t) < 0.0005) return 0;
  if (f > t) {
    const s = (f ** 0.56 - t ** 0.57) * 1.14;
    return s < 0.1 ? 0 : (s - 0.027) * 100;
  }
  const s = (f ** 0.65 - t ** 0.62) * 1.14;
  return s > -0.1 ? 0 : (s + 0.027) * 100;
}

/** Uso indicado pelos níveis simples do APCA (ARC Bronze). */
export function usoApca(lc: number): string {
  const v = Math.abs(lc);
  if (v >= 90) return 'preferível para texto corrido';
  if (v >= 75) return 'mínimo para texto corrido';
  if (v >= 60) return 'mínimo para outros textos de leitura';
  if (v >= 45) return 'só para títulos e textos grandes';
  if (v >= 30) return 'só para textos auxiliares e ícones';
  if (v >= 15) return 'só para elementos sem texto';
  return 'pouco visível';
}

export interface ResumoPar {
  total: number;
  aa: number;
  /**
   * Menor distância, em posições na escala, a partir da qual todo par passa. Null quando
   * nem os extremos passam.
   */
  passosTexto: number | null;
  passosGrande: number | null;
}

/**
 * Compara cada cor com todas as outras, em grupos (uma escala por grupo). É a parte pesada
 * da matriz e pode rodar num Web Worker.
 */
export function resumirMatriz(grupos: readonly (readonly Trio[])[]): ResumoPar[][] {
  return grupos.map((linhas) =>
    grupos.map((colunas) => {
      let aa = 0;
      // Maior distância em que ainda existe um par reprovado.
      let [falhaTexto, falhaGrande] = [-1, -1];
      linhas.forEach((texto, i) =>
        colunas.forEach((fundo, j) => {
          const razao = contrasteWcag(texto, fundo);
          const d = Math.abs(i - j);
          if (razao >= 4.5) aa++;
          else falhaTexto = Math.max(falhaTexto, d);
          if (razao < 3) falhaGrande = Math.max(falhaGrande, d);
        }),
      );
      const maior = Math.max(linhas.length, colunas.length) - 1;
      const passos = (falha: number) => (falha >= maior ? null : falha + 1);
      return {
        total: linhas.length * colunas.length,
        aa,
        passosTexto: passos(falhaTexto),
        passosGrande: passos(falhaGrande),
      };
    }),
  );
}
