import { NOME_MAXIMO, SIMULACOES, type Simulacao } from '@matiz/cor';
import { lazy, Suspense, useSyncExternalStore, type KeyboardEvent } from 'react';
import css from './App.module.css';
import { Avisos } from './Avisos';
import { mudar, trocarTema, useInterface, type Aba, type Janela } from './estado/interface';
import { desfazer, encerrarGrupo, refazer, renomear, usePaleta, useSistema } from './estado/paleta';
import { PainelEscalas } from './features/escalas/PainelEscalas';
import { useTemaDaFerramenta } from './features/previa/aplicar';
import { Filtros } from './features/previa/Filtros';
import { PainelPrevia } from './features/previa/PainelPrevia';
import { useAtalhos } from './features/trabalho/atalhos';
import { compartilhar } from './features/trabalho/compartilhar';
import { NOME_SIMULACAO } from './nomes';
import { Botao } from './ui/Botao';
import { Segmentos } from './ui/Segmentos';

const PainelContraste = lazy(() => import('./features/contraste/PainelContraste'));
const PainelTokens = lazy(() => import('./features/tokens/PainelTokens'));
const JanelaExportacao = lazy(() => import('./features/exportacao/JanelaExportacao'));
const JanelaImagem = lazy(() => import('./features/extracao/JanelaImagem'));
const JanelaPaletas = lazy(() => import('./features/trabalho/JanelaPaletas'));
const JanelaAjuda = lazy(() => import('./features/trabalho/JanelaAjuda'));

const estreita = typeof matchMedia === 'function' ? matchMedia('(max-width: 999px)') : null;
const useEstreita = () =>
  useSyncExternalStore(
    (fn) => {
      estreita?.addEventListener('change', fn);
      return () => estreita?.removeEventListener('change', fn);
    },
    () => estreita?.matches ?? false,
  );

function Marca() {
  const cor = useSistema((s) => {
    const t = s.escalas.primaria.tons;
    return `${t[3]!.hex} ${t[5]!.hex} ${t[8]!.hex}`;
  }).split(' ');
  return (
    <h1 className={css.marca} style={{ margin: 0 }}>
      <svg width="28" height="24" viewBox="2 2 28 24" aria-hidden="true">
        <g stroke="var(--papel)">
          <path fill={cor[0]} d="M11 4h10v22H11z" transform="rotate(-28 16 26)" />
          <path fill={cor[1]} d="M11 4h10v22H11z" />
          <path fill={cor[2]} d="M11 4h10v22H11z" transform="rotate(28 16 26)" />
        </g>
        <circle cx="16" cy="22.5" r="1.6" fill="var(--papel)" />
      </svg>
      Matiz
    </h1>
  );
}

function Topo() {
  const nome = usePaleta((e) => e.atual.nome);
  const ultimo = usePaleta((e) => e.passado.at(-1)?.rotulo);
  const proximo = usePaleta((e) => e.futuro.at(-1)?.rotulo);
  const { tema, simulacao, gamut } = useInterface();
  return (
    <header className={css.topo}>
      <Marca />
      <input
        className={css.nome}
        aria-label="Nome da paleta"
        value={nome}
        maxLength={NOME_MAXIMO}
        onChange={(e) => renomear(e.target.value)}
        onBlur={encerrarGrupo}
      />
      <Botao
        variante="discreto"
        icone="desfazer"
        soIcone
        disabled={!ultimo}
        title={ultimo ? `Desfazer: ${ultimo}` : 'Desfazer'}
        onClick={desfazer}
      >
        Desfazer
      </Botao>
      <Botao
        variante="discreto"
        icone="refazer"
        soIcone
        disabled={!proximo}
        title={proximo ? `Refazer: ${proximo}` : 'Refazer'}
        onClick={refazer}
      >
        Refazer
      </Botao>
      <span className={css.espaco} />
      <label className={css.visao}>
        Visão
        <select
          value={simulacao ?? ''}
          onChange={(e) => mudar({ simulacao: (e.target.value || null) as Simulacao | null })}
        >
          <option value="">Normal</option>
          {SIMULACOES.map((s) => (
            <option key={s} value={s}>
              {NOME_SIMULACAO[s]}
            </option>
          ))}
        </select>
      </label>
      <Segmentos
        rotulo="Espaço de cor das amostras"
        valor={gamut}
        aoMudar={(g) => mudar({ gamut: g })}
        opcoes={[
          { valor: 'srgb', nome: 'sRGB' },
          { valor: 'p3', nome: 'P3' },
        ]}
      />
      <span className={css.espaco} />
      <Botao
        variante="discreto"
        icone={tema === 'claro' ? 'lua' : 'sol'}
        soIcone
        onClick={() => trocarTema(tema === 'claro' ? 'escuro' : 'claro')}
      >
        {tema === 'claro' ? 'Usar tema escuro' : 'Usar tema claro'}
      </Botao>
      <Botao variante="discreto" icone="ajuda" soIcone onClick={() => mudar({ janela: 'ajuda' })}>
        Atalhos de teclado
      </Botao>
      <Botao onClick={() => mudar({ janela: 'paletas' })}>Paletas</Botao>
      <Botao onClick={() => void compartilhar()}>Compartilhar</Botao>
      <Botao variante="principal" onClick={() => mudar({ janela: 'exportar' })}>
        Exportar
      </Botao>
    </header>
  );
}

const ABAS: readonly { id: Aba; nome: string }[] = [
  { id: 'escalas', nome: 'Escalas' },
  { id: 'previa', nome: 'Prévia' },
  { id: 'contraste', nome: 'Contraste' },
  { id: 'tokens', nome: 'Tokens' },
];

function Abas({ atual, abas }: { atual: Aba; abas: typeof ABAS }) {
  const teclar = (e: KeyboardEvent) => {
    const passo = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (!passo) return;
    const i = abas.findIndex((a) => a.id === atual);
    const nova = abas[(i + passo + abas.length) % abas.length]!.id;
    mudar({ aba: nova, tokenAlvo: null });
    document.getElementById(`aba-${nova}`)?.focus();
  };
  return (
    <div className={css.abas} role="tablist" aria-label="Resultado" onKeyDown={teclar}>
      {abas.map((a) => (
        <button
          key={a.id}
          id={`aba-${a.id}`}
          type="button"
          role="tab"
          className={css.aba}
          aria-selected={a.id === atual}
          aria-controls="painel-aba"
          tabIndex={a.id === atual ? 0 : -1}
          onClick={() => mudar({ aba: a.id, tokenAlvo: null })}
        >
          {a.nome}
        </button>
      ))}
    </div>
  );
}

function JanelaAberta({ qual }: { qual: Janela }) {
  const fechar = () => mudar({ janela: null });
  if (qual === 'exportar') return <JanelaExportacao aoFechar={fechar} />;
  if (qual === 'imagem') return <JanelaImagem aoFechar={fechar} />;
  if (qual === 'paletas') return <JanelaPaletas aoFechar={fechar} />;
  return <JanelaAjuda aoFechar={fechar} />;
}

export function App() {
  useTemaDaFerramenta();
  useAtalhos();
  const janela = useInterface((s) => s.janela);
  const abaPedida = useInterface((s) => s.aba);
  const estreito = useEstreita();
  // Em tela larga as escalas ficam sempre à esquerda e não ocupam uma aba.
  const aba = !estreito && abaPedida === 'escalas' ? 'previa' : abaPedida;

  return (
    <div className={css.app}>
      <Filtros />
      <Topo />
      <main className={css.area}>
        {!estreito && (
          <div className={css.escalas}>
            <PainelEscalas />
          </div>
        )}
        <div className={css.resultado}>
          <Abas atual={aba} abas={estreito ? ABAS : ABAS.slice(1)} />
          <div
            id="painel-aba"
            className={css.conteudo}
            role="tabpanel"
            aria-labelledby={`aba-${aba}`}
          >
            <Suspense fallback={null}>
              {aba === 'escalas' && <PainelEscalas />}
              {aba === 'previa' && <PainelPrevia />}
              {aba === 'contraste' && <PainelContraste />}
              {aba === 'tokens' && <PainelTokens />}
            </Suspense>
          </div>
        </div>
      </main>
      <Suspense fallback={null}>{janela && <JanelaAberta qual={janela} />}</Suspense>
      <Avisos />
    </div>
  );
}
