import {
  montarSistema,
  novaEscala,
  sugerirBase,
  type ConfigEscala,
  type Modo,
  type Oklch,
  type Paleta,
  type Papel,
  type Ref,
  type Sistema,
  type Tom,
  type TokenId,
} from '@matiz/cor';
import { create } from 'zustand';
import { NOME_PAPEL } from '../nomes';
import { anunciar } from './avisos';
import { paletaExemplo } from './exemplo';

interface Passo {
  paleta: Paleta;
  /** O que foi feito a partir desta paleta. */
  rotulo: string;
}

interface Estado {
  atual: Paleta;
  passado: readonly Passo[];
  futuro: readonly Passo[];
  /** Mudanças seguidas do mesmo grupo (um arraste, por exemplo) viram um passo só. */
  grupo: { chave: string; rotulo: string } | null;
}

export const usePaleta = create<Estado>()(() => ({
  atual: paletaExemplo(),
  passado: [],
  futuro: [],
  grupo: null,
}));

const { getState: ler, setState: gravar } = usePaleta;

export function alterar(rotulo: string, fn: (p: Paleta) => Paleta, chave?: string) {
  const { atual, passado, grupo } = ler();
  const nova = fn(atual);
  if (nova === atual) return;
  const continua = chave !== undefined && grupo?.chave === chave;
  gravar({
    atual: nova,
    passado: continua ? passado : [...passado, { paleta: atual, rotulo }],
    futuro: [],
    grupo: chave === undefined ? null : { chave, rotulo },
  });
  if (chave === undefined) anunciar(rotulo);
}

/** Fecha o grupo aberto: a próxima mudança vira um passo novo do histórico. */
export function encerrarGrupo() {
  const { grupo } = ler();
  if (!grupo) return;
  gravar({ grupo: null });
  anunciar(grupo.rotulo);
}

export function desfazer() {
  const { atual, passado, futuro } = ler();
  const passo = passado.at(-1);
  if (!passo) return;
  gravar({
    atual: passo.paleta,
    passado: passado.slice(0, -1),
    futuro: [...futuro, { paleta: atual, rotulo: passo.rotulo }],
    grupo: null,
  });
  anunciar(`Desfeito: ${passo.rotulo}`);
}

export function refazer() {
  const { atual, passado, futuro } = ler();
  const passo = futuro.at(-1);
  if (!passo) return;
  gravar({
    atual: passo.paleta,
    passado: [...passado, { paleta: atual, rotulo: passo.rotulo }],
    futuro: futuro.slice(0, -1),
    grupo: null,
  });
  anunciar(`Refeito: ${passo.rotulo}`);
}

/** Troca a paleta inteira. Continua sendo um passo que se desfaz. */
export const abrirPaleta = (paleta: Paleta) =>
  alterar(`Paleta ${paleta.nome} aberta`, () => paleta);

/** Define a paleta inicial, sem histórico. */
export const iniciarPaleta = (atual: Paleta) =>
  gravar({ atual, passado: [], futuro: [], grupo: null });

// Ações sobre a paleta

const trocarEscala = (p: Paleta, papel: Papel, fn: (e: ConfigEscala) => ConfigEscala): Paleta => ({
  ...p,
  escalas: p.escalas.map((e) => (e.papel === papel ? fn(e) : e)),
});

export function ajustarEscala(
  papel: Papel,
  mudanca: Partial<Omit<ConfigEscala, 'papel' | 'manuais'>>,
  chave?: string,
) {
  alterar(
    `Escala ${NOME_PAPEL[papel].toLowerCase()} recalculada`,
    (p) => trocarEscala(p, papel, (e) => ({ ...e, ...mudanca })),
    chave && `${papel}:${chave}`,
  );
}

export function ajustarTom(papel: Papel, tom: Tom, cor: Oklch | null, chave?: string) {
  const nome = `${NOME_PAPEL[papel].toLowerCase()} ${tom}`;
  alterar(
    cor ? `Tom ${nome} ajustado à mão` : `Tom ${nome} voltou à curva`,
    (p) =>
      trocarEscala(p, papel, (e) => {
        const manuais = { ...e.manuais };
        if (cor) manuais[tom] = cor;
        else delete manuais[tom];
        return { ...e, manuais };
      }),
    chave && `${papel}:${tom}:${chave}`,
  );
}

/** Cor inicial de um papel que ainda não foi definido. */
export function baseSugerida(papel: Papel, primaria: Oklch): Oklch {
  if (papel === 'primaria' || papel === 'secundaria') {
    return { l: primaria.l, c: primaria.c * 0.8, h: (primaria.h + 150) % 360 };
  }
  return sugerirBase(papel, primaria);
}

/** Define a cor base de um papel, criando a escala se ela ainda era automática. */
export function definirBase(papel: Papel, base?: Oklch) {
  alterar(`Cor ${NOME_PAPEL[papel].toLowerCase()} definida`, (p) => {
    if (p.escalas.some((e) => e.papel === papel)) {
      return base ? trocarEscala(p, papel, (e) => ({ ...e, base })) : p;
    }
    const primaria = p.escalas.find((e) => e.papel === 'primaria')!.base;
    const nova = novaEscala(papel, base ?? baseSugerida(papel, primaria));
    return { ...p, escalas: [...p.escalas, nova] };
  });
}

export function removerEscala(papel: Papel) {
  if (papel === 'primaria') return;
  alterar(`Cor ${NOME_PAPEL[papel].toLowerCase()} voltou ao automático`, (p) => ({
    ...p,
    escalas: p.escalas.filter((e) => e.papel !== papel),
  }));
}

/** Muda o papel de uma cor. Se o papel já tem dono, os dois trocam de lugar. */
export function trocarPapel(de: Papel, para: Papel) {
  alterar(`${NOME_PAPEL[de]} agora é ${NOME_PAPEL[para].toLowerCase()}`, (p) => {
    const ocupado = p.escalas.some((e) => e.papel === para);
    if (de === para || (de === 'primaria' && !ocupado)) return p;
    return {
      ...p,
      escalas: p.escalas.map((e) =>
        e.papel === de ? { ...e, papel: para } : e.papel === para ? { ...e, papel: de } : e,
      ),
    };
  });
}

export function trocarToken(modo: Modo, id: TokenId, ref: Ref | null) {
  alterar(
    ref ? `Token ${id} alterado no modo ${modo}` : `Token ${id} voltou ao automático`,
    (p) => {
      const trocas = { ...p.tokens[modo] };
      if (ref) trocas[id] = ref;
      else delete trocas[id];
      return { ...p, tokens: { ...p.tokens, [modo]: trocas } };
    },
  );
}

export const renomear = (nome: string) =>
  alterar('Nome da paleta alterado', (p) => (p.nome === nome ? p : { ...p, nome }), 'nome');

// Sistema derivado: um cálculo por paleta, compartilhado por todos os componentes.
const memoria = new WeakMap<Paleta, Sistema>();
export function sistemaDe(paleta: Paleta): Sistema {
  let s = memoria.get(paleta);
  if (!s) memoria.set(paleta, (s = montarSistema(paleta)));
  return s;
}

/** Lê uma parte do sistema. O componente só renderiza quando essa parte muda. */
export const useSistema = <T>(seletor: (s: Sistema) => T): T =>
  usePaleta((e) => seletor(sistemaDe(e.atual)));
