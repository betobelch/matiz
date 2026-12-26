import { novaEscala, novaPaleta, type Paleta } from '@matiz/cor';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { paletaExemplo } from '../../estado/exemplo';
import { sistemaDe } from '../../estado/paleta';
import { excluirSalva, guardarRascunho, lerRascunho, lerSalvas, salvar } from './armazenamento';
import { codificar, decodificar } from './link';

const cheia = (): Paleta => ({
  ...novaPaleta('Ação & "aspas" 你好', { l: 0.51234, c: 0.12345, h: 123.456 }),
  escalas: [
    {
      ...novaEscala('primaria', { l: 0.51234, c: 0.12345, h: 123.456 }),
      rotClaros: -12,
      manuais: { 50: { l: 0.99, c: 0.01, h: 80 }, 950: { l: 0.1, c: 0, h: 0 } },
    },
    ...(['secundaria', 'neutra', 'sucesso', 'alerta', 'erro', 'informacao'] as const).map((p) =>
      novaEscala(p, { l: 0.5, c: 0.1, h: 40 }),
    ),
  ],
  tokens: { claro: { fundo: 'branco' }, escuro: { fundo: 'preto', acao: 'primaria.300' } },
});

describe('link compartilhável', () => {
  it('abre exatamente a mesma paleta, com as mesmas cores', async () => {
    for (const p of [paletaExemplo(), cheia()]) {
      const lida = await decodificar(await codificar(p));
      expect(lida).toEqual(p);
      expect(sistemaDe(lida!).claro).toEqual(sistemaDe(p).claro);
      expect(sistemaDe(lida!).escuro).toEqual(sistemaDe(p).escuro);
    }
  });

  it('só usa caracteres seguros em URL e cabe num link comum', async () => {
    const hash = await codificar(cheia());
    expect(hash).toMatch(/^#p=1\.[A-Za-z0-9_-]+$/);
    expect(hash.length).toBeLessThan(2000);
  });

  it('recusa link cortado, alterado, de outra versão ou que incha ao abrir', async () => {
    const hash = await codificar(cheia());
    expect(await decodificar(hash.slice(0, -20))).toBeNull();
    expect(await decodificar('#p=1.!!!')).toBeNull();
    expect(await decodificar('#p=9.abc')).toBeNull();
    expect(await decodificar('#p=1.')).toBeNull();
    const enorme = { ...cheia(), nome: 'a'.repeat(500_000) };
    expect(await decodificar(await codificar(enorme))).toBeNull();
    const errada = { ...cheia(), escalas: [] };
    expect(await decodificar(await codificar(errada))).toBeNull();
  });
});

describe('paletas salvas', () => {
  afterEach(() => vi.restoreAllMocks());

  it('salva, atualiza pelo nome, lista da mais nova para a mais antiga e exclui', () => {
    vi.useFakeTimers({ now: new Date('2026-01-01T10:00:00Z') });
    expect(salvar({ ...cheia(), nome: 'A' }).ok).toBe(true);
    vi.setSystemTime(new Date('2026-01-02T10:00:00Z'));
    salvar({ ...cheia(), nome: 'B' });
    expect(lerSalvas().map((s) => s.paleta.nome)).toEqual(['B', 'A']);
    vi.setSystemTime(new Date('2026-01-03T10:00:00Z'));
    salvar({ ...paletaExemplo(), nome: 'A' });
    const salvas = lerSalvas();
    expect(salvas.map((s) => s.paleta.nome)).toEqual(['A', 'B']);
    expect(salvas[0]!.data).toBe('2026-01-03T10:00:00.000Z');
    excluirSalva(salvas[0]!.id);
    expect(lerSalvas().map((s) => s.paleta.nome)).toEqual(['B']);
    vi.useRealTimers();
  });

  it('explica quando o armazenamento está cheio ou bloqueado', () => {
    const gravar = vi.spyOn(Storage.prototype, 'setItem');
    gravar.mockImplementation(() => {
      throw new DOMException('cheio', 'QuotaExceededError');
    });
    expect(JSON.stringify(salvar(cheia()))).toMatch(/"ok":false.*cheio/);
    gravar.mockImplementation(() => {
      throw new DOMException('não', 'SecurityError');
    });
    expect(JSON.stringify(guardarRascunho(cheia()))).toMatch(/"ok":false.*não permitiu/);
  });

  it('ignora dados corrompidos', () => {
    localStorage.setItem('matiz:paletas', '{quebrado');
    localStorage.setItem('matiz:rascunho', '[1,2]');
    expect(lerSalvas()).toEqual([]);
    expect(lerRascunho()).toBeNull();
    localStorage.setItem('matiz:paletas', JSON.stringify([null, 3, { id: 'x', data: 'ontem' }]));
    expect(lerSalvas()).toEqual([]);
  });
});
