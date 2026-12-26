import type { Gamut, TomCalculado } from '@matiz/cor';
import { memo } from 'react';
import css from './Amostra.module.css';

interface Props {
  tom: TomCalculado;
  gamut?: Gamut;
  selecionada?: boolean;
  aoEscolher?: () => void;
}

const situacao = (t: TomCalculado, gamut: Gamut) => {
  if (t.manual) return 'manual';
  if (gamut === 'p3' ? t.foraP3 : t.foraSrgb) return 'fora';
  return t.base ? 'base' : '';
};
const PORQUE: Record<string, string> = {
  manual: 'Ajustado à mão, fora da curva',
  fora: 'Fora do gamut: a saturação foi reduzida para caber',
  base: 'Cor base exata',
};

/** Cartão de amostra: a cor em cima e, impressos embaixo, tom, HEX e OKLCH. */
export const Amostra = memo(function Amostra({
  tom: t,
  gamut = 'srgb',
  selecionada,
  aoEscolher,
}: Props) {
  const nota = situacao(t, gamut);
  const { l, c, h } = t.cor;
  return (
    <button
      type="button"
      className={css.cartao}
      aria-pressed={selecionada ?? false}
      title={PORQUE[nota]}
      onClick={aoEscolher}
    >
      <span className={css.cor} style={{ backgroundColor: gamut === 'p3' ? t.p3 : t.hex }} />
      <span className={css.legenda}>
        <span className={css.tom}>
          {t.tom}
          <span className={css.nota}>{nota}</span>
        </span>
        <span>{t.hex}</span>
        <br />
        <span className={css.oklch}>
          {Math.round(l * 100)}% {c.toFixed(3).slice(1)} {Math.round(h)}
        </span>
      </span>
    </button>
  );
});
