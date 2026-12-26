import { memo } from 'react';
import { Peca } from './Peca';
import css from './telas.module.css';

export const TelaProduto = memo(function TelaProduto() {
  return (
    <Peca nome="Fundo da página" fundo="fundo" texto="texto-principal" className={css.tela}>
      <div className={css.produto}>
        <Peca nome="Fundo da foto" fundo="acao-suave" className={css.foto}>
          <svg viewBox="0 0 220 260">
            <Peca
              como="path"
              nome="Pés da cadeira"
              fundo="texto-secundario"
              forma={{
                d: 'M52 150h9l-12 100h-8zM159 150h9l11 100h-8zM76 150h7l-4 78h-7zM137 150h7l4 78h-7z',
              }}
            />
            <Peca
              como="path"
              nome="Encosto da cadeira"
              fundo="acao"
              forma={{ d: 'M58 18q52-14 104 0l-7 82q-45 10-90 0z' }}
            />
            <Peca
              como="path"
              nome="Assento da cadeira"
              fundo="acao-hover"
              forma={{ d: 'M46 122q64-14 128 0l5 26q-69 16-138 0z' }}
            />
            <Peca
              como="path"
              nome="Almofada"
              fundo="destaque"
              forma={{ d: 'M72 104q38-9 76 0l4 20q-42 9-84 0z' }}
            />
          </svg>
        </Peca>
        <Peca nome="Ficha do produto" fundo="superficie" className={css.ficha}>
          <Peca nome="Nome do produto" texto="texto-principal" className={css.nomeProduto}>
            Cadeira Ipê
          </Peca>
          <Peca nome="Preço" texto="texto-principal" className={css.preco}>
            R$ 1.240 ou 10 de R$ 124
          </Peca>
          <Peca nome="Descrição" texto="texto-secundario">
            Madeira maciça e assento em lona. Suporta 120 kg e chega montada.
          </Peca>
          <Peca
            nome="Campo de texto"
            borda="borda-controle"
            texto="texto-secundario"
            className={css.campo}
          >
            CEP para calcular o frete
          </Peca>
          <Peca
            nome="Campo com foco"
            borda="foco"
            texto="texto-principal"
            className={`${css.campo} ${css.focado}`}
          >
            Quantidade: 2
          </Peca>
          <Peca
            nome="Botão principal"
            fundo="acao"
            texto="texto-sobre-acao"
            className={`${css.botao} ${css.acao}`}
          >
            Adicionar ao carrinho
          </Peca>
          <Peca
            nome="Botão desabilitado"
            fundo="desabilitado-fundo"
            texto="desabilitado-texto"
            className={css.botao}
          >
            Retirar na loja
          </Peca>
          <Peca
            nome="Aviso de entrega"
            fundo="sucesso-fundo"
            texto="sucesso-texto"
            className={css.caixaAviso}
          >
            Em estoque. Entrega em até 5 dias.
          </Peca>
          <Peca nome="Link" texto="acao-texto">
            <span className={css.link}>Ver medidas</span>
          </Peca>
        </Peca>
      </div>
    </Peca>
  );
});
