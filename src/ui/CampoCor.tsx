import { formatarCor, lerCor, type FormatoCor, type Oklch } from '@matiz/cor';
import { useId, useState } from 'react';
import css from './CampoCor.module.css';

const FORMATOS: readonly FormatoCor[] = ['hex', 'rgb', 'hsl', 'oklch'];

interface Props {
  rotulo: string;
  cor: Oklch;
  /** Cor mostrada na amostra, já ajustada à tela. */
  amostra: string;
  aoMudar: (cor: Oklch) => void;
  id?: string;
}

/** Campo que aceita HEX, RGB, HSL ou OKLCH. A cor muda assim que o texto fica válido. */
export function CampoCor({ rotulo, cor, amostra, aoMudar, id: idFixo }: Props) {
  const gerado = useId();
  const id = idFixo ?? gerado;
  const [formato, setFormato] = useState<FormatoCor>('hex');
  // Enquanto a pessoa digita, o campo guarda o texto dela; fora disso, mostra a cor atual.
  const [rascunho, setRascunho] = useState<string | null>(null);
  const [erro, setErro] = useState('');

  const aplicar = (texto: string) => {
    const r = lerCor(texto);
    if (!r.ok) return setErro(r.erro);
    setErro('');
    setFormato(r.formato);
    if (r.cor.l !== cor.l || r.cor.c !== cor.c || r.cor.h !== cor.h) aoMudar(r.cor);
  };
  const terminar = () => {
    if (rascunho === null) return;
    aplicar(rascunho);
    if (lerCor(rascunho).ok) setRascunho(null);
  };

  return (
    <div className={css.campo}>
      <label htmlFor={id}>{rotulo}</label>
      <div className={css.linha} data-erro={erro ? '' : undefined}>
        <span className={css.cor} style={{ backgroundColor: amostra }} />
        <input
          id={id}
          className={css.entrada}
          value={rascunho ?? formatarCor(cor, formato)}
          spellCheck={false}
          autoComplete="off"
          aria-invalid={erro !== ''}
          aria-describedby={erro ? `${id}-erro` : undefined}
          onFocus={(e) => e.target.select()}
          onChange={(e) => {
            setRascunho(e.target.value);
            setErro('');
            // HEX completo, ou função fechada: já dá para aplicar sem esperar o Enter.
            if (/^\s*#[0-9a-f]{6}\s*$|\)\s*$/i.test(e.target.value)) aplicar(e.target.value);
          }}
          onBlur={terminar}
          onKeyDown={(e) => {
            if (e.key === 'Enter') terminar();
            if (e.key === 'Escape' && rascunho !== null) {
              e.stopPropagation();
              setRascunho(null);
              setErro('');
            }
          }}
        />
        <select
          className={css.formato}
          aria-label={`Formato de ${rotulo.toLowerCase()}`}
          value={formato}
          onChange={(e) => {
            setFormato(e.target.value as FormatoCor);
            setRascunho(null);
            setErro('');
          }}
        >
          {FORMATOS.map((f) => (
            <option key={f} value={f}>
              {f.toUpperCase()}
            </option>
          ))}
        </select>
      </div>
      {erro && (
        <p id={`${id}-erro`} className={css.erro} role="alert">
          {erro}
        </p>
      )}
    </div>
  );
}
