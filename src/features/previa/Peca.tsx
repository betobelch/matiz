import type { TokenId } from '@matiz/cor';
import type { CSSProperties, ReactNode } from 'react';
import css from './telas.module.css';

interface Props {
  nome: string;
  como?: 'div' | 'span' | 'p' | 'td' | 'th' | 'li' | 'path' | 'rect' | 'circle';
  fundo?: TokenId;
  texto?: TokenId;
  borda?: TokenId;
  className?: string;
  children?: ReactNode;
  /** Atributos de forma, para peças em SVG. */
  forma?: Record<string, string | number>;
}

// "initial" impede que a peça herde a cor declarada na peça de fora.
const v = (t?: TokenId) => (t ? `var(--mz-${t})` : 'initial');

/**
 * Peça das telas de exemplo. Os tokens declarados aqui pintam o elemento e são os mesmos
 * que o inspetor mostra, então a informação nunca diverge do que está na tela.
 */
export function Peca({
  nome,
  como: Tag = 'div',
  fundo,
  texto,
  borda,
  className,
  children,
  forma,
}: Props) {
  const tokens = [fundo && `fundo=${fundo}`, texto && `texto=${texto}`, borda && `borda=${borda}`];
  return (
    <Tag
      className={[css.peca, className].filter(Boolean).join(' ')}
      style={{ '--f': v(fundo), '--t': v(texto), '--b': v(borda) } as CSSProperties}
      data-peca={nome}
      data-tokens={tokens.filter(Boolean).join(';')}
      {...forma}
    >
      {children}
    </Tag>
  );
}
