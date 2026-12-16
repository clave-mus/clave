// **Que nota está no baixo?** — o que não pode deixar de ser verdade (16/12/2026).
//
// Dois dos quatro blocos nasceram de defeito que **só apareceu ouvindo**, e por isso estão aqui: o
// acorde saía até quatro oitavas acima do baixo, e o estágio mais gentil sorteava acorde emprestado.
import { describe, expect, it } from 'vitest';
import { EXERCISES } from './catalog';
import { isSeries, type Ctx, type SeriesItem, type SettingValue } from './types';
import { resolveParams } from './params';
import { regiao } from './helpers';
import { translate, type MessageKey, type Vars } from '../i18n';

const def = EXERCISES.filter(isSeries).find(e => e.id === 'baixo-de-ouvido') as SeriesItem;
const ctx: Ctx = {
  naming: 'pt', conv: 'pt', t: (k: MessageKey, v?: Vars) => translate('pt', k, v),
  params: resolveParams('baixo', { key: { tonic: 0, mode: 'maior' } } as never),
};
const perguntas = (s: Record<string, SettingValue>, n = 120) =>
  Array.from({ length: n }, () => def.make({ ...def.defaults, ...s } as never, ctx));
/** O baixo é o grupo com voz de baixo; o acorde é o outro. */
const partes = (q: ReturnType<SeriesItem['make']>) => {
  const g = q.sound!.groups;
  const iBaixo = (q.sound!.vozPorGrupo ?? []).findIndex(v => v === 'baixo');
  return { baixo: g[iBaixo][0], acorde: g[iBaixo === 0 ? 1 : 0] };
};

describe('o som', () => {
  it('o baixo soa ABAIXO de todas as notas do acorde', () => {
    for (const q of perguntas({})) {
      const { baixo, acorde } = partes(q);
      expect(baixo, `baixo ${baixo} contra acorde ${acorde.join(',')}`).toBeLessThan(Math.min(...acorde));
    }
  });

  /**
   * **O defeito que só apareceu ouvindo.** A primeira versão subia só o acorde para abrir espaço, e
   * saía acorde quatro oitavas acima do baixo — duas coisas desconexas, não um acorde com um baixo.
   */
  it('o acorde fica a no máximo duas oitavas do baixo', () => {
    for (const q of perguntas({})) {
      const { baixo, acorde } = partes(q);
      expect(Math.min(...acorde) - baixo, `vão grande demais`).toBeLessThanOrEqual(24);
    }
  });

  /**
   * **O piso é duro; o teto cede.** É o que `caberNaFaixa` já faz, e aqui a razão é física: um acorde
   * com um baixo embaixo ocupa umas duas oitavas, e quando a região é mais estreita que isso alguma
   * coisa tem de ceder. Ceder pelo teto é o certo — uma nota grave demais some no alto-falante do
   * celular, e a nota grave aqui **é a pergunta**.
   */
  it('nada soa abaixo do piso da região', () => {
    const { lo } = regiao(ctx);
    for (const q of perguntas({})) {
      expect(Math.min(...q.sound!.groups.flat())).toBeGreaterThanOrEqual(lo);
    }
  });

  // Junto: um instante só, e dois timbres nele. É o que `comAnterior` destravou.
  it('junto, o baixo e o acorde começam no mesmo instante — e antecipando, não', () => {
    for (const q of perguntas({ ataque: 'junto' }, 10)) expect(q.sound!.comAnterior).toEqual([1]);
    for (const q of perguntas({ ataque: 'antes' }, 10)) expect(q.sound!.comAnterior).toEqual([]);
  });

  /**
   * **O pedaço declara a própria voz.** O Player monta um `SoundContent` novo ao tocar um pedaço, e
   * lê `parte.voz` — não o `vozPorGrupo` da pergunta. Sem isto o botão "Baixo" tocava piano, e foi o
   * que o Paulo ouviu: *"o timbre do baixo está o do piano"*.
   */
  it('o pedaço do baixo declara voz de baixo — senão o botão dele toca piano', () => {
    for (const q of perguntas({}, 20)) {
      const parte = q.sound!.partes!.find(p => p.id === 'baixo')!;
      expect(parte.voz, 'o pedaço do baixo sem voz própria toca com a voz da pergunta').toBe('baixo');
    }
  });

  it('o baixo sempre tem voz de baixo, e o acorde nunca', () => {
    for (const q of perguntas({}, 20)) {
      const vozes = q.sound!.vozPorGrupo ?? [];
      expect(vozes.filter(v => v === 'baixo')).toHaveLength(1);
    }
  });
});

describe('os três estágios', () => {
  const grausDe = (material: string) => new Set(perguntas({ material }, 200).map(q => String((q.expected as { id: string }).id)));

  it('estágio 1: o baixo é sempre uma nota do acorde', () => {
    // Tríades diatônicas de dó maior: as classes possíveis são as da escala.
    const graus = grausDe('do-acorde');
    expect([...graus].every(g => !g.startsWith('♭')), `saiu cromático: ${[...graus]}`).toBe(true);
  });

  it('estágio 3: o baixo é sempre de fora da escala', () => {
    const graus = grausDe('de-fora');
    expect([...graus].every(g => g.startsWith('♭')), `saiu diatônico: ${[...graus]}`).toBe(true);
  });

  /**
   * **Comparar conjuntos de resposta não distingue os estágios**, e isso foi um teste mal desenhado
   * meu: ao longo de 200 sorteios, as notas dos acordes cobrem a escala inteira, e as notas da escala
   * fora dos acordes também. A distinção é **por pergunta**, e é esta.
   */
  it('estágio 1 o baixo está no acorde que soou; estágio 2 está na escala e FORA dele', () => {
    const classes = (q: ReturnType<SeriesItem['make']>) => {
      const { baixo, acorde } = partes(q);
      return { baixo: ((baixo % 12) + 12) % 12, acorde: new Set(acorde.map(m => ((m % 12) + 12) % 12)) };
    };
    for (const q of perguntas({ material: 'do-acorde' }, 120)) {
      const { baixo, acorde } = classes(q);
      expect(acorde.has(baixo), `o baixo ${baixo} não está no acorde`).toBe(true);
    }
    for (const q of perguntas({ material: 'da-escala' }, 120)) {
      const { baixo, acorde } = classes(q);
      expect(acorde.has(baixo), `o baixo ${baixo} está no acorde, e não deveria`).toBe(false);
    }
  });

  /**
   * **Só o campo diatônico.** `materialDoCampo` devolve os graus do campo E os empréstimos; sem
   * filtrar, o estágio mais gentil sorteava sobre `♭II` e `ii°`. Medido ouvindo.
   */
  it('nenhum acorde emprestado, em nenhum estágio', () => {
    for (const material of ['do-acorde', 'da-escala', 'de-fora', 'todas']) {
      for (const q of perguntas({ material }, 60)) {
        const roman = q.reveal.split('·')[1]?.trim() ?? '';
        expect(roman.startsWith('♭'), `${material}: saiu ${roman}`).toBe(false);
      }
    }
  });
});

describe('as alternativas', () => {
  /** Distrator tem de ser resposta que o gerador poderia ter dado — senão entrega por eliminação. */
  it('toda alternativa pertence ao mesmo estágio da resposta certa', () => {
    for (const material of ['do-acorde', 'de-fora']) {
      const cromatica = material === 'de-fora';
      for (const q of perguntas({ material }, 60)) {
        if (q.surface.kind !== 'choices') continue;
        for (const o of q.surface.options) {
          expect(o.id.startsWith('♭'), `${material}: alternativa ${o.id}`).toBe(cromatica);
        }
      }
    }
  });

  it('a resposta certa está sempre entre as alternativas', () => {
    for (const q of perguntas({}, 60)) {
      if (q.surface.kind !== 'choices') continue;
      expect(q.surface.options.map(o => o.id)).toContain((q.expected as { id: string }).id);
    }
  });

  it('nenhuma alternativa se repete', () => {
    for (const q of perguntas({}, 60)) {
      if (q.surface.kind !== 'choices') continue;
      const ids = q.surface.options.map(o => o.id);
      expect(new Set(ids).size).toBe(ids.length);
    }
  });
});
