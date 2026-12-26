import type { ComponentProps, CSSProperties } from 'react';
import { useInterface } from '../estado/interface';
import { useSistema } from '../estado/paleta';
import css from './Botao.module.css';
import { Icone, type NomeIcone } from './Icone';

interface Props extends ComponentProps<'button'> {
  icone?: NomeIcone;
  /** Mostra só o ícone; o texto vira rótulo acessível e dica. */
  soIcone?: boolean;
  children: string;
}

function Base({ icone, soIcone, children, className, ...resto }: Props) {
  return (
    <button
      type="button"
      className={[css.botao, soIcone && css.icone, className].filter(Boolean).join(' ')}
      {...(soIcone && { 'aria-label': children, title: children })}
      {...resto}
    >
      {icone && <Icone nome={icone} />}
      {!soIcone && children}
    </button>
  );
}

/**
 * Botão de ação: usa a primária da paleta em edição, única cor da interface. A cor fica no
 * próprio botão; como variável na raiz, cada ajuste recalcularia o estilo da página inteira.
 */
function Principal(props: Props) {
  const tema = useInterface((s) => s.tema);
  const acao = useSistema((s) => s[tema].acao.hex);
  const hover = useSistema((s) => s[tema]['acao-hover'].hex);
  const texto = useSistema((s) => s[tema]['texto-sobre-acao'].hex);
  const cores = { '--acento': acao, '--acento-hover': hover, '--sobre-acento': texto };
  return <Base {...props} className={css.principal} style={cores as CSSProperties} />;
}

export function Botao({
  variante = 'comum',
  ...props
}: Props & { variante?: 'principal' | 'comum' | 'discreto' }) {
  if (variante === 'principal') return <Principal {...props} />;
  const classe = [variante === 'discreto' && css.discreto, props.className];
  return <Base {...props} className={classe.filter(Boolean).join(' ')} />;
}
