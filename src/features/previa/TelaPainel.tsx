import { memo } from 'react';
import { Peca } from './Peca';
import css from './telas.module.css';

const HORAS = [8, 14, 22, 31, 46, 38, 24, 19, 27, 41, 33, 12];
const PEDIDOS = [
  ['1048', 'Lívia Prado', 'Pão de fermentação, 2 un.', 'R$ 38,00', 'sucesso', 'Entregue'],
  ['1049', 'Caio Bastos', 'Torta de limão', 'R$ 92,00', 'informacao', 'Em preparo'],
  ['1050', 'Escola Aroeira', 'Lanche, 40 kits', 'R$ 720,00', 'alerta', 'Falta pagar'],
  ['1051', 'Renata Kuhn', 'Broa de milho', 'R$ 24,00', 'erro', 'Atrasado'],
] as const;

export const TelaPainel = memo(function TelaPainel() {
  return (
    <Peca nome="Fundo da página" fundo="fundo" texto="texto-principal" className={css.tela}>
      <div className={css.painel}>
        <Peca nome="Menu lateral" fundo="superficie" borda="borda" className={css.lateral}>
          <Peca nome="Marca" texto="acao-texto" className={css.marca}>
            Fornada
          </Peca>
          <Peca
            nome="Item de menu selecionado"
            fundo="acao-suave"
            texto="acao-texto"
            className={css.menu}
          >
            <strong>Pedidos</strong>
          </Peca>
          {['Produtos', 'Clientes', 'Entregas'].map((m) => (
            <Peca key={m} nome={`Item de menu ${m}`} texto="texto-secundario" className={css.menu}>
              {m}
            </Peca>
          ))}
        </Peca>
        <div className={css.conteudo}>
          <div className={css.topo}>
            <Peca nome="Título" texto="texto-principal" className={css.titulo}>
              Pedidos de hoje
            </Peca>
            <Peca
              nome="Botão principal"
              fundo="acao"
              texto="texto-sobre-acao"
              className={`${css.botao} ${css.acao}`}
            >
              Novo pedido
            </Peca>
          </div>
          <div className={css.quadros}>
            <Peca nome="Cartão do gráfico" fundo="superficie" borda="borda" className={css.quadro}>
              <Peca nome="Legenda do gráfico" texto="texto-secundario">
                Pedidos por hora
              </Peca>
              <svg className={css.grafico} viewBox="0 0 240 96" preserveAspectRatio="none">
                {HORAS.map((n, i) => (
                  <Peca
                    key={i}
                    como="rect"
                    nome={n === 46 ? 'Barra do horário de pico' : 'Barra do gráfico'}
                    fundo={n === 46 ? 'destaque' : 'acao'}
                    forma={{ x: i * 20 + 1, y: 96 - n * 2, width: 18, height: n * 2 }}
                  />
                ))}
              </svg>
              <Peca nome="Eixo do gráfico" texto="texto-secundario" className={css.eixo}>
                <span>7h</span>
                <span>pico às 11h</span>
                <span>18h</span>
              </Peca>
            </Peca>
            <Peca nome="Cartão do total" fundo="superficie" borda="borda" className={css.quadro}>
              <Peca nome="Legenda do total" texto="texto-secundario">
                Vendido até agora
              </Peca>
              <Peca nome="Valor total" texto="texto-principal" className={css.numero}>
                R$ 6.482
              </Peca>
              <Peca nome="Variação" texto="sucesso-texto">
                12% acima de ontem
              </Peca>
            </Peca>
          </div>
          <table className={css.tabela}>
            <tbody>
              {PEDIDOS.map(([n, cliente, item, valor, estado, nome]) => (
                <tr key={n}>
                  <Peca como="td" nome="Número do pedido" texto="texto-secundario" borda="borda">
                    {n}
                  </Peca>
                  <Peca como="td" nome="Cliente" texto="texto-principal" borda="borda">
                    {cliente}
                  </Peca>
                  <Peca
                    como="td"
                    nome="Item do pedido"
                    texto="texto-secundario"
                    borda="borda"
                    className={css.opcional}
                  >
                    {item}
                  </Peca>
                  <Peca como="td" nome="Valor do pedido" texto="texto-principal" borda="borda">
                    {valor}
                  </Peca>
                  <Peca como="td" nome="Célula de estado" borda="borda">
                    <Peca
                      como="span"
                      nome={`Etiqueta ${nome}`}
                      fundo={`${estado}-fundo`}
                      texto={`${estado}-texto`}
                      className={css.selo}
                    >
                      {nome}
                    </Peca>
                  </Peca>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </Peca>
  );
});
