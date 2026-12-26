import { gerarEscala, NOME_MAXIMO, type Paleta } from '@matiz/cor';
import { useState } from 'react';
import { avisar, avisarErro } from '../../estado/avisos';
import { paletaExemplo } from '../../estado/exemplo';
import { abrirPaleta, encerrarGrupo, renomear, usePaleta } from '../../estado/paleta';
import { Botao } from '../../ui/Botao';
import { Dialogo } from '../../ui/Dialogo';
import { excluirSalva, lerSalvas } from './armazenamento';
import { salvarAtual } from './salvarAtual';
import css from './trabalho.module.css';

const DATA = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'medium', timeStyle: 'short' });

const Fita = ({ paleta }: { paleta: Paleta }) => (
  <span className={css.fita}>
    {paleta.escalas.flatMap((e) =>
      gerarEscala(e)
        .tons.filter((_, i) => i % 2 === 1)
        .map((t) => <span key={`${e.papel}${t.tom}`} style={{ backgroundColor: t.hex }} />),
    )}
  </span>
);

export default function JanelaPaletas({ aoFechar }: { aoFechar: () => void }) {
  const nome = usePaleta((e) => e.atual.nome);
  const [salvas, setSalvas] = useState(lerSalvas);
  const [confirmar, setConfirmar] = useState<string | null>(null);

  const abrir = (paleta: Paleta) => {
    abrirPaleta(paleta);
    avisar(`${paleta.nome} aberta. Desfazer volta à paleta anterior.`);
    aoFechar();
  };

  return (
    <Dialogo titulo="Paletas" largura={560} aoFechar={aoFechar}>
      <form
        className={css.salvar}
        onSubmit={(e) => {
          e.preventDefault();
          if (salvarAtual()) setSalvas(lerSalvas());
        }}
      >
        <label>
          Nome da paleta
          <input
            value={nome}
            maxLength={NOME_MAXIMO}
            required
            onChange={(e) => renomear(e.target.value)}
            onBlur={encerrarGrupo}
          />
        </label>
        <Botao variante="principal" type="submit">
          Salvar
        </Botao>
      </form>
      <ul className={css.lista}>
        {salvas.map((s) => (
          <li key={s.id}>
            <Fita paleta={s.paleta} />
            <div>
              <div className={css.nome}>{s.paleta.nome || 'Sem nome'}</div>
              <div className={css.nota}>{DATA.format(new Date(s.data))}</div>
            </div>
            <div className={css.botoes}>
              {confirmar === s.id ? (
                <>
                  <Botao onClick={() => setConfirmar(null)}>Manter</Botao>
                  <Botao
                    onClick={() => {
                      const r = excluirSalva(s.id);
                      if (!r.ok) avisarErro(r.erro);
                      setSalvas(lerSalvas());
                    }}
                  >
                    Excluir de vez
                  </Botao>
                </>
              ) : (
                <>
                  <Botao aria-label={`Abrir ${s.paleta.nome}`} onClick={() => abrir(s.paleta)}>
                    Abrir
                  </Botao>
                  <Botao
                    variante="discreto"
                    aria-label={`Excluir ${s.paleta.nome}`}
                    onClick={() => setConfirmar(s.id)}
                  >
                    Excluir
                  </Botao>
                </>
              )}
            </div>
          </li>
        ))}
        <li>
          <div>
            <div className={css.nome}>Projeto de exemplo</div>
            <div className={css.nota}>A paleta da primeira visita</div>
          </div>
          <Botao aria-label="Abrir projeto de exemplo" onClick={() => abrir(paletaExemplo())}>
            Abrir
          </Botao>
        </li>
      </ul>
      {salvas.length === 0 && (
        <p className={css.nota}>
          As paletas ficam só neste navegador. Para levar a outro, compartilhe o link.
        </p>
      )}
    </Dialogo>
  );
}
