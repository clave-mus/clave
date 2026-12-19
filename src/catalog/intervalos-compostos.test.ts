// **Nonas, décimas e décimas primeiras** (19/12/2026), a pedido dele: *"tanto em que nota tocou
// quanto em intervalo melódico e harmônico, incluir também nonas, décimas e décimas primeiras"*.
//
// Os seis compostos são **distância**, não qualidade nova: a 9ª menor é a 2ª menor uma oitava acima.
// Por isso nada mudou no motor de intervalo — mudaram a lista de opções, a tabela de nomes, a de
// dificuldade e o vocabulário falado.
//
// ⚠️ **No "Que nota tocou?" não havia o que fazer, e isto está medido aqui.** Eu havia dito a ele que
// seria "a janela"; estava errado. A distância ali é consequência da REGIÃO com a oitava da
// referência, e com os padrões do app ela já passa de uma oitava em metade das perguntas.
import { describe, expect, it } from 'vitest';
import { EXERCISES } from './catalog';
import { isSeries, type Ctx, type SeriesItem } from './types';
import { resolveParams } from './params';
import { translate, type MessageKey, type Vars } from '../i18n';
import { semitoneName } from '../theory/names';

const ctx = (instrumento: 'piano' | 'baixo' | 'violao'): Ctx => ({
  naming: 'pt', conv: 'pt', t: (k: MessageKey, v?: Vars) => translate('pt', k, v),
  params: resolveParams(instrumento, { key: { tonic: 0, mode: 'maior' } }),
});
const item = (id: string) => EXERCISES.filter(isSeries).find(e => e.id === id) as SeriesItem;

describe('os intervalos compostos', () => {
  it.each(['ouvido-intervalo', 'ouvido-intervalo-harmonico'])('%s oferece as dezoito distâncias', id => {
    const controle = item(id).settings(ctx('piano')).find(s => s.id === 'intervalos')!;
    expect(controle.options?.map(o => o.id)).toEqual(Array.from({ length: 18 }, (_, i) => String(i + 1)));
    // E toda opção tem nome: `semitoneName` tinha treze entradas e passou a ter dezenove.
    for (const o of controle.options ?? []) expect(o.label, o.id).toBeTruthy();
  });

  it.each(['ouvido-intervalo', 'ouvido-intervalo-harmonico'])('%s: o atalho dos compostos de fato toca compostos', id => {
    const def = item(id);
    const atalho = def.presets!.find(p => p.id === 'compostos')!;
    const c = ctx('piano');
    const distancias = new Set<number>();
    for (let i = 0; i < 400; i++) {
      const q = def.make({ ...def.defaults, ...(def.defaultsDo?.(c) ?? {}), ...atalho.settings } as never, c);
      const alturas = q.sound!.groups.flat();
      distancias.add(Math.max(...alturas) - Math.min(...alturas));
    }
    const compostas = [...distancias].filter(d => d >= 13);
    expect(compostas.length, `nenhuma distância composta saiu: ${[...distancias].sort((a, b) => a - b).join(' ')}`).toBeGreaterThan(0);
    // E nada acima da 11ª aumentada, que é o teto declarado.
    expect(Math.max(...distancias)).toBeLessThanOrEqual(18);
  });

  it('os seis nomes novos são os da teoria, e nos dois idiomas', () => {
    expect([13, 14, 15, 16, 17, 18].map(s => semitoneName(s, 'pt')))
      .toEqual(['9ª menor', '9ª maior', '10ª menor', '10ª maior', '11ª justa', '11ª aumentada']);
    expect([13, 14, 15, 16, 17, 18].map(s => semitoneName(s, 'en')))
      .toEqual(['minor 9th', 'major 9th', 'minor 10th', 'major 10th', 'perfect 11th', 'augmented 11th']);
  });

  /**
   * ⚠️ **O "Que nota tocou?" já fazia isso** — medido em 19/12, com os padrões do app: a nota cai a
   * 13 semitons ou mais da referência em cerca de metade das perguntas, e chega a 24.
   *
   * A primeira medição disse 12 porque eu montei o `ctx` **sem `defaultsDo`**, e aí a referência caiu
   * no centro da região em vez da oitava que o item escolhe. Guarda aqui para a conclusão não se
   * perder: se alguém "consertar" a distância achando que ela é curta, isto reprova.
   */
  it('em "Que nota tocou?" a nota já alcança nona ou mais, sem controle nenhum', () => {
    const def = item('ouvido-tecla');
    for (const instrumento of ['piano', 'baixo'] as const) {
      const c = ctx(instrumento);
      const base = { ...def.defaults, ...(def.defaultsDo?.(c) ?? {}), referencia: true };
      let compostas = 0;
      for (let i = 0; i < 300; i++) {
        const q = def.make(base as never, c);
        const [ref, alvo] = [q.sound!.groups[0][0], q.sound!.groups[1][0]];
        if (Math.abs(alvo - ref) >= 13) compostas++;
      }
      expect(compostas, `${instrumento}: nenhuma distância de nona ou mais`).toBeGreaterThan(30);
    }
  });
});
