import { indiceBase, novaEscala, PAPEIS, TONS, type EscalaCalculada, type Papel } from '@matiz/cor';
import { mudar } from '../../estado/interface';
import { ajustarEscala, removerEscala, trocarPapel, usePaleta } from '../../estado/paleta';
import { NOME_PAPEL } from '../../nomes';
import { Botao } from '../../ui/Botao';
import { CampoCor } from '../../ui/CampoCor';
import { Deslizante } from '../../ui/Deslizante';
import { EditorCurva } from '../../ui/EditorCurva';
import { ControlesLch } from './ControlesLch';
import css from './escalas.module.css';

const porcento = (n: number) => `${Math.round(n * 100)}%`;
const graus = (n: number) => `${n > 0 ? '+' : ''}${n}°`;

export function AjustesEscala({ escala }: { escala: EscalaCalculada }) {
  const { papel, config } = escala;
  const ocupados = usePaleta((e) => e.atual.escalas.map((x) => x.papel).join());
  const base = escala.tons.find((t) => t.base);
  const { curva, satClaros, satEscuros, rotClaros, rotEscuros, ancorar } = novaEscala(
    papel,
    config.base,
  );

  return (
    <div className={css.ajustes}>
      <div className={css.coluna}>
        <CampoCor
          id={`base-${papel}`}
          rotulo="Cor base"
          cor={config.base}
          amostra={base?.hex ?? escala.tons[indiceBase(config)]!.hex}
          aoMudar={(cor) => ajustarEscala(papel, { base: cor })}
        />
        <ControlesLch
          cor={config.base}
          aoMudar={(cor, eixo) => ajustarEscala(papel, { base: cor }, eixo)}
        />
        <label className={css.campo}>
          Papel
          <select
            className={css.lista}
            value={papel}
            onChange={(e) => {
              const para = e.target.value as Papel;
              trocarPapel(papel, para);
              mudar({ papelAberto: para, tomAberto: null });
            }}
          >
            {PAPEIS.map((p) => {
              const ocupado = ocupados.split(',').includes(p);
              return (
                <option key={p} value={p} disabled={papel === 'primaria' && !ocupado}>
                  {NOME_PAPEL[p]}
                  {ocupado && p !== papel ? ' (troca de lugar)' : ''}
                </option>
              );
            })}
          </select>
        </label>
      </div>

      <div className={css.coluna}>
        <div className={css.campo}>
          <span>Curva de luminosidade</span>
          <EditorCurva
            curva={config.curva}
            tons={escala.tons}
            aoMudar={(nova) => ajustarEscala(papel, { curva: nova }, 'curva')}
          />
        </div>
        <label className={css.caixa}>
          <input
            type="checkbox"
            checked={config.ancorar}
            onChange={(e) => ajustarEscala(papel, { ancorar: e.target.checked })}
          />
          <span>Manter a cor base exata no tom {TONS[indiceBase(config)]}</span>
        </label>
        <Deslizante
          rotulo="Saturação nos tons claros"
          valor={config.satClaros}
          min={0}
          max={1.5}
          passo={0.01}
          formatar={porcento}
          aoMudar={(n) => ajustarEscala(papel, { satClaros: n }, 'satClaros')}
        />
        <Deslizante
          rotulo="Saturação nos tons escuros"
          valor={config.satEscuros}
          min={0}
          max={1.5}
          passo={0.01}
          formatar={porcento}
          aoMudar={(n) => ajustarEscala(papel, { satEscuros: n }, 'satEscuros')}
        />
        <Deslizante
          rotulo="Rotação de matiz nos tons claros"
          valor={config.rotClaros}
          min={-60}
          max={60}
          passo={1}
          formatar={graus}
          aoMudar={(n) => ajustarEscala(papel, { rotClaros: n }, 'rotClaros')}
        />
        <Deslizante
          rotulo="Rotação de matiz nos tons escuros"
          valor={config.rotEscuros}
          min={-60}
          max={60}
          passo={1}
          formatar={graus}
          aoMudar={(n) => ajustarEscala(papel, { rotEscuros: n }, 'rotEscuros')}
        />
        <div className={css.acoes}>
          <Botao
            onClick={() =>
              ajustarEscala(papel, { curva, satClaros, satEscuros, rotClaros, rotEscuros, ancorar })
            }
          >
            Restaurar ajustes
          </Botao>
          {papel !== 'primaria' && (
            <Botao onClick={() => removerEscala(papel)}>
              {papel === 'secundaria' ? 'Remover cor' : 'Voltar ao automático'}
            </Botao>
          )}
        </div>
      </div>
    </div>
  );
}
