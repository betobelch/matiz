import {
  formatarHex,
  hexRgb255,
  hslRgb,
  limitar,
  oklchSrgb,
  para8bits,
  rgbHsl,
  srgbOklch,
} from './conversoes';
import type { Oklch, Trio } from './tipos';

export type FormatoCor = 'hex' | 'rgb' | 'hsl' | 'oklch';
export type Leitura = { ok: true; cor: Oklch; formato: FormatoCor } | { ok: false; erro: string };

export const arredondar = (n: number, casas: number) => {
  const f = 10 ** casas;
  return Math.round(n * f) / f + 0;
};

/** Precisão guardada na paleta: suficiente para o HEX de 8 bits voltar idêntico. */
export const normalizar = ({ l, c, h }: Oklch): Oklch => ({
  l: arredondar(limitar(l, 0, 1), 5),
  c: arredondar(limitar(c, 0, 0.5), 5),
  h: arredondar(((h % 360) + 360) % 360, 3) % 360,
});

const falha = (erro: string): Leitura => ({ ok: false, erro });

function numero(txt: string, cem: number): number {
  if (txt === 'none') return 0;
  if (!/^[+-]?(\d+\.?\d*|\.\d+)(e[+-]?\d+)?(%|deg)?$/i.test(txt)) return NaN;
  const n = parseFloat(txt);
  return txt.endsWith('%') ? (n / 100) * cem : n;
}

/** Lê HEX, rgb(), hsl() e oklch(). Transparência é recusada: uma escala precisa de cor sólida. */
export function lerCor(entrada: string): Leitura {
  const txt = entrada.trim().toLowerCase();
  if (!txt) return falha('Digite uma cor.');

  const hex = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/.exec(txt);
  if (hex) {
    const d = hex[1]!;
    const seis = d.length === 3 ? [...d].map((x) => x + x).join('') : d;
    const [r, g, b] = hexRgb255(`#${seis}`);
    return { ok: true, formato: 'hex', cor: normalizar(srgbOklch([r / 255, g / 255, b / 255])) };
  }
  if (/^#([0-9a-f]{4}|[0-9a-f]{8})$/.test(txt)) {
    return falha('Use uma cor sem transparência.');
  }

  const fn = /^(rgb|hsl|oklch)a?\(\s*([^)]*?)\s*\)$/.exec(txt);
  if (!fn) return falha('Use HEX, rgb(), hsl() ou oklch(). Exemplo: #2F5DD0.');
  const formato = fn[1] as Exclude<FormatoCor, 'hex'>;
  const partes = fn[2]!.split(/[\s,/]+/).filter(Boolean);
  if (partes.length === 4 && numero(partes[3]!, 1) !== 1) {
    return falha('Use uma cor sem transparência.');
  }
  if (partes.length !== 3 && partes.length !== 4)
    return falha(`${formato}() precisa de 3 valores.`);

  const cem = { rgb: [255, 255, 255], hsl: [360, 100, 100], oklch: [1, 0.4, 360] }[formato];
  const [a, b, c] = partes.slice(0, 3).map((p, i) => numero(p, cem[i]!)) as [
    number,
    number,
    number,
  ];
  if ([a, b, c].some(Number.isNaN)) return falha(`Há um valor inválido em ${formato}().`);

  if (formato === 'oklch') {
    if (a < 0 || a > 1) return falha('A luminosidade do oklch() vai de 0 a 1, ou de 0% a 100%.');
    if (b < 0 || b > 0.5) return falha('A saturação do oklch() vai de 0 a 0.5.');
    return { ok: true, formato, cor: normalizar({ l: a, c: b, h: c }) };
  }
  if (formato === 'rgb') {
    if ([a, b, c].some((n) => n < 0 || n > 255))
      return falha('Cada canal do rgb() vai de 0 a 255.');
    return { ok: true, formato, cor: normalizar(srgbOklch([a / 255, b / 255, c / 255])) };
  }
  if ([b, c].some((n) => n < 0 || n > 100)) {
    return falha('Saturação e luminosidade do hsl() vão de 0% a 100%.');
  }
  const h = ((a % 360) + 360) % 360;
  return { ok: true, formato, cor: normalizar(srgbOklch(hslRgb([h, b / 100, c / 100]))) };
}

export const formatarOklch = ({ l, c, h }: Oklch, casas = 3) =>
  `oklch(${arredondar(l * 100, casas - 1)}% ${arredondar(c, casas + 1)} ${arredondar(h, casas - 1)})`;

export function formatarCor(cor: Oklch, formato: FormatoCor): string {
  if (formato === 'oklch') return formatarOklch(cor);
  const rgb = para8bits(oklchSrgb(cor));
  if (formato === 'hex') return formatarHex(rgb);
  if (formato === 'rgb') return `rgb(${rgb.join(' ')})`;
  const [h, s, l] = rgbHsl(rgb.map((n) => n / 255) as unknown as Trio);
  return `hsl(${arredondar(h, 1)} ${arredondar(s * 100, 1)}% ${arredondar(l * 100, 1)}%)`;
}
