import { lerCor, novaEscala, novaPaleta, type Oklch, type Paleta } from '@matiz/cor';

const cor = (hex: string): Oklch => {
  const r = lerCor(hex);
  if (!r.ok) throw new Error(r.erro);
  return r.cor;
};

/** Paleta da primeira visita. */
export function paletaExemplo(): Paleta {
  const p = novaPaleta('Ateliê Jabuticaba', cor('#7A2553'));
  return { ...p, escalas: [...p.escalas, novaEscala('secundaria', cor('#1F7A78'))] };
}
