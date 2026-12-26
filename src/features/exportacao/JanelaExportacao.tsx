import { useState } from 'react';
import { avisar, avisarErro } from '../../estado/avisos';
import { usePaleta, useSistema } from '../../estado/paleta';
import { Botao } from '../../ui/Botao';
import { copiar } from '../../ui/copiar';
import { Dialogo } from '../../ui/Dialogo';
import css from './exportacao.module.css';
import { FORMATOS } from './formatos';

function baixar(conteudo: string, arquivo: string, mime: string) {
  const url = URL.createObjectURL(new Blob([conteudo], { type: mime }));
  const a = document.createElement('a');
  a.href = url;
  a.download = arquivo;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export default function JanelaExportacao({ aoFechar }: { aoFechar: () => void }) {
  const nome = usePaleta((e) => e.atual.nome);
  const sistema = useSistema((s) => s);
  const [id, setId] = useState('css');
  const [p3, setP3] = useState(false);
  const formato = FORMATOS.find((f) => f.id === id)!;
  const codigo = formato.gerar(nome, sistema, { p3 });

  const copiarCodigo = async () => {
    if (await copiar(codigo)) avisar(`${formato.nome}: copiado`);
    else avisarErro('O navegador bloqueou a cópia. Selecione o texto ou baixe o arquivo.');
  };

  return (
    <Dialogo titulo="Exportar" largura={920} aoFechar={aoFechar}>
      <div className={css.grade}>
        <fieldset className={css.formatos}>
          <legend className="so-leitor">Formato</legend>
          {FORMATOS.map((f) => (
            <label key={f.id}>
              <input
                type="radio"
                name="formato"
                checked={f.id === id}
                onChange={() => setId(f.id)}
              />
              {f.nome}
            </label>
          ))}
        </fieldset>
        <div className={css.saida}>
          <div className={css.barra}>
            <span className="mono">{formato.arquivo}</span>
            <Botao icone="copiar" onClick={() => void copiarCodigo()}>
              Copiar
            </Botao>
            <Botao
              variante="principal"
              icone="baixar"
              onClick={() => baixar(codigo, formato.arquivo, formato.mime)}
            >
              Baixar
            </Botao>
          </div>
          <p className={css.explica}>{formato.explica}</p>
          {(id === 'css' || id === 'tailwind') && (
            <label className={css.p3}>
              <input type="checkbox" checked={p3} onChange={(e) => setP3(e.target.checked)} />
              Incluir a versão Display P3 dos tons que não cabem em sRGB
            </label>
          )}
          <pre
            className={`mono ${css.codigo}`}
            tabIndex={0}
            role="region"
            aria-label="Código gerado"
          >
            {codigo}
          </pre>
        </div>
      </div>
    </Dialogo>
  );
}
