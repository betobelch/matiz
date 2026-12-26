import { useId, type CSSProperties } from 'react';
import { comecarArraste, pausarTeclado } from './arraste';
import css from './Deslizante.module.css';

interface Props {
  rotulo: string;
  valor: number;
  min: number;
  max: number;
  passo: number;
  /** Texto do valor, na tela e para leitores de tela. */
  formatar: (n: number) => string;
  /** Fundo da trilha em CSS, para mostrar o efeito do controle. */
  trilha?: string;
  aoMudar: (n: number) => void;
}

export function Deslizante({ rotulo, valor, min, max, passo, formatar, trilha, aoMudar }: Props) {
  const id = useId();
  return (
    <div className={css.linha}>
      <label htmlFor={id}>{rotulo}</label>
      {/* O leitor de tela lê o valor pelo próprio controle; aqui ele seria repetido. */}
      <span className={css.valor} aria-hidden="true">
        {formatar(valor)}
      </span>
      <input
        id={id}
        type="range"
        className={css.controle}
        style={{ '--trilha': trilha } as CSSProperties}
        min={min}
        max={max}
        step={passo}
        value={valor}
        aria-valuetext={formatar(valor)}
        onPointerDown={comecarArraste}
        onKeyUp={pausarTeclado}
        onChange={(e) => aoMudar(e.target.valueAsNumber)}
      />
    </div>
  );
}
