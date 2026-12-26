import type { CorDominante } from '@matiz/cor';
import type { RespostaExtracao } from './extracao.worker';

const LADO = 200;
const MAXIMO = 25 * 1024 * 1024;

/** Reduz a imagem e entrega ao worker. Nada sai do navegador. */
export async function extrairDeArquivo(arquivo: File): Promise<CorDominante[]> {
  if (!arquivo.type.startsWith('image/')) throw new Error('Escolha um arquivo de imagem.');
  if (arquivo.size > MAXIMO) throw new Error('A imagem passa de 25 MB. Escolha uma menor.');

  const url = URL.createObjectURL(arquivo);
  let bitmap: ImageBitmap;
  try {
    // <img> também abre SVG, que createImageBitmap não lê direto do arquivo.
    const img = new Image();
    img.src = url;
    await img.decode();
    const [w, h] = [img.naturalWidth || LADO, img.naturalHeight || LADO];
    const escala = Math.min(1, LADO / Math.max(w, h));
    bitmap = await createImageBitmap(img, {
      resizeWidth: Math.max(1, Math.round(w * escala)),
      resizeHeight: Math.max(1, Math.round(h * escala)),
      resizeQuality: 'medium',
    });
  } catch {
    throw new Error('Não foi possível abrir esta imagem. Tente PNG, JPG, WebP ou SVG.');
  } finally {
    URL.revokeObjectURL(url);
  }

  const worker = new Worker(new URL('./extracao.worker.ts', import.meta.url), { type: 'module' });
  try {
    const r = await new Promise<RespostaExtracao>((ok, falha) => {
      worker.onmessage = (e: MessageEvent<RespostaExtracao>) => ok(e.data);
      worker.onerror = () => falha(new Error());
      worker.postMessage(bitmap, [bitmap]);
    }).catch((): RespostaExtracao => ({ ok: false }));
    if (!r.ok) throw new Error('A leitura das cores falhou. Tente outra imagem.');
    if (r.cores.length === 0) throw new Error('A imagem é toda transparente.');
    return r.cores;
  } finally {
    worker.terminate();
  }
}
