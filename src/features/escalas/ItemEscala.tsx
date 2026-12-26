import type { Papel, Tom } from '@matiz/cor';
import { memo, useCallback, useId } from 'react';
import { mudar, useInterface } from '../../estado/interface';
import { definirBase, useSistema } from '../../estado/paleta';
import { NOME_PAPEL } from '../../nomes';
import { Amostra } from '../../ui/Amostra';
import { Botao } from '../../ui/Botao';
import { Icone } from '../../ui/Icone';
import { Tira } from '../../ui/Tira';
import { AjustesEscala } from './AjustesEscala';
import { EditorTom } from './EditorTom';
import css from './escalas.module.css';

const plural = (n: number, um: string, varios: string) => `${n} ${n === 1 ? um : varios}`;

export const ItemEscala = memo(function ItemEscala({ papel }: { papel: Papel }) {
  const escala = useSistema((s) => s.escalas[papel]);
  const automatica = useSistema((s) => s.derivadas.includes(papel));
  const aberta = useInterface((s) => s.papelAberto === papel);
  const tomAberto = useInterface((s) => (s.papelAberto === papel ? s.tomAberto : null));
  const gamut = useInterface((s) => s.gamut);
  const id = useId();
  const nome = NOME_PAPEL[papel];

  const manuais = escala.tons.filter((t) => t.manual).length;
  const fora = escala.tons.filter((t) => (gamut === 'p3' ? t.foraP3 : t.foraSrgb)).length;
  const notas = [
    automatica && 'automática',
    manuais > 0 && plural(manuais, 'tom manual', 'tons manuais'),
  ].filter(Boolean);
  const selecionado = automatica ? undefined : escala.tons.find((t) => t.tom === tomAberto);

  const abrirTom = useCallback(
    (tom: Tom) => mudar({ papelAberto: papel, tomAberto: tom }),
    [papel],
  );

  return (
    <section className={css.item} aria-label={`Escala ${nome.toLowerCase()}`}>
      <div className={css.cabeca}>
        <h3>
          <button
            type="button"
            className={css.abrir}
            aria-expanded={aberta}
            aria-controls={id}
            onClick={() => mudar({ papelAberto: papel, tomAberto: null })}
          >
            <Icone nome="seta" />
            {nome}
          </button>
        </h3>
        {notas.length > 0 && <span className={css.nota}>{notas.join(', ')}</span>}
      </div>

      <div id={id}>
        {!aberta ? (
          <div className={css.simulavel}>
            <Tira escala={escala} nome={nome} gamut={gamut} aoEscolher={abrirTom} />
          </div>
        ) : (
          <>
            <div className={`${css.leque} ${css.simulavel}`}>
              {escala.tons.map((t) => (
                <Amostra
                  key={t.tom}
                  tom={t}
                  gamut={gamut}
                  selecionada={t.tom === selecionado?.tom}
                  aoEscolher={() => mudar({ tomAberto: t.tom === tomAberto ? null : t.tom })}
                />
              ))}
            </div>
            {fora > 0 && (
              <p className={css.aviso}>
                <Icone nome="atencao" />
                <span>
                  {plural(fora, 'tom não cabe', 'tons não cabem')} em{' '}
                  {gamut === 'p3' ? 'Display P3' : 'sRGB'}. A saturação foi reduzida até a cor mais
                  próxima possível.
                </span>
              </p>
            )}
            {automatica ? (
              <div className={css.aviso} style={{ alignItems: 'center', flexWrap: 'wrap' }}>
                <span>
                  Esta cor acompanha a primária. Personalize para editar por conta própria.
                </span>
                <Botao onClick={() => definirBase(papel)}>Personalizar</Botao>
              </div>
            ) : (
              <>
                {selecionado && (
                  <EditorTom
                    papel={papel}
                    tom={selecionado}
                    aoFechar={() => mudar({ tomAberto: null })}
                  />
                )}
                <AjustesEscala escala={escala} />
              </>
            )}
          </>
        )}
      </div>
    </section>
  );
});
