import { novaEscala } from './escala';
import type { ConfigEscala, Oklch, Papel } from './tipos';

const difMatiz = (a: number, b: number) => ((b - a + 540) % 360) - 180;

type PapelSugerido = Exclude<Papel, 'primaria' | 'secundaria'>;

/**
 * Alvos encontrados por busca: entre combinações de luminosidade, saturação e matiz, estes
 * foram os que deixaram as quatro cores distintas em protanopia, deuteranopia e tritanopia
 * com tons próximos ao da base. O verde puxa para o azul por isso.
 * A folga é quanto o matiz pode ceder em direção à primária.
 */
const ALVOS: Record<
  Exclude<PapelSugerido, 'neutra'>,
  { l: number; c: number; h: number; folga: number }
> = {
  sucesso: { l: 0.617, c: 0.107, h: 162, folga: 4 },
  alerta: { l: 0.652, c: 0.158, h: 71, folga: 4 },
  erro: { l: 0.503, c: 0.2, h: 23, folga: 5 },
  informacao: { l: 0.541, c: 0.133, h: 249, folga: 8 },
};

/**
 * Sugere a cor de um papel a partir da primária: o matiz se aproxima um pouco do dela e a
 * saturação acompanha a intensidade da marca. Se a primária já ocupa aquele matiz, a
 * sugestão se afasta, para um botão comum não parecer um aviso.
 */
export function sugerirBase(papel: PapelSugerido, primaria: Oklch): Oklch {
  if (papel === 'neutra') {
    return { l: 0.55, c: Math.min(0.012, primaria.c * 0.08), h: primaria.h };
  }
  const alvo = ALVOS[papel];
  if (primaria.c < 0.03) return { l: alvo.l, c: alvo.c * 0.85, h: alvo.h };

  const dif = difMatiz(alvo.h, primaria.h);
  const perto = Math.abs(dif) < 25;
  const passo = perto
    ? -Math.sign(dif || 1) * alvo.folga
    : Math.sign(dif) * Math.min(alvo.folga, Math.abs(dif) * 0.1);
  const intensidade = Math.min(1.15, Math.max(0.7, primaria.c / 0.16));
  return {
    l: alvo.l,
    c: alvo.c * (0.5 + 0.5 * intensidade),
    h: (alvo.h + passo + 360) % 360,
  };
}

const memoria = new WeakMap<object, Partial<Record<Papel, ConfigEscala>>>();

/**
 * Escala derivada da primária para um papel que o usuário não definiu. Fica guardada pela
 * cor base: mexer na curva da primária não recalcula as derivadas.
 */
export function escalaDerivada(papel: Papel, primaria: ConfigEscala): ConfigEscala {
  const copia = papel === 'primaria' || papel === 'secundaria';
  const chave = copia ? primaria : primaria.base;
  let guardadas = memoria.get(chave);
  if (!guardadas) memoria.set(chave, (guardadas = {}));
  return (guardadas[papel] ??= copia
    ? { ...primaria, papel }
    : novaEscala(papel, sugerirBase(papel, primaria.base)));
}
