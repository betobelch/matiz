import { describe, expect, it } from 'vitest';
import {
  acharConflitos,
  contrasteApca,
  DICROMACIAS,
  contrasteWcag,
  ehRef,
  extrairCores,
  lerCor,
  lerPaleta,
  montarSistema,
  novaEscala,
  novaPaleta,
  PARES,
  srgbOklch,
  sugerirBase,
  TOKENS,
  type Oklch,
  type Paleta,
} from '../src';
import { amostras, unidade } from './amostras';

const cor = (txt: string): Oklch => {
  const r = lerCor(txt);
  if (!r.ok) throw new Error(r.erro);
  return r.cor;
};
const dif = (a: number, b: number) => Math.abs(((b - a + 540) % 360) - 180);

describe('cores semânticas sugeridas', () => {
  it('ficam na família esperada e se afastam da primária parecida', () => {
    for (let h = 0; h < 360; h += 5) {
      const p = { l: 0.55, c: 0.18, h };
      expect(dif(sugerirBase('sucesso', p).h, 162)).toBeLessThanOrEqual(4);
      expect(dif(sugerirBase('alerta', p).h, 71)).toBeLessThanOrEqual(4);
      expect(dif(sugerirBase('erro', p).h, 23)).toBeLessThanOrEqual(5);
    }
    const vermelha = { l: 0.55, c: 0.2, h: 30 };
    expect(dif(sugerirBase('erro', vermelha).h, 30)).toBeGreaterThan(dif(23, 30));
  });

  it('primária cinza não contamina as sugestões', () => {
    expect(sugerirBase('sucesso', { l: 0.5, c: 0, h: 0 }).h).toBe(162);
  });
});

describe('tokens', () => {
  it('os pares recomendados passam nos dois modos para 1.500 cores primárias', () => {
    const falhas: string[] = [];
    for (const rgb of [
      ...amostras(1494),
      [255, 255, 0],
      [0, 0, 0],
      [255, 255, 255],
      [0, 255, 0],
      [255, 0, 0],
      [0, 0, 255],
    ] as const) {
      const s = montarSistema(novaPaleta('t', srgbOklch(unidade(rgb))));
      for (const modo of ['claro', 'escuro'] as const) {
        for (const p of PARES) {
          const razao = contrasteWcag(s[modo][p.frente].rgb, s[modo][p.fundo].rgb);
          if (razao < p.minimo) falhas.push(`${rgb.join()} ${modo} ${p.nome} ${razao.toFixed(2)}`);
        }
      }
    }
    expect(falhas).toEqual([]);
  });

  it('usa a cor da marca no botão quando o contraste permite', () => {
    const s = montarSistema(novaPaleta('t', cor('#2F5DD0')));
    expect(s.claro.acao.hex).toBe('#2F5DD0');
    expect(s.claro['acao-hover'].ref).not.toBe(s.claro.acao.ref);
  });

  it('troca do usuário vale só no modo escolhido e fica marcada', () => {
    const p = novaPaleta('t', cor('#2F5DD0'));
    const s = montarSistema({ ...p, tokens: { claro: { fundo: 'primaria.50' }, escuro: {} } });
    expect(s.claro.fundo).toMatchObject({ ref: 'primaria.50', editado: true });
    expect(s.escuro.fundo.editado).toBe(false);
  });

  it('papéis ausentes são derivados; definidos deixam de ser', () => {
    const p = novaPaleta('t', cor('#2F5DD0'));
    expect(montarSistema(p).derivadas).toHaveLength(6);
    const com = { ...p, escalas: [...p.escalas, novaEscala('erro', cor('#B00020'))] };
    expect(montarSistema(com).derivadas).not.toContain('erro');
  });

  it('valida referências', () => {
    for (const r of ['branco', 'preto', 'neutra.50', 'primaria.950']) expect(ehRef(r)).toBe(true);
    for (const r of ['neutra.55', 'roxo.50', 'neutra.050', 'neutra', 5, null])
      expect(ehRef(r)).toBe(false);
  });
});

describe('leitura de paleta externa', () => {
  const boa = () => JSON.parse(JSON.stringify(novaPaleta('Teste', cor('#2F5DD0')))) as Paleta;

  it('devolve igual uma paleta válida', () => expect(lerPaleta(boa())).toEqual(boa()));

  it.each([
    ['nulo', () => null],
    ['sem escalas', () => ({ ...boa(), escalas: [] })],
    ['sem primária', () => ({ ...boa(), escalas: [novaEscala('erro', cor('#f00'))] })],
    ['papel repetido', () => ({ ...boa(), escalas: [boa().escalas[0], boa().escalas[0]] })],
    [
      'curva invertida',
      () => ({ ...boa(), escalas: [{ ...boa().escalas[0]!, curva: [0.1, 0.3, 0.5, 0.7, 0.9] }] }),
    ],
    ['número enorme', () => ({ ...boa(), escalas: [{ ...boa().escalas[0]!, satClaros: 1e9 }] })],
    [
      'tom inexistente',
      () => ({
        ...boa(),
        escalas: [{ ...boa().escalas[0]!, manuais: { 55: { l: 0, c: 0, h: 0 } } }],
      }),
    ],
    ['token desconhecido', () => ({ ...boa(), tokens: { claro: { x: 'branco' }, escuro: {} } })],
    [
      'referência inválida',
      () => ({ ...boa(), tokens: { claro: { fundo: 'url(x)' }, escuro: {} } }),
    ],
  ])('recusa: %s', (_, montar) => expect(lerPaleta(montar())).toBeNull());

  it('a lista de tokens não tem repetidos', () => expect(new Set(TOKENS).size).toBe(TOKENS.length));
});

describe('extração de imagem', () => {
  const imagem = (blocos: [string, number][]) => {
    const px: number[] = [];
    for (const [hex, n] of blocos) {
      const v = parseInt(hex.slice(1), 16);
      for (let i = 0; i < n; i++) px.push((v >> 16) & 255, (v >> 8) & 255, v & 255, 255);
    }
    return new Uint8ClampedArray(px);
  };

  it('encontra as cores exatas de um logo chapado, da maior para a menor', () => {
    const r = extrairCores(
      imagem([
        ['#FFFFFF', 600],
        ['#D7263D', 250],
        ['#1B998B', 120],
        ['#2E294E', 30],
      ]),
    );
    expect(r.map((x) => x.hex)).toEqual(['#FFFFFF', '#D7263D', '#1B998B', '#2E294E']);
    expect(r[1]!.parte).toBeCloseTo(0.25);
  });

  it('pixels misturados nas bordas não alteram a cor do logo', () => {
    const r = extrairCores(
      imagem([
        ['#F4EBDD', 500],
        ['#C8452D', 250],
        ['#D27259', 9],
        ['#C1432F', 6],
        ['#22406B', 90],
      ]),
    );
    expect(r.slice(0, 3).map((x) => x.hex)).toEqual(['#F4EBDD', '#C8452D', '#22406B']);
  });

  it('ignora pixels transparentes e imagem vazia', () => {
    const px = imagem([
      ['#FF0000', 10],
      ['#00FF00', 10],
    ]);
    for (let i = 40; i < 80; i += 4) px[i + 3] = 0;
    expect(extrairCores(px).map((x) => x.hex)).toEqual(['#FF0000']);
    expect(extrairCores(new Uint8ClampedArray(40))).toEqual([]);
  });

  it('devolve no máximo 6 cores e sempre o mesmo resultado', () => {
    const px = new Uint8ClampedArray(amostras(20000).flatMap((c) => [...c, 255]));
    const r = extrairCores(px);
    expect(r.length).toBeGreaterThanOrEqual(3);
    expect(r.length).toBeLessThanOrEqual(6);
    expect(extrairCores(px)).toEqual(r);
  });
});

describe('cores de estado e daltonismo', () => {
  it('as automáticas não se confundem em nenhuma dicromacia, nos dois modos', () => {
    const ruins: string[] = [];
    for (const rgb of amostras(300)) {
      const s = montarSistema(novaPaleta('t', srgbOklch(unidade(rgb))));
      for (const modo of ['claro', 'escuro'] as const) {
        const cores = (['sucesso', 'alerta', 'erro', 'informacao'] as const).map((id) => ({
          id,
          rgb: s[modo][id].rgb,
        }));
        for (const c of acharConflitos(cores, DICROMACIAS)) {
          ruins.push(
            `${rgb.join()} ${modo} ${c.a}/${c.b} ${c.simulacao} ${c.distancia.toFixed(3)}`,
          );
        }
      }
    }
    expect(ruins).toEqual([]);
  });

  it('ficam a no máximo 3 tons da própria base', () => {
    for (let h = 0; h < 360; h += 10) {
      const s = montarSistema(novaPaleta('t', { l: 0.5, c: 0.14, h }));
      for (const modo of ['claro', 'escuro'] as const) {
        for (const id of ['sucesso', 'alerta', 'erro', 'informacao'] as const) {
          const { tons } = s.escalas[id];
          const usado = tons.findIndex((t) => `${id}.${t.tom}` === s[modo][id].ref);
          const base = tons.findIndex((t) => t.base);
          expect(Math.abs(usado - base), `matiz ${h}, ${modo}, ${id}`).toBeLessThanOrEqual(3);
        }
      }
    }
  });

  it('textos alcançam Lc 60 no APCA nos dois modos', () => {
    for (const rgb of amostras(300)) {
      const s = montarSistema(novaPaleta('t', srgbOklch(unidade(rgb))));
      for (const modo of ['claro', 'escuro'] as const) {
        for (const p of PARES.filter(
          (x) => x.uso === 'estado' || x.frente.startsWith('texto-pr'),
        )) {
          const lc = contrasteApca(s[modo][p.frente].rgb, s[modo][p.fundo].rgb);
          expect(Math.abs(lc), `${rgb.join()} ${modo} ${p.nome}`).toBeGreaterThanOrEqual(60);
        }
      }
    }
  });

  it('o botão muda de cor com o mouse e ao ser pressionado', () => {
    for (const hex of ['#7A2553', '#2F5DD0', '#F2C200', '#111111']) {
      const s = montarSistema(novaPaleta('t', cor(hex)));
      for (const modo of ['claro', 'escuro'] as const) {
        expect(s[modo]['acao-hover'].ref, `${hex} ${modo}`).not.toBe(s[modo].acao.ref);
      }
    }
  });
});
