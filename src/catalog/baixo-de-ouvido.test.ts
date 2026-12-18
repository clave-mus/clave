// **Que nota está no baixo?** — o que não pode deixar de ser verdade (16/12/2026).
//
// Dois dos quatro blocos nasceram de defeito que **só apareceu ouvindo**, e por isso estão aqui: o
// acorde saía até quatro oitavas acima do baixo, e o estágio mais gentil sorteava acorde emprestado.
import { describe, expect, it } from 'vitest';
import { EXERCISES } from './catalog';
import { CHORDS } from '../theory/core';
import { BAIXO, grauEscrito } from './items/baixo-de-ouvido';
import { AMOSTRAS_DE_BAIXO, TETO_AMOSTRADO } from '../audio/baixo-amostras';
import { isSeries, type Ctx, type SeriesItem, type SettingValue } from './types';
import { resolveParams } from './params';
import { translate, type MessageKey, type Vars } from '../i18n';

const def = EXERCISES.filter(isSeries).find(e => e.id === 'baixo-de-ouvido') as SeriesItem;
const ctx: Ctx = {
  naming: 'pt', conv: 'pt', t: (k: MessageKey, v?: Vars) => translate('pt', k, v),
  params: resolveParams('baixo', { key: { tonic: 0, mode: 'maior' } } as never),
};
/** Os doze rótulos, na ordem dos semitons — é por eles que a alternativa vira classe de altura. */
const GRAUS = ['1', '♭2', '2', '♭3', '3', '4', '♭5', '5', '♭6', '6', '♭7', '7'];
/** Qual qualidade soou, lida do gabarito — é o que o `reveal` diz depois do grau. */
const qualidadeDe = (q: ReturnType<SeriesItem['make']>) => {
  const nome = q.reveal.split('·')[1]?.trim() ?? '';
  const achado = (Object.keys(CHORDS) as (keyof typeof CHORDS)[])
    .find(k => translate('pt', `theory.chords.${k}` as MessageKey) === nome);
  return achado ?? 'maior';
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
   * **Cada um no seu registro, e isso é o redesenho.** O baixo num baixo de quatro cordas (Mi1–Sol2) e
   * o acorde numa região média de teclado. Antes o baixo saía entre Dó3 e Dó4 porque obedecia à faixa
   * de prática, e o Paulo ouviu: *"a ideia não era ser nas oitavas que o baixo faz? mais graves?"*.
   */
  it('o baixo soa em registro de baixo, e o acorde bem acima dele', () => {
    for (const q of perguntas({})) {
      const { baixo, acorde } = partes(q);
      expect(baixo, 'baixo fora da extensão de um baixo de quatro cordas').toBeGreaterThanOrEqual(28);
      expect(baixo).toBeLessThanOrEqual(43);
      expect(Math.min(...acorde), 'acorde baixo demais').toBeGreaterThanOrEqual(55);
    }
  });

  /**
   * **Este item não respeita região, e declara isso.** Registro de baixo é propriedade do instrumento,
   * não da faixa de prática — e `respeita: []` é o que torna a exceção honesta em vez de silenciosa.
   * A lista de `contexto-musical.test.ts` carrega o motivo por extenso.
   */
  it('o item declara que não respeita região nem tonalidade', () => {
    expect(def.respeita ?? []).toEqual([]);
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

describe('os dois estágios', () => {
  /**
   * **Só dois, e a simplificação é dele:** *"podemos parar de falar em notas 'naturais' e 'de fora'.
   * apenas notas do acorde ou de fora"*. Isso dissolveu a questão de qual modo serve a qual qualidade
   * — medindo em graus a partir da fundamental do acorde, a nona é "2" e ninguém afirma modo nenhum.
   *
   * A conta é por **classe de altura**, nunca pelo rótulo: num acorde menor a terça é `♭3`, então
   * "sem bemol" não distingue estágio nenhum. Foi exatamente assim que a primeira versão do teste
   * errou.
   */
  const classes = (q: ReturnType<SeriesItem['make']>) => {
    const { baixo, acorde } = partes(q);
    return { baixo: ((baixo % 12) + 12) % 12, acorde: new Set(acorde.map(m => ((m % 12) + 12) % 12)) };
  };

  it('do acorde: o baixo está sempre no acorde que soou', () => {
    for (const q of perguntas({ material: 'do-acorde' }, 200)) {
      const { baixo, acorde } = classes(q);
      expect(acorde.has(baixo), `o baixo ${baixo} não está no acorde`).toBe(true);
    }
  });

  it('de fora: o baixo nunca está no acorde que soou', () => {
    for (const q of perguntas({ material: 'de-fora' }, 200)) {
      const { baixo, acorde } = classes(q);
      expect(acorde.has(baixo), `o baixo ${baixo} está no acorde, e não deveria`).toBe(false);
    }
  });

  /** Com fundamental sorteada, "a terça" não é sempre o mesmo Mi — senão dava para responder por
   *  altura absoluta, sem ouvir função nenhuma. */
  it('a fundamental passeia pelas doze, e fixa trava em dó', () => {
    const raizes = (f: string) => new Set(perguntas({ fundamental: f }, 200).map(q => {
      const { acorde } = partes(q);
      return ((Math.min(...acorde) % 12) + 12) % 12;
    }));
    expect(raizes('sorteada').size).toBeGreaterThanOrEqual(10);
    expect([...raizes('fixa')]).toEqual([0]);
  });
});

describe('as alternativas', () => {
  /**
   * **O distrator tem de ser resposta que o gerador poderia ter dado.** Num nó de notas do acorde,
   * oferecer um grau de fora entregaria a resposta por eliminação — e vice-versa. A conta é por classe
   * de altura contra o acorde que soou, não pelo rótulo.
   */
  it('toda alternativa pertence ao mesmo estágio da resposta certa', () => {
    for (const material of ['do-acorde', 'de-fora'] as const) {
      const noAcorde = material === 'do-acorde';
      for (const q of perguntas({ material }, 80)) {
        if (q.surface.kind !== 'choices') continue;
        const { acorde } = partes(q);
        const pcs = new Set(acorde.map(m => ((m % 12) + 12) % 12));
        const fundamental = ((Math.min(...acorde) % 12) + 12) % 12;
        /**
         * O rótulo de um grau do acorde não vem da lista cromática — vem do próprio acorde (`♯5`,
         * `♭♭7`). Então a volta do rótulo para a classe de altura usa a mesma conta que o item usa,
         * em vez de supor que todo rótulo é cromático: foi essa suposição que quebrou aqui.
         */
        const doAcorde = new Set(CHORDS[qualidadeDe(q)].degs.map(([n, se]) => grauEscrito(n, se)));
        for (const o of q.surface.options) {
          const ehDoAcorde = doAcorde.has(o.id);
          if (!ehDoAcorde) {
            const semi = GRAUS.indexOf(o.id);
            expect(semi, `rótulo desconhecido: ${o.id}`).toBeGreaterThanOrEqual(0);
            expect(pcs.has((fundamental + semi) % 12), `${material}: alternativa ${o.id}`).toBe(false);
          }
          expect(ehDoAcorde, `${material}: alternativa ${o.id}`).toBe(noAcorde);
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

describe('a grafia do grau sai do próprio acorde', () => {
  /**
   * **`GRAUS_CROMATICOS` é todo em bemóis**, e por isso a quinta de um aumentado saía `♭6` e a sétima
   * de um diminuto saía `6`. Certo em classe de altura e errado em grafia — o Paulo ouviu o item em
   * 16/12 e isso virou pendência.
   *
   * O conserto não é doutrina: `CHORDS[q].degs` guarda `[num, semis]` e `quality` diz se aquele número
   * naquela distância é justo, aumentado ou diminuto. O rótulo sai sozinho.
   */
  const grausDe = (tipos: string[]) => {
    const vistos = new Set<string>();
    for (let i = 0; i < 80; i++) {
      const q = def.make({ ...def.defaults, material: 'do-acorde', tipos } as never, ctx);
      if (q.surface.kind === 'choices') q.surface.options.forEach(o => vistos.add(o.id));
    }
    return [...vistos].sort();
  };

  it('a quinta de um acorde aumentado é ♯5, nunca ♭6', () => {
    const g = grausDe(['aum']);
    expect(g).toContain('♯5');
    expect(g).not.toContain('♭6');
  });

  it('a sétima de um diminuto é ♭♭7, nunca 6', () => {
    const g = grausDe(['dim7']);
    expect(g).toContain('♭♭7');
    expect(g).not.toContain('6');
  });

  it('o meio-diminuto mantém ♭7, que é o que o distingue do diminuto', () => {
    expect(grausDe(['m7b5'])).toEqual(['1', '♭3', '♭5', '♭7']);
  });

  /** Nota de FORA do acorde não tem grau no acorde: ali o rótulo cromático é o certo. */
  it('nota de fora segue com o rótulo cromático', () => {
    for (let i = 0; i < 40; i++) {
      const q = def.make({ ...def.defaults, material: 'de-fora', tipos: ['maior'] } as never, ctx);
      if (q.surface.kind !== 'choices') continue;
      // num acorde maior, nenhum grau de fora pode ser 1, 3 ou 5 — esses são do acorde
      for (const o of q.surface.options) expect(['1', '3', '5']).not.toContain(o.id);
    }
  });

  it('nenhuma alternativa se repete depois da troca de rótulo', () => {
    for (const material of ['do-acorde', 'de-fora', 'todas']) {
      for (let i = 0; i < 40; i++) {
        const q = def.make({ ...def.defaults, material, tipos: ['aum', 'dim7', 'm7b5', '7M'] } as never, ctx);
        if (q.surface.kind !== 'choices') continue;
        const ids = q.surface.options.map(o => o.id);
        expect(new Set(ids).size, `${material}: ${ids.join(' ')}`).toBe(ids.length);
      }
    }
  });
});

/**
 * **A emenda com a síntese tem o tamanho que ele aceitou** (17/12/2026).
 *
 * A faixa do baixo deste exercício vai a Sol2 (43) e o pacote gravado cobre até Sol♯2 (40), então as
 * três do topo saem pela corda pulsada. Ofereci baixar o teto para 40; ele preferiu manter o Sol da
 * corda solta e **aceitar a emenda** — decisão 115.
 *
 * O que ele aceitou foi uma emenda de **três semitons**. Estas conferências existem para que alargá-la
 * volte a ser pergunta, e não vire ajuste silencioso de quem mexer num dos dois tetos depois.
 */
describe('a emenda entre o gravado e o sintetizado', () => {
  it('são exatamente três semitons, e foi esse tamanho que ele aceitou', () => {
    expect(BAIXO.hi - TETO_AMOSTRADO).toBe(3);
  });

  it('o piso do exercício é o piso do pacote: nada sai sintetizado por baixo', () => {
    expect(BAIXO.lo).toBe(Math.min(...AMOSTRAS_DE_BAIXO));
  });

  it('e o baixo de toda pergunta cai dentro da faixa declarada', () => {
    for (const atalho of def.presets ?? []) {
      for (const q of perguntas(atalho.settings as Record<string, SettingValue>, 40)) {
        const { baixo } = partes(q);
        expect(baixo, `${atalho.id}: baixo em ${baixo}`).toBeGreaterThanOrEqual(BAIXO.lo);
        expect(baixo).toBeLessThanOrEqual(BAIXO.hi);
      }
    }
  });

  /**
   * **Quantas notas da faixa saem sintetizadas** — três, e nomeadas: Fá2, Fá♯2 e Sol2. Contar em vez de
   * só comparar os tetos é o que faz esta conferência falhar também se alguém ralear o pacote por
   * dentro, deixando buraco antes do teto.
   */
  it('exatamente três alturas da faixa não têm amostra', () => {
    const semAmostra: number[] = [];
    for (let m = BAIXO.lo; m <= BAIXO.hi; m++) if (m > TETO_AMOSTRADO) semAmostra.push(m);
    expect(semAmostra).toEqual([41, 42, 43]);
  });
});
