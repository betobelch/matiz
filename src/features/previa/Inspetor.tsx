import type { TokenId } from '@matiz/cor';
import { mudar, useInterface } from '../../estado/interface';
import { useSistema } from '../../estado/paleta';
import { nomeRef } from '../../nomes';
import { textoSobre } from '../../ui/Tira';
import css from './previa.module.css';

export interface PecaLida {
  indice: number;
  nome: string;
  tokens: readonly { uso: string; id: TokenId }[];
}

export const lerPeca = (el: HTMLElement | SVGElement, indice: number): PecaLida => ({
  indice,
  nome: el.dataset.peca!,
  tokens: (el.dataset.tokens ?? '')
    .split(';')
    .filter(Boolean)
    .map((t) => {
      const [uso, id] = t.split('=') as [string, TokenId];
      return { uso, id };
    }),
});

const USO: Record<string, string> = { fundo: 'Fundo', texto: 'Texto', borda: 'Borda' };

function Token({ uso, id }: { uso: string; id: TokenId }) {
  const modo = useInterface((s) => s.modoPrevia);
  const token = useSistema((s) => s[modo][id]);
  return (
    <button
      type="button"
      className={css.token}
      onClick={() => mudar({ aba: 'tokens', tokenAlvo: id })}
    >
      <span
        className={css.cor}
        style={{ backgroundColor: token.hex, color: textoSobre(token.rgb) }}
      />
      <span>
        <span className="mono">{id} </span>
        <small className="mono">
          {USO[uso]}, {nomeRef(token.ref)}, {token.hex}
        </small>
        <span className="so-leitor">. Editar token</span>
      </span>
    </button>
  );
}

interface Props {
  pecas: readonly PecaLida[];
  atual: PecaLida | undefined;
  aoEscolher: (indice: number | null) => void;
}

/**
 * Mostra os tokens da peça escolhida. O clique na prévia é um atalho do mouse; a lista faz o
 * mesmo pelo teclado, sem criar dezenas de paradas de Tab dentro das telas de exemplo.
 */
export function Inspetor({ pecas, atual, aoEscolher }: Props) {
  return (
    <div className={css.inspetor}>
      <div className={css.escolha}>
        <label htmlFor="peca">Elemento</label>
        <select
          id="peca"
          value={atual?.indice ?? ''}
          onChange={(e) => aoEscolher(e.target.value === '' ? null : Number(e.target.value))}
        >
          <option value="">Nenhum</option>
          {pecas.map((p) => (
            <option key={p.indice} value={p.indice}>
              {p.nome}
            </option>
          ))}
        </select>
        {!atual && <span className={css.dica}>Clique em qualquer parte da prévia.</span>}
      </div>
      {atual && (
        <div className={css.tokens} data-testid="tokens-da-peca">
          {atual.tokens.map((t) => (
            <Token key={t.uso} {...t} />
          ))}
        </div>
      )}
    </div>
  );
}
