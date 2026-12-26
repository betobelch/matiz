import { oklabOklch, oklchSrgb, formatarHex, para8bits, srgbOklab } from './conversoes';
import { distanciaOk } from './gamut';
import { normalizar } from './texto';
import type { Oklch, Trio } from './tipos';

export interface CorDominante {
  cor: Oklch;
  hex: string;
  /** Fração dos pixels visíveis. */
  parte: number;
}

const MIN = 3;
const MAX = 6;
const JUNTAR = 0.09;

interface Ponto {
  lab: Trio;
  peso: number;
}

/** Agrupa pixels parecidos (5 bits por canal) para o k-means trabalhar com poucos pontos. */
function histograma(pixels: Uint8ClampedArray): { pontos: Ponto[]; total: number } {
  const caixas = new Map<number, [number, number, number, number]>();
  let total = 0;
  for (let i = 0; i < pixels.length; i += 4) {
    if (pixels[i + 3]! < 128) continue;
    const [r, g, b] = [pixels[i]!, pixels[i + 1]!, pixels[i + 2]!];
    const chave = ((r >> 3) << 10) | ((g >> 3) << 5) | (b >> 3);
    const caixa = caixas.get(chave);
    if (caixa) {
      caixa[0] += r;
      caixa[1] += g;
      caixa[2] += b;
      caixa[3]++;
    } else {
      caixas.set(chave, [r, g, b, 1]);
    }
    total++;
  }
  const pontos = [...caixas.values()].map(([r, g, b, n]) => ({
    lab: srgbOklab([r / n / 255, g / n / 255, b / n / 255]),
    peso: n,
  }));
  return { pontos, total };
}

const media = (grupo: readonly Ponto[]): Ponto => {
  const soma = [0, 0, 0];
  let peso = 0;
  for (const p of grupo) {
    soma[0]! += p.lab[0] * p.peso;
    soma[1]! += p.lab[1] * p.peso;
    soma[2]! += p.lab[2] * p.peso;
    peso += p.peso;
  }
  return { lab: [soma[0]! / peso, soma[1]! / peso, soma[2]! / peso], peso };
};

/**
 * Cor que representa o grupo. Num logo, a cor chapada domina e deve sair exata: a média
 * traria junto os pixels misturados das bordas. Numa foto, sem cor dominante, vale a média.
 */
function representar(grupo: readonly Ponto[], centro: Ponto): Ponto {
  const maior = grupo.reduce((a, b) => (b.peso > a.peso ? b : a));
  return maior.peso >= centro.peso * 0.4 ? { lab: maior.lab, peso: centro.peso } : centro;
}

const maisPerto = (lab: Trio, centros: readonly Ponto[]) => {
  let melhor = 0;
  let menor = Infinity;
  centros.forEach((c, i) => {
    const d = distanciaOk(lab, c.lab);
    if (d < menor) [melhor, menor] = [i, d];
  });
  return { indice: melhor, distancia: menor };
};

/**
 * Cores dominantes por k-means em OKLab. Sem sorteio: a mesma imagem dá sempre o mesmo
 * resultado. Devolve de 3 a 6 cores, ou menos se a imagem não tiver 3 cores diferentes.
 */
export function extrairCores(pixels: Uint8ClampedArray): CorDominante[] {
  const { pontos, total } = histograma(pixels);
  if (total === 0) return [];

  // Sementes: a cor mais frequente e, depois, as que somam distância e frequência.
  const centros: Ponto[] = [pontos.reduce((a, b) => (b.peso > a.peso ? b : a))];
  while (centros.length < MAX + 2) {
    let proximo: Ponto | null = null;
    let nota = 0;
    for (const p of pontos) {
      const d = maisPerto(p.lab, centros).distancia;
      const n = d < JUNTAR ? 0 : d * Math.sqrt(p.peso / total);
      if (n > nota) [proximo, nota] = [p, n];
    }
    if (!proximo) break;
    centros.push(proximo);
  }

  let atuais = centros;
  for (let volta = 0; volta < 12; volta++) {
    const grupos: Ponto[][] = atuais.map(() => []);
    for (const p of pontos) grupos[maisPerto(p.lab, atuais).indice]!.push(p);
    const novos = grupos.filter((g) => g.length > 0).map(media);
    const parou =
      novos.length === atuais.length &&
      novos.every((c, i) => distanciaOk(c.lab, atuais[i]!.lab) < 0.001);
    atuais = novos;
    if (parou) break;
  }

  // Junta grupos que terminaram próximos demais para valerem como cores diferentes.
  const finais: Ponto[] = [];
  for (const c of [...atuais].sort((a, b) => b.peso - a.peso)) {
    const { indice, distancia } = maisPerto(c.lab, finais);
    if (distancia < JUNTAR) finais[indice] = media([finais[indice]!, c]);
    else finais.push(c);
  }
  const grupos: Ponto[][] = finais.map(() => []);
  for (const p of pontos) grupos[maisPerto(p.lab, finais).indice]!.push(p);

  return finais
    .map((c, i) => (grupos[i]!.length > 0 ? representar(grupos[i]!, c) : c))
    .sort((a, b) => b.peso - a.peso)
    .filter((c, i) => i < MIN || c.peso / total >= 0.01)
    .slice(0, MAX)
    .map((c) => {
      const cor = normalizar(oklabOklch(c.lab));
      return { cor, hex: formatarHex(para8bits(oklchSrgb(cor))), parte: c.peso / total };
    });
}
