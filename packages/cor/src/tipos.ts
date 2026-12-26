/** Cor em OKLCH: l de 0 a 1, c a partir de 0, h em graus (0 a 360). */
export interface Oklch {
  l: number;
  c: number;
  h: number;
}

/** Três canais. A unidade (0 a 1, linear ou 0 a 255) depende da função e está no nome dela. */
export type Trio = readonly [number, number, number];

export const TONS = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950] as const;
export type Tom = (typeof TONS)[number];

export const PAPEIS = [
  'primaria',
  'secundaria',
  'neutra',
  'sucesso',
  'alerta',
  'erro',
  'informacao',
] as const;
export type Papel = (typeof PAPEIS)[number];

export type Modo = 'claro' | 'escuro';
export type Gamut = 'srgb' | 'p3';

/** Curva de luminosidade: cinco pontos de controle, do tom 50 ao 950. */
export type Curva = readonly [number, number, number, number, number];

export interface ConfigEscala {
  papel: Papel;
  base: Oklch;
  curva: Curva;
  /** Fração da saturação da base que resta no tom 50 e no tom 950. */
  satClaros: number;
  satEscuros: number;
  /** Rotação de matiz, em graus, no tom 50 e no tom 950. */
  rotClaros: number;
  rotEscuros: number;
  /** Mantém a cor base exata no tom de luminosidade mais próxima. */
  ancorar: boolean;
  manuais: Partial<Record<Tom, Oklch>>;
}
