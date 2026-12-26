import { CURVA_PADRAO, moverPonto } from '@matiz/cor';
import { describe, expect, it } from 'vitest';
import { useAvisos } from './avisos';
import {
  ajustarEscala,
  ajustarTom,
  definirBase,
  desfazer,
  encerrarGrupo,
  refazer,
  removerEscala,
  renomear,
  sistemaDe,
  trocarPapel,
  trocarToken,
  usePaleta,
} from './paleta';

const estado = () => usePaleta.getState();
const escala = (papel: string) => estado().atual.escalas.find((e) => e.papel === papel);

describe('histórico', () => {
  it('desfaz e refaz até o início e até o fim', () => {
    const paletas = [estado().atual];
    for (let i = 1; i <= 150; i++) {
      ajustarEscala('primaria', { rotClaros: i % 60 });
      paletas.push(estado().atual);
    }
    for (let i = 149; i >= 0; i--) {
      desfazer();
      expect(estado().atual).toBe(paletas[i]);
    }
    desfazer();
    expect(estado().atual).toBe(paletas[0]);
    for (let i = 0; i < 150; i++) refazer();
    expect(estado().atual).toBe(paletas[150]);
  });

  it('um arraste vira um passo só, e o próximo arraste vira outro', () => {
    for (let i = 1; i <= 30; i++) ajustarEscala('primaria', { rotClaros: i }, 'rotClaros');
    encerrarGrupo();
    expect(estado().passado).toHaveLength(1);
    for (let i = 1; i <= 5; i++) ajustarEscala('primaria', { rotClaros: -i }, 'rotClaros');
    encerrarGrupo();
    expect(estado().passado).toHaveLength(2);
    desfazer();
    expect(escala('primaria')!.rotClaros).toBe(30);
    desfazer();
    expect(escala('primaria')!.rotClaros).toBe(0);
  });

  it('controles diferentes não se misturam no mesmo passo', () => {
    ajustarEscala('primaria', { satClaros: 0.3 }, 'satClaros');
    ajustarEscala('primaria', { satEscuros: 0.3 }, 'satEscuros');
    expect(estado().passado).toHaveLength(2);
  });

  it('uma mudança nova descarta o que havia para refazer', () => {
    renomear('A');
    encerrarGrupo();
    desfazer();
    renomear('B');
    expect(estado().futuro).toHaveLength(0);
  });

  it('anuncia o que foi feito, desfeito e refeito', () => {
    const texto = () => useAvisos.getState().aviso?.texto;
    ajustarEscala('primaria', { ancorar: false });
    expect(texto()).toBe('Escala primária recalculada');
    desfazer();
    expect(texto()).toBe('Desfeito: Escala primária recalculada');
    refazer();
    expect(texto()).toBe('Refeito: Escala primária recalculada');
  });
});

describe('ações', () => {
  it('trocar papel ocupado inverte os dois; a primária nunca some', () => {
    const [a, b] = [escala('primaria')!.base, escala('secundaria')!.base];
    trocarPapel('primaria', 'secundaria');
    expect(escala('primaria')!.base).toBe(b);
    expect(escala('secundaria')!.base).toBe(a);
    trocarPapel('primaria', 'erro');
    expect(escala('primaria')!.base).toBe(b);
    removerEscala('primaria');
    expect(escala('primaria')).toBeDefined();
  });

  it('personalizar uma cor automática começa da sugestão, e voltar restaura', () => {
    const antes = sistemaDe(estado().atual).escalas.erro.tons.map((t) => t.hex);
    definirBase('erro');
    expect(sistemaDe(estado().atual).derivadas).not.toContain('erro');
    expect(sistemaDe(estado().atual).escalas.erro.tons.map((t) => t.hex)).toEqual(antes);
    removerEscala('erro');
    expect(sistemaDe(estado().atual).derivadas).toContain('erro');
  });

  it('tom manual sobrevive a mudanças na curva e volta quando pedido', () => {
    ajustarTom('primaria', 300, { l: 0.5, c: 0.1, h: 100 });
    ajustarEscala('primaria', { curva: moverPonto(CURVA_PADRAO, 1, 0.7) });
    const tom = () => sistemaDe(estado().atual).escalas.primaria.tons[3]!;
    expect(tom()).toMatchObject({ manual: true, ideal: { l: 0.5, c: 0.1, h: 100 } });
    ajustarTom('primaria', 300, null);
    expect(tom().manual).toBe(false);
  });

  it('mexer na curva da primária não recalcula as outras escalas', () => {
    const antes = sistemaDe(estado().atual).escalas;
    ajustarEscala('primaria', { satClaros: 0.5 });
    const depois = sistemaDe(estado().atual).escalas;
    expect(depois.primaria).not.toBe(antes.primaria);
    for (const p of ['secundaria', 'neutra', 'sucesso', 'alerta', 'erro', 'informacao'] as const) {
      expect(depois[p]).toBe(antes[p]);
    }
  });

  it('token trocado e restaurado', () => {
    const fundo = () => sistemaDe(estado().atual).escuro.fundo;
    const antes = fundo().ref;
    trocarToken('escuro', 'fundo', 'preto');
    expect(fundo()).toMatchObject({ ref: 'preto', hex: '#000000', editado: true });
    trocarToken('escuro', 'fundo', null);
    expect(fundo()).toMatchObject({ ref: antes, editado: false });
  });
});
