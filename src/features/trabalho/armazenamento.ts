import { lerPaleta, type Paleta } from '@matiz/cor';

export interface PaletaSalva {
  id: string;
  /** Data ISO. */
  data: string;
  paleta: Paleta;
}

export type Gravacao = { ok: true } | { ok: false; erro: string };

const SALVAS = 'matiz:paletas';
const RASCUNHO = 'matiz:rascunho';

/** O acesso ao localStorage pode lançar erro: navegação privada, cota cheia, bloqueio. */
export function lerTexto(chave: string): string | null {
  try {
    return localStorage.getItem(chave);
  } catch {
    return null;
  }
}

export function guardarTexto(chave: string, valor: string): Gravacao {
  try {
    localStorage.setItem(chave, valor);
    return { ok: true };
  } catch (e) {
    const cheio = e instanceof DOMException && e.name === 'QuotaExceededError';
    return {
      ok: false,
      erro: cheio
        ? 'O armazenamento do navegador está cheio. Exclua uma paleta salva e tente de novo.'
        : 'O navegador não permitiu salvar. Use Compartilhar para guardar o link da paleta.',
    };
  }
}

function lerJson(chave: string): unknown {
  try {
    return JSON.parse(lerTexto(chave) ?? 'null');
  } catch {
    return null;
  }
}

/** Lista da mais recente para a mais antiga. Itens corrompidos são ignorados. */
export function lerSalvas(): PaletaSalva[] {
  const bruto = lerJson(SALVAS);
  if (!Array.isArray(bruto)) return [];
  return bruto
    .flatMap((item: unknown): PaletaSalva[] => {
      const { id, data, paleta } = (item ?? {}) as Record<string, unknown>;
      const lida = lerPaleta(paleta);
      if (typeof id !== 'string' || typeof data !== 'string' || !lida) return [];
      return Number.isNaN(Date.parse(data)) ? [] : [{ id, data, paleta: lida }];
    })
    .sort((a, b) => b.data.localeCompare(a.data));
}

/** Salva a paleta. Uma paleta com o mesmo nome é atualizada. */
export function salvar(paleta: Paleta): Gravacao {
  const outras = lerSalvas().filter((s) => s.paleta.nome !== paleta.nome);
  const nova = { id: crypto.randomUUID(), data: new Date().toISOString(), paleta };
  return guardarTexto(SALVAS, JSON.stringify([nova, ...outras]));
}

export const excluirSalva = (id: string): Gravacao =>
  guardarTexto(SALVAS, JSON.stringify(lerSalvas().filter((s) => s.id !== id)));

export const lerRascunho = (): Paleta | null => lerPaleta(lerJson(RASCUNHO));
export const guardarRascunho = (paleta: Paleta): Gravacao =>
  guardarTexto(RASCUNHO, JSON.stringify(paleta));
