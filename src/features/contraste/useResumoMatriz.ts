import { resumirMatriz, type EscalaCalculada, type ResumoPar, type Trio } from '@matiz/cor';
import { useEffect, useMemo, useRef, useState } from 'react';

/** A partir daqui a conta sai da thread principal. Com 4 escalas são 1.936 pares. */
const LIMITE_LOCAL = 3;

/**
 * Resumo de todos os pares da paleta. Com muitas cores roda num Web Worker, que recebe só
 * o pedido mais recente: durante um arraste, os intermediários são descartados.
 */
export function useResumoMatriz(escalas: readonly EscalaCalculada[]): ResumoPar[][] | null {
  const chave = escalas.map((e) => e.tons.map((t) => t.hex).join('')).join('|');
  const grupos = useMemo(
    () => escalas.map((e) => e.tons.map((t): Trio => t.rgb)),
    // eslint-disable-next-line react-hooks/exhaustive-deps -- a chave resume as cores
    [chave],
  );
  const local = grupos.length <= LIMITE_LOCAL || typeof Worker === 'undefined';
  const [remoto, setRemoto] = useState<ResumoPar[][] | null>(null);
  const fila = useRef<{ worker: Worker; ocupado: boolean; espera: Trio[][] | null } | null>(null);

  useEffect(() => {
    if (local) return;
    if (!fila.current) {
      const worker = new Worker(new URL('./matriz.worker.ts', import.meta.url), { type: 'module' });
      const f = { worker, ocupado: false, espera: null as Trio[][] | null };
      worker.onmessage = (e: MessageEvent<{ resumo: ResumoPar[][] }>) => {
        setRemoto(e.data.resumo);
        f.ocupado = f.espera !== null;
        if (f.espera) worker.postMessage({ grupos: f.espera });
        f.espera = null;
      };
      fila.current = f;
    }
    const f = fila.current;
    if (f.ocupado) f.espera = grupos;
    else {
      f.ocupado = true;
      f.worker.postMessage({ grupos });
    }
  }, [grupos, local]);

  useEffect(
    () => () => {
      fila.current?.worker.terminate();
      fila.current = null;
    },
    [],
  );

  const direto = useMemo(() => (local ? resumirMatriz(grupos) : null), [local, grupos]);
  const resultado = direto ?? remoto;
  // Um resumo de outra quantidade de escalas não serve para a tabela atual.
  return resultado?.length === grupos.length ? resultado : null;
}
