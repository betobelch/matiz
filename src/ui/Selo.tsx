import { formatarRazao, type Nivel } from '@matiz/cor';
import css from './Selo.module.css';

interface Props {
  razao: number;
  /** Resultado para o uso em questão. */
  nivel: Nivel | 'passa';
}

/** Selo de contraste: valor e resultado. A falha muda o texto e a borda, não só a cor. */
export function Selo({ razao, nivel }: Props) {
  return (
    <span className={`${css.selo} ${nivel === 'falha' ? css.falha : ''}`}>
      {formatarRazao(razao)}
      <span className={css.nivel}>{nivel}</span>
    </span>
  );
}
