import {
  contrasteApca,
  contrasteWcag,
  niveisWcag,
  PARES,
  type Par,
  type Sistema,
  type TokensCalculados,
} from '@matiz/cor';
import { memo, useDeferredValue } from 'react';
import { useSistema } from '../../estado/paleta';
import { Selo } from '../../ui/Selo';
import css from './contraste.module.css';

function Medida({ par, tokens }: { par: Par; tokens: TokensCalculados }) {
  const [a, b] = [tokens[par.frente], tokens[par.fundo]];
  const razao = contrasteWcag(a.rgb, b.rgb);
  const passa = razao >= par.minimo;
  const texto = par.uso === 'texto' || par.uso === 'estado';
  return (
    <span className={css.par}>
      <span className={css.dupla} style={{ backgroundColor: b.hex, color: a.hex }}>
        {texto ? 'Aa' : <span style={{ width: 20, height: 12, border: `2px solid ${a.hex}` }} />}
      </span>
      <Selo razao={razao} nivel={!passa ? 'falha' : texto ? niveisWcag(razao).normal : 'passa'} />
      {texto && (
        <span className={`mono ${css.lc}`}>
          Lc {contrasteApca(a.rgb, b.rgb).toFixed(0).replace('-', '−')}
        </span>
      )}
    </span>
  );
}

const Conteudo = memo(function Conteudo({ claro, escuro }: Pick<Sistema, 'claro' | 'escuro'>) {
  return (
    <section className={css.secao} aria-labelledby="t-pares">
      <h2 id="t-pares">Pares recomendados</h2>
      <p className={css.explica}>
        Combinações escolhidas pelo contraste que cada uso exige: 4,5 para texto, 3 para bordas de
        campo e foco. O texto principal mira em 7, e todos os textos buscam Lc 60 no APCA.
      </p>
      <div className={css.rolagem}>
        <table className={css.pares}>
          <thead>
            <tr>
              <th scope="col">Uso</th>
              <th scope="col">Claro</th>
              <th scope="col">Escuro</th>
            </tr>
          </thead>
          <tbody>
            {PARES.map((p) => (
              <tr key={p.nome}>
                <th scope="row">{p.nome}</th>
                <td>
                  <Medida par={p} tokens={claro} />
                </td>
                <td>
                  <Medida par={p} tokens={escuro} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
});

export function ParesRecomendados() {
  const { claro, escuro } = useDeferredValue(useSistema((s) => s));
  return <Conteudo claro={claro} escuro={escuro} />;
}
