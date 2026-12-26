import { hexRgb255, formatarHex, simular, SIMULACOES } from '@matiz/cor';
import { useInterface } from '../../estado/interface';
import { useSistema } from '../../estado/paleta';
import { DESCRICAO_SIMULACAO, NOME_PAPEL, NOME_SIMULACAO } from '../../nomes';
import css from './contraste.module.css';
import { conflitosDe, SEMANTICAS } from './conflitos';

export function Daltonismo() {
  const modo = useInterface((s) => s.modoPrevia);
  const tokens = useSistema((s) => s[modo]);
  const conflitos = conflitosDe(tokens);
  const linhas = [
    { id: 'normal', nome: 'Visão normal', cor: (h: string) => h, nota: '' },
    ...SIMULACOES.map((s) => {
      const achados = conflitos.filter((c) => c.simulacao === s);
      const pares = achados.map(
        (c) => `${NOME_PAPEL[c.a].toLowerCase()} e ${NOME_PAPEL[c.b].toLowerCase()}`,
      );
      return {
        id: s,
        nome: NOME_SIMULACAO[s],
        cor: (h: string) => formatarHex(simular(hexRgb255(h), s)),
        nota: pares.length
          ? `Se confundem: ${pares.join('; ')}.`
          : `Todas separadas (${DESCRICAO_SIMULACAO[s]}).`,
      };
    }),
  ];
  return (
    <section className={css.secao} aria-labelledby="t-daltonismo">
      <h2 id="t-daltonismo">Cores semânticas e daltonismo</h2>
      <p className={css.explica}>
        Como as cores de estado do modo {modo} aparecem em cada simulação. Quando duas se confundem,
        diferencie também por ícone ou texto, ou separe as luminosidades.
      </p>
      <div className={css.fichas}>
        <span />
        {SEMANTICAS.map((id) => (
          <span key={id} className={css.cabeca}>
            {NOME_PAPEL[id]}
          </span>
        ))}
        <span className={css.cabeca} />
        {linhas.map((l) => (
          <div key={l.id} className={css.linhaFicha}>
            <span>{l.nome}</span>
            {SEMANTICAS.map((id) => (
              <span
                key={id}
                className={css.cor}
                style={{ backgroundColor: l.cor(tokens[id].hex) }}
              />
            ))}
            <span className={css.texto}>{l.nota}</span>
          </div>
        ))}
      </div>
    </section>
  );
}
