import { extrairCores, type CorDominante } from '@matiz/cor';

export type RespostaExtracao = { ok: true; cores: CorDominante[] } | { ok: false };

self.onmessage = (e: MessageEvent<ImageBitmap>) => {
  let resposta: RespostaExtracao;
  try {
    const { width, height } = e.data;
    const ctx = new OffscreenCanvas(width, height).getContext('2d', { willReadFrequently: true })!;
    ctx.drawImage(e.data, 0, 0);
    e.data.close();
    resposta = { ok: true, cores: extrairCores(ctx.getImageData(0, 0, width, height).data) };
  } catch {
    resposta = { ok: false };
  }
  self.postMessage(resposta);
};
