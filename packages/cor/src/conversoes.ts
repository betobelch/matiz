import type { Oklch, Trio } from './tipos';

/*
 * Matrizes e funções de transferência da CSS Color Module Level 4 (W3C),
 * seção "Sample code for color conversions".
 */
type Matriz = readonly [Trio, Trio, Trio];

const SRGB_XYZ: Matriz = [
  [506752 / 1228815, 87881 / 245763, 12673 / 70218],
  [87098 / 409605, 175762 / 245763, 12673 / 175545],
  [7918 / 409605, 87881 / 737289, 1001167 / 1053270],
];
const XYZ_SRGB: Matriz = [
  [12831 / 3959, -329 / 214, -1974 / 3959],
  [-851781 / 878810, 1648619 / 878810, 36519 / 878810],
  [705 / 12673, -2585 / 12673, 705 / 667],
];
const XYZ_P3: Matriz = [
  [446124 / 178915, -333277 / 357830, -72051 / 178915],
  [-14852 / 17905, 63121 / 35810, 423 / 17905],
  [11844 / 330415, -50337 / 660830, 316169 / 330415],
];
const P3_XYZ: Matriz = [
  [608311 / 1250200, 189793 / 714400, 198249 / 1000160],
  [35783 / 156275, 247089 / 357200, 198249 / 2500400],
  [0, 32229 / 714400, 5220557 / 5000800],
];
const XYZ_LMS: Matriz = [
  [0.819022437996703, 0.3619062600528904, -0.1288737815209879],
  [0.0329836539323885, 0.9292868615863434, 0.0361446663506424],
  [0.0481771893596242, 0.2642395317527308, 0.6335478284694309],
];
const LMS_XYZ: Matriz = [
  [1.2268798758459243, -0.5578149944602171, 0.2813910456659647],
  [-0.0405757452148008, 1.112286803280317, -0.0717110580655164],
  [-0.0763729366746601, -0.4214933324022432, 1.5869240198367816],
];
const LMS_OKLAB: Matriz = [
  [0.210454268309314, 0.7936177747023054, -0.0040720430116193],
  [1.9779985324311684, -2.42859224204858, 0.450593709617411],
  [0.0259040424655478, 0.7827717124575296, -0.8086757549230774],
];
const OKLAB_LMS: Matriz = [
  [1, 0.3963377773761749, 0.2158037573099136],
  [1, -0.1055613458156586, -0.0638541728258133],
  [1, -0.0894841775298119, -1.2914855480194092],
];

export function aplicar(m: Matriz, v: Trio): Trio {
  return [
    m[0][0] * v[0] + m[0][1] * v[1] + m[0][2] * v[2],
    m[1][0] * v[0] + m[1][1] * v[1] + m[1][2] * v[2],
    m[2][0] * v[0] + m[2][1] * v[1] + m[2][2] * v[2],
  ];
}

function produto(a: Matriz, b: Matriz): Matriz {
  const coluna = (j: 0 | 1 | 2): Trio => aplicar(a, [b[0][j], b[1][j], b[2][j]]);
  const [x, y, z] = [coluna(0), coluna(1), coluna(2)];
  return [
    [x[0], y[0], z[0]],
    [x[1], y[1], z[1]],
    [x[2], y[2], z[2]],
  ];
}

// Produtos prontos: evitam a passagem por XYZ em cada tom recalculado.
const SRGB_LMS = produto(XYZ_LMS, SRGB_XYZ);
const P3_LMS = produto(XYZ_LMS, P3_XYZ);
const LMS_SRGB = produto(XYZ_SRGB, LMS_XYZ);
const LMS_P3 = produto(XYZ_P3, LMS_XYZ);

export function paraLinear(v: number): number {
  const a = Math.abs(v);
  return a <= 0.04045 ? v / 12.92 : Math.sign(v) * ((a + 0.055) / 1.055) ** 2.4;
}

export function paraGama(v: number): number {
  const a = Math.abs(v);
  return a > 0.0031308 ? Math.sign(v) * (1.055 * a ** (1 / 2.4) - 0.055) : 12.92 * v;
}

const mapear = (v: Trio, f: (n: number) => number): Trio => [f(v[0]), f(v[1]), f(v[2])];

export const srgbLinear = (rgb: Trio): Trio => mapear(rgb, paraLinear);
export const linearSrgb = (rgb: Trio): Trio => mapear(rgb, paraGama);

const lmsOklab = (lms: Trio): Trio => aplicar(LMS_OKLAB, mapear(lms, Math.cbrt));
const oklabLms = (lab: Trio): Trio => mapear(aplicar(OKLAB_LMS, lab), (n) => n ** 3);

export const srgbOklab = (rgb: Trio): Trio => lmsOklab(aplicar(SRGB_LMS, srgbLinear(rgb)));
export const p3Oklab = (rgb: Trio): Trio => lmsOklab(aplicar(P3_LMS, srgbLinear(rgb)));

export function oklabOklch([l, a, b]: Trio): Oklch {
  const c = Math.hypot(a, b);
  // Abaixo disso o matiz é ruído numérico: cinzas ficam com matiz 0.
  if (c < 1e-5) return { l, c: 0, h: 0 };
  return { l, c, h: ((Math.atan2(b, a) * 180) / Math.PI + 360) % 360 };
}

export function oklchOklab({ l, c, h }: Oklch): Trio {
  const r = (h * Math.PI) / 180;
  return [l, c * Math.cos(r), c * Math.sin(r)];
}

/** sRGB de 0 a 1. Sem ajuste de gamut: os canais podem sair do intervalo. */
export const oklchSrgb = (cor: Oklch): Trio =>
  linearSrgb(aplicar(LMS_SRGB, oklabLms(oklchOklab(cor))));

/** Display P3 de 0 a 1. Sem ajuste de gamut. */
export const oklchP3 = (cor: Oklch): Trio => linearSrgb(aplicar(LMS_P3, oklabLms(oklchOklab(cor))));

export const srgbOklch = (rgb: Trio): Oklch => oklabOklch(srgbOklab(rgb));

export const limitar = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n));

export const para8bits = (rgb: Trio): Trio =>
  mapear(rgb, (n) => Math.round(limitar(n, 0, 1) * 255));

export function formatarHex(rgb255: Trio): string {
  return `#${rgb255.map((n) => n.toString(16).padStart(2, '0')).join('')}`.toUpperCase();
}

export function hexRgb255(hex: string): Trio {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

export function rgbHsl([r, g, b]: Trio): Trio {
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const d = max - min;
  const l = (max + min) / 2;
  if (d < 1e-7) return [0, 0, l];
  const s = d / (1 - Math.abs(2 * l - 1));
  const h = max === r ? ((g - b) / d + 6) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [h * 60, s, l];
}

export function hslRgb([h, s, l]: Trio): Trio {
  const f = (n: number) => {
    const k = (n + h / 30) % 12;
    return l - s * Math.min(l, 1 - l) * Math.max(-1, Math.min(k - 3, 9 - k, 1));
  };
  return [f(0), f(8), f(4)];
}
