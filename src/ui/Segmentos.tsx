import { useId } from 'react';
import css from './Segmentos.module.css';

interface Props<T extends string> {
  rotulo: string;
  opcoes: readonly { valor: T; nome: string }[];
  valor: T;
  aoMudar: (v: T) => void;
}

/** Escolha única entre poucas opções, feita com rádios nativos. */
export function Segmentos<T extends string>({ rotulo, opcoes, valor, aoMudar }: Props<T>) {
  const nome = useId();
  return (
    <fieldset>
      <legend className="so-leitor">{rotulo}</legend>
      <div className={css.grupo}>
        {opcoes.map((o) => (
          <label key={o.valor} className={css.opcao}>
            <input
              type="radio"
              name={nome}
              checked={o.valor === valor}
              onChange={() => aoMudar(o.valor)}
            />
            {o.nome}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
