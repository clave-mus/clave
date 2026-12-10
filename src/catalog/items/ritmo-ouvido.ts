import type { MessageKey } from '../helpers';
import { arr } from '../helpers';
import { RASCUNHO } from '../publicacao';
import type { CatalogItem, SettingValue } from '../types';
import { TPQ, type Figure, type MeterId, type Trait } from '../../theory/rhythm-cells';
import {
  DEFAULT_SETTINGS, PRESETS, barSignature, generateExercise, GenerationError,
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
 * ## O que ainda não entrou
 *
 * ⚠️ **A pergunta de UM TEMPO** — a primeira coisa que ele pediu (*"isolar células rítmicas de um
 * tempo"*). Não entrou aqui porque o motor novo pensa em **compassos**, e uma célula solta não
 * preenche métrica nenhuma: ou se inventa um compasso de 1/4 (que mexe no que a ferramenta Ritmo
 * oferece), ou se desenha a célula mais uma pausa que não foi perguntada. É decisão de desenho, e
 * merece ser tomada de propósito, não no fim de uma reforma.
 *
 * ⚠️ **O modo "montar"** — responder construindo o ritmo, célula por célula — é superfície nova e
 * vem depois. Por ora os modos são "imaginar e conferir" (o padrão, decisão dele) e "alternativas".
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
      { id: 'alternativas', label: ctx.t('settings.rhythmChoices') },
    ] },
    { id: 'compassos', label: ctx.t('settings.rhythmBars'), type: 'single', justify: true,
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
    resposta: 'imaginar', compassos: '1', metrica: '4/4',
    figuras: ['q', '8'], recursos: [], pausas: 0.45, modo: 'celulas', notas: 3,
  },
  /** Os nove atalhos vêm do motor — são os mesmos da ferramenta Ritmo, e dela não divergem. */
  presets: PRESETS.map(p => ({
    id: p.id,
    nome: `rhythm.presetNames.${p.id}` as MessageKey,
    settings: {
      figuras: (['w', 'h', 'q', '8', '16'] as Figure[]).filter(f => p.settings.figures?.[f]),
      recursos: RECURSOS.filter(r => p.settings.traits?.[r]),
      pausas: p.settings.pausas ?? 0.45,
      modo: p.settings.modo ?? 'celulas',
    },
  })),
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
    const ex = generateExercise(config);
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
    if (s.resposta !== 'alternativas') {
      return {
        prompt: ctx.t('quiz.rhythmImagine'),
        visual: { kind: 'ear', hint: ctx.t('quiz.rhythmHint') },
        surface: { kind: 'autoavaliacao' },
        expected: { kind: 'option', id: 'resposta' },
        sound: som, autoplay: true,
        revelacao: { kind: 'ritmo', exercise: ex },
        reveal: ctx.t('quiz.rhythmReveal'),
      };
    }

    // Alternativas: o compasso certo e três com as mesmas células em outra ordem.
    const chave = (e: Exercise) => e.bars.map(b => b.cells.join('-')).join('|');
    const certa = chave(ex);
    const outras = new Map<string, Exercise>();
    const juntar = (e: Exercise) => { if (chave(e) !== certa) outras.set(chave(e), e); };

    const primeiro = ex.bars[0];
    for (const perm of permutacoes(primeiro.cells)) {
      if (outras.size >= 3) break;
      if (perm.join('-') === primeiro.cells.join('-')) continue;
      try {
        juntar(generateExercise({ ...config, celulas: perm }, { seed: Math.floor(Math.random() * 1e9) }));
      } catch { /* a permutação não preenche a métrica: segue */ }
    }
    /** Depois, compassos com a **mesma assinatura** — mesma textura vista de relance. */
    const assinatura = barSignature(primeiro);
    for (let i = 0; outras.size < 3 && i < 300; i++) {
      const o = generateExercise(config);
      if (barSignature(o.bars[0]) === assinatura) juntar(o);
    }
    // Último recurso: qualquer um. Melhor um distrator descartável que três alternativas.
    for (let i = 0; outras.size < 3 && i < 80; i++) juntar(generateExercise(config));

    const opcoes = [{ id: certa, label: '', ritmo: ex }, ...[...outras].map(([k, e]) => ({ id: k, label: '', ritmo: e }))]
      .sort(() => Math.random() - 0.5);

    return {
      prompt: ctx.t('quiz.rhythm'),
      visual: { kind: 'ear', hint: ctx.t('quiz.rhythmHint') },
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
