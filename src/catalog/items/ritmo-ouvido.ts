import type { MessageKey } from '../helpers';
import { arr } from '../helpers';
import { RASCUNHO } from '../publicacao';
import type { CatalogItem, SettingValue } from '../types';
import { cellById, METERS, TPQ, type Figure, type MeterId, type Trait } from '../../theory/rhythm-cells';
import {
  CELULAS_ESSENCIAIS, DEFAULT_SETTINGS, PRESETS, barSignature, generateExercise, GenerationError,
  type Bar, type Exercise, type RhythmSettings,
} from '../../theory/rhythm-gen';

/**
 * **Que ritmo tocou** — ouvir um ritmo e dizer qual foi.
 *
 * ## A troca de motor (09/12/2026)
 *
 * Este item vivia em `theory/rhythm.ts`, um gerador de **doze células, só 4/4**, que sorteia
 * uniformemente. O Paulo relatou: *"está muito fraco — não me ajuda a praticar ritmos... sinto que
 * já está básico demais para mim"*.
 *
 * Medi antes de propor qualquer coisa, contando os compassos distintos que ele consegue produzir:
 *
 * | atalho | compassos possíveis |
 * |---|---|
 * | padrão ("duas figuras") | **16** |
 * | contratempo · tercinas | 81 |
 * | com pausas | 99 |
 * | síncope | 256 |
 * | semicolcheias | 624 |
 *
 * Dezesseis. Ele já tinha visto todos. **Não era percepção, era aritmética.**
 *
 * E o projeto já tinha o motor certo: `rhythm-cells.ts` + `rhythm-gen.ts`, com **63 células**,
 * quatro métricas, ligaduras, quiálteras, pontuadas, pesos por dificuldade e modo esparso — movendo
 * a ferramenta **Ritmo** desde sempre. O exercício estava no lado pobre de uma duplicação que já
 * existia. Trocar o motor é quase todo o ganho, e não é invenção: é parar de duplicar.
 *
 * ## O que ficou de pé do item antigo
 *
 * Duas coisas estavam certas e sobreviveram de propósito:
 *
 * - **A contagem**, um compasso inteiro antes. Sem pulso, ditado rítmico é adivinhação. (E ela
 *   deixou de ser fixa em 4/4: ver `drumsBeats` em `SoundContent`.)
 * - **Os distratores por permutação**: quando a resposta é por alternativas, as outras são o mesmo
 *   compasso com as células em outra ordem — mesmas figuras, mesmos ataques, mesmas pausas, e a
 *   única diferença é *onde* cada coisa cai. Que é a pergunta.
 *
 * ## A pergunta de um tempo, e como ela foi resolvida
 *
 * Ele pediu primeiro *"isolar células rítmicas de um tempo"*, e isso esbarrou num fato do motor: ele
 * pensa em **compassos**, e uma célula solta não preenche métrica nenhuma. Comparei três saídas com
 * ele em 11/12 — inventar um compasso de 1/4, desenhar a célula mais uma pausa não perguntada, ou
 * pôr a célula **dentro** de um compasso de verdade. Ele escolheu a terceira e a melhorou: a célula
 * nos tempos ímpares, entre pausas.
 *
 * O argumento dele é de ouvido e venceu o meu: *"às vezes uma célula repetida soa de outra forma,
 * pode confundir"*. Está certo — quatro `16-8-16` seguidos viram uma corrente contínua de
 * semicolcheias, e o ouvido reconhece a corrente, não a peça. Ver `compassoDeUmaCelula`.
 *
 * ## Os três modos de resposta
 *
 * **Imaginar e conferir** é o padrão, por decisão dele: *"alternativas logo de cara fazem o usuário
 * chutar ou fazer mera comparação"*. **Montar** é o que mede transcrição — uma escolha por tempo,
 * sem silhueta para reconhecer. **Alternativas** continua, para quem está começando.
 */

const FIGURAS: Figure[] = ['h', 'q', '8', '16'];
const RECURSOS: Trait[] = ['pontuada', 'sincope', 'ligadura', 'quialtera'];
const METRICAS: MeterId[] = ['2/4', '3/4', '4/4', '6/8'];

/** Quantos tempos tem um compasso da métrica — o que a claque precisa saber. */
const TEMPOS_POR_COMPASSO: Record<MeterId, number> = { '2/4': 2, '3/4': 3, '4/4': 4, '6/8': 2 };

/**
 * **O que `figuras` queria dizer antes da troca de motor**, e por que isto existe.
 *
 * Até 09/12 a chave guardava *grupos* (`basico`, `semis`, `tercinas`); agora guarda *figuras*
 * (`q`, `8`, `16`). Quem tivesse configuração salva veria o item recusar por "nenhuma figura" — não
 * perderia dados em silêncio, mas perderia a configuração que montou. Traduzir é mais barato que
 * explicar.
 */
const GRUPOS_ANTIGOS: Record<string, { figuras: Figure[]; recursos?: Trait[] }> = {
  basico: { figuras: ['q', '8'] },
  pausas: { figuras: ['q', '8', 'h'] },
  contratempo: { figuras: ['q', '8'], recursos: ['sincope'] },
  semis: { figuras: ['q', '8', '16'] },
  sincope: { figuras: ['8', '16'], recursos: ['sincope', 'pontuada'] },
  tercinas: { figuras: ['q', '8'], recursos: ['quialtera'] },
};

/** A configuração do gerador, montada do que a pessoa escolheu nos chips. */
export function settingsDoRitmo(s: Record<string, SettingValue>): RhythmSettings {
  const guardadas = arr(s.figuras, ['q', '8']);
  const antigos = guardadas.filter(f => GRUPOS_ANTIGOS[f]);
  const figuras = (antigos.length
    ? [...new Set(antigos.flatMap(g => GRUPOS_ANTIGOS[g].figuras))]
    : guardadas) as Figure[];
  const recursosAntigos = [...new Set(antigos.flatMap(g => GRUPOS_ANTIGOS[g].recursos ?? []))];
  const recursos = [...new Set([...arr(s.recursos, []) as Trait[], ...recursosAntigos])];
  const metrica = (typeof s.metrica === 'string' && METRICAS.includes(s.metrica as MeterId) ? s.metrica : '4/4') as MeterId;
  return {
    ...DEFAULT_SETTINGS,
    meter: metrica,
    bars: Number(s.compassos ?? 1),
    figures: Object.fromEntries(
      (['w', 'h', 'q', '8', '16'] as Figure[]).map(f => [f, figuras.includes(f)]),
    ) as Record<Figure, boolean>,
    traits: Object.fromEntries(RECURSOS.map(r => [r, recursos.includes(r)])) as Record<Trait, boolean>,
    pausas: Number(s.pausas ?? 0.45),
    modo: s.modo === 'esparso' ? 'esparso' : 'celulas',
    notasPorCompasso: Number(s.notas ?? 3),
  };
}

/**
 * **Monta um compasso a partir de uma SEQUÊNCIA de células**, em vez de sortear.
 *
 * É a peça que faltava quando quatro lugares construíam eventos à mão e divergiam entre si: a célula
 * isolada, a repetida, o desenho de uma opção da paleta e o distrator por permutação. Todos pedem a
 * mesma coisa — "um compasso com estas células, nesta ordem".
 */
function montarCompasso(ids: readonly string[]): Bar | null {
  if (!ids.every(id => cellById[id])) return null;
  let at = 0;
  const events = ids.flatMap((id, i) => {
    const fonte = cellById[id];
    const base = at;
    at += fonte.span;
    /**
     * A quiáltera muda de nome entre os dois módulos: na célula o campo é `group`, no exercício é
     * `id`. Copiar o objeto inteiro passaria pelo tipo e quebraria o desenho da tercina.
     */
    return fonte.events.map(ev => ({
      at: base + ev.at, dur: ev.dur, value: ev.value, dots: ev.dots, rest: ev.rest, tie: ev.tie,
      tuplet: ev.tuplet ? { id: i * 10 + ev.tuplet.group, num: ev.tuplet.num, occupied: ev.tuplet.occupied } : undefined,
      cell: i,
    }));
  });
  return { cells: [...ids], events };
}

/**
 * **Um compasso com UMA célula**, montado à mão em vez de sorteado — porque o que se pede aqui não
 * é um ritmo qualquer, é *esta célula* em posições escolhidas.
 *
 * `isolada` põe a célula nos tempos ímpares, separada por pausas de semínima; `repetida` a põe em
 * todos. A diferença é decisão dele em 11/12, e o argumento é de ouvido: *"às vezes uma célula
 * repetida ela soa de outra forma, pode confundir"*. Está certo — quatro `16-8-16` seguidos viram
 * uma corrente contínua de semicolcheias, e o que o ouvido reconhece é a corrente, não a peça.
 *
 * ⚠️ Em 2/4 só cabe uma repetição, e em 3/4 a segunda cai no tempo 3 — fraco. **Não é defeito**:
 * ouvir a mesma célula em tempo forte e em tempo fraco é treino, e 2/4 vira o caso "soa uma vez só".
 */
function compassoDeUmaCelula(celulaId: string, meter: MeterId, isolada: boolean): Bar | null {
  const celula = cellById[celulaId];
  const m = METERS[meter];
  if (!celula || !cellById.rq || celula.span !== TPQ || m.compound) return null;
  const ids = Array.from({ length: m.beats }, (_, t) => (isolada && t % 2 === 1 ? 'rq' : celulaId));
  return montarCompasso(ids);
}

/** As células que a configuração permite — a paleta do modo "montar". */
function poolDaConfig(config: RhythmSettings): string[] {
  try {
    return [...new Set(Array.from({ length: 40 }, () => generateExercise({ ...config, bars: 1 }))
      .flatMap(e => e.bars[0].cells))];
  } catch { return []; }
}

/**
 * **O desenho de uma opção da paleta**: a célula, e pausas até fechar o compasso.
 *
 * ⚠️ Antes isto repetia a célula pelo compasso e recuava para `{ events: [] }` quando ela não
 * ocupava um tempo — e aí o botão saía **vazio**. Medido: 43 de 467 opções, 9%, todas as de mínima.
 * O recuo era o defeito, não a exceção.
 */
function desenhoDaCelula(id: string, meter: MeterId): Bar | null {
  const celula = cellById[id];
  const m = METERS[meter];
  if (!celula) return null;
  const ids = [id];
  let sobra = m.barTicks - celula.span;
  for (const pausa of ['rh', 'rq'] as const) {
    const c = cellById[pausa];
    while (c && sobra >= c.span) { ids.push(pausa); sobra -= c.span; }
  }
  return montarCompasso(ids);
}

/** Os ataques em TEMPOS a partir do começo, que é o que o som pede. */
function ataques(ex: Exercise, temposPorCompasso: number): number[] {
  const out: number[] = [];
  ex.bars.forEach((bar, i) => {
    for (const ev of bar.events) {
      if (!ev.rest) out.push(i * temposPorCompasso + ev.at / TPQ);
    }
  });
  return out;
}

/**
 * As ordens distintas das mesmas células de um compasso — o distrator difícil.
 *
 * Só permuta **dentro de cada compasso**: trocar células entre compassos produziria ritmo que o
 * gerador não faria, e distrator que o gerador não poderia ter feito entrega a resposta.
 */
function permutacoes<T>(xs: readonly T[]): T[][] {
  if (xs.length <= 1) return [[...xs]];
  const out: T[][] = [];
  const vistos = new Set<T>();
  xs.forEach((x, i) => {
    if (vistos.has(x)) return;
    vistos.add(x);
    for (const resto of permutacoes([...xs.slice(0, i), ...xs.slice(i + 1)])) out.push([x, ...resto]);
  });
  return out;
}

export const ritmoOuvido: CatalogItem = {
  id: 'ritmo-ouvido',
  objetos: ['ritmo'], tarefas: ['ouvir'],
  primaryModule: 'ouvido', skillTags: ['ear.rhythm_recognition', 'notation.rhythm_reading'],
  contentTags: ['rhythm.quarter', 'rhythm.eighth', 'rhythm.sixteenth', 'rhythm.rests', 'rhythm.syncopation', 'rhythm.triplets'],
  kind: 'serie', requires: {}, validation: ['deterministic'], mobile: true,
  respeita: [],
  publicacao: RASCUNHO,
  settings: ctx => [
    /**
     * **Como se responde**, e o padrão deixou de ser alternativas por decisão dele: *"ao invés de
     * dar alternativas logo de cara, o que pode fazer com que o usuário chute ou faça uma mera
     * comparação"*. Com quatro opções na tela, o exercício vira comparação visual — e quem compara
     * não transcreve.
     */
    { id: 'resposta', label: ctx.t('settings.answerHow'), type: 'single', options: [
      { id: 'imaginar', label: ctx.t('settings.rhythmImagine') },
      { id: 'montar', label: ctx.t('settings.rhythmBuild') },
      { id: 'alternativas', label: ctx.t('settings.rhythmChoices') },
    ] },
    /**
     * **O que soa**: um ritmo de compasso cheio, ou UMA célula — isolada entre pausas, ou girando.
     *
     * São três perguntas diferentes com o mesmo motor, e ficaram num parâmetro em vez de em itens
     * separados por uma razão que mudou esta semana: com a **mesa de fontes** do mãos livres, duas
     * configurações do mesmo item já convivem como se fossem dois exercícios — é o que faz
     * "escalas" e "modos" saírem de um item só sem nunca se confundirem.
     */
    { id: 'apresentacao', label: ctx.t('settings.rhythmWhatSounds'), type: 'single', options: [
      { id: 'compasso', label: ctx.t('settings.rhythmWholeBar') },
      { id: 'isolada', label: ctx.t('settings.rhythmCellAlone') },
      { id: 'repetida', label: ctx.t('settings.rhythmCellLooped') },
    ] },
    /** As nove que ele escolheu em 09/11, e o painel inteiro atrás de "ajustar" para quem quiser. */
    { id: 'celulas', label: ctx.t('settings.rhythmCells'), type: 'multi',
      quando: s => s.apresentacao === 'isolada' || s.apresentacao === 'repetida',
      /**
       * ⚠️ O nome vem do **i18n**, não do `name` da célula: aquele é português cru dentro do dado, e
       * há guarda que acusa quando ele escapa para uma tela em inglês. Foi o que aconteceu aqui.
       */
      options: CELULAS_ESSENCIAIS.map(c => ({ id: c, label: ctx.t(`rhythm.cellNames.${c}` as MessageKey) })) },
    { id: 'compassos', label: ctx.t('settings.rhythmBars'), type: 'single', justify: true,
      quando: s => s.apresentacao === 'compasso',
      options: ['1', '2', '4'].map(n => ({ id: n, label: n })) },
    { id: 'metrica', label: ctx.t('settings.meter'), type: 'single', justify: true,
      options: METRICAS.map(m => ({ id: m, label: m })) },
    { id: 'figuras', label: ctx.t('settings.rhythmValues'), type: 'multi',
      options: FIGURAS.map(f => ({ id: f, label: ctx.t(`rhythm.figureNames.${f}` as MessageKey) })) },
    { id: 'recursos', label: ctx.t('settings.rhythmTraits'), type: 'multi',
      options: RECURSOS.map(r => ({ id: r, label: ctx.t(`rhythm.traitNames.${r}` as MessageKey) })) },
    { id: 'pausas', label: ctx.t('settings.rhythmRests'), type: 'range', min: 0, max: 2, step: 0.45,
      format: v => (v === 0 ? ctx.t('settings.rhythmNoRests') : `${v.toFixed(1)}×`) },
    /**
     * **O modo esparso** é a melhor ideia que já estava no motor e que este item não usava: sorteia
     * N ataques numa grade de semicolcheias e o resto vira pausa. Produz ritmos que catálogo de
     * célula nenhum produz, e é **posicional** — que é o eixo que treina transcrição de verdade.
     */
    { id: 'modo', label: ctx.t('settings.rhythmMode'), type: 'single', options: [
      { id: 'celulas', label: ctx.t('settings.rhythmByCells') },
      { id: 'esparso', label: ctx.t('settings.rhythmSparse') },
    ] },
    { id: 'notas', label: ctx.t('settings.rhythmSparseNotes'), type: 'range', min: 1, max: 6, step: 1,
      quando: s => s.modo === 'esparso' },
  ],
  defaults: {
    resposta: 'imaginar', apresentacao: 'compasso', celulas: [...CELULAS_ESSENCIAIS],
    compassos: '1', metrica: '4/4',
    figuras: ['q', '8'], recursos: [], pausas: 0.45, modo: 'celulas', notas: 3,
  },
  /**
   * **Os dois atalhos de célula vêm primeiro**, e existem para que "ouvir a célula isolada" e
   * "ouvi-la girando" estejam a um toque — e apareçam no catálogo e na mesa do mãos livres como se
   * fossem dois exercícios. São duas habilidades, como ele notou; não precisam ser dois itens.
   *
   * Depois deles, os nove atalhos **vêm do motor** — são os mesmos da ferramenta Ritmo, e dela não
   * divergem.
   */
  presets: ([
    { id: 'celula-isolada', nome: 'rhythm.presetCellAlone' as MessageKey,
      settings: { apresentacao: 'isolada', celulas: [...CELULAS_ESSENCIAIS], resposta: 'imaginar' } },
    { id: 'celula-repetida', nome: 'rhythm.presetCellLooped' as MessageKey,
      settings: { apresentacao: 'repetida', celulas: [...CELULAS_ESSENCIAIS], resposta: 'imaginar' } },
  ] as { id: string; nome: MessageKey; settings: Record<string, SettingValue> }[]).concat(PRESETS.map(p => ({
    id: p.id,
    nome: `rhythm.presetNames.${p.id}` as MessageKey,
    settings: {
      figuras: (['w', 'h', 'q', '8', '16'] as Figure[]).filter(f => p.settings.figures?.[f]),
      recursos: RECURSOS.filter(r => p.settings.traits?.[r]),
      pausas: p.settings.pausas ?? 0.45,
      modo: p.settings.modo ?? 'celulas',
      apresentacao: 'compasso',
    },
  }))),
  presentation: { bpm: 84 },
  /**
   * **Figuras que não soam não fazem pergunta de ouvido** (decisão 13). Quem recusa é o próprio
   * gerador: `checkSettings` já sabe dizer que não há figura, que o compasso não fecha, ou que as
   * células não cabem na métrica. Traduzir a resposta dele é mais honesto que reimplementar a
   * conferência aqui.
   */
  problema(s, ctx) {
    try {
      generateExercise(settingsDoRitmo(s), { seed: 1 });
      /**
       * **Alternativas precisa de pelo menos duas alternativas.**
       *
       * Medido em 16/12: o atalho *Mínimas* em 4/4 tem **um único compasso possível** (duas mínimas),
       * então o item oferecia uma opção só — e uma opção não é pergunta. É a decisão 13 no caso dela:
       * configuração que torna a pergunta impossível se **recusa e explica**, em vez de sortear.
       *
       * A conta é por amostragem porque o espaço não se enumera barato; vinte sorteios bastam para
       * distinguir "existe uma escrita possível" de "existem várias".
       */
      if (s.resposta === 'alternativas') {
        const cfg = settingsDoRitmo(s);
        const vistos = new Set<string>();
        for (let i = 0; i < 20 && vistos.size < 2; i++) {
          const o = generateExercise(cfg, { seed: i + 1 });
          vistos.add(o.bars.map(b => (b.cells.length ? b.cells.join('-') : b.events.map(ev => `${ev.at}:${ev.value}`).join(','))).join('|'));
        }
        if (vistos.size < 2) return ctx.t('rhythm.errorOneAnswerOnly');
      }
      /**
       * **Montar precisa de paleta.** A paleta sai das células, e **o modo esparso não tem célula** —
       * `poolDaConfig` colhe `cells` de quarenta compassos gerados, e num ritmo esparso elas vêm
       * vazias. Medido em 16/12: *Notas esparsas* + montar oferecia **zero** opções, uma pergunta
       * impossível de responder; e *Mínimas* + montar oferecia uma, que não é escolha.
       *
       * Os dois são a mesma recusa da decisão 13, e o texto é o mesmo: acrescente figura, ou responda
       * de outro jeito.
       */
      if (s.resposta === 'montar') {
        const cfg = settingsDoRitmo(s);
        const paleta = poolDaConfig(cfg).filter(id => desenhoDaCelula(id, cfg.meter));
        if (paleta.length < 2) return ctx.t('rhythm.errorNoPalette');
      }
      return null;
    } catch (e) {
      if (!(e instanceof GenerationError)) throw e;
      /** As três recusas do gerador já têm texto nos dois idiomas, escrito para a ferramenta Ritmo. */
      const texto: Record<string, MessageKey> = {
        noFigures: 'rhythm.errorNoFigures',
        cantFill: 'rhythm.errorCantFill',
        cellsNotInMeter: 'rhythm.errorCellsNotInMeter',
      };
      return ctx.t(texto[e.message] ?? 'rhythm.generateError');
    }
  },
  make(s, ctx) {
    const config = settingsDoRitmo(s);
    const umaCelula = s.apresentacao === 'isolada' || s.apresentacao === 'repetida';
    let ex: Exercise;
    if (umaCelula) {
      /**
       * A pergunta é **uma célula**, não um ritmo sorteado — então o compasso se monta, e o que se
       * sorteia é qual célula. Se a montagem não for possível (6/8, ou célula que não ocupa um
       * tempo), cai no sorteio normal em vez de recusar: melhor uma pergunta legítima que um erro.
       */
      const escolhidas = arr(s.celulas, [...CELULAS_ESSENCIAIS]);
      const qual = escolhidas[Math.floor(Math.random() * escolhidas.length)];
      const bar = compassoDeUmaCelula(qual, config.meter, s.apresentacao === 'isolada');
      ex = bar
        ? { seed: 0, meter: config.meter, bars: [bar] }
        : generateExercise({ ...config, bars: 1 });
    } else {
      /**
       * **A pergunta tem de SOAR.** Medido em 29/11 no motor antigo: com pausas fartas, 1% das
       * perguntas saía em silêncio absoluto — e o enunciado perguntando qual ritmo tocou. O motor
       * mudou; o defeito não some sozinho, porque quem sorteia pausa pode sortear só pausa.
       *
       * Sortear de novo, e não remendar: trocar uma pausa por nota mudaria a distribuição das
       * figuras, que é o que a pessoa escolheu nos chips.
       */
      ex = generateExercise(config);
      for (let i = 0; i < 50 && !ex.bars.some(b => b.events.some(ev => !ev.rest)); i++) {
        ex = generateExercise(config);
      }
    }
    const porCompasso = TEMPOS_POR_COMPASSO[config.meter];
    const onsets = ataques(ex, porCompasso);
    const som = {
      groups: [] as number[][],
      drums: onsets,
      drumsBeats: ex.bars.length * porCompasso,
      drumsPorCompasso: porCompasso,
    };

    /**
     * **Imaginar e conferir** — o padrão. A pessoa ouve, imagina a escrita, e só então vê o ritmo
     * desenhado e julga a si mesma. Não há o que chutar, e é o que ele descreveu primeiro.
     */
    if (s.resposta !== 'alternativas' && s.resposta !== 'montar') {
      return {
        prompt: ctx.t('quiz.rhythmImagine'),
        visual: { kind: 'ear', hint: ctx.t('quiz.rhythmHint', { n: porCompasso }) },
        surface: { kind: 'autoavaliacao' },
        /** `facil` é a opção que a superfície de autoavaliação de fato oferece — ver `catalog.test`. */
        expected: { kind: 'option', id: 'facil' },
        /**
         * **O gabarito para reouvir.** Autoavaliação sem ele é julgar no vácuo, e há guarda que
         * exige. Aqui ele não tem altura nenhuma: são os mesmos ataques, e é por isso que
         * `ParteDoSom` passou a aceitar ritmo.
         */
        sound: {
          ...som,
          partes: [{
            /**
             * **"Ouvir de novo", não "ouvir a resposta".** O que este pedaço toca são os MESMOS
             * ataques da pergunta — num item de ritmo o gabarito é a escrita, não o som. Chamá-lo de
             * resposta prometia revelação e entregava repetição, e o Paulo pegou: *"a opção 'ouvir a
             * resposta' não faz sentido"*.
             *
             * O id segue `resposta` porque é ele que o guarda de autoavaliação procura; o que mudou é
             * o que a tela diz.
             */
            id: 'resposta', label: ctx.t('quiz.partRhythmAgain'), groups: [],
            drums: onsets, drumsBeats: som.drumsBeats, drumsPorCompasso: porCompasso,
          }],
        },
        autoplay: true,
        revelacao: { kind: 'ritmo', exercise: ex },
        // No modo imaginar **não há opção** — o gabarito é a escrita desenhada logo abaixo.
        reveal: ctx.t('quiz.rhythmRevealDrawn'),
      };
    }

    /**
     * **Montar** — uma escolha por tempo, entre as células que podiam ter saído. É o modo que mede
     * transcrição de verdade: não há o que comparar nem o que descartar de olho, e acertar exige
     * dizer **onde** cada figura cai, não reconhecer uma silhueta.
     *
     * Reusa a superfície `sequence`, que já existia para "escolher entre todas as opções, em
     * ordem". Não precisou de superfície nova — só de a opção saber desenhar uma célula.
     */
    if (s.resposta === 'montar') {
      const paleta = [...new Set(ex.bars.flatMap(b => b.cells))].filter(id => desenhoDaCelula(id, config.meter));
      /**
       * A paleta é **o que podia ter saído**, não só o que saiu: com as células da resposta apenas,
       * a pergunta entregaria metade de si — bastaria permutar o que está na tela.
       */
      for (const c of poolDaConfig(config)) if (paleta.length < 10 && desenhoDaCelula(c, config.meter)) paleta.push(c);
      const opcoes = [...new Set(paleta)].map(id => ({
        id,
        /**
         * ⚠️ **O `as MessageKey` cala o compilador, e a tradução pode faltar.** Faltava: a tabela
         * `rhythm.cellNames` cobria as nove células da configuração *Células*, e a paleta daqui sai do
         * **gerador**, cujos ids são outros — 54 das 63 saíam como `rhythm.cellNames.q` por extenso, na
         * casa preenchida da sequência e no `aria-label`. Agora há linha para cada célula nos dois
         * idiomas, e `rotulo-cru.test.ts` falha se faltar (17/12).
         */
        label: ctx.t(`rhythm.cellNames.${id}` as MessageKey),
        exercicio: { seed: 0, meter: config.meter, bars: [desenhoDaCelula(id, config.meter)!] } as Exercise,
      }));
      return {
        prompt: ctx.t('quiz.rhythmBuild'),
        visual: { kind: 'ear', hint: ctx.t('quiz.rhythmHint', { n: porCompasso }) },
        /**
         * ⚠️ **Todos os compassos, e não só o primeiro.** Pedindo quatro escolhas para um ritmo de
         * quatro compassos, a resposta certa era **impossível de dar** — a pessoa ouvia dezesseis
         * tempos e só podia montar quatro. Medido.
         */
        surface: {
          kind: 'sequence', options: opcoes,
          comprimento: ex.bars.reduce((n, b) => n + b.cells.length, 0), separador: ' ',
        },
        expected: { kind: 'option', id: ex.bars.flatMap(b => b.cells).join(' ') },
        sound: som, autoplay: true,
        revelacao: { kind: 'ritmo', exercise: ex },
        // No modo imaginar **não há opção** — o gabarito é a escrita desenhada logo abaixo.
        reveal: ctx.t('quiz.rhythmRevealDrawn'),
      };
    }

    // Alternativas: o compasso certo e três com as mesmas células em outra ordem.
    /**
     * **A identidade de um compasso é a ESCRITA dele, e nem todo compasso tem células.**
     *
     * A chave usava só `cells`, e no modo **esparso** a célula não existe (`cells: []`): medido em
     * 16/12, todo candidato esparso tinha chave vazia, igual à da resposta, e era descartado — o item
     * oferecia **uma alternativa só**, que não é pergunta. O modo esparso monta o compasso por evento,
     * não por célula, e a chave precisava enxergar os dois.
     *
     * Com células, elas bastam e são mais baratas. Sem, a identidade são os eventos escritos: onde cada
     * figura cai, qual é, se é pausa e se está ligada — que é exatamente o que distingue uma escrita de
     * outra.
     */
    const chave = (e: Exercise) => e.bars
      .map(b => (b.cells.length
        ? b.cells.join('-')
        : b.events.map(ev => `${ev.at}:${ev.value}${ev.dots ? '.' : ''}${ev.rest ? 'r' : ''}${ev.tie ? '~' : ''}`).join(',')))
      .join('|');
    const certa = chave(ex);
    const outras = new Map<string, Exercise>();
    const juntar = (e: Exercise) => { if (chave(e) !== certa) outras.set(chave(e), e); };

    const primeiro = ex.bars[0];
    for (const perm of permutacoes(primeiro.cells)) {
      if (outras.size >= 3) break;
      if (perm.join('-') === primeiro.cells.join('-')) continue;
      /**
       * ⚠️ **Permutar é montar a ordem, não sortear do mesmo conjunto.** Eu passava as células
       * permutadas como `celulas` — que é um **pool**, e o gerador sorteava dele livremente. O
       * comentário prometia "as mesmas células em outra ordem" e o código entregava outra coisa:
       * medido, só 21% dos distratores tinham as mesmas células da resposta.
       */
      const bar = montarCompasso(perm);
      if (bar) juntar({ seed: 0, meter: config.meter, bars: [bar] });
    }
    /** Depois, compassos com a **mesma assinatura** — mesma textura vista de relance. */
    const assinatura = barSignature(primeiro);
    for (let i = 0; outras.size < 3 && i < 300; i++) {
      const o = generateExercise(config);
      if (barSignature(o.bars[0]) === assinatura) juntar(o);
    }
    // Último recurso: qualquer um. Melhor um distrator descartável que três alternativas.
    for (let i = 0; outras.size < 3 && i < 80; i++) juntar(generateExercise(config));

    const opcoes = [{ id: certa, label: '', exercicio: ex }, ...[...outras].map(([k, e]) => ({ id: k, label: '', exercicio: e }))]
      .sort(() => Math.random() - 0.5);

    return {
      prompt: ctx.t('quiz.rhythm'),
      visual: { kind: 'ear', hint: ctx.t('quiz.rhythmHint', { n: porCompasso }) },
      surface: { kind: 'choices', options: opcoes, wide: true },
      expected: { kind: 'option', id: certa },
      sound: som, autoplay: true,
      revelacao: { kind: 'ritmo', exercise: ex },
      reveal: ctx.t('quiz.rhythmReveal'),
    };
  },
};

/** Exportado para o teste: a assinatura de um compasso, como o item a usa. */
export const assinaturaDoCompasso = (b: Bar) => barSignature(b);
