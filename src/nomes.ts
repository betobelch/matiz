import type { Papel, Ref, Simulacao, TokenId } from '@matiz/cor';

export const NOME_PAPEL: Record<Papel, string> = {
  primaria: 'Primária',
  secundaria: 'Secundária',
  neutra: 'Neutra',
  sucesso: 'Sucesso',
  alerta: 'Alerta',
  erro: 'Erro',
  informacao: 'Informação',
};

export const NOME_SIMULACAO: Record<Simulacao, string> = {
  protanopia: 'Protanopia',
  deuteranopia: 'Deuteranopia',
  tritanopia: 'Tritanopia',
  acromatopsia: 'Acromatopsia',
};

export const DESCRICAO_SIMULACAO: Record<Simulacao, string> = {
  protanopia: 'sem percepção do vermelho',
  deuteranopia: 'sem percepção do verde',
  tritanopia: 'sem percepção do azul',
  acromatopsia: 'sem percepção de matiz',
};

export function nomeRef(ref: Ref): string {
  if (ref === 'branco') return 'branco';
  if (ref === 'preto') return 'preto';
  return ref.replace('.', ' ');
}

export const GRUPOS_TOKENS: readonly { nome: string; tokens: readonly TokenId[] }[] = [
  { nome: 'Base', tokens: ['fundo', 'superficie', 'borda', 'borda-controle'] },
  { nome: 'Texto', tokens: ['texto-principal', 'texto-secundario'] },
  {
    nome: 'Ação',
    tokens: [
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
    ],
  },
  {
    nome: 'Estados',
    tokens: [
      'sucesso',
      'sucesso-fundo',
      'sucesso-texto',
      'alerta',
      'alerta-fundo',
      'alerta-texto',
      'erro',
      'erro-fundo',
      'erro-texto',
      'informacao',
      'informacao-fundo',
      'informacao-texto',
    ],
  },
];

export const USO_TOKEN: Record<TokenId, string> = {
  fundo: 'Fundo da página',
  superficie: 'Cartões, menus e campos',
  borda: 'Divisórias',
  'borda-controle': 'Contorno de campos',
  'texto-principal': 'Títulos e leitura',
  'texto-secundario': 'Legendas e apoio',
  acao: 'Botão principal',
  'acao-hover': 'Botão com o mouse em cima',
  'acao-ativa': 'Botão pressionado',
  'texto-sobre-acao': 'Texto dentro do botão',
  'acao-suave': 'Item selecionado',
  'acao-texto': 'Links',
  foco: 'Contorno de foco',
  'desabilitado-fundo': 'Controle desabilitado',
  'desabilitado-texto': 'Texto desabilitado',
  destaque: 'Cor secundária em gráficos e detalhes',
  sucesso: 'Ícone ou marca de sucesso',
  'sucesso-fundo': 'Fundo de aviso de sucesso',
  'sucesso-texto': 'Texto de sucesso',
  alerta: 'Ícone ou marca de alerta',
  'alerta-fundo': 'Fundo de aviso de alerta',
  'alerta-texto': 'Texto de alerta',
  erro: 'Ícone ou marca de erro',
  'erro-fundo': 'Fundo de aviso de erro',
  'erro-texto': 'Texto de erro',
  informacao: 'Ícone ou marca de informação',
  'informacao-fundo': 'Fundo de aviso informativo',
  'informacao-texto': 'Texto informativo',
};
