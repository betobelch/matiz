import type { Papel, TomCalculado } from '@matiz/cor';
import { ajustarTom } from '../../estado/paleta';
import { NOME_PAPEL } from '../../nomes';
import { Botao } from '../../ui/Botao';
import { CampoCor } from '../../ui/CampoCor';
import { ControlesLch } from './ControlesLch';
import css from './escalas.module.css';

interface Props {
  papel: Papel;
  tom: TomCalculado;
  aoFechar: () => void;
}

/** Ajuste manual de um tom. Enquanto existe, o tom não acompanha a curva. */
export function EditorTom({ papel, tom: t, aoFechar }: Props) {
  const nome = `${NOME_PAPEL[papel]} ${t.tom}`;
  return (
    <section className={css.tom} aria-label={`Ajuste do tom ${nome}`}>
      <header>
        <h4 style={{ margin: 0 }}>{nome}</h4>
        <Botao variante="discreto" icone="fechar" soIcone onClick={aoFechar}>
          Fechar ajuste do tom
        </Botao>
      </header>
      <div className={css.colunas}>
        <div className={css.coluna}>
          <CampoCor
            key={t.tom}
            rotulo={`Cor do tom ${t.tom}`}
            cor={t.ideal}
            amostra={t.hex}
            aoMudar={(cor) => ajustarTom(papel, t.tom, cor)}
          />
          <p className={css.nota}>
            {t.manual
              ? 'Este tom está fora da curva: mudanças na escala não alteram ele.'
              : 'Este tom segue a curva. Ao mudar a cor, ele passa a ser manual.'}
          </p>
          <div>
            <Botao disabled={!t.manual} onClick={() => ajustarTom(papel, t.tom, null)}>
              Voltar à curva
            </Botao>
          </div>
        </div>
        <div className={css.coluna}>
          <ControlesLch
            cor={t.ideal}
            aoMudar={(cor, eixo) => ajustarTom(papel, t.tom, cor, eixo)}
          />
        </div>
      </div>
    </section>
  );
}
