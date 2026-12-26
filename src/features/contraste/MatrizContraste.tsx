import {
  contrasteApca,
  contrasteWcag,
  formatarRazao,
  niveisWcag,
  usoApca,
  type EscalaCalculada,
  type Papel,
  type Sistema,
} from '@matiz/cor';
import { memo, useDeferredValue, useState } from 'react';
import { useSistema } from '../../estado/paleta';
import { NOME_PAPEL } from '../../nomes';
import { navegar } from '../../ui/roving';
import { Segmentos } from '../../ui/Segmentos';
import { Selo } from '../../ui/Selo';
import css from './contraste.module.css';
import { useResumoMatriz } from './useResumoMatriz';

type Metrica = 'wcag' | 'apca';

function Celula({ texto, fundo, metrica }: { texto: string; fundo: string; metrica: string[] }) {
  return (
    <>
      <span
        aria-hidden="true"
        className={css.exemplo}
        style={{ color: texto, backgroundColor: fundo }}
      >
        Aa
      </span>
      <span className={css.numero}>{metrica[0]} </span>
      <span className={css.nivel}>{metrica[1]}</span>
    </>
  );
}

const Conteudo = memo(function Conteudo({ sistema }: { sistema: Sistema }) {
  const mapa = sistema.escalas;
  const semSecundaria = sistema.derivadas.includes('secundaria');
  const escalas = Object.values(mapa).filter(
    (e: EscalaCalculada) => e.papel !== 'secundaria' || !semSecundaria,
  );
  const resumo = useResumoMatriz(escalas);
  const [papelTexto, setPapelTexto] = useState<Papel>('primaria');
  const [papelFundo, setPapelFundo] = useState<Papel>('neutra');
  const [metrica, setMetrica] = useState<Metrica>('wcag');
  const [[linha, coluna], setAtual] = useState<[number, number]>([7, 0]);

  const texto = escalas.find((e) => e.papel === papelTexto) ?? escalas[0]!;
  const fundo = escalas.find((e) => e.papel === papelFundo) ?? escalas[0]!;
  const [t, f] = [texto.tons[linha]!, fundo.tons[coluna]!];
  const razao = contrasteWcag(t.rgb, f.rgb);
  const lc = contrasteApca(t.rgb, f.rgb);
  const niveis = niveisWcag(razao);

  const seletor = (rotulo: string, valor: Papel, aoMudar: (p: Papel) => void) => (
    <label className={css.campo}>
      {rotulo}
      <select
        className={css.lista}
        value={valor}
        onChange={(e) => aoMudar(e.target.value as Papel)}
      >
        {escalas.map((e) => (
          <option key={e.papel} value={e.papel}>
            {NOME_PAPEL[e.papel]}
          </option>
        ))}
      </select>
    </label>
  );

  return (
    <>
      <section className={css.secao} aria-labelledby="t-resumo">
        <h2 id="t-resumo">Distância segura entre tons</h2>
        <p className={css.explica}>
          Quantos tons de distância garantem WCAG AA para texto normal (4,5:1) em cada dupla de
          escalas. Com 5, por exemplo, o tom 100 serve de fundo para o 600 e os mais escuros.
          Escolha uma dupla para ver os pares.
        </p>
        <div className={css.rolagem} onKeyDown={navegar}>
          <table className={css.resumo} aria-busy={resumo === null}>
            <thead>
              <tr>
                <td />
                {escalas.map((e) => (
                  <th key={e.papel} scope="col">
                    {NOME_PAPEL[e.papel]}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {escalas.map((a, l) => (
                <tr key={a.papel}>
                  <th scope="row">{NOME_PAPEL[a.papel]}</th>
                  {escalas.map((b, c) => {
                    const r = resumo?.[l]?.[c];
                    const parte = r ? String(r.passosTexto ?? 'nenhuma') : '';
                    const ativo = a === texto && b === fundo;
                    return (
                      <td key={b.papel}>
                        <button
                          type="button"
                          data-item
                          data-l={l}
                          data-c={c}
                          tabIndex={ativo ? 0 : -1}
                          aria-pressed={ativo}
                          aria-label={`${NOME_PAPEL[a.papel]} com ${NOME_PAPEL[b.papel]}: ${
                            r
                              ? `${r.passosTexto === null ? 'nenhuma distância garante AA' : `${r.passosTexto} tons de distância`}, ${r.aa} de ${r.total} pares passam`
                              : 'calculando'
                          }`}
                          onClick={() => {
                            setPapelTexto(a.papel);
                            setPapelFundo(b.papel);
                          }}
                        >
                          {parte}
                        </button>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className={css.secao} aria-labelledby="t-matriz">
        <h2 id="t-matriz">Matriz de contraste</h2>
        <p className={css.explica}>
          Linhas são a cor do texto e colunas, a do fundo. No APCA a ordem importa: o valor muda
          quando texto e fundo trocam de lugar.
        </p>
        <div className={css.barra}>
          {seletor('Texto', texto.papel, setPapelTexto)}
          {seletor('Fundo', fundo.papel, setPapelFundo)}
          <Segmentos
            rotulo="Medida"
            valor={metrica}
            aoMudar={setMetrica}
            opcoes={[
              { valor: 'wcag', nome: 'WCAG 2' },
              { valor: 'apca', nome: 'APCA' },
            ]}
          />
        </div>
        <div className={css.rolagem} onKeyDown={navegar}>
          <table className={css.matriz}>
            <caption className="so-leitor">
              Contraste de {NOME_PAPEL[texto.papel]} sobre {NOME_PAPEL[fundo.papel]}
            </caption>
            <thead>
              <tr>
                <td />
                {fundo.tons.map((x) => (
                  <th key={x.tom} scope="col">
                    {x.tom}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {texto.tons.map((a, l) => (
                <tr key={a.tom}>
                  <th scope="row">{a.tom}</th>
                  {fundo.tons.map((b, c) => {
                    const r = contrasteWcag(a.rgb, b.rgb);
                    const nivel = niveisWcag(r);
                    const v = contrasteApca(a.rgb, b.rgb);
                    const passa = metrica === 'wcag' ? r >= 3 : Math.abs(v) >= 45;
                    const rotulo =
                      metrica === 'wcag'
                        ? [
                            formatarRazao(r),
                            nivel.normal !== 'falha'
                              ? nivel.normal
                              : nivel.grande !== 'falha'
                                ? 'grande'
                                : 'falha',
                          ]
                        : [
                            v.toFixed(0).replace('-', '−').replace('−0', '0'),
                            Math.abs(v) >= 75
                              ? 'corrido'
                              : Math.abs(v) >= 60
                                ? 'texto'
                                : Math.abs(v) >= 45
                                  ? 'grande'
                                  : 'falha',
                          ];
                    const ativo = l === linha && c === coluna;
                    return (
                      <td key={b.tom}>
                        <button
                          type="button"
                          className={`${css.celula} ${passa ? '' : css.reprova}`}
                          data-item
                          data-l={l}
                          data-c={c}
                          tabIndex={ativo ? 0 : -1}
                          aria-pressed={ativo}
                          onClick={() => setAtual([l, c])}
                          onFocus={() => setAtual([l, c])}
                        >
                          <span className="so-leitor">
                            Texto {a.tom} em fundo {b.tom}:{' '}
                          </span>
                          <Celula texto={a.hex} fundo={b.hex} metrica={rotulo} />
                        </button>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className={css.detalhe} data-testid="detalhe-contraste">
          <div className={css.placa} style={{ backgroundColor: f.hex, color: t.hex }}>
            <strong>Texto grande</strong>
            Texto normal, no tamanho em que se lê um parágrafo.
          </div>
          <dl className={css.dados}>
            <dt>Par</dt>
            <dd className="mono">
              {texto.papel} {t.tom} em {fundo.papel} {f.tom}
            </dd>
            <dt>WCAG, texto normal</dt>
            <dd>
              <Selo razao={razao} nivel={niveis.normal} />
            </dd>
            <dt>WCAG, texto grande</dt>
            <dd>
              <Selo razao={razao} nivel={niveis.grande} />
            </dd>
            <dt>APCA</dt>
            <dd>
              <span className="mono">Lc {lc.toFixed(1).replace('.', ',').replace('-', '−')}</span>,{' '}
              {usoApca(lc)}
            </dd>
          </dl>
        </div>
      </section>
    </>
  );
});

/** Durante um arraste, a matriz espera: o controle e as amostras têm prioridade. */
export function MatrizContraste() {
  return <Conteudo sistema={useDeferredValue(useSistema((s) => s))} />;
}
