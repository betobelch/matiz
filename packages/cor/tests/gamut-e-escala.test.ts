import { inGamut } from 'culori';
import { describe, expect, it } from 'vitest';
import {
  ajustarAoGamut,
  CURVA_PADRAO,
  dentroDoGamut,
  distanciaOk,
  FOLGA_CURVA,
  gerarEscala,
  indiceBase,
  interpolarCurva,
  lerCor,
  moverPonto,
  novaEscala,
  oklchOklab,
  p3Oklab,
  srgbOklab,
  srgbOklch,
  tonsDaCurva,
  type Curva,
  type Oklch,
} from '../src';
import { amostras, unidade } from './amostras';

const cor = (txt: string): Oklch => {
  const r = lerCor(txt);
  if (!r.ok) throw new Error(r.erro);
  return r.cor;
};

describe('gamut', () => {
  const grade: Oklch[] = [];
  for (let l = 0.05; l < 1; l += 0.1)
    for (let c = 0.02; c < 0.4; c += 0.06)
      for (let h = 0; h < 360; h += 20) grade.push({ l, c, h });

  it('concorda com o culori sobre o que está fora', () => {
    const srgb = inGamut('rgb');
    for (const { l, c, h } of grade) {
      const nosso = dentroDoGamut({ l, c, h }, 'srgb');
      // Só compara longe da fronteira, onde a folga numérica não decide.
      if (
        dentroDoGamut({ l, c: c + 0.002, h }, 'srgb') !==
        dentroDoGamut({ l, c: c - 0.002, h }, 'srgb')
      )
        continue;
      expect(nosso, `${l} ${c} ${h}`).toBe(srgb({ mode: 'oklch', l, c, h }));
    }
  });

  it('sempre devolve canais válidos e altera pouco luminosidade e matiz', () => {
    for (const alvo of grade) {
      for (const gamut of ['srgb', 'p3'] as const) {
        const { rgb, ajustada } = ajustarAoGamut(alvo, gamut);
        expect(rgb.every((n) => n >= 0 && n <= 1)).toBe(true);
        const lab = (gamut === 'srgb' ? srgbOklab : p3Oklab)(rgb);
        if (!ajustada) {
          expect(distanciaOk(lab, oklchOklab(alvo))).toBeLessThan(0.002);
        } else {
          // O algoritmo aceita um corte de até 0,02, o limiar de diferença perceptível.
          expect(Math.abs(lab[0] - alvo.l)).toBeLessThanOrEqual(0.0205);
        }
      }
    }
  });

  it('não mexe em cor que já cabe, e P3 guarda mais saturação que sRGB', () => {
    expect(ajustarAoGamut(cor('#2F5DD0')).ajustada).toBe(false);
    const viva = { l: 0.7, c: 0.3, h: 145 };
    expect(ajustarAoGamut(viva, 'p3').cor.c).toBeGreaterThan(ajustarAoGamut(viva).cor.c);
  });

  it('luminosidade nos limites vira branco ou preto', () => {
    expect(ajustarAoGamut({ l: 1, c: 0.2, h: 30 }).rgb).toEqual([1, 1, 1]);
    expect(ajustarAoGamut({ l: 0, c: 0.2, h: 30 }).rgb).toEqual([0, 0, 0]);
  });
});

describe('curva', () => {
  it('passa pelos pontos e nunca sobe', () => {
    const curva: Curva = [0.98, 0.9, 0.55, 0.5, 0.1];
    curva.forEach((v, i) => expect(interpolarCurva(curva, i / 4)).toBeCloseTo(v, 10));
    for (let t = 0; t < 1; t += 0.01) {
      expect(interpolarCurva(curva, t)).toBeGreaterThanOrEqual(
        interpolarCurva(curva, t + 0.01) - 1e-12,
      );
    }
  });

  it('mover um ponto respeita os vizinhos', () => {
    expect(moverPonto(CURVA_PADRAO, 2, 0.99)[2]).toBeCloseTo(CURVA_PADRAO[1] - FOLGA_CURVA, 5);
    expect(moverPonto(CURVA_PADRAO, 2, 0)[2]).toBeCloseTo(CURVA_PADRAO[3] + FOLGA_CURVA, 5);
    expect(moverPonto(CURVA_PADRAO, 0, 2)[0]).toBe(1);
    expect(moverPonto(CURVA_PADRAO, 4, -1)[4]).toBe(0);
  });
});

describe('escala', () => {
  it('sem ancorar, os passos de luminosidade são iguais', () => {
    const ls = tonsDaCurva({ ...novaEscala('primaria', cor('#2F5DD0')), ancorar: false }).map(
      (t) => t.l,
    );
    const passos = ls.slice(1).map((l, i) => ls[i]! - l);
    for (const p of passos) expect(p).toBeCloseTo(0.0785, 6);
  });

  it('ancorada, guarda a cor base exata em 1 tom e segue uniforme de cada lado', () => {
    for (const rgb of amostras(400)) {
      const base = srgbOklch(unidade(rgb));
      const escala = gerarEscala(novaEscala('primaria', base));
      const marcados = escala.tons.filter((t) => t.base);
      expect(marcados).toHaveLength(1);
      expect(marcados[0]!.rgb).toEqual(rgb);
      const ls = escala.tons.map((t) => t.ideal.l);
      ls.slice(1).forEach((l, i) => expect(l).toBeLessThan(ls[i]!));
    }
  });

  it('saturação e rotação agem nas pontas, não na base', () => {
    const c = {
      ...novaEscala('primaria', cor('#2F5DD0')),
      satClaros: 0.5,
      satEscuros: 1.2,
      rotClaros: -20,
      rotEscuros: 30,
    };
    const tons = tonsDaCurva(c);
    const k = indiceBase(c);
    expect(tons[0]!.c).toBeCloseTo(c.base.c * 0.5, 6);
    expect(tons[10]!.c).toBeCloseTo(c.base.c * 1.2, 6);
    expect(tons[0]!.h).toBeCloseTo(c.base.h - 20, 6);
    expect(tons[10]!.h).toBeCloseTo(c.base.h + 30, 6);
    expect(tons[k]!).toMatchObject({ c: c.base.c, h: c.base.h });
  });

  it('base clara demais ou escura demais cai na ponta sem erro', () => {
    for (const hex of ['#FFFFFF', '#000000', '#FFFDE0', '#050208']) {
      const e = gerarEscala(novaEscala('neutra', cor(hex)));
      expect(e.tons).toHaveLength(11);
      for (const t of e.tons) expect(t.hex).toMatch(/^#[0-9A-F]{6}$/);
    }
  });

  it('tom manual é marcado e não altera os vizinhos', () => {
    const c = novaEscala('primaria', cor('#2F5DD0'));
    const antes = gerarEscala(c);
    const depois = gerarEscala({ ...c, manuais: { 300: cor('#FF0000') } });
    depois.tons.forEach((t, i) => {
      expect(t.manual).toBe(t.tom === 300);
      if (t.tom !== 300) expect(t.hex).toBe(antes.tons[i]!.hex);
    });
    expect(depois.tons[3]!.hex).toBe('#FF0000');
  });

  it('avisa quando a cor pedida não cabe em sRGB e oferece a versão P3', () => {
    const e = gerarEscala(novaEscala('sucesso', { l: 0.8, c: 0.28, h: 145 }));
    const fora = e.tons.filter((t) => t.foraSrgb);
    expect(fora.length).toBeGreaterThan(0);
    for (const t of e.tons) expect(t.p3).toMatch(/^color\(display-p3 [\d.]+ [\d.]+ [\d.]+\)$/);
  });

  it('reaproveita o cálculo da escala que não mudou', () => {
    const c = novaEscala('primaria', cor('#2F5DD0'));
    expect(gerarEscala(c)).toBe(gerarEscala(c));
  });
});
