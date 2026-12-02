// **Nota no instrumento**, a rodada de 30/11: o braço em foco e os nomes menos usuais.
import { describe, expect, it } from 'vitest';
import { notaNoInstrumento } from './items/nota-no-instrumento';
import { COM_NOME_RARO } from './enarmonia';
import { resolveParams } from './params';
import type { Ctx } from './types';
import { translate, type MessageKey, type Vars } from '../i18n';

const ctx = (instrumento: 'baixo' | 'violao' | 'piano' = 'baixo'): Ctx => ({
  naming: 'pt', conv: 'pt', t: (k: MessageKey, v?: Vars) => translate('pt', k, v),
  params: resolveParams(instrumento, { key: { tonic: 0, mode: 'maior' } }),
});
const perguntas = (extra: Record<string, unknown>, c = ctx(), n = 120) => {
  const base = { ...notaNoInstrumento.defaults, ...(notaNoInstrumento.defaultsDo?.(c) ?? {}), ...extra };
  return Array.from({ length: n }, () => notaNoInstrumento.make!(base as never, c));
};

describe('o braço em foco', () => {
  /**
   * Mesma regra dos outros três itens de braço: onde o **toque é a resposta**, a moldura do app sai
   * no celular deitado e as cordas ganham o dobro de espaçamento. Medido em 25/11: sem isso, cada
   * corda tem 24 px — metade de um alvo de dedo.
   */
  it('achando a nota, a superfície declara foco e espaçamento de dedo', () => {
    for (const extra of [{ direcao: 'achar' }, { direcao: 'achar', todasAsPosicoes: true }]) {
      for (const q of perguntas(extra, ctx(), 10)) {
        if (q.surface.kind !== 'fretboard') throw new Error('a superfície deixou de ser braço');
        expect(q.surface.foco, JSON.stringify(extra)).toBe(true);
        expect(q.surface.alto, JSON.stringify(extra)).toBe(true);
      }
    }
  });

  /**
   * ⚠️ **Identificando, não.** Ali o braço é o enunciado e a resposta é uma lista de nomes — o foco
   * do Player existe para quando se toca na superfície. Fica anotado porque é a próxima pergunta
   * de quem ler isto.
   */
  it('identificando, o braço é enunciado e não pede foco', () => {
    for (const q of perguntas({ direcao: 'identificar' }, ctx(), 10)) {
      expect(q.surface.kind).toBe('choices');
      expect(q.visual.kind).toBe('fretboard');
    }
  });

  it('no piano nada disso se aplica', () => {
    for (const q of perguntas({ direcao: 'achar' }, ctx('piano'), 10)) expect(q.surface.kind).toBe('keyboard');
  });
});

describe('os nomes menos usuais', () => {
  const RARO = /Dó♭|Fá♭|Si♯|Mi♯/;

  it('desligado, nunca aparecem', () => {
    for (const q of perguntas({ direcao: 'achar', nomesRaros: false }, ctx(), 300)) {
      expect(`${q.prompt} ${q.reveal}`).not.toMatch(RARO);
    }
  });

  it('ligado, aparecem — e só nas quatro classes que as tonalidades produzem', () => {
    let comRaro = 0;
    for (const q of perguntas({ direcao: 'achar', nomesRaros: true }, ctx(), 400)) {
      if (!RARO.test(q.prompt)) continue;
      comRaro++;
      const soou = q.sound!.groups[0][0];
      expect(COM_NOME_RARO, `${q.prompt} soou ${soou}`).toContain(((soou % 12) + 12) % 12);
      // A revelação mostra os dois nomes: é a informação que o modo existe para dar.
      expect(q.reveal).toMatch(/=/);
    }
    expect(comRaro, 'nenhum nome raro em 400 rodadas').toBeGreaterThan(10);
  });

  /** O usual continua saindo nas mesmas classes: o exercício é sobre o braço, não sobre enarmonia. */
  it('nas quatro classes, o nome usual continua aparecendo', () => {
    const usual = perguntas({ direcao: 'achar', nomesRaros: true, grausEscolhidos: ['0'] }, ctx(), 200)
      .filter(q => !RARO.test(q.prompt));
    expect(usual.length, 'o nome usual sumiu').toBeGreaterThan(30);
  });

  /**
   * ⚠️ **Com nome raro a pergunta espera**, e isso foi visto na tela: acertando, o avanço
   * automático de 850 ms levava embora a equivalência (`Fá♭ = Mi`) antes de ela ser lida — e ela é
   * o conteúdo do modo. Sem nome raro, acertar segue avançando sozinho.
   */
  it('com nome raro a pergunta espera; sem, não', () => {
    const comRaro = perguntas({ direcao: 'achar', nomesRaros: true }, ctx(), 400).filter(q => RARO.test(q.prompt));
    expect(comRaro.length).toBeGreaterThan(10);
    for (const q of comRaro) expect(q.aguardaDepois, q.prompt).toBe(true);
    for (const q of perguntas({ direcao: 'achar', nomesRaros: false }, ctx(), 60)) {
      expect(q.aguardaDepois ?? false).toBe(false);
    }
  });

  it('no piano também, porque ali o nome também é o enunciado', () => {
    const comRaro = perguntas({ direcao: 'achar', nomesRaros: true }, ctx('piano'), 300)
      .filter(q => RARO.test(q.prompt));
    expect(comRaro.length).toBeGreaterThan(5);
  });
});
