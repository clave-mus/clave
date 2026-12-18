// **O cartão não afirma nada, e isto é o que guarda essa promessa** (18/12/2026).
//
// A superfície `cartao` nasceu de uma decisão do Paulo — *"eu quero que não apareçam aquela pergunta
// de como foi... isso só atrapalha"* —, e ela só se sustenta se **as duas pontas** continuarem
// combinando: a superfície sem resposta e o `validation: ['none']` que diz, no modelo, que aquele
// item produz atividade e não evidência.
//
// Separá-las seria fácil e silencioso: um item futuro com `cartao` e `validation: ['deterministic']`
// gravaria tentativa com veredito inventado, e nada na tela denunciaria isso. Por isso o teste olha
// **nos dois sentidos**.
import { describe, expect, it } from 'vitest';
import { EXERCISES } from './catalog';
import { isSeries, type Ctx, type SeriesItem } from './types';
import { resolveParams } from './params';
import { translate, type MessageKey, type Vars } from '../i18n';

const ctx: Ctx = {
  naming: 'pt', conv: 'pt', t: (k: MessageKey, v?: Vars) => translate('pt', k, v),
  params: resolveParams('baixo', {}),
};

const series = EXERCISES.filter(isSeries) as SeriesItem[];
const perguntas = (def: SeriesItem, n = 120) => Array.from({ length: n }, () => def.make(def.defaults, ctx));
const deCartao = series.filter(def => perguntas(def, 1).every(q => q.surface.kind === 'cartao'));

describe('as duas pontas do cartão', () => {
  it('há item de cartão para varrer (senão este arquivo não afirma nada)', () => {
    expect(deCartao.map(d => d.id)).toEqual(['soletrar-acorde']);
  });

  it('quem mostra cartão declara que não confere nada', () => {
    for (const def of deCartao) expect(def.validation, def.id).toEqual(['none']);
  });

  it('quem declara que não confere nada só mostra cartão', () => {
    for (const def of series.filter(d => d.validation[0] === 'none')) {
      for (const q of perguntas(def, 30)) expect(q.surface.kind, def.id).toBe('cartao');
    }
  });

  /**
   * **O inverso, que é o que pega o engano provável**: uma pergunta de cartão num item que diz
   * conferir. Seria o caso de quem copiasse este item para fazer outro e esquecesse o `validation`.
   */
  it('nenhum item que confere alguma coisa mostra cartão', () => {
    for (const def of series.filter(d => d.validation[0] !== 'none')) {
      for (const q of perguntas(def, 10)) expect(q.surface.kind, def.id).not.toBe('cartao');
    }
  });
});

describe('o que o cartão entrega no lugar do veredito', () => {
  it.each(deCartao.map(d => d.id))('%s: toda pergunta tem revelação, e ela é o que soou', id => {
    const def = deCartao.find(d => d.id === id)!;
    for (const q of perguntas(def)) {
      /**
       * Sem revelação o cartão não teria **nada** do outro lado: o gabarito aqui é ver, não ouvir
       * (quem o ouve escolhe ouvi-lo). Um cartão sem revelação é um cartão em branco.
       */
      expect(q.revelacao, `${id}: ${q.prompt}`).toBeTruthy();
      if (q.revelacao?.kind !== 'keyboard') throw new Error('revelação de cartão deveria ser teclado');
      const soaram = [...new Set((q.sound?.groups ?? []).flat())].sort((a, b) => a - b);
      expect([...q.revelacao.notas].sort((a, b) => a - b)).toEqual(soaram);
      // Toda tecla mostrada tem nome escrito: aqui a grafia é a resposta, não enfeite.
      for (const m of q.revelacao.notas) expect(q.revelacao.rotulos?.[m], `${id}: ${m}`).toBeTruthy();
    }
  });

  /**
   * **O arpejo cabe na voz.** O item existe para ser solfejado, e um gabarito que ninguém alcança não
   * se confere cantando. O piso é o Dó3 (131 Hz), que é o que os voicings de piano já usam por causa
   * do alto-falante de celular; o teto é o do acorde mais largo a partir do Si3.
   */
  it.each(deCartao.map(d => d.id))('%s: o gabarito soa onde dá para cantar', id => {
    const def = deCartao.find(d => d.id === id)!;
    for (const q of perguntas(def)) {
      const ms = (q.sound?.groups ?? []).flat();
      expect(Math.min(...ms), `${id}: ${q.prompt}`).toBeGreaterThanOrEqual(48);
      expect(Math.max(...ms), `${id}: ${q.prompt}`).toBeLessThanOrEqual(81);
    }
  });

  /**
   * **O som ao virar segue a configuração** — *"ao ver a resposta, já pode vir (ou não) o som do
   * arpejo"*. Desligado, o pedaço **continua existindo**: o que sai é o som automático, não o botão.
   */
  it('o arpejo automático liga e desliga, e o botão de ouvir fica', () => {
    const def = deCartao.find(d => d.id === 'soletrar-acorde')!;
    const comSom = def.make({ ...def.defaults, soarAoRevelar: true }, ctx);
    const semSom = def.make({ ...def.defaults, soarAoRevelar: false }, ctx);
    expect(comSom.sound?.partes?.some(p => p.aoRevelar)).toBe(true);
    expect(semSom.sound?.partes?.some(p => p.aoRevelar)).toBe(false);
    expect(semSom.sound?.partes?.map(p => p.id)).toEqual(comSom.sound?.partes?.map(p => p.id));
  });

  /** O cartão não toca nada sozinho: resolver de cabeça antes de ouvir é o exercício. */
  it.each(deCartao.map(d => d.id))('%s: nada soa antes de a pessoa pedir', id => {
    const def = deCartao.find(d => d.id === id)!;
    for (const q of perguntas(def, 20)) expect(q.autoplay, id).toBe(false);
  });
});
