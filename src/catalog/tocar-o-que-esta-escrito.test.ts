// **Tocar o que está escrito** (30/11) — ler uma frase curta na pauta e tocá-la no instrumento.
import { describe, expect, it } from 'vitest';
import { tocarOQueEstaEscrito as item } from './items/tocar-o-que-esta-escrito';
import { resolveParams } from './params';
import type { Ctx } from './types';
import { translate, type MessageKey, type Vars } from '../i18n';
import { midi } from '../theory/core';
import { TUNINGS } from '../components/music/Fretboard';

const ctx = (instrumento: 'baixo' | 'violao' | 'piano' = 'baixo'): Ctx => ({
  naming: 'pt', conv: 'pt', t: (k: MessageKey, v?: Vars) => translate('pt', k, v),
  params: resolveParams(instrumento, { key: { tonic: 0, mode: 'maior' } }),
});
const perguntas = (extra: Record<string, unknown> = {}, c = ctx(), n = 80) => {
  const base = { ...item.defaults, ...(item.defaultsDo?.(c) ?? {}), ...extra };
  return Array.from({ length: n }, () => item.make!(base as never, c));
};

describe('a frase escrita', () => {
  it('a pauta mostra o mesmo número de notas que se pede tocar', () => {
    for (const quantas of ['2', '3', '4', '5']) {
      for (const q of perguntas({ quantas }, ctx(), 20)) {
        if (q.visual.kind !== 'staff' || !q.visual.columns) throw new Error('o visual deixou de ser pauta');
        expect(q.visual.columns).toHaveLength(Number(quantas));
        if (q.surface.kind !== 'fretboard') throw new Error('a superfície deixou de ser braço');
        expect(q.surface.quantas).toBe(Number(quantas));
        if (q.expected.kind !== 'contorno') throw new Error('a conferência deixou de ser contorno');
        expect(q.expected.midis).toHaveLength(Number(quantas));
      }
    }
  });

  /** **A ordem é a pergunta** — é o que separa este item de desenhar um acorde. */
  it('a conferência é ordenada', () => {
    for (const q of perguntas()) {
      if (q.expected.kind !== 'contorno') throw new Error('a conferência deixou de ser contorno');
      expect(q.expected.ordenada ?? true, 'a ordem deixou de contar').not.toBe(false);
    }
  });

  /** O que está escrito é o que se espera tocar: a pauta e o gabarito são a mesma frase. */
  it('a pauta desenha exatamente as notas do gabarito', () => {
    for (const q of perguntas()) {
      if (q.visual.kind !== 'staff' || !q.visual.columns) throw new Error('sem pauta');
      if (q.expected.kind !== 'contorno') throw new Error('sem contorno');
      expect(q.visual.columns.map(c => midi(c[0]))).toEqual(q.expected.midis);
    }
  });

  /** **A frase cabe na mão**: no braço, toda nota tem casa na janela desenhada. */
  it.each([['baixo', TUNINGS.baixo], ['violao', TUNINGS.violao]] as const)('%s: tudo o que se pede existe no braço', (inst, tuning) => {
    for (const q of perguntas({ instrumento: inst }, ctx(inst), 40)) {
      if (q.surface.kind !== 'fretboard' || q.expected.kind !== 'contorno') throw new Error('não é braço');
      const { from, to } = q.surface;
      for (const m of q.expected.midis) {
        const cabe = tuning.some(corda => m - corda >= (from === 0 ? 0 : from + 1) && m - corda <= to);
        expect(cabe, `${m} não existe entre as casas ${from}–${to}`).toBe(true);
      }
    }
  });

  it('no piano, a frase cabe no teclado desenhado', () => {
    for (const q of perguntas({ instrumento: 'piano' }, ctx('piano'), 40)) {
      if (q.surface.kind !== 'keyboard' || q.expected.kind !== 'contorno') throw new Error('não é teclado');
      for (const m of q.expected.midis) {
        expect(m).toBeGreaterThanOrEqual(q.surface.lo);
        expect(m).toBeLessThanOrEqual(q.surface.hi);
      }
    }
  });

  /** O salto escolhido é promessa sobre vizinhas, e o motor a cumpre (ou afrouxa, nunca encurta). */
  it('o salto pedido vale entre notas vizinhas', () => {
    for (const salto of ['2', '4', '7']) {
      let passaram = 0, total = 0;
      for (const q of perguntas({ salto, quantas: '5' }, ctx(), 40)) {
        if (q.expected.kind !== 'contorno') throw new Error('sem contorno');
        for (let i = 1; i < q.expected.midis.length; i++) {
          total++;
          if (Math.abs(q.expected.midis[i] - q.expected.midis[i - 1]) <= Number(salto)) passaram++;
        }
      }
      // `sortearMelodia` afrouxa o salto quando a faixa não tem candidata — é promessa, não dogma.
      expect(passaram / total, `salto ${salto}`).toBeGreaterThan(0.9);
    }
  });

  /** **O som não toca antes**: ler com o som à frente viraria ditado. */
  it('não toca sozinho', () => {
    for (const q of perguntas({}, ctx(), 10)) expect(q.autoplay).toBe(false);
  });

  /** ⚠️ E a superfície é o exercício: o toque é a resposta, então ela declara foco. */
  it('a superfície declara foco nos dois instrumentos', () => {
    for (const inst of ['baixo', 'piano'] as const) {
      for (const q of perguntas({ instrumento: inst }, ctx(inst), 5)) {
        if (q.surface.kind !== 'fretboard' && q.surface.kind !== 'keyboard') throw new Error('superfície errada');
        expect(q.surface.foco).toBe(true);
      }
    }
  });
});
