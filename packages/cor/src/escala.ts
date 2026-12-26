import { formatarHex, limitar, para8bits } from './conversoes';
import { ajustarAoGamut, dentroDoGamut } from './gamut';
import { arredondar, normalizar } from './texto';
import {
  TONS,
  type ConfigEscala,
  type Curva,
  type Oklch,
  type Papel,
  type Tom,
  type Trio,
} from './tipos';

/** Passos iguais de luminosidade OKLCH do tom 50 ao 950. */
export const CURVA_PADRAO: Curva = [0.975, 0.77875, 0.5825, 0.38625, 0.19];
export const FOLGA_CURVA = 0.02;

export interface TomCalculado {
  tom: Tom;
  /** Cor pedida pela curva ou pelo ajuste manual, antes do gamut. */
  ideal: Oklch;
  /** Cor em sRGB: é a que vai para contraste, tokens e exportação. */
  cor: Oklch;
  hex: string;
  rgb: Trio;
  /** Versão Display P3 em CSS. */
  p3: string;
  foraSrgb: boolean;
  foraP3: boolean;
  manual: boolean;
  /** É o tom que guarda a cor base. */
  base: boolean;
}

export interface EscalaCalculada {
  papel: Papel;
  config: ConfigEscala;
  tons: readonly TomCalculado[];
}

export function novaEscala(papel: Papel, base: Oklch): ConfigEscala {
  return {
    papel,
    base: normalizar(base),
    curva: CURVA_PADRAO,
    satClaros: 0.15,
    satEscuros: 0.4,
    rotClaros: 0,
    rotEscuros: 0,
    ancorar: true,
    manuais: {},
  };
}

/** Interpolação cúbica monótona (Fritsch-Carlson): passa pelos pontos sem criar ondulações. */
export function interpolarCurva(curva: Curva, t: number): number {
  const n = curva.length - 1;
  const h = 1 / n;
  const inclinacao = (i: number) => (curva[i + 1]! - curva[i]!) / h;
  const tangente = (i: number) => {
    if (i === 0) return inclinacao(0);
    if (i === n) return inclinacao(n - 1);
    const a = inclinacao(i - 1);
    const b = inclinacao(i);
    return a * b <= 0 ? 0 : (2 * a * b) / (a + b);
  };
  const i = Math.min(n - 1, Math.floor(limitar(t, 0, 1) * n));
  const s = limitar(t, 0, 1) * n - i;
  const [s2, s3] = [s * s, s * s * s];
  return (
    (2 * s3 - 3 * s2 + 1) * curva[i]! +
    (s3 - 2 * s2 + s) * h * tangente(i) +
    (-2 * s3 + 3 * s2) * curva[i + 1]! +
    (s3 - s2) * h * tangente(i + 1)
  );
}

/** Move um ponto da curva mantendo a ordem do claro para o escuro. */
export function moverPonto(curva: Curva, indice: number, valor: number): Curva {
  const max = indice === 0 ? 1 : curva[indice - 1]! - FOLGA_CURVA;
  const min = indice === curva.length - 1 ? 0 : curva[indice + 1]! + FOLGA_CURVA;
  const nova = [...curva];
  nova[indice] = arredondar(limitar(valor, min, max), 5);
  return nova as unknown as Curva;
}

const luminosidades = (curva: Curva) => TONS.map((_, i) => interpolarCurva(curva, i / 10));

/** Índice do tom cuja luminosidade na curva fica mais próxima da cor base. */
export function indiceBase(config: ConfigEscala): number {
  const ls = luminosidades(config.curva);
  let melhor = 0;
  ls.forEach((l, i) => {
    if (Math.abs(l - config.base.l) < Math.abs(ls[melhor]! - config.base.l)) melhor = i;
  });
  return melhor;
}

/** Os 11 tons pedidos pela curva, sem ajustes manuais e sem gamut. */
export function tonsDaCurva(config: ConfigEscala): Oklch[] {
  const { base, satClaros, satEscuros, rotClaros, rotEscuros } = config;
  const ls = luminosidades(config.curva);
  const k = indiceBase(config);
  const desvio = config.ancorar ? base.l - ls[k]! : 0;
  const fim = TONS.length - 1;

  return ls.map((curva, i) => {
    const claro = i < k;
    // 0 no tom da base, 1 na ponta da escala.
    const u = i === k ? 0 : claro ? (k - i) / k : (i - k) / (fim - k);
    const sat = claro ? satClaros : satEscuros;
    // O desvio da base se desfaz aos poucos até as pontas: cada lado segue uniforme.
    const l = limitar(curva + desvio * (1 - u), 0, 1);
    return {
      l,
      c: base.c * (1 - (1 - sat) * u ** 1.5),
      h: (base.h + (claro ? rotClaros : rotEscuros) * u + 360) % 360,
    };
  });
}

export function calcularTom(tom: Tom, ideal: Oklch, manual: boolean, base: boolean): TomCalculado {
  const srgb = ajustarAoGamut(ideal, 'srgb');
  const p3 = srgb.ajustada ? ajustarAoGamut(ideal, 'p3') : null;
  const rgb = para8bits(srgb.rgb);
  const canaisP3 = (p3 ?? ajustarAoGamut(ideal, 'p3')).rgb.map((n) => arredondar(n, 4));
  return {
    tom,
    ideal,
    cor: srgb.cor,
    hex: formatarHex(rgb),
    rgb,
    p3: `color(display-p3 ${canaisP3.join(' ')})`,
    foraSrgb: srgb.ajustada,
    foraP3: p3 ? !dentroDoGamut(ideal, 'p3') : false,
    manual,
    base,
  };
}

const memoria = new WeakMap<ConfigEscala, EscalaCalculada>();

/** Gera a escala. O resultado fica guardado por objeto: só a escala alterada é recalculada. */
export function gerarEscala(config: ConfigEscala): EscalaCalculada {
  const pronta = memoria.get(config);
  if (pronta) return pronta;
  const k = config.ancorar ? indiceBase(config) : -1;
  const tons = tonsDaCurva(config).map((cor, i) => {
    const tom = TONS[i]!;
    const manual = config.manuais[tom];
    return calcularTom(tom, manual ?? cor, manual !== undefined, i === k);
  });
  const escala = { papel: config.papel, config, tons };
  memoria.set(config, escala);
  return escala;
}
