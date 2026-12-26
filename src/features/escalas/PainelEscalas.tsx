import { PAPEIS } from '@matiz/cor';
import { mudar } from '../../estado/interface';
import { definirBase, useSistema } from '../../estado/paleta';
import { Botao } from '../../ui/Botao';
import css from './escalas.module.css';
import { ItemEscala } from './ItemEscala';

export function PainelEscalas() {
  const semSecundaria = useSistema((s) => s.derivadas.includes('secundaria'));
  return (
    <div className={css.painel}>
      <div className={css.titulo}>
        <h2>Escalas</h2>
        <Botao icone="imagem" onClick={() => mudar({ janela: 'imagem' })}>
          Extrair de imagem
        </Botao>
      </div>
      {PAPEIS.filter((p) => p !== 'secundaria' || !semSecundaria).map((p) => (
        <ItemEscala key={p} papel={p} />
      ))}
      {semSecundaria && (
        <div className={css.adicionar}>
          <Botao
            icone="mais"
            onClick={() => {
              definirBase('secundaria');
              mudar({ papelAberto: 'secundaria', tomAberto: null });
            }}
          >
            Adicionar secundária
          </Botao>
        </div>
      )}
    </div>
  );
}
