import { contrasteApca, contrasteWcag } from './contraste';
import { acharConflitos, DICROMACIAS, DISTANCIA_MINIMA } from './daltonismo';
import type { EscalaCalculada } from './escala';
import { PAPEIS, TONS, type Modo, type Papel, type Tom, type Trio } from './tipos';

export type Ref = 'branco' | 'preto' | `${Papel}.${Tom}`;

const estados = <P extends string>(p: P) => [p, `${p}-fundo`, `${p}-texto`] as const;

export const TOKENS = [
  'fundo',
  'superficie',
  'borda',
  'borda-controle',
  'texto-principal',
  'texto-secundario',
  'acao',
  'acao-hover',
  'acao-ativa',
  'texto-sobre-acao',
  'acao-suave',
  'acao-texto',
  'foco',
  'desabilitado-fundo',
  'desabilitado-texto',
  'destaque',
  ...estados('sucesso'),
  ...estados('alerta'),
  ...estados('erro'),
  ...estados('informacao'),
] as const;
export type TokenId = (typeof TOKENS)[number];
export type MapaTokens = Record<TokenId, Ref>;
export type Escalas = Record<Papel, EscalaCalculada>;

/** Ordem de prioridade: quem vem antes fica mais perto da própria cor base. */
const ESTADOS = ['erro', 'alerta', 'sucesso', 'informacao'] as const;
type Estado = (typeof ESTADOS)[number];

const BRANCO: Trio = [255, 255, 255];
const PRETO: Trio = [0, 0, 0];

export const ehRef = (v: unknown): v is Ref => {
  if (v === 'branco' || v === 'preto') return true;
  if (typeof v !== 'string') return false;
  const [papel, tom] = v.split('.');
  return (
    (PAPEIS as readonly string[]).includes(papel!) &&
    (TONS as readonly number[]).includes(Number(tom)) &&
    v === `${papel}.${Number(tom)}`
  );
};

export function rgbDaRef(ref: Ref, escalas: Escalas): Trio {
  if (ref === 'branco') return BRANCO;
  if (ref === 'preto') return PRETO;
  const [papel, tom] = ref.split('.') as [Papel, string];
  return escalas[papel].tons[TONS.indexOf(Number(tom) as Tom)]!.rgb;
}

export function hexDaRef(ref: Ref, escalas: Escalas): string {
  if (ref === 'branco') return '#FFFFFF';
  if (ref === 'preto') return '#000000';
  const [papel, tom] = ref.split('.') as [Papel, string];
  return escalas[papel].tons[TONS.indexOf(Number(tom) as Tom)]!.hex;
}

type Exigencia = readonly [fundo: Ref, minimo: number];

/** Lc que os textos buscam além do mínimo da WCAG, que é frouxa em fundos escuros. */
const LC_TEXTO = 60;

/**
 * Primeiro candidato que cumpre todas as exigências. Textos tentam antes cumprir também o
 * Lc do APCA. Se nenhum cumpre a WCAG, fica o que chega mais perto.
 */
function escolher(
  candidatos: readonly Ref[],
  exigencias: readonly Exigencia[],
  e: Escalas,
  texto = false,
): Ref {
  const nota = (ref: Ref) =>
    Math.min(
      ...exigencias.map(([f, min]) => contrasteWcag(rgbDaRef(ref, e), rgbDaRef(f, e)) / min),
    );
  const lido = (ref: Ref) =>
    exigencias.every(
      ([f]) => Math.abs(contrasteApca(rgbDaRef(ref, e), rgbDaRef(f, e))) >= LC_TEXTO,
    );
  const passam = candidatos.filter((ref) => nota(ref) >= 1);
  if (passam.length > 0) return (texto && passam.find(lido)) || passam[0]!;
  return candidatos.reduce((a, b) => (nota(b) > nota(a) ? b : a));
}

const refs = (papel: Papel, tons: readonly Tom[]) => tons.map((t): Ref => `${papel}.${t}`);

/**
 * Escolhe o tom de cada token pelo contraste que o uso exige (WCAG 2.2: 4,5 para texto,
 * 3 para bordas de controle, foco e ícones). Texto principal mira em 7, e todos os textos
 * em Lc 60 no APCA.
 */
export function mapearTokens(escalas: Escalas, modo: Modo): MapaTokens {
  const claro = modo === 'claro';
  const fundo: Ref = claro ? 'neutra.50' : 'neutra.950';
  const superficie: Ref = claro ? 'branco' : 'neutra.900';
  const nas = (min: number): Exigencia[] => [
    [fundo, min],
    [superficie, min],
  ];
  // Do tom mais discreto ao mais forte, conforme o modo.
  const subindo: Tom[] = claro
    ? [300, 400, 500, 600, 700, 800, 900, 950]
    : [700, 600, 500, 400, 300, 200, 100, 50];
  const meio: Tom[] = claro ? [500, 600, 700, 800, 900, 950] : [500, 400, 300, 200, 100, 50];
  const comBase = (papel: Papel): Ref[] => {
    const base = escalas[papel].tons.find((t) => t.base);
    return [...(base ? refs(papel, [base.tom]) : []), ...refs(papel, meio)];
  };

  // Ação: precisa aparecer no fundo e aceitar texto claro ou escuro por cima.
  const sobre = (ref: Ref): Ref => {
    const rgb = rgbDaRef(ref, escalas);
    const comBranco = contrasteWcag(rgb, BRANCO);
    if (comBranco >= 4.5) return 'branco';
    return comBranco >= contrasteWcag(rgb, rgbDaRef('neutra.950', escalas))
      ? 'branco'
      : 'neutra.950';
  };
  const serve = (ref: Ref, texto: Ref) =>
    contrasteWcag(rgbDaRef(ref, escalas), rgbDaRef(texto, escalas)) >= 4.5 &&
    nas(3).every(([f, m]) => contrasteWcag(rgbDaRef(ref, escalas), rgbDaRef(f, escalas)) >= m);
  const candidatas = comBase('primaria');
  const acao =
    candidatas.find((ref) => serve(ref, sobre(ref))) ?? escolher(candidatas, nas(3), escalas);
  const textoAcao = sobre(acao);
  const vizinho = (passos: number): Ref => {
    const i = TONS.indexOf(Number(acao.split('.')[1]) as Tom);
    // Afasta do texto que está por cima; sem espaço na escala, vai para o outro lado.
    const direcao = textoAcao === 'branco' ? 1 : -1;
    for (const d of [direcao, -direcao]) {
      const tom = TONS[i + d * passos];
      if (tom === undefined) continue;
      const ref: Ref = `primaria.${tom}`;
      if (contrasteWcag(rgbDaRef(ref, escalas), rgbDaRef(textoAcao, escalas)) >= 4.5) return ref;
    }
    return acao;
  };

  // Cores de estado: partem do tom da base e se afastam quando se confundiriam em alguma
  // dicromacia. Acromatopsia fica fora: sem matiz, quatro cores só se separam nos extremos
  // de luminosidade, e aí o estado precisa mesmo de ícone ou texto.
  const solidos = {} as Record<Estado, Ref>;
  for (const papel of ESTADOS) {
    const { tons } = escalas[papel];
    const base = Math.max(
      0,
      tons.findIndex((t) => t.base),
    );
    const candidatos = tons
      .map((t, i) => ({ ref: `${papel}.${t.tom}` as Ref, passos: Math.abs(i - base) }))
      .sort((a, b) => a.passos - b.passos)
      .map((c) => c.ref);
    const passam = candidatos.filter((ref) =>
      nas(3).every(([f, m]) => contrasteWcag(rgbDaRef(ref, escalas), rgbDaRef(f, escalas)) >= m),
    );
    const vizinhos = Object.values(solidos).map((ref) => ({
      id: ref,
      rgb: rgbDaRef(ref, escalas),
    }));
    // Quanto a cor se aproxima das já escolhidas, no pior caso das simulações.
    const aperto = (ref: Ref) => {
      const eu = { id: ref, rgb: rgbDaRef(ref, escalas) };
      const c = vizinhos.flatMap((v) => acharConflitos([eu, v], DICROMACIAS));
      return Math.max(0, ...c.map((x) => DISTANCIA_MINIMA - x.distancia));
    };
    solidos[papel] =
      passam.find((ref) => aperto(ref) === 0) ??
      (passam.length > 0
        ? passam.reduce((a, b) => (aperto(b) < aperto(a) ? b : a))
        : escolher(candidatos, nas(3), escalas));
  }

  const suave = (papel: Papel): Ref => `${papel}.${claro ? 50 : 900}`;
  const estado = <P extends Estado>(p: P) =>
    ({
      [p]: solidos[p],
      [`${p}-fundo`]: suave(p),
      [`${p}-texto`]: escolher(refs(p, subindo), [...nas(4.5), [suave(p), 4.5]], escalas, true),
    }) as Record<P | `${P}-fundo` | `${P}-texto`, Ref>;

  return {
    fundo,
    superficie,
    borda: claro ? 'neutra.100' : 'neutra.800',
    'borda-controle': escolher(refs('neutra', subindo), nas(3), escalas),
    'texto-principal': escolher(
      refs('neutra', claro ? [900, 950] : [100, 50]),
      nas(7),
      escalas,
      true,
    ),
    'texto-secundario': escolher(refs('neutra', subindo), nas(4.5), escalas, true),
    acao,
    'acao-hover': vizinho(1),
    'acao-ativa': vizinho(2) === acao ? vizinho(1) : vizinho(2),
    'texto-sobre-acao': textoAcao,
    'acao-suave': suave('primaria'),
    'acao-texto': escolher(
      refs('primaria', subindo),
      [...nas(4.5), [suave('primaria'), 4.5]],
      escalas,
      true,
    ),
    foco: escolher(comBase('primaria'), nas(3), escalas),
    'desabilitado-fundo': claro ? 'neutra.100' : 'neutra.800',
    'desabilitado-texto': claro ? 'neutra.400' : 'neutra.500',
    destaque: escolher(comBase('secundaria'), nas(3), escalas),
    ...estado('sucesso'),
    ...estado('alerta'),
    ...estado('erro'),
    ...estado('informacao'),
  };
}

export interface Par {
  nome: string;
  uso: 'texto' | 'borda' | 'foco' | 'estado';
  frente: TokenId;
  fundo: TokenId;
  minimo: number;
}

/** Pares recomendados: combinações que a interface usa e que precisam passar. */
export const PARES: readonly Par[] = [
  {
    nome: 'Texto principal no fundo',
    uso: 'texto',
    frente: 'texto-principal',
    fundo: 'fundo',
    minimo: 7,
  },
  {
    nome: 'Texto principal na superfície',
    uso: 'texto',
    frente: 'texto-principal',
    fundo: 'superficie',
    minimo: 7,
  },
  {
    nome: 'Texto secundário no fundo',
    uso: 'texto',
    frente: 'texto-secundario',
    fundo: 'fundo',
    minimo: 4.5,
  },
  {
    nome: 'Texto secundário na superfície',
    uso: 'texto',
    frente: 'texto-secundario',
    fundo: 'superficie',
    minimo: 4.5,
  },
  { nome: 'Texto do botão', uso: 'texto', frente: 'texto-sobre-acao', fundo: 'acao', minimo: 4.5 },
  {
    nome: 'Texto do botão com o mouse em cima',
    uso: 'texto',
    frente: 'texto-sobre-acao',
    fundo: 'acao-hover',
    minimo: 4.5,
  },
  {
    nome: 'Texto do botão pressionado',
    uso: 'texto',
    frente: 'texto-sobre-acao',
    fundo: 'acao-ativa',
    minimo: 4.5,
  },
  {
    nome: 'Link na superfície',
    uso: 'texto',
    frente: 'acao-texto',
    fundo: 'superficie',
    minimo: 4.5,
  },
  {
    nome: 'Link em fundo suave',
    uso: 'texto',
    frente: 'acao-texto',
    fundo: 'acao-suave',
    minimo: 4.5,
  },
  { nome: 'Botão no fundo', uso: 'borda', frente: 'acao', fundo: 'fundo', minimo: 3 },
  {
    nome: 'Borda de campo na superfície',
    uso: 'borda',
    frente: 'borda-controle',
    fundo: 'superficie',
    minimo: 3,
  },
  {
    nome: 'Borda de campo no fundo',
    uso: 'borda',
    frente: 'borda-controle',
    fundo: 'fundo',
    minimo: 3,
  },
  { nome: 'Foco no fundo', uso: 'foco', frente: 'foco', fundo: 'fundo', minimo: 3 },
  { nome: 'Foco na superfície', uso: 'foco', frente: 'foco', fundo: 'superficie', minimo: 3 },
  {
    nome: 'Texto de sucesso',
    uso: 'estado',
    frente: 'sucesso-texto',
    fundo: 'sucesso-fundo',
    minimo: 4.5,
  },
  {
    nome: 'Texto de alerta',
    uso: 'estado',
    frente: 'alerta-texto',
    fundo: 'alerta-fundo',
    minimo: 4.5,
  },
  { nome: 'Texto de erro', uso: 'estado', frente: 'erro-texto', fundo: 'erro-fundo', minimo: 4.5 },
  {
    nome: 'Texto de informação',
    uso: 'estado',
    frente: 'informacao-texto',
    fundo: 'informacao-fundo',
    minimo: 4.5,
  },
];
