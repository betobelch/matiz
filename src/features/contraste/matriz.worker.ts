import { resumirMatriz, type Trio } from '@matiz/cor';

self.onmessage = (e: MessageEvent<{ grupos: Trio[][] }>) => {
  self.postMessage({ resumo: resumirMatriz(e.data.grupos) });
};
