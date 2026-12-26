import { useEffect } from 'react';
import css from './App.module.css';
import { dispensarAviso, useAvisos } from './estado/avisos';
import { Botao } from './ui/Botao';

/** Mensagens curtas. A região existe sempre, para leitores de tela perceberem cada mudança. */
export function Avisos() {
  const aviso = useAvisos((s) => s.aviso);
  useEffect(() => {
    if (!aviso?.visivel || aviso.tipo === 'erro') return;
    const t = setTimeout(dispensarAviso, 5000);
    return () => clearTimeout(t);
  }, [aviso]);
  return (
    <>
      <div className="so-leitor" role="status">
        {aviso && aviso.tipo !== 'erro' && <span key={aviso.id}>{aviso.texto}</span>}
      </div>
      <div className="so-leitor" role="alert">
        {aviso?.tipo === 'erro' && <span key={aviso.id}>{aviso.texto}</span>}
      </div>
      {aviso?.visivel && (
        <div className={css.aviso} popover="manual" ref={(el) => el?.showPopover?.()}>
          <span aria-hidden="true">{aviso.texto}</span>
          <Botao variante="discreto" icone="fechar" soIcone onClick={dispensarAviso}>
            Dispensar aviso
          </Botao>
        </div>
      )}
    </>
  );
}
