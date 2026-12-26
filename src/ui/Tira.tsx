import { contrasteWcag, type EscalaCalculada, type Gamut, type Tom, type Trio } from '@matiz/cor';
import { memo } from 'react';
import { navegar } from './roving';
import css from './Tira.module.css';

const PRETO: Trio = [0, 0, 0];
/** Preto ou branco, o que tiver mais contraste. Com preto puro, o pior caso ainda passa de 4,5. */
export const textoSobre = (rgb: Trio) =>
  contrasteWcag(rgb, PRETO) >= contrasteWcag(rgb, [255, 255, 255]) ? '#000000' : '#FFFFFF';

interface Props {
  escala: EscalaCalculada;
  nome: string;
  gamut?: Gamut;
  aoEscolher: (tom: Tom) => void;
}

/** Escala como tira contínua. O tom sob o mouse ou com foco se alarga e mostra o código. */
export const Tira = memo(function Tira({ escala, nome, gamut = 'srgb', aoEscolher }: Props) {
  return (
    <div className={css.tira} role="group" aria-label={`Tons de ${nome}`} onKeyDown={navegar}>
      {escala.tons.map((t, i) => (
        <button
          key={t.tom}
          type="button"
          className={css.tom}
          data-item
          data-l={0}
          data-c={i}
          tabIndex={t.tom === 500 ? 0 : -1}
          aria-label={`${nome} ${t.tom}, ${t.hex}`}
          style={{ backgroundColor: gamut === 'p3' ? t.p3 : t.hex, color: textoSobre(t.rgb) }}
          onClick={() => aoEscolher(t.tom)}
        >
          <span className={css.codigo}>{t.hex}</span>
          {t.tom}
        </button>
      ))}
    </div>
  );
});
