// **O vocabulário de acordes do cartão** — e por onde uma qualidade nova NÃO pode vazar (18/12/2026).
//
// O Paulo aprovou ampliar `CHORDS` com os acordes "diferentões" — alterações simultâneas, suspensos
// com tensão —, porque **neste exercício** eles são úteis: soletrar `Gsus4(♯9)` é o trabalho. E pôs a
// condição que este arquivo guarda: *"qualidade nova fica só aqui mesmo"*.
//
// ## Por que isso precisa de guarda, e não de cuidado
//
// `CHORDS` tem três consumidores que crescem **sozinhos** quando a tabela cresce:
//
//   1. `comMesmoNucleo()` devolve toda qualidade com o mesmo miolo 1-3-5-7 — é assim que a
//      `tonica-de-ouvido` e o `ouvido-campo` "enfeitam" o V. Um `7(♯9♭13)` novo entraria ali **sem
//      ninguém escrever uma linha**;
//   2. `audio/fala.ts` exige pronúncia para toda qualidade (há teste), e o mp3 é gerado à mão — texto
//      faltando quebra a suíte, **arquivo faltando não quebra nada e some em silêncio** no mãos livres;
//   3. as listas de família de cada item, que são explícitas e por isso **não** crescem sozinhas.
//
// Este arquivo fixa o estado de (1) e das listas que a tela oferece. Quando a tabela crescer, ele
// falha e obriga quem ampliou a dizer onde a qualidade nova entra — que é a decisão dele, não da tarefa.
import { describe, expect, it } from 'vitest';
import { EXERCISES } from './catalog';
import { isSeries, type Ctx, type SeriesItem } from './types';
import { resolveParams } from './params';
import { translate, type MessageKey, type Vars } from '../i18n';
import { CHORDS, buildChord, chordSymbol, comMesmoNucleo, noteName, type ChordId } from '../theory/core';
import { ROOTS } from './helpers';

const ctx: Ctx = {
  naming: 'pt', conv: 'pt', t: (k: MessageKey, v?: Vars) => translate('pt', k, v),
  params: resolveParams('baixo', {}),
};
const item = (id: string) => EXERCISES.filter(isSeries).find(e => e.id === id) as SeriesItem;
/** As qualidades que a TELA de um item oferece — medido na configuração, não na lista de origem. */
const oferecidas = (id: string): string[] =>
  (item(id).settings(ctx).find(s => s.id === 'tipos')?.options ?? []).map(o => o.id).sort();

const TODAS = Object.keys(CHORDS) as ChordId[];

describe('o cartão alcança o vocabulário inteiro', () => {
  /**
   * **Toda qualidade de `CHORDS` cai em exatamente uma família do cartão.** É o que impede uma
   * qualidade de existir no motor e não aparecer em lugar nenhum da tela — foi assim que `sus2`,
   * `sus4`, `7M(♯5)` e `m(7M)` quase ficaram órfãs quando o `ouvido-acorde` adotou famílias.
   */
  it('nenhuma qualidade fica de fora, e nenhuma aparece duas vezes', () => {
    expect(oferecidas('soletrar-acorde')).toEqual([...TODAS].sort());
    expect(new Set(oferecidas('soletrar-acorde')).size).toBe(TODAS.length);
  });

  it('as famílias cobrem a lista toda', () => {
    const familias = item('soletrar-acorde').settings(ctx).find(s => s.id === 'familias')!;
    const porFamilia = (familias.options ?? []).flatMap(f =>
      (item('soletrar-acorde').settings(ctx).find(s => s.id === 'tipos')!.opcoesDe!({ familias: [f.id] }) ?? []).map(o => o.id));
    expect([...new Set(porFamilia)].sort()).toEqual([...TODAS].sort());
  });
});

describe('por onde uma qualidade nova vazaria', () => {
  /**
   * ⚠️ **Se este teste falhar depois de ampliar `CHORDS`, a qualidade nova entrou na Tônica de ouvido
   * e no campo harmônico sem ninguém pedir.** A saída não é mudar o número aqui: é decidir, com o
   * Paulo, se ela pode enfeitar o V — e, se não puder, tirá-la do alcance de `comMesmoNucleo`.
   */
  it('os enfeites do dominante são estes, e só estes', () => {
    expect(comMesmoNucleo('7').sort()).toEqual(
      ['7(9)', '7(13)', '7(b9)', '7(#9)', '7(#11)', '7(b13)'].sort());
  });

  it('os enfeites do maior com sétima e do menor com sétima são estes', () => {
    expect(comMesmoNucleo('7M').sort()).toEqual(['7M(9)', '7M(13)', '7M(#11)'].sort());
    expect(comMesmoNucleo('m7').sort()).toEqual(['m7(9)', 'm7(11)'].sort());
  });

  /** A tela do `ouvido-acorde`: a lista dele é explícita, e continua sendo estas 27. */
  it('o Qualidades de acordes oferece as mesmas 27 de hoje', () => {
    expect(oferecidas('ouvido-acorde')).toEqual([...TODAS].sort());
  });
});

describe('a grafia que o cartão cobra', () => {
  /**
   * **O acidente dobrado é da teoria e fica** (decisão dele em 20/11): um `Dó°7` se escreve
   * `Dó Mi♭ Sol♭ Si♭♭`, e "consertar" isso faria dele outro acorde.
   *
   * O que este teste guarda é o **tamanho** e o **endereço** do fenômeno: 25 dos 324 pares, todos em
   * seis qualidades. Se a conta mudar, alguém mexeu na grafia ou na tabela — e isso é para o Paulo
   * ver antes de publicar, não para descobrir na tela.
   */
  it('25 dos 324 pares saem com acidente dobrado, e só nestas seis qualidades', () => {
    const DOBRADO = /♯♯|♭♭/;
    const comDobrado: ChordId[] = [];
    let total = 0;
    for (const raiz of ROOTS) {
      for (const id of TODAS) {
        total++;
        if (buildChord(raiz, id).some(n => DOBRADO.test(noteName(n, 'pt')))) comDobrado.push(id);
      }
    }
    expect(total).toBe(324);
    expect(comDobrado.length).toBe(25);
    expect([...new Set(comDobrado)].sort()).toEqual(['7(b9)', '7(b13)', '7(#9)', '7M#5', 'aum', 'dim', 'dim7', 'm7b5', 'm7b5(9)'].sort());
  });

  /**
   * **A cifra nunca sai ilegível**, que é coisa diferente das notas: `F♯♯°7` ninguém lê, e a
   * fundamental é escolha nossa (as doze grafias usuais), não imposição da teoria. Foi o defeito que
   * ele leu na tela duas vezes em 26/11, noutro item.
   */
  it('nenhuma cifra do cartão tem acidente dobrado na fundamental', () => {
    const def = item('soletrar-acorde');
    for (let i = 0; i < 400; i++) {
      const q = def.make({ ...def.defaults, familias: ['triades', 'tetrades', 'extensoes', 'alterados', 'sextas'] }, ctx);
      expect(q.prompt).not.toMatch(/^[A-G](♯♯|♭♭)/);
    }
  });

  /**
   * **A grafia das notas vem do ACORDE**, e não de uma tabela de classes: é a regra de ouro do
   * projeto, e o defeito que ela evita apareceu na tela em 26/11 (`Cdim · Dó Ré♯ Fá♯`, quando um
   * diminuto se escreve `Dó Mi♭ Sol♭`).
   *
   * A conferência é qualidade por qualidade — as 27 —, e a fundamental sai do **próprio gabarito**:
   * em posição fundamental a primeira nota revelada é ela. Assim o teste não reconstrói a cifra por
   * texto, que é justamente a parte frágil.
   */
  it.each(TODAS)('%s: as notas reveladas são as que `buildChord` grafa', id => {
    const def = item('soletrar-acorde');
    const todasAsFamilias = ['triades', 'tetrades', 'extensoes', 'alterados', 'sextas'];
    for (let i = 0; i < 24; i++) {
      const q = def.make({ ...def.defaults, familias: todasAsFamilias, tipos: [id] }, ctx);
      const notas = q.reveal.split('  ·  ')[1].split(' ');
      const raiz = ROOTS.find(r => noteName(r, 'pt') === notas[0])!;
      expect(raiz, `${id}: fundamental ilegível em "${q.reveal}"`).toBeTruthy();
      expect(notas.join(' ')).toBe(buildChord({ ...raiz, oct: 3 }, id).map(n => noteName(n, 'pt')).join(' '));
      expect(q.reveal.startsWith(chordSymbol(raiz, id, 'pt'))).toBe(true);
    }
  });
});
