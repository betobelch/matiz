import { TOKENS, type Sistema, type TokensCalculados } from '@matiz/cor';
import { useLayoutEffect, type RefObject } from 'react';
import { useInterface } from '../../estado/interface';
import { sistemaDe, usePaleta } from '../../estado/paleta';

const gravados = new WeakMap<HTMLElement, Map<string, string>>();

function gravar(el: HTMLElement, nome: string, valor: string) {
  let m = gravados.get(el);
  if (!m) gravados.set(el, (m = new Map<string, string>()));
  if (m.get(nome) === valor) return;
  m.set(nome, valor);
  el.style.setProperty(nome, valor);
}

/**
 * Escreve os tokens como variáveis CSS no contêiner. É feito fora do React: a prévia muda
 * de cor a cada quadro sem renderizar nenhum componente dela.
 */
export function aplicarTokens(el: HTMLElement, tokens: TokensCalculados) {
  for (const id of TOKENS) gravar(el, `--mz-${id}`, tokens[id].hex);
}

const acompanhar = (fn: (s: Sistema) => void) => {
  const rodar = () => fn(sistemaDe(usePaleta.getState().atual));
  rodar();
  const parar = [usePaleta.subscribe(rodar), useInterface.subscribe(rodar)];
  return () => parar.forEach((p) => p());
};

export function useTokensNoElemento(ref: RefObject<HTMLElement | null>) {
  useLayoutEffect(
    () =>
      acompanhar((s) => {
        if (ref.current) aplicarTokens(ref.current, s[useInterface.getState().modoPrevia]);
      }),
    [ref],
  );
}

/** Tema e simulação valem para a página toda. Mudam pouco, então podem ficar na raiz. */
export function useTemaDaFerramenta() {
  const tema = useInterface((s) => s.tema);
  const simulacao = useInterface((s) => s.simulacao);
  useLayoutEffect(() => {
    const raiz = document.documentElement;
    raiz.dataset.tema = tema;
    raiz.style.setProperty('--filtro', simulacao ? `url(#sim-${simulacao})` : 'none');
  }, [tema, simulacao]);
}
