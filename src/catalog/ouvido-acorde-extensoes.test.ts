// **Extensões em Qualidades de acordes** (01/12) — o pedido dele: *"quero ampliar o qualidades de
// acordes pra fazer ear training pra reconhecer extensões de acordes - acordes com 6a, 9a, 11a"*.
import { describe, expect, it } from 'vitest';
import { ouvidoAcorde as item } from './items/ouvido-acorde';
import { resolveParams } from './params';
import type { Ctx } from './types';
import { translate, type MessageKey, type Vars } from '../i18n';
import { ALL_CHORDS, porComplexidade } from './helpers';
import { ALTERADOS, CHORDS, EXTENSOES, SEXTAS, type ChordId } from '../theory/core';

const ctx = (inst: 'baixo' | 'piano' = 'piano'): Ctx => ({
  naming: 'pt', conv: 'pt', t: (k: MessageKey, v?: Vars) => translate('pt', k, v),
  params: resolveParams(inst, { key: { tonic: 0, mode: 'maior' } }),
});
const perguntas = (extra: Record<string, unknown>, c = ctx(), n = 80) => {
  const base = { ...item.defaults, ...(item.defaultsDo?.(c) ?? {}), ...extra };
  return Array.from({ length: n }, () => item.make!(base as never, c));
};

describe('a ordem de complexidade conhece as 25', () => {
  /**
   * ⚠️ Era `ALL_CHORDS.indexOf`, que devolve **-1** para as doze novas: elas iriam todas para o
   * começo da lista, antes da tríade maior. Ninguém tinha visto porque nenhum item com
   * alternativas as oferecia.
   */
  it('nenhuma qualidade cai antes da tríade maior', () => {
    const todas = Object.keys(CHORDS) as ChordId[];
    const ordenada = porComplexidade(todas);
    expect(ordenada[0]).toBe('maior');
    expect(ordenada.indexOf('7(b9)')).toBeGreaterThan(ordenada.indexOf('7'));
    expect(ordenada.indexOf('6')).toBeGreaterThan(ordenada.indexOf('m7M'));
    expect(new Set(ordenada).size).toBe(todas.length);
  });
});

describe('as famílias', () => {
  /** O padrão é o de sempre: tríades e tétrades, com os chips de maior e menor marcados. */
  it('sem mexer em nada, o item sorteia o que sempre sorteou', () => {
    for (const q of perguntas({}, ctx(), 40)) {
      expect(['Maior', 'Menor'].some(n => q.reveal.includes(n)), q.reveal).toBe(true);
    }
  });

  /**
   * **A família filtra os chips; o chip diz o que entra.** Família sozinha é grossa demais — os
   * guardas pegaram que a rotina `ouvido-no-fone` e três atalhos pedem qualidades específicas.
   */
  it('marcar a família de extensões oferece os chips dela', () => {
    const chips = item.settings(ctx()).find(st => st.id === 'tipos')!;
    const comExtensoes = chips.opcoesDe!({ familias: ['extensoes'] }).map(o => o.id);
    expect(comExtensoes.sort()).toEqual([...EXTENSOES].sort());
    const padrao = chips.opcoesDe!({ familias: ['triades', 'tetrades'] }).map(o => o.id);
    expect(padrao.sort()).toEqual([...ALL_CHORDS].sort());
  });

  it('com extensões marcadas, só elas saem', () => {
    for (const q of perguntas({ familias: ['extensoes'], tipos: [...EXTENSOES] })) {
      const id = (q.expected as { kind: 'option'; id: string }).id;
      expect(EXTENSOES as string[]).toContain(id);
    }
  });

  it('com sextas, as duas saem', () => {
    const vistas = new Set(perguntas({ familias: ['sextas'], tipos: [...SEXTAS] }).map(q => (q.expected as { id: string }).id));
    expect([...vistas].sort()).toEqual([...SEXTAS].sort());
  });
});

describe('o voicing automático', () => {
  /**
   * Extensão em pilha fechada é um som que ninguém toca — a nona fica a um tom da fundamental.
   * Com `auto`, marcar extensões liga o voicing de piano; sem elas, segue a pilha fechada.
   */
  it('com extensões o acorde se espalha; sem elas, fica fechado', () => {
    const vao = (qs: ReturnType<typeof perguntas>) => Math.max(...qs.map(q => {
      const ms = q.sound!.groups.flat();
      return Math.max(...ms) - Math.min(...ms);
    }));
    const comExt = vao(perguntas({ familias: ['extensoes'], tipos: [...EXTENSOES] }, ctx(), 40));
    const semExt = vao(perguntas({ familias: ['tetrades'], tipos: ['7M', '7', 'm7'] }, ctx(), 40));
    // A pilha fechada de uma tétrade não passa de uma oitava; o voicing de piano abre bem mais.
    expect(semExt).toBeLessThanOrEqual(12);
    expect(comExt).toBeGreaterThan(12);
  });

  it('escolhendo fechado, continua fechado mesmo com extensões', () => {
    for (const q of perguntas({ familias: ['extensoes'], tipos: [...EXTENSOES], voicing: 'fechado' }, ctx(), 30)) {
      const ms = q.sound!.groups.flat();
      // A pilha fechada de um acorde com décima terceira chega a 21 semitons; o voicing passa disso.
      expect(Math.max(...ms) - Math.min(...ms)).toBeLessThanOrEqual(21);
    }
  });
});

describe('os pares que soam iguais', () => {
  const c = ctx();
  /** Medidos sobre as 25 qualidades: quatro pares têm o mesmo conjunto de classes. */
  it.each([
    [['6', 'm7'], ['sexta', 'Menor com sétima']],
    [['m6', 'm7b5'], ['sexta', 'Meio-diminuto']],
    // ⚠️ As extensões não têm nome escrito, e a mensagem usa a CIFRA — ver `chordName`.
    [['7M(13)', 'm7(9)'], ['7M(13)', 'm7(9)']],
  ])('%s com o baixo livre: recusa dizendo quais são', (par, pedacos) => {
    const s = { ...item.defaults, familias: ['triades', 'tetrades', 'extensoes', 'sextas'], tipos: par, inversoes: true };
    const msg = item.problema?.(s as never, c) ?? '';
    expect(msg, 'não recusou').toBeTruthy();
    for (const p of pedacos) expect(msg).toContain(p);
    expect(msg, 'a mensagem saiu com chave de texto crua').not.toContain('theory.chords');
  });

  /** O par dos suspensos tem texto próprio desde 09/11, e ele diz o que fazer. */
  it('sus2 com sus4 continua com a mensagem de sempre', () => {
    const s = { ...item.defaults, familias: ['triades'], tipos: ['sus2', 'sus4'], inversoes: true };
    expect(item.problema?.(s as never, c)).toBe(c.t('player.susAmbiguo'));
  });

  /** ⚠️ **Em posição fundamental eles soam diferentes**, e ali recusar seria tirar conteúdo bom. */
  it('sem inversão e sem voicing, o par é aceito', () => {
    const s = { ...item.defaults, familias: ['tetrades', 'sextas'], tipos: ['6', 'm7'], inversoes: false, voicing: 'fechado' };
    expect(item.problema?.(s as never, c)).toBeNull();
  });
});

describe('desenhar no braço', () => {
  /**
   * ⚠️ **Num baixo de quatro cordas não se desenha um acorde de cinco notas** — não é alcance, é
   * dedo. O guarda `superficie-cobre-o-som` pegou no minuto em que as extensões entraram.
   */
  it('o sorteio só oferece o que cabe nas cordas', () => {
    for (const q of perguntas({ familias: ['triades', 'tetrades', 'extensoes', 'alterados', 'sextas'],
      tipos: [...ALL_CHORDS, ...SEXTAS, ...EXTENSOES, ...ALTERADOS], resposta: 'desenhar', instrumento: 'braco' },
    ctx('baixo'), 60)) {
      const notas = q.sound!.groups.flat();
      expect(new Set(notas).size).toBeLessThanOrEqual(4);
    }
  });

  it('só extensões no braço do baixo: recusa e explica', () => {
    const c2 = ctx('baixo');
    const s = { ...item.defaults, familias: ['extensoes'], tipos: [...EXTENSOES], resposta: 'desenhar', instrumento: 'braco' };
    expect(item.problema?.(s as never, c2)).toBe(c2.t('player.acordeNaoCabeNoBraco'));
  });

  it('no piano elas cabem', () => {
    const s = { ...item.defaults, familias: ['extensoes'], tipos: [...EXTENSOES], resposta: 'desenhar', instrumento: 'piano' };
    expect(item.problema?.(s as never, ctx())).toBeNull();
  });
});
