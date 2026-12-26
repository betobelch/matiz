import {
  PAPEIS,
  TOKENS,
  type EscalaCalculada,
  type Modo,
  type Papel,
  type Ref,
  type Sistema,
  type Tom,
} from '@matiz/cor';

export interface Opcoes {
  /** Acrescenta a versão Display P3 dos tons que não cabem em sRGB. Só no CSS. */
  p3?: boolean;
}

export interface Formato {
  id: string;
  nome: string;
  arquivo: string;
  mime: string;
  explica: string;
  gerar: (nome: string, s: Sistema, opcoes: Opcoes) => string;
}

const MODOS = ['claro', 'escuro'] as const satisfies readonly Modo[];

/** Escalas que entram no arquivo: a secundária só quando foi definida ou é usada por um token. */
function escalasUsadas(s: Sistema): EscalaCalculada[] {
  const usaSecundaria = MODOS.some((m) =>
    TOKENS.some((t) => s[m][t].ref.startsWith('secundaria.')),
  );
  return PAPEIS.filter(
    (p) => p !== 'secundaria' || !s.derivadas.includes('secundaria') || usaSecundaria,
  ).map((p) => s.escalas[p]);
}

const partir = (ref: Ref): [Papel, Tom] | null => {
  if (ref === 'branco' || ref === 'preto') return null;
  const [papel, tom] = ref.split('.') as [Papel, string];
  return [papel, Number(tom) as Tom];
};

/** O nome vem do usuário: não pode fechar o comentário do arquivo gerado. */
const semComentario = (nome: string) => nome.replace(/[\r\n]+/g, ' ').replaceAll('*/', '* /');
const titulo = (nome: string) => `${semComentario(nome) || 'Paleta'}. Gerado pelo Matiz.`;

const linhas = (l: readonly string[], recuo = '  ') => l.map((x) => recuo + x).join('\n');

function blocosTema(s: Sistema, variavel: (papel: Papel, tom: Tom) => string) {
  const tokens = (modo: Modo) => [
    `color-scheme: ${modo === 'claro' ? 'light' : 'dark'};`,
    ...TOKENS.map((t) => {
      const alvo = partir(s[modo][t].ref);
      return `--${t}: ${alvo ? `var(${variavel(...alvo)})` : s[modo][t].hex};`;
    }),
  ];
  return `:root {
${linhas(tokens('claro'))}
}

/* Tema escuro: pela preferência do sistema ou com data-tema="escuro" no <html>. */
@media (prefers-color-scheme: dark) {
  :root:not([data-tema='claro']) {
${linhas(tokens('escuro'), '    ')}
  }
}
:root[data-tema='escuro'] {
${linhas(tokens('escuro'))}
}
`;
}

function blocoP3(s: Sistema, variavel: (papel: Papel, tom: Tom) => string) {
  const vivos = escalasUsadas(s).flatMap((e) =>
    e.tons.filter((t) => t.foraSrgb).map((t) => `${variavel(e.papel, t.tom)}: ${t.p3};`),
  );
  if (vivos.length === 0) return '';
  return `
/* Tons mais saturados em telas Display P3. O contraste foi conferido na versão sRGB. */
@media (color-gamut: p3) {
  :root {
${linhas(vivos, '    ')}
  }
}
`;
}

function css(nome: string, s: Sistema, { p3 }: Opcoes) {
  const variavel = (papel: Papel, tom: Tom) => `--${papel}-${tom}`;
  const tons = escalasUsadas(s).flatMap((e) =>
    e.tons.map((t) => `${variavel(e.papel, t.tom)}: ${t.hex};`),
  );
  return `/* ${titulo(nome)} */

:root {
${linhas(tons)}
}

${blocosTema(s, variavel)}${p3 ? blocoP3(s, variavel) : ''}`;
}

function tailwind(nome: string, s: Sistema, { p3 }: Opcoes) {
  const variavel = (papel: Papel, tom: Tom) => `--color-${papel}-${tom}`;
  const tons = escalasUsadas(s).flatMap((e) =>
    e.tons.map((t) => `${variavel(e.papel, t.tom)}: ${t.hex};`),
  );
  return `/* ${titulo(nome)}
   Tailwind CSS 4: importe depois de @import 'tailwindcss'.
   Uso: bg-primaria-500, text-texto-principal, border-borda. */

@theme static {
${linhas(tons)}
}

${blocosTema(s, variavel)}
@theme inline {
${linhas(TOKENS.map((t) => `--color-${t}: var(--${t});`))}
}
${p3 ? blocoP3(s, variavel) : ''}`;
}

const json = (v: unknown) => `${JSON.stringify(v, null, 2)}\n`;
const quatro = (n: number) => Math.round(n * 1e4) / 1e4;

function dtcg(nome: string, s: Sistema) {
  const cor = (hex: string, rgb: readonly number[]) => ({
    colorSpace: 'srgb',
    components: rgb.map((n) => quatro(n / 255)),
    alpha: 1,
    hex: hex.toLowerCase(),
  });
  const tema = (modo: Modo) =>
    Object.fromEntries(
      TOKENS.map((t) => {
        const { ref, hex, rgb } = s[modo][t];
        const alvo = partir(ref);
        return [t, { $value: alvo ? `{cor.${alvo[0]}.${alvo[1]}}` : cor(hex, rgb) }];
      }),
    );
  return json({
    $description: titulo(nome),
    cor: {
      $type: 'color',
      ...Object.fromEntries(
        escalasUsadas(s).map((e) => [
          e.papel,
          Object.fromEntries(e.tons.map((t) => [t.tom, { $value: cor(t.hex, t.rgb) }])),
        ]),
      ),
    },
    tema: { $type: 'color', claro: tema('claro'), escuro: tema('escuro') },
  });
}

/**
 * Corpo aceito por POST /v1/files/:key/variables da API REST do Figma. Um plugin lê o mesmo
 * arquivo e cria as coleções com figma.variables.
 */
function figma(_nome: string, s: Sistema) {
  const rgba = (rgb: readonly number[]) => ({
    r: quatro(rgb[0]! / 255),
    g: quatro(rgb[1]! / 255),
    b: quatro(rgb[2]! / 255),
    a: 1,
  });
  const escalas = escalasUsadas(s);
  const variavel = (id: string, name: string, variableCollectionId: string) => ({
    action: 'CREATE',
    id,
    name,
    variableCollectionId,
    resolvedType: 'COLOR',
  });
  return json({
    variableCollections: [
      { action: 'CREATE', id: 'cores', name: 'Cores', initialModeId: 'cores-padrao' },
      { action: 'CREATE', id: 'tokens', name: 'Tokens', initialModeId: 'claro' },
    ],
    variableModes: [
      { action: 'UPDATE', id: 'cores-padrao', name: 'Padrão', variableCollectionId: 'cores' },
      { action: 'UPDATE', id: 'claro', name: 'Claro', variableCollectionId: 'tokens' },
      { action: 'CREATE', id: 'escuro', name: 'Escuro', variableCollectionId: 'tokens' },
    ],
    variables: [
      ...escalas.flatMap((e) =>
        e.tons.map((t) => variavel(`${e.papel}-${t.tom}`, `${e.papel}/${t.tom}`, 'cores')),
      ),
      ...TOKENS.map((t) => variavel(`token-${t}`, t, 'tokens')),
    ],
    variableModeValues: [
      ...escalas.flatMap((e) =>
        e.tons.map((t) => ({
          variableId: `${e.papel}-${t.tom}`,
          modeId: 'cores-padrao',
          value: rgba(t.rgb),
        })),
      ),
      ...MODOS.flatMap((modo) =>
        TOKENS.map((t) => {
          const { ref, rgb } = s[modo][t];
          const alvo = partir(ref);
          return {
            variableId: `token-${t}`,
            modeId: modo,
            value: alvo ? { type: 'VARIABLE_ALIAS', id: alvo.join('-') } : rgba(rgb),
          };
        }),
      ),
    ],
  });
}

function scss(nome: string, s: Sistema) {
  const tons = escalasUsadas(s).flatMap((e) =>
    e.tons.map((t) => `$${e.papel}-${t.tom}: ${t.hex};`),
  );
  const mapa = (modo: Modo) => `$tema-${modo}: (
${linhas(
  TOKENS.map((t) => {
    const alvo = partir(s[modo][t].ref);
    return `'${t}': ${alvo ? `$${alvo.join('-')}` : s[modo][t].hex},`;
  }),
)}
);`;
  return `// ${titulo(nome)}
@use 'sass:map';

${tons.join('\n')}

${mapa('claro')}

${mapa('escuro')}

/// Cor de um token: color: token('texto-principal');
@function token($nome, $tema: $tema-claro) {
  @if not map.has-key($tema, $nome) {
    @error 'Token desconhecido: #{$nome}';
  }
  @return map.get($tema, $nome);
}

/// Publica os tokens como variáveis CSS: :root { @include tokens($tema-claro); }
@mixin tokens($tema) {
  @each $nome, $cor in $tema {
    --#{$nome}: #{$cor};
  }
}
`;
}

function typescript(nome: string, s: Sistema) {
  const escalas = escalasUsadas(s).map(
    (e) => `  ${e.papel}: {
${linhas(
  e.tons.map((t) => `${t.tom}: '${t.hex}',`),
  '    ',
)}
  },`,
  );
  const tema = (modo: Modo) => `  ${modo}: {
${linhas(
  TOKENS.map((t) => {
    const alvo = partir(s[modo][t].ref);
    const chave = t.includes('-') ? `'${t}'` : t;
    return `${chave}: ${alvo ? `cores.${alvo[0]}[${alvo[1]}]` : `'${s[modo][t].hex}'`},`;
  }),
  '    ',
)}
  },`;
  return `/* ${titulo(nome)} */

export const cores = {
${escalas.join('\n')}
} as const;

export const temas = {
${MODOS.map(tema).join('\n')}
} as const;

export type Papel = keyof typeof cores;
export type Tom = keyof (typeof cores)['primaria'];
export type Tema = keyof typeof temas;
export type Token = keyof (typeof temas)['claro'];

/** Valor de um token no tema pedido. */
export const token = (nome: Token, tema: Tema = 'claro'): string => temas[tema][nome];
`;
}

export const FORMATOS: readonly Formato[] = [
  {
    id: 'css',
    nome: 'Variáveis CSS',
    arquivo: 'tokens.css',
    mime: 'text/css',
    explica: 'Tons e tokens, com tema claro e escuro.',
    gerar: css,
  },
  {
    id: 'tailwind',
    nome: 'Tailwind CSS',
    arquivo: 'tema.tailwind.css',
    mime: 'text/css',
    explica: 'Tema do Tailwind 4, configurado em CSS.',
    gerar: tailwind,
  },
  {
    id: 'dtcg',
    nome: 'W3C Design Tokens',
    arquivo: 'tokens.json',
    mime: 'application/json',
    explica: 'Formato do Design Tokens Community Group, versão 2025.10.',
    gerar: dtcg,
  },
  {
    id: 'figma',
    nome: 'Variáveis do Figma',
    arquivo: 'figma-variaveis.json',
    mime: 'application/json',
    explica:
      'Coleções e modos no formato da API de variáveis do Figma. A importação precisa de um plugin ou da API.',
    gerar: figma,
  },
  {
    id: 'scss',
    nome: 'SCSS',
    arquivo: '_tokens.scss',
    mime: 'text/x-scss',
    explica: 'Variáveis, mapas por tema e um mixin.',
    gerar: scss,
  },
  {
    id: 'ts',
    nome: 'TypeScript',
    arquivo: 'tokens.ts',
    mime: 'text/typescript',
    explica: 'Objetos constantes com os nomes tipados.',
    gerar: typescript,
  },
];
