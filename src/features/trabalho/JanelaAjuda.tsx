import { trocarAtalhosSimples, useInterface } from '../../estado/interface';
import { Dialogo } from '../../ui/Dialogo';
import { ATALHOS } from './atalhos';
import css from './trabalho.module.css';

export default function JanelaAjuda({ aoFechar }: { aoFechar: () => void }) {
  const simples = useInterface((s) => s.atalhosSimples);
  return (
    <Dialogo titulo="Atalhos de teclado" largura={500} aoFechar={aoFechar}>
      <dl className={css.atalhos}>
        {ATALHOS.map((a) => (
          <div key={a.faz} style={{ display: 'contents' }}>
            <dt>
              {a.teclas.map((t) => (
                <kbd key={t}>{t}</kbd>
              ))}
            </dt>
            <dd>{a.faz}</dd>
          </div>
        ))}
        <dt>
          <kbd>↑</kbd>
          <kbd>↓</kbd>
        </dt>
        <dd>Mover o ponto da curva em foco. Com Shift, de 5 em 5.</dd>
      </dl>
      <label className={css.caixa}>
        <input
          type="checkbox"
          checked={simples}
          onChange={(e) => trocarAtalhosSimples(e.target.checked)}
        />
        Usar os atalhos de uma tecla só. Desligue se eles atrapalharem um leitor de tela ou comando
        de voz.
      </label>
    </Dialogo>
  );
}
