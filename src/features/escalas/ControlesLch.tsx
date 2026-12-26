import { formatarOklch, normalizar, type Oklch } from '@matiz/cor';
import { Deslizante } from '../../ui/Deslizante';

const PASSOS = Array.from({ length: 13 }, (_, i) => i / 12);
const trilha = (cor: (t: number) => Oklch) =>
  `linear-gradient(to right, ${PASSOS.map((t) => formatarOklch(cor(t))).join(', ')})`;
const C_MAX = 0.37;

interface Props {
  cor: Oklch;
  aoMudar: (cor: Oklch, eixo: string) => void;
}

/** Luminosidade, saturação e matiz. A trilha mostra a cor que cada posição daria. */
export function ControlesLch({ cor, aoMudar }: Props) {
  const mudar = (parte: Partial<Oklch>, eixo: string) =>
    aoMudar(normalizar({ ...cor, ...parte }), eixo);
  return (
    <>
      <Deslizante
        rotulo="Luminosidade"
        valor={cor.l * 100}
        min={0}
        max={100}
        passo={0.5}
        formatar={(n) => `${n.toFixed(1)}%`}
        trilha={trilha((t) => ({ ...cor, l: t }))}
        aoMudar={(n) => mudar({ l: n / 100 }, 'l')}
      />
      <Deslizante
        rotulo="Saturação"
        valor={cor.c}
        min={0}
        max={C_MAX}
        passo={0.002}
        formatar={(n) => n.toFixed(3)}
        trilha={trilha((t) => ({ ...cor, c: t * C_MAX }))}
        aoMudar={(n) => mudar({ c: n }, 'c')}
      />
      <Deslizante
        rotulo="Matiz"
        valor={cor.h}
        min={0}
        max={359.5}
        passo={0.5}
        formatar={(n) => `${n.toFixed(1)}°`}
        trilha={trilha((t) => ({ ...cor, c: Math.max(cor.c, 0.06), h: t * 359.5 }))}
        aoMudar={(n) => mudar({ h: n }, 'h')}
      />
    </>
  );
}
