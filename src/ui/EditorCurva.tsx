import {
  CURVA_PADRAO,
  interpolarCurva,
  moverPonto,
  type Curva,
  type TomCalculado,
} from '@matiz/cor';
import type { KeyboardEvent, PointerEvent } from 'react';
import { comecarArraste, pausarTeclado } from './arraste';
import css from './EditorCurva.module.css';

const L = 340;
const A = 190;
const M = { e: 14, d: 14, t: 14, b: 24 };
const NOMES = ['no tom 50', 'entre 200 e 300', 'no tom 500', 'entre 700 e 800', 'no tom 950'];

const x = (t: number) => M.e + t * (L - M.e - M.d);
const y = (l: number) => M.t + (1 - l) * (A - M.t - M.b);
const linha = (curva: Curva) =>
  Array.from({ length: 41 }, (_, i) => {
    const t = i / 40;
    return `${i ? 'L' : 'M'}${x(t).toFixed(1)} ${y(interpolarCurva(curva, t)).toFixed(1)}`;
  }).join('');
const PADRAO = linha(CURVA_PADRAO);

interface Props {
  curva: Curva;
  /** Tons calculados: marcados no gráfico com a luminosidade final de cada um. */
  tons: readonly TomCalculado[];
  aoMudar: (curva: Curva) => void;
}

/** Curva de luminosidade com cinco pontos. Arraste, ou use as setas com o ponto em foco. */
export function EditorCurva({ curva, tons, aoMudar }: Props) {
  const arrastar = (i: number) => (e: PointerEvent<SVGGElement>) => {
    if (!e.currentTarget.hasPointerCapture(e.pointerId)) return;
    const r = e.currentTarget.ownerSVGElement!.getBoundingClientRect();
    const alvo = ((e.clientY - r.top) / r.height) * A;
    aoMudar(moverPonto(curva, i, 1 - (alvo - M.t) / (A - M.t - M.b)));
  };
  const teclar = (i: number) => (e: KeyboardEvent) => {
    const passo = e.shiftKey ? 0.05 : 0.01;
    const v = curva[i]!;
    const novo = {
      ArrowUp: v + passo,
      ArrowRight: v + passo,
      ArrowDown: v - passo,
      ArrowLeft: v - passo,
      PageUp: v + 0.05,
      PageDown: v - 0.05,
      Home: 0,
      End: 1,
    }[e.key];
    if (novo === undefined) return;
    e.preventDefault();
    aoMudar(moverPonto(curva, i, novo));
  };

  return (
    <svg
      className={css.editor}
      viewBox={`0 0 ${L} ${A}`}
      role="group"
      aria-label="Curva de luminosidade"
    >
      {[0, 0.25, 0.5, 0.75, 1].map((l) => (
        <line key={l} className={css.grade} x1={M.e} x2={L - M.d} y1={y(l)} y2={y(l)} />
      ))}
      <path className={css.padrao} d={PADRAO} />
      <path className={css.curva} d={linha(curva)} />
      {tons.map((t, i) => (
        <rect
          key={t.tom}
          x={x(i / 10) - 4}
          y={y(t.cor.l) - 4}
          width="8"
          height="8"
          fill={t.hex}
          stroke="var(--tinta)"
          strokeWidth="0.75"
        />
      ))}
      {[50, 500, 950].map((t, i) => (
        <text
          key={t}
          className={css.eixo}
          x={x(i / 2)}
          y={A - 8}
          textAnchor={['start', 'middle', 'end'][i] as 'start'}
        >
          {t}
        </text>
      ))}
      {curva.map((l, i) => (
        <g
          key={i}
          className={css.ponto}
          role="slider"
          tabIndex={0}
          aria-label={`Luminosidade ${NOMES[i]}`}
          aria-orientation="vertical"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(l * 100)}
          aria-valuetext={`${Math.round(l * 100)}%`}
          transform={`translate(${x(i / 4)} ${y(l)})`}
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            e.currentTarget.focus({ preventScroll: true });
            comecarArraste();
          }}
          onPointerMove={arrastar(i)}
          onKeyDown={teclar(i)}
          onKeyUp={pausarTeclado}
        >
          <circle className={css.alvo} r="16" />
          <circle className={css.marca} r="6" />
        </g>
      ))}
    </svg>
  );
}
