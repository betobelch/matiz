import { memo } from 'react';
import { Peca } from './Peca';
import css from './telas.module.css';

const LANCAMENTOS = [
  ['Feira', 'Hoje, no débito', '− R$ 84,20', 'texto-principal'],
  ['Marta devolveu', 'Ontem, por Pix', '+ R$ 150,00', 'sucesso-texto'],
  ['Internet', 'Débito recusado', '− R$ 109,90', 'erro-texto'],
] as const;

export const TelaCelular = memo(function TelaCelular() {
  return (
    <Peca nome="Fundo da página" fundo="fundo" texto="texto-principal" className={css.tela}>
      <div className={css.palco}>
        <Peca nome="Aparelho" fundo="superficie" borda="borda-controle" className={css.aparelho}>
          <Peca nome="Barra de status" fundo="acao" texto="texto-sobre-acao" className={css.barra}>
            <span>9:41</span>
            <span>Contas da casa</span>
          </Peca>
          <Peca nome="Cabeçalho" fundo="acao" texto="texto-sobre-acao" className={css.cabeca}>
            <div>Sobra este mês</div>
            <div className={css.saldo}>R$ 1.316</div>
            <Peca nome="Trilho do orçamento" fundo="acao-ativa" className={css.trilho}>
              <Peca nome="Orçamento usado" fundo="texto-sobre-acao" className={css.cheio} />
            </Peca>
            <div>64% do orçamento usado</div>
          </Peca>
          <div className={css.rodape} style={{ paddingTop: 14, paddingBottom: 6 }}>
            <Peca
              nome="Aviso de vencimento"
              fundo="alerta-fundo"
              texto="alerta-texto"
              className={css.caixaAviso}
            >
              A conta de luz vence amanhã.
            </Peca>
          </div>
          <Peca nome="Lista de lançamentos" borda="borda" className={css.folha}>
            <Peca nome="Título da lista" texto="texto-principal">
              <strong>Últimos lançamentos</strong>
            </Peca>
            {LANCAMENTOS.map(([nome, quando, valor, cor]) => (
              <Peca key={nome} nome="Lançamento" borda="borda" className={css.lancamento}>
                <div>
                  {nome}
                  <Peca nome="Detalhe do lançamento" texto="texto-secundario">
                    <small>{quando}</small>
                  </Peca>
                </div>
                <Peca nome={`Valor de ${nome}`} texto={cor}>
                  {valor}
                </Peca>
              </Peca>
            ))}
          </Peca>
          <div className={css.rodape}>
            <Peca
              nome="Botão principal"
              fundo="acao"
              texto="texto-sobre-acao"
              className={`${css.botao} ${css.acao}`}
            >
              Lançar gasto
            </Peca>
            <Peca nome="Botão suave" fundo="acao-suave" texto="acao-texto" className={css.botao}>
              Dividir com alguém
            </Peca>
          </div>
        </Peca>
      </div>
    </Peca>
  );
});
