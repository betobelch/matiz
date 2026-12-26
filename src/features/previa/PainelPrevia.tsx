import { useEffect, useLayoutEffect, useRef, useState, type MouseEvent } from 'react';
import { mudar, useInterface } from '../../estado/interface';
import { useSistema } from '../../estado/paleta';
import { Botao } from '../../ui/Botao';
import { Icone } from '../../ui/Icone';
import { Segmentos } from '../../ui/Segmentos';
import { conflitosDe, descreverConflito } from '../contraste/conflitos';
import { useTokensNoElemento } from './aplicar';
import { Inspetor, lerPeca, type PecaLida } from './Inspetor';
import css from './previa.module.css';
import { TelaCelular } from './TelaCelular';
import { TelaPainel } from './TelaPainel';
import { TelaProduto } from './TelaProduto';

const TELAS = { painel: TelaPainel, produto: TelaProduto, celular: TelaCelular };
type Tela = keyof typeof TELAS;

function AvisoDaltonismo() {
  const modo = useInterface((s) => s.modoPrevia);
  const simulacao = useInterface((s) => s.simulacao);
  // Só a frase entra no seletor: o aviso não renderiza de novo a cada ajuste de cor.
  const frase = useSistema((s) => {
    // Em acromatopsia quase toda paleta tem conflito: só avisa quem está simulando.
    const c = conflitosDe(s[modo]).filter(
      (x) => x.simulacao !== 'acromatopsia' || simulacao === 'acromatopsia',
    );
    const alvo = c.find((x) => x.simulacao === simulacao) ?? c[0];
    return alvo ? `${descreverConflito(alvo)}|${alvo.simulacao}|${c.length - 1}` : '';
  });
  if (!frase) return null;
  const [texto, tipo, outros] = frase.split('|') as [string, NonNullable<typeof simulacao>, string];
  return (
    <div className={css.conflito} role="note">
      <Icone nome="atencao" />
      <span>
        {texto}
        {outros !== '0' && `, e há mais ${outros} ${outros === '1' ? 'caso' : 'casos'}`}.
      </span>
      {simulacao !== tipo && (
        <Botao variante="discreto" onClick={() => mudar({ simulacao: tipo })}>
          Simular
        </Botao>
      )}
      <Botao variante="discreto" onClick={() => mudar({ aba: 'contraste' })}>
        Ver análise
      </Botao>
    </div>
  );
}

const elementos = (raiz: HTMLElement) => [
  ...raiz.querySelectorAll<HTMLElement | SVGElement>('[data-peca]'),
];

export function PainelPrevia() {
  const ref = useRef<HTMLDivElement>(null);
  const modo = useInterface((s) => s.modoPrevia);
  const [tela, setTela] = useState<Tela>('painel');
  const [pecas, setPecas] = useState<PecaLida[]>([]);
  const [indice, setIndice] = useState<number | null>(null);
  useTokensNoElemento(ref);
  const Tela = TELAS[tela];

  useLayoutEffect(() => {
    // Peças repetidas (linhas da tabela, barras) aparecem uma vez na lista.
    const vistas = new Set<string>();
    setPecas(
      elementos(ref.current!)
        .map(lerPeca)
        .filter((p) => !vistas.has(p.nome) && vistas.add(p.nome)),
    );
    setIndice(null);
  }, [tela]);

  useEffect(() => {
    const el = indice === null ? undefined : elementos(ref.current!)[indice];
    if (!el) return;
    el.dataset.inspecionada = '';
    return () => {
      delete el.dataset.inspecionada;
    };
  }, [indice, tela]);

  const clicar = (e: MouseEvent) => {
    const el = (e.target as Element).closest<HTMLElement>('[data-peca]');
    if (!el) return;
    const nome = el.dataset.peca;
    setIndice(pecas.find((p) => p.nome === nome)?.indice ?? null);
  };

  return (
    <div className={css.painel}>
      <div className={css.barra}>
        <Segmentos
          rotulo="Tela de exemplo"
          valor={tela}
          aoMudar={setTela}
          opcoes={[
            { valor: 'painel', nome: 'Painel' },
            { valor: 'produto', nome: 'Produto' },
            { valor: 'celular', nome: 'Celular' },
          ]}
        />
        <Segmentos
          rotulo="Modo da prévia"
          valor={modo}
          aoMudar={(modoPrevia) => mudar({ modoPrevia })}
          opcoes={[
            { valor: 'claro', nome: 'Claro' },
            { valor: 'escuro', nome: 'Escuro' },
          ]}
        />
      </div>
      <AvisoDaltonismo />
      {/* A imagem é descrita por um rótulo; o conteúdo de exemplo não vai para leitores de tela. */}
      <div
        ref={ref}
        className={css.conteiner}
        data-testid="previa"
        role="img"
        aria-label={`Tela de exemplo com os tokens da paleta, modo ${modo}`}
        onClick={clicar}
      >
        <Tela />
      </div>
      <Inspetor
        pecas={pecas}
        atual={pecas.find((p) => p.indice === indice)}
        aoEscolher={setIndice}
      />
    </div>
  );
}
