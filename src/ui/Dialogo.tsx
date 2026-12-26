import { useId, useLayoutEffect, useRef, type CSSProperties, type ReactNode } from 'react';
import { Botao } from './Botao';
import css from './Dialogo.module.css';

interface Props {
  titulo: string;
  largura?: number;
  aoFechar: () => void;
  children: ReactNode;
}

/** Janela modal sobre o <dialog> nativo: foco preso, Esc e retorno do foco vêm do navegador. */
export function Dialogo({ titulo, largura = 640, aoFechar, children }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const id = useId();
  // A limpeza precisa rodar com o diálogo ainda na página: é close() que devolve o foco.
  useLayoutEffect(() => {
    const d = ref.current!;
    if (!d.open) d.showModal();
    return () => d.close();
  }, []);
  return (
    <dialog
      ref={ref}
      className={css.dialogo}
      style={{ '--largura': `${largura}px` } as CSSProperties}
      aria-labelledby={id}
      onCancel={(e) => {
        e.preventDefault();
        aoFechar();
      }}
      onClick={(e) => e.target === ref.current && aoFechar()}
    >
      <div className={css.topo}>
        <h2 id={id}>{titulo}</h2>
        <Botao variante="discreto" icone="fechar" soIcone onClick={aoFechar}>
          Fechar
        </Botao>
      </div>
      <div className={css.corpo}>{children}</div>
    </dialog>
  );
}
