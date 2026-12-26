import { readFileSync } from 'node:fs';
import { TOKENS, type Paleta } from '@matiz/cor';
import Ajv from 'ajv';
import { compileString } from 'sass';
import { compile } from 'tailwindcss';
import ts from 'typescript';
import { describe, expect, it } from 'vitest';
import { paletaExemplo } from '../../estado/exemplo';
import { sistemaDe } from '../../estado/paleta';
import esquema from './fixtures/dtcg-2025.10.schema.json';
import { FORMATOS } from './formatos';

const gerar = (id: string, p: Paleta = paletaExemplo(), p3 = false) =>
  FORMATOS.find((f) => f.id === id)!.gerar(p.nome, sistemaDe(p), { p3 });
const s = sistemaDe(paletaExemplo());

/** Resolve var() em cadeia, como o navegador faria. */
function valorCss(css: string, nome: string, escuro: boolean): string {
  const bloco = escuro ? css.slice(css.indexOf(":root[data-tema='escuro']")) : css;
  const achar = (n: string, onde: string) => new RegExp(`${n}: ([^;]+);`).exec(onde)?.[1];
  let v = achar(`--${nome}`, bloco)!;
  for (let m; (m = /^var\((.+)\)$/.exec(v));) v = achar(m[1]!, css)!;
  return v;
}

describe('exportação', () => {
  it('CSS: cada token resolve para a cor certa nos dois temas', () => {
    const css = gerar('css');
    for (const t of TOKENS) {
      expect(valorCss(css, t, false), t).toBe(s.claro[t].hex);
      expect(valorCss(css, t, true), t).toBe(s.escuro[t].hex);
    }
  });

  it('CSS: a versão P3 só aparece quando pedida', () => {
    expect(gerar('css')).not.toContain('display-p3');
    expect(gerar('css', paletaExemplo(), true)).toContain('@media (color-gamut: p3)');
  });

  it('Tailwind: o compilador oficial aceita o tema e gera as classes', async () => {
    const tema = await compile(`${gerar('tailwind', paletaExemplo(), true)}\n@tailwind utilities;`);
    const css = tema.build([
      'bg-primaria-500',
      'text-texto-principal',
      'border-borda',
      'bg-nada-1',
    ]);
    expect(css).toContain('background-color: var(--color-primaria-500)');
    expect(css).toContain('color: var(--texto-principal)');
    expect(css).toContain('border-color: var(--borda)');
    expect(css).not.toContain('bg-nada');
    expect(css).toContain(`--color-primaria-500: ${s.escalas.primaria.tons[5]!.hex}`);
  });

  it('W3C: passa no esquema oficial e as referências existem', () => {
    const json = JSON.parse(gerar('dtcg')) as {
      cor: Record<string, Record<string, { $value: { hex: string } }>>;
      tema: Record<string, Record<string, { $value: string | { hex: string } }>>;
    };
    const ajv = new Ajv({ strict: false, allErrors: true, validateFormats: false });
    const validar = ajv.compile(esquema);
    expect(validar(json), JSON.stringify(validar.errors?.slice(0, 5), null, 1)).toBe(true);
    // O esquema só confere o valor quando o tipo está no próprio token, e aqui ele é herdado
    // do grupo. Declarar em cada um faz a cor ser validada de verdade.
    const comTipo = (v: object): object =>
      '$value' in v
        ? { $type: 'color', ...v }
        : Object.fromEntries(
            Object.entries(v).map(([k, x]) => [
              k,
              typeof x === 'object' && x !== null ? comTipo(x as object) : (x as unknown),
            ]),
          );
    expect(validar(comTipo(json)), JSON.stringify(validar.errors?.slice(0, 5), null, 1)).toBe(true);
    expect(
      validar({ x: { $type: 'color', $value: { colorSpace: 'srgb', hex: 'vermelho' } } }),
    ).toBe(false);

    for (const modo of ['claro', 'escuro'] as const) {
      for (const t of TOKENS) {
        const v = json.tema[modo]![t]!.$value;
        const [, papel, tom] = typeof v === 'string' ? v.slice(1, -1).split('.') : [];
        const hex = typeof v === 'string' ? json.cor[papel!]![tom!]!.$value.hex : v.hex;
        expect(hex.toUpperCase(), `${modo} ${t}`).toBe(s[modo][t].hex);
      }
    }
  });

  it('Figma: ids únicos, e todo valor aponta para variável e modo que existem', () => {
    const f = JSON.parse(gerar('figma')) as {
      variableModes: { id: string }[];
      variables: { id: string; name: string }[];
      variableModeValues: {
        variableId: string;
        modeId: string;
        value: { type?: string; id?: string; r?: number };
      }[];
    };
    const ids = new Set(f.variables.map((v) => v.id));
    const modos = new Set(f.variableModes.map((m) => m.id));
    expect(ids.size).toBe(f.variables.length);
    expect(f.variableModeValues).toHaveLength(7 * 11 + TOKENS.length * 2);
    for (const v of f.variableModeValues) {
      expect(ids.has(v.variableId)).toBe(true);
      expect(modos.has(v.modeId)).toBe(true);
      if (v.value.type) expect(ids.has(v.value.id!)).toBe(true);
      else expect(v.value.r).toBeLessThanOrEqual(1);
    }
    // Nomes de variável no Figma não aceitam ponto nem chaves.
    for (const v of f.variables) expect(v.name).not.toMatch(/[.{}]/);
  });

  it('SCSS: compila, publica os tokens e acusa nome errado', () => {
    const scss = gerar('scss');
    const { css } = compileString(
      `${scss}\n:root { @include tokens($tema-escuro); }\np { color: token('texto-principal'); }`,
    );
    for (const t of TOKENS) expect(css).toContain(`--${t}: ${s.escuro[t].hex};`);
    expect(css).toContain(`color: ${s.claro['texto-principal'].hex}`);
    expect(() => compileString(`${scss}\np { color: token('nada'); }`)).toThrow(
      'Token desconhecido',
    );
  });

  it('TypeScript: compila sem erros em modo estrito e recusa token inexistente', () => {
    const conferir = (codigo: string) => {
      const opcoes = { strict: true, noEmit: true, target: ts.ScriptTarget.ES2022, types: [] };
      const host = ts.createCompilerHost(opcoes);
      const original = host.getSourceFile.bind(host);
      host.getSourceFile = (nome, alvo) =>
        nome === 'tokens.ts' ? ts.createSourceFile(nome, codigo, alvo) : original(nome, alvo);
      return ts
        .getPreEmitDiagnostics(ts.createProgram(['tokens.ts'], opcoes, host))
        .map((d) => ts.flattenDiagnosticMessageText(d.messageText, ' '));
    };
    const codigo = gerar('ts');
    expect(conferir(codigo)).toEqual([]);
    expect(conferir(`${codigo}\ntoken('nada');`).join()).toContain('nada');
  });

  it('sem secundária, ela não aparece nos arquivos', () => {
    const p = paletaExemplo();
    const sem = { ...p, escalas: p.escalas.slice(0, 1) };
    for (const f of FORMATOS) expect(gerar(f.id, sem), f.id).not.toContain('secundaria');
  });

  it('nome da paleta não escapa do comentário', () => {
    const p = { ...paletaExemplo(), nome: '*/ body { display: none } /*\nx' };
    for (const id of ['css', 'tailwind', 'scss', 'ts']) {
      expect(gerar(id, p).split('\n')[0]).toContain('* / body');
    }
    expect(() => compileString(gerar('scss', p))).not.toThrow();
  });

  it('os arquivos de examples/ são os que o app gera hoje', () => {
    for (const f of FORMATOS) {
      expect(
        readFileSync(`examples/${f.arquivo}`, 'utf8').replaceAll('\r\n', '\n'),
        f.arquivo,
      ).toBe(gerar(f.id));
    }
  });
});
