import { PAPEIS, type CorDominante, type Papel } from '@matiz/cor';
import { useState } from 'react';
import { anunciar } from '../../estado/avisos';
import { mudar } from '../../estado/interface';
import { definirBase } from '../../estado/paleta';
import { NOME_PAPEL } from '../../nomes';
import { Dialogo } from '../../ui/Dialogo';
import css from './extracao.module.css';
import { extrairDeArquivo } from './extrair';

export default function JanelaImagem({ aoFechar }: { aoFechar: () => void }) {
  const [cores, setCores] = useState<CorDominante[]>([]);
  const [erro, setErro] = useState('');
  const [lendo, setLendo] = useState(false);
  const [sobre, setSobre] = useState(false);
  const [usos, setUsos] = useState<Record<string, Papel>>({});

  const abrir = async (arquivo: File | undefined) => {
    if (!arquivo) return;
    setLendo(true);
    setErro('');
    setUsos({});
    try {
      const achadas = await extrairDeArquivo(arquivo);
      setCores(achadas);
      anunciar(`${achadas.length} cores encontradas na imagem`);
    } catch (e) {
      setCores([]);
      setErro((e as Error).message);
    } finally {
      setLendo(false);
    }
  };

  return (
    <Dialogo titulo="Extrair cores de uma imagem" largura={560} aoFechar={aoFechar}>
      <div
        className={css.soltar}
        data-sobre={sobre ? '' : undefined}
        onDragOver={(e) => {
          e.preventDefault();
          setSobre(true);
        }}
        onDragLeave={() => setSobre(false)}
        onDrop={(e) => {
          e.preventDefault();
          setSobre(false);
          void abrir(e.dataTransfer.files[0]);
        }}
      >
        <label htmlFor="imagem">Solte um logo ou uma foto aqui, ou escolha o arquivo</label>
        <input
          id="imagem"
          type="file"
          accept="image/*"
          onChange={(e) => void abrir(e.target.files?.[0])}
        />
        <p className={css.nota}>A imagem é lida no seu navegador e não é enviada a lugar nenhum.</p>
      </div>
      {lendo && <p className={css.erro}>Lendo as cores…</p>}
      {erro && (
        <p className={css.erro} role="alert">
          {erro}
        </p>
      )}
      <ul className={css.cores}>
        {cores.map((c) => (
          <li key={c.hex} className={css.cor}>
            <span className={css.mancha} style={{ backgroundColor: c.hex }} />
            <span>
              <span className="mono">{c.hex}</span>
              <br />
              <span className={css.nota}>{Math.max(1, Math.round(c.parte * 100))}% da imagem</span>
            </span>
            <select
              aria-label={`Usar ${c.hex} como`}
              value={usos[c.hex] ?? ''}
              onChange={(e) => {
                const papel = e.target.value as Papel;
                if (!papel) return;
                // Um papel por cor: escolher de novo o mesmo papel tira da anterior.
                setUsos((u) => ({
                  ...Object.fromEntries(Object.entries(u).filter(([, p]) => p !== papel)),
                  [c.hex]: papel,
                }));
                definirBase(papel, c.cor);
                mudar({ papelAberto: papel, tomAberto: null });
              }}
            >
              <option value="">Usar como…</option>
              {PAPEIS.map((p) => (
                <option key={p} value={p}>
                  {NOME_PAPEL[p]}
                </option>
              ))}
            </select>
          </li>
        ))}
      </ul>
    </Dialogo>
  );
}
