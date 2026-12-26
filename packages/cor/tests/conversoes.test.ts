import { converter } from 'culori';
import { describe, expect, it } from 'vitest';
import {
  formatarCor,
  formatarHex,
  hslRgb,
  lerCor,
  normalizar,
  oklchP3,
  oklchSrgb,
  p3Oklab,
  para8bits,
  rgbHsl,
  srgbOklch,
  type FormatoCor,
} from '../src';
import { amostras, unidade } from './amostras';

const paraOklch = converter('oklch');
const paraP3 = converter('p3');
const paraHsl = converter('hsl');

describe('conversões', () => {
  // Valores dos exemplos de OKLCH da CSS Color 4 e do artigo do Oklab.
  it.each([
    ['#ffffff', 1, 0, null],
    ['#000000', 0, 0, null],
    ['#ff0000', 0.62796, 0.25768, 29.234],
    ['#00ff00', 0.86644, 0.29483, 142.495],
    ['#0000ff', 0.45201, 0.31321, 264.052],
  ])('%s em OKLCH', (hex, l, c, h) => {
    const r = lerCor(hex);
    if (!r.ok) throw new Error(r.erro);
    expect(r.cor.l).toBeCloseTo(l, 4);
    expect(r.cor.c).toBeCloseTo(c, 4);
    if (h !== null) expect(r.cor.h).toBeCloseTo(h, 2);
  });

  it('coincide com o culori em 2.000 cores', () => {
    for (const rgb of amostras(2000)) {
      const [r, g, b] = unidade(rgb);
      const nosso = srgbOklch([r, g, b]);
      const deles = paraOklch({ mode: 'rgb', r, g, b });
      expect(Math.abs(nosso.l - deles.l)).toBeLessThan(1e-5);
      expect(Math.abs(nosso.c - deles.c)).toBeLessThan(1e-5);
      if (nosso.c > 0.005) {
        const dif = Math.abs(nosso.h - (deles.h ?? 0));
        expect(Math.min(dif, 360 - dif)).toBeLessThan(0.05);
      }
      const p3 = oklchP3(nosso);
      const p3Deles = paraP3({ mode: 'rgb', r, g, b });
      expect(Math.abs(p3[0] - p3Deles.r)).toBeLessThan(1e-4);
      expect(Math.abs(p3[1] - p3Deles.g)).toBeLessThan(1e-4);
      expect(Math.abs(p3[2] - p3Deles.b)).toBeLessThan(1e-4);
    }
  });

  it('volta ao mesmo HEX depois de guardar com a precisão da paleta', () => {
    for (const rgb of amostras(5000)) {
      expect(para8bits(oklchSrgb(normalizar(srgbOklch(unidade(rgb)))))).toEqual(rgb);
    }
  });

  it('P3 vai e volta', () => {
    const lab = p3Oklab([0.2, 0.7, 0.4]);
    const c = Math.hypot(lab[1], lab[2]);
    const h = (Math.atan2(lab[2], lab[1]) * 180) / Math.PI;
    oklchP3({ l: lab[0], c, h }).forEach((n, i) => expect(n).toBeCloseTo([0.2, 0.7, 0.4][i]!, 6));
  });

  it('HSL coincide com o culori e volta ao RGB', () => {
    for (const rgb of amostras(500)) {
      const [r, g, b] = unidade(rgb);
      const hsl = rgbHsl([r, g, b]);
      const deles = paraHsl({ mode: 'rgb', r, g, b });
      expect(hsl[1]).toBeCloseTo(deles.s, 6);
      expect(hsl[2]).toBeCloseTo(deles.l, 6);
      if (hsl[1] > 0) expect(hsl[0]).toBeCloseTo(deles.h ?? 0, 4);
      hslRgb(hsl).forEach((n, i) => expect(n).toBeCloseTo([r, g, b][i]!, 6));
    }
  });
});

describe('leitura de cores', () => {
  const hex = (entrada: string) => {
    const r = lerCor(entrada);
    return r.ok ? formatarHex(para8bits(oklchSrgb(r.cor))) : r.erro;
  };

  it.each([
    ['#2f5dd0', '#2F5DD0'],
    ['2F5DD0', '#2F5DD0'],
    [' #abc ', '#AABBCC'],
    ['rgb(47, 93, 208)', '#2F5DD0'],
    ['rgb(47 93 208)', '#2F5DD0'],
    ['rgba(47, 93, 208, 1)', '#2F5DD0'],
    ['rgb(100% 0% 0%)', '#FF0000'],
    ['hsl(0 100% 50%)', '#FF0000'],
    ['hsl(120deg, 100%, 50%)', '#00FF00'],
    ['hsl(-120 100% 50%)', '#0000FF'],
    ['oklch(62.796% 0.25768 29.234)', '#FF0000'],
    ['oklch(0.5 none none)', '#636363'],
  ])('%s', (entrada, esperado) => expect(hex(entrada)).toBe(esperado));

  it.each([
    ['', 'Digite uma cor.'],
    ['azul', 'Use HEX'],
    ['#12345', 'Use HEX'],
    ['#11223344', 'sem transparência'],
    ['rgb(1 2 3 / 0.5)', 'sem transparência'],
    ['rgb(300 0 0)', 'de 0 a 255'],
    ['rgb(1 2)', 'precisa de 3 valores'],
    ['rgb(1 2 x)', 'valor inválido'],
    ['hsl(0 120% 50%)', 'de 0% a 100%'],
    ['oklch(2 0.1 30)', 'de 0 a 1'],
    ['oklch(0.5 0.9 30)', 'de 0 a 0.5'],
  ])('recusa "%s" com explicação', (entrada, erro) => expect(hex(entrada)).toContain(erro));

  it('o que é formatado é lido de volta como a mesma cor', () => {
    for (const rgb of amostras(300)) {
      const cor = normalizar(srgbOklch(unidade(rgb)));
      for (const f of ['hex', 'rgb', 'oklch'] as FormatoCor[]) {
        expect(hex(formatarCor(cor, f)), f).toBe(formatarHex(rgb));
      }
    }
  });
});
