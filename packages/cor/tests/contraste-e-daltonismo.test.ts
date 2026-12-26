import { APCAcontrast, sRGBtoY } from 'apca-w3';
import { wcagContrast } from 'culori';
import { describe, expect, it } from 'vitest';
import {
  acharConflitos,
  contrasteApca,
  contrasteWcag,
  formatarHex,
  formatarRazao,
  hexRgb255,
  MATRIZES,
  niveisWcag,
  resumirMatriz,
  simular,
  SIMULACOES,
  usoApca,
} from '../src';
import { amostras } from './amostras';

const c = hexRgb255;

describe('WCAG 2.x', () => {
  // Limites conhecidos: 21:1 é o máximo; #767676 é o cinza mais claro que passa em AA no branco.
  it.each([
    ['#000000', '#FFFFFF', '21,00', 'AAA', 'AAA'],
    ['#767676', '#FFFFFF', '4,54', 'AA', 'AAA'],
    ['#777777', '#FFFFFF', '4,47', 'falha', 'AA'],
    ['#949494', '#FFFFFF', '3,03', 'falha', 'AA'],
    ['#959595', '#FFFFFF', '2,99', 'falha', 'falha'],
    ['#595959', '#FFFFFF', '7,00', 'AAA', 'AAA'],
    ['#FFFFFF', '#FFFFFF', '1,00', 'falha', 'falha'],
  ])('%s em %s', (a, b, razao, normal, grande) => {
    const r = contrasteWcag(c(a), c(b));
    expect(formatarRazao(r)).toBe(razao);
    expect(niveisWcag(r)).toEqual({ normal, grande });
  });

  it('coincide com o culori e não depende da ordem', () => {
    const cores = amostras(1000);
    for (let i = 1; i < cores.length; i++) {
      const [a, b] = [cores[i - 1]!, cores[i]!];
      const r = contrasteWcag(a, b);
      expect(r).toBe(contrasteWcag(b, a));
      expect(r).toBeCloseTo(wcagContrast(formatarHex(a), formatarHex(b)), 2);
    }
  });
});

describe('APCA 0.0.98G-4g', () => {
  // Pares e resultados do teste oficial do pacote apca-w3 (test/index.js).
  it.each([
    ['#888888', '#FFFFFF', 63.056469930209424],
    ['#FFFFFF', '#888888', -68.54146436644962],
    ['#000000', '#AAAAAA', 58.146262578561334],
    ['#AAAAAA', '#000000', -56.24113336839742],
    ['#112233', '#DDEEFF', 91.66830811481631],
    ['#DDEEFF', '#112233', -93.06770049484275],
    ['#112233', '#444444', 8.32326136957393],
    ['#444444', '#112233', -7.526878460278154],
  ])('%s sobre %s', (texto, fundo, lc) => {
    expect(contrasteApca(c(texto), c(fundo))).toBeCloseTo(lc, 9);
  });

  it('coincide com o pacote oficial apca-w3 em 5.000 pares', () => {
    const cores = amostras(5001);
    for (let i = 1; i < cores.length; i++) {
      const [t, f] = [cores[i - 1]!, cores[i]!];
      const oficial = Number(APCAcontrast(sRGBtoY([...t]), sRGBtoY([...f])));
      expect(contrasteApca(t, f)).toBeCloseTo(oficial, 9);
    }
  });

  it('descreve o uso por faixa, nos dois sentidos', () => {
    expect(usoApca(-92)).toBe(usoApca(92));
    expect(new Set([95, 80, 65, 50, 35, 20, 5].map(usoApca)).size).toBe(7);
  });
});

describe('matriz', () => {
  it('resume os pares de cada dupla de escalas', () => {
    const [r] = resumirMatriz([[c('#000000'), c('#FFFFFF')]]);
    expect(r![0]).toEqual({ total: 4, aa: 2, passosTexto: 1, passosGrande: 1 });
  });
});

describe('daltonismo', () => {
  it('as matrizes preservam o branco', () => {
    for (const s of SIMULACOES) {
      for (const linha of MATRIZES[s]) expect(linha[0] + linha[1] + linha[2]).toBeCloseTo(1, 5);
      expect(simular([255, 255, 255], s)).toEqual([255, 255, 255]);
      expect(simular([0, 0, 0], s)).toEqual([0, 0, 0]);
    }
  });

  it('acromatopsia devolve cinza com a mesma luminância', () => {
    for (const rgb of amostras(200)) {
      const s = simular(rgb, 'acromatopsia');
      expect(new Set(s).size).toBe(1);
      expect(contrasteWcag(rgb, s)).toBeLessThan(1.03);
    }
  });

  it('aponta verde e vermelho de mesma luminosidade só para quem confunde os dois', () => {
    const cores = [
      { id: 'sucesso', rgb: c('#6E8B1F') },
      { id: 'erro', rgb: c('#C0603A') },
    ];
    const achados = acharConflitos(cores).map((x) => x.simulacao);
    expect(achados).toContain('deuteranopia');
    expect(achados).not.toContain('tritanopia');
  });

  it('não acusa cores bem separadas', () => {
    expect(
      acharConflitos([
        { id: 'a', rgb: c('#0B3D91') },
        { id: 'b', rgb: c('#FFD84D') },
      ]),
    ).toEqual([]);
  });
});
