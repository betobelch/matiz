import { MATRIZES, SIMULACOES } from '@matiz/cor';

/** As mesmas matrizes do domínio, como filtros SVG em RGB linear: a simulação roda na GPU. */
export function Filtros() {
  return (
    <svg className="filtros" aria-hidden="true">
      {SIMULACOES.map((s) => (
        <filter key={s} id={`sim-${s}`} colorInterpolationFilters="linearRGB">
          <feColorMatrix
            type="matrix"
            values={[...MATRIZES[s].map((l) => `${l.join(' ')} 0 0`), '0 0 0 1 0'].join(' ')}
          />
        </filter>
      ))}
    </svg>
  );
}
