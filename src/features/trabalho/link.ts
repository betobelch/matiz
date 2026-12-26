import { lerPaleta, type Paleta } from '@matiz/cor';

const PREFIXO = '#p=1.';
const LIMITE = 100_000;

async function passar(
  dados: Uint8Array<ArrayBuffer>,
  fluxo: CompressionStream | DecompressionStream,
): Promise<Uint8Array<ArrayBuffer>> {
  const escritor = fluxo.writable.getWriter();
  // Erros de dados inválidos aparecem na leitura, logo abaixo.
  escritor.write(dados).catch(() => {});
  escritor.close().catch(() => {});
  const partes: Uint8Array[] = [];
  let total = 0;
  const leitor = fluxo.readable.getReader();
  for (;;) {
    const { done, value } = await leitor.read();
    if (done) break;
    total += value.length;
    if (total > LIMITE) {
      await leitor.cancel();
      throw new Error('Link grande demais.');
    }
    partes.push(value);
  }
  const saida = new Uint8Array(total);
  let i = 0;
  for (const p of partes) {
    saida.set(p, i);
    i += p.length;
  }
  return saida;
}

/** Codifica a paleta no trecho da URL depois do #, que o navegador nunca envia ao servidor. */
export async function codificar(paleta: Paleta): Promise<string> {
  const bytes = await passar(
    new TextEncoder().encode(JSON.stringify(paleta)),
    new CompressionStream('deflate-raw'),
  );
  const base64 = btoa(String.fromCharCode(...bytes));
  return PREFIXO + base64.replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '');
}

export const temPaleta = (hash: string) => hash.startsWith('#p=');

/** Devolve null se o link estiver incompleto, alterado ou for de uma versão desconhecida. */
export async function decodificar(hash: string): Promise<Paleta | null> {
  if (!hash.startsWith(PREFIXO) || hash.length > LIMITE) return null;
  try {
    const base64 = hash.slice(PREFIXO.length).replaceAll('-', '+').replaceAll('_', '/');
    const bytes = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
    const json = await passar(bytes, new DecompressionStream('deflate-raw'));
    return lerPaleta(JSON.parse(new TextDecoder().decode(json)));
  } catch {
    return null;
  }
}
