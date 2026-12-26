import { PAPEIS, TONS, type Modo, type Ref, type TokenId } from '@matiz/cor';
import { memo, useEffect, useRef } from 'react';
import { useInterface } from '../../estado/interface';
import { trocarToken, useSistema } from '../../estado/paleta';
import { GRUPOS_TOKENS, NOME_PAPEL, nomeRef, USO_TOKEN } from '../../nomes';
import { Botao } from '../../ui/Botao';
import css from './tokens.module.css';

// As opções não dependem da paleta: um elemento só, reaproveitado por todas as listas.
const OPCOES = (
  <>
    <option value="branco">branco</option>
    <option value="preto">preto</option>
    {PAPEIS.map((p) => (
      <optgroup key={p} label={NOME_PAPEL[p]}>
        {TONS.map((t) => (
          <option key={t} value={`${p}.${t}`}>
            {nomeRef(`${p}.${t}`)}
          </option>
        ))}
      </optgroup>
    ))}
  </>
);

const Valor = memo(function Valor({ id, modo }: { id: TokenId; modo: Modo }) {
  const token = useSistema((s) => s[modo][id]);
  return (
    <span className={css.valor}>
      <span className={css.cor} style={{ backgroundColor: token.hex }} />
      <select
        aria-label={`${id} no modo ${modo}`}
        value={token.ref}
        onChange={(e) => trocarToken(modo, id, e.target.value as Ref)}
      >
        {OPCOES}
      </select>
      <span className={`mono ${css.hex}`}>{token.hex}</span>
      {token.editado && (
        <Botao
          variante="discreto"
          className={css.voltar}
          aria-label={`Restaurar ${id} no modo ${modo}`}
          onClick={() => trocarToken(modo, id, null)}
        >
          Restaurar
        </Botao>
      )}
    </span>
  );
});

export default function PainelTokens() {
  const alvo = useInterface((s) => s.tokenAlvo);
  const linha = useRef<HTMLTableRowElement>(null);
  useEffect(() => {
    if (!alvo) return;
    linha.current?.scrollIntoView({ block: 'center' });
    linha.current?.querySelector('select')?.focus();
  }, [alvo]);

  return (
    <div className={css.painel}>
      <h2>Tokens semânticos</h2>
      <p className={css.explica}>
        Cada token aponta para um tom. Os que você não mexer continuam escolhidos pelo contraste
        quando as escalas mudam.
      </p>
      <div className={css.rolagem}>
        <table className={css.tabela}>
          <thead>
            <tr>
              <th scope="col">Token</th>
              <th scope="col">Claro</th>
              <th scope="col">Escuro</th>
            </tr>
          </thead>
          {GRUPOS_TOKENS.map((g) => (
            <tbody key={g.nome}>
              <tr className={css.grupo}>
                <th colSpan={3} scope="rowgroup">
                  {g.nome}
                </th>
              </tr>
              {g.tokens.map((id) => (
                <tr
                  key={id}
                  ref={id === alvo ? linha : undefined}
                  className={id === alvo ? css.alvo : undefined}
                >
                  <th scope="row">
                    <span className={css.nome}>{id}</span>
                    <span className={css.uso}>{USO_TOKEN[id]}</span>
                  </th>
                  <td>
                    <Valor id={id} modo="claro" />
                  </td>
                  <td>
                    <Valor id={id} modo="escuro" />
                  </td>
                </tr>
              ))}
            </tbody>
          ))}
        </table>
      </div>
    </div>
  );
}
