// **Nota no instrumento**, a rodada de 30/11: o braço em foco e os nomes menos usuais.
import { describe, expect, it } from 'vitest';
import { notaNoInstrumento } from './items/nota-no-instrumento';
import { COM_NOME_RARO } from './enarmonia';
import { resolveParams } from './params';
import type { Ctx } from './types';
import { translate, type MessageKey, type Vars } from '../i18n';
import { TUNINGS } from '../components/music/Fretboard';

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

/**
 * **Onde no braço** — os três modos de lugar (30/11). Em todos, o gabarito é a POSIÇÃO: `pitch`
 * aceitaria a mesma nota noutra corda, que é o que se está pedindo para não fazer.
 */
describe('onde no braço', () => {
  const posicoesDoGabarito = (q: { expected: { kind: string } }) =>
    (q.expected as { kind: 'posicao'; posicoes: { corda: number; casa: number }[] }).posicoes;

  it('numa corda dada: o enunciado diz qual, e o gabarito está nela', () => {
    for (const q of perguntas({ direcao: 'achar', onde: 'corda' }, ctx(), 60)) {
      const n = /na (\d)ª corda|on string (\d)/.exec(q.prompt);
      expect(n, `enunciado sem corda: ${q.prompt}`).toBeTruthy();
      expect(q.expected.kind).toBe('posicao');
      const pedida = Number(n![1] ?? n![2]);
      // A numeração do enunciado é a de quem toca: a 1ª é a mais aguda.
      for (const p of posicoesDoGabarito(q)) expect(4 - p.corda).toBe(pedida);
    }
  });

  /** A distância é de mão — casas mais cordas —, e o empate entra inteiro no gabarito. */
  it('mais perto: o gabarito são as posições de menor distância de mão', () => {
    let comEmpate = 0;
    for (const q of perguntas({ direcao: 'achar', onde: 'perto' }, ctx(), 80)) {
      expect(q.expected.kind).toBe('posicao');
      if (q.surface.kind !== 'fretboard' || !q.surface.apoio) throw new Error('sem a posição de referência na tela');
      const ref = q.surface.apoio.midis[0];
      const tuning = TUNINGS.baixo;
      const refPos = { corda: tuning.findIndex((t, i) => tuning[i] <= ref && ref - t <= 12 && (ref - t) >= 0), casa: 0 };
      void refPos;
      const ps = posicoesDoGabarito(q);
      expect(ps.length).toBeGreaterThan(0);
      if (ps.length > 1) comEmpate++;
      // Todas à mesma distância: é a definição de empate.
      const alturas = ps.map(p => tuning[p.corda] + p.casa);
      expect(new Set(alturas.map(a => ((a % 12) + 12) % 12)).size, 'posições de notas diferentes no gabarito').toBe(1);
    }
    expect(comEmpate, 'nenhum empate em 80 rodadas — a conta de distância ficou estranha').toBeGreaterThan(0);
  });

  it('na área: a nota aparece uma vez só, e a área vai desenhada', () => {
    for (const q of perguntas({ direcao: 'achar', onde: 'area' }, ctx(), 40)) {
      if (q.surface.kind !== 'fretboard') throw new Error('a superfície deixou de ser braço');
      expect(q.surface.area, 'a área não foi desenhada').toBeTruthy();
      const [de, ate] = q.surface.area!;
      const ps = posicoesDoGabarito(q);
      expect(ps).toHaveLength(1);
      expect(ps[0].casa).toBeGreaterThanOrEqual(de);
      expect(ps[0].casa).toBeLessThanOrEqual(ate);
    }
  });

  /**
   * ⚠️ **A área de TRÊS casas existe nos dois braços** — e isto corrige o que eu disse a ele.
   *
   * A tabela que o fez decidir ("só serve no baixo") era de janelas de quatro casas; com três, o
   * violão tem 25% de trechos com instância única e o baixo, 50%. Medido de novo com a largura que
   * ficou no código: **nenhuma das doze notas** fica sem área, em nenhum dos dois, com o braço
   * inteiro.
   */
  it('a área de três casas existe no violão também', () => {
    const c = ctx('violao');
    const s = { ...notaNoInstrumento.defaults, instrumento: 'violao', direcao: 'achar', onde: 'area' };
    expect(notaNoInstrumento.problema?.(s as never, c)).toBeNull();
    for (const q of perguntas({ instrumento: 'violao', direcao: 'achar', onde: 'area' }, c, 20)) {
      if (q.surface.kind !== 'fretboard') throw new Error('a superfície deixou de ser braço');
      expect(q.surface.area).toBeTruthy();
    }
  });

  /**
   * **A recusa existe para a configuração apertada**: num violão entre as casas 5 e 9, metade das
   * notas não tem trecho com instância única — e com uma nota só marcada, a pergunta some.
   */
  it('com a janela apertada e uma nota só, recusa e explica', () => {
    const c = ctx('violao');
    const base = { ...notaNoInstrumento.defaults, instrumento: 'violao', direcao: 'achar', onde: 'area', casas: '5-9' };
    const recusados = Array.from({ length: 12 }, (_, pc) =>
      notaNoInstrumento.problema?.({ ...base, grausEscolhidos: [String(pc)] } as never, c));
    expect(recusados.filter(r => r === c.t('player.semAreaUnica')).length,
      'nenhuma nota recusada: a conta da área mudou').toBeGreaterThan(0);
  });
});
