import { CURVA_PADRAO, gerarEscala, novaEscala, type Curva, type Oklch } from '@matiz/cor';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { Botao } from './Botao';
import { CampoCor } from './CampoCor';
import { Deslizante } from './Deslizante';
import { Dialogo } from './Dialogo';
import { EditorCurva } from './EditorCurva';
import { Segmentos } from './Segmentos';

const meta: Meta = {
  title: 'Interface/Controles',
  decorators: [
    (Story) => (
      <div style={{ width: 340 }}>
        <Story />
      </div>
    ),
  ],
};
export default meta;

const BASE: Oklch = { l: 0.41, c: 0.128, h: 350.8 };

function Campo() {
  const [cor, setCor] = useState(BASE);
  const hex = gerarEscala(novaEscala('primaria', cor)).tons.find((t) => t.base)!.hex;
  return <CampoCor rotulo="Cor base" cor={cor} amostra={hex} aoMudar={setCor} />;
}
/** Aceita HEX, rgb(), hsl() e oklch(). Digite algo inválido para ver o erro. */
export const CampoDeCor: StoryObj = { render: () => <Campo /> };

function Controle() {
  const [v, setV] = useState(40);
  return (
    <Deslizante
      rotulo="Saturação nos tons escuros"
      valor={v}
      min={0}
      max={150}
      passo={1}
      formatar={(n) => `${n}%`}
      aoMudar={setV}
    />
  );
}
export const ControleDeslizante: StoryObj = { render: () => <Controle /> };

function Curva({ inicial }: { inicial: Curva }) {
  const [curva, setCurva] = useState(inicial);
  const escala = gerarEscala({ ...novaEscala('primaria', BASE), curva });
  return <EditorCurva curva={curva} tons={escala.tons} aoMudar={setCurva} />;
}
export const CurvaPadrao: StoryObj = { render: () => <Curva inicial={CURVA_PADRAO} /> };
export const CurvaAjustada: StoryObj = {
  render: () => <Curva inicial={[0.985, 0.88, 0.66, 0.4, 0.14]} />,
};

function Escolha() {
  const [v, setV] = useState('claro');
  return (
    <Segmentos
      rotulo="Modo da prévia"
      valor={v}
      aoMudar={setV}
      opcoes={[
        { valor: 'claro', nome: 'Claro' },
        { valor: 'escuro', nome: 'Escuro' },
      ]}
    />
  );
}
export const EscolhaUnica: StoryObj = { render: () => <Escolha /> };

function Janela() {
  const [aberta, setAberta] = useState(false);
  return (
    <>
      <Botao onClick={() => setAberta(true)}>Abrir janela</Botao>
      {aberta && (
        <Dialogo titulo="Exportar" largura={360} aoFechar={() => setAberta(false)}>
          Esc, o botão ou um clique fora fecham.
        </Dialogo>
      )}
    </>
  );
}
export const JanelaModal: StoryObj = { render: () => <Janela /> };
