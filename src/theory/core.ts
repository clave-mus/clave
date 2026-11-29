// Motor de teoria musical do Clave.
// Uma nota é escrita (letra + acidente + oitava), não só uma altura: Dó♯ e Ré♭ são notas diferentes
// que soam igual. Isso permite grafar intervalos, escalas e acordes do jeito certo.

export type Letter = 0 | 1 | 2 | 3 | 4 | 5 | 6; // Dó Ré Mi Fá Sol Lá Si
export interface Note {
  letter: Letter;
  acc: number; // -2..2 (bemóis negativos, sustenidos positivos)
  oct: number; // oitava científica: Dó central = Dó4
}
export type Naming = 'pt' | 'en';
/** Convenção de cifra de cada idioma: C7M e Cm7(♭5) em português; Cmaj7 e Cm7♭5 em inglês. */
export type Convention = 'pt' | 'en';

const NATURAL = [0, 2, 4, 5, 7, 9, 11];
const PT = ['Dó', 'Ré', 'Mi', 'Fá', 'Sol', 'Lá', 'Si'];
const EN = ['C', 'D', 'E', 'F', 'G', 'A', 'B'];

export const mod = (n: number, m: number) => ((n % m) + m) % m;
export const note = (letter: number, acc = 0, oct = 4): Note => ({ letter: mod(letter, 7) as Letter, acc, oct });

export const midi = (n: Note) => 12 * (n.oct + 1) + NATURAL[n.letter] + n.acc;
export const pc = (n: Note) => mod(midi(n), 12);
/** Índice diatônico absoluto (posição na pauta). */
export const step = (n: Note) => n.oct * 7 + n.letter;
export const fromStep = (s: number, acc = 0): Note => ({ letter: mod(s, 7) as Letter, oct: Math.floor(s / 7), acc });
export const sameNote = (a: Note, b: Note) => a.letter === b.letter && a.acc === b.acc;

export function accSymbol(acc: number) {
  return acc === 0 ? '' : acc > 0 ? '♯'.repeat(acc) : '♭'.repeat(-acc);
}
export function letterName(letter: number, naming: Naming) {
  return (naming === 'pt' ? PT : EN)[mod(letter, 7)];
}
export function noteName(n: Pick<Note, 'letter' | 'acc'>, naming: Naming = 'pt') {
  return letterName(n.letter, naming) + accSymbol(n.acc);
}
export function noteNameOct(n: Note, naming: Naming = 'pt') {
  return noteName(n, naming) + n.oct;
}
/** Nome de classe de altura (para teclado e braço), preferindo sustenido e mostrando o enarmônico. */
/**
 * **Uma** grafia de uma classe de altura: Lá♯ ou Si♭, nunca "Lá♯/Si♭".
 *
 * Existe porque a forma com barra, boa para rotular uma tecla, é ruim para *dizer* uma nota: em
 * `ache-a-nota` o enunciado pedia "Ré♯" e o gabarito respondia "Ré♯/Mi♭", nomeando uma nota que a
 * pergunta não pediu. E o Paulo quer o contrário da barra — "ora Lá♯, ora Si♭", separadas.
 */
export function pcNameUm(p: number, naming: Naming = 'pt', bemol = false) {
  const tabela = bemol
    ? [[0, 0], [1, -1], [1, 0], [2, -1], [2, 0], [3, 0], [4, -1], [4, 0], [5, -1], [5, 0], [6, -1], [6, 0]]
    : [[0, 0], [0, 1], [1, 0], [1, 1], [2, 0], [3, 0], [3, 1], [4, 0], [4, 1], [5, 0], [5, 1], [6, 0]];
  const [letra, acc] = tabela[mod(p, 12)];
  return letterName(letra, naming) + accSymbol(acc);
}

export function pcName(p: number, naming: Naming = 'pt', both = true) {
  const sharp = [[0, 0], [0, 1], [1, 0], [1, 1], [2, 0], [3, 0], [3, 1], [4, 0], [4, 1], [5, 0], [5, 1], [6, 0]][mod(p, 12)];
  const flat = [[0, 0], [1, -1], [1, 0], [2, -1], [2, 0], [3, 0], [4, -1], [4, 0], [5, -1], [5, 0], [6, -1], [6, 0]][mod(p, 12)];
  const s = letterName(sharp[0], naming) + accSymbol(sharp[1]);
  if (!both || sharp[1] === 0) return s;
  return `${s}/${letterName(flat[0], naming) + accSymbol(flat[1])}`;
}
/**
 * O nome da **tonalidade** de uma classe de altura, na grafia convencional dela.
 *
 * Não é `pcName`: Lá♯ maior não é uma tonalidade, Si♭ maior é. As tonalidades com bemol se escrevem
 * com bemol — é a mesma regra que faz Fá maior ter Si♭ e nunca Lá♯.
 */
export function keyName(p: number, naming: Naming = 'pt') {
  const comBemol = [1, 3, 6, 8, 10].includes(mod(p, 12)) && mod(p, 12) !== 6;
  const flat = [[0, 0], [1, -1], [1, 0], [2, -1], [2, 0], [3, 0], [4, -1], [4, 0], [5, -1], [5, 0], [6, -1], [6, 0]][mod(p, 12)];
  const sharp = [[0, 0], [0, 1], [1, 0], [1, 1], [2, 0], [3, 0], [3, 1], [4, 0], [4, 1], [5, 0], [5, 1], [6, 0]][mod(p, 12)];
  // Fá♯/Sol♭ é o par em que as duas grafias circulam; fica em Fá♯, que é a mais usada.
  const [letra, acc] = comBemol ? flat : sharp;
  return letterName(letra, naming) + accSymbol(acc);
}

/** Converte uma altura MIDI em nota grafada, preferindo sustenidos ou bemóis. */
export function fromMidi(m: number, prefer: 'sharp' | 'flat' = 'sharp'): Note {
  const p = mod(m, 12);
  const table = prefer === 'sharp'
    ? [[0, 0], [0, 1], [1, 0], [1, 1], [2, 0], [3, 0], [3, 1], [4, 0], [4, 1], [5, 0], [5, 1], [6, 0]]
    : [[0, 0], [1, -1], [1, 0], [2, -1], [2, 0], [3, 0], [4, -1], [4, 0], [5, -1], [5, 0], [6, -1], [6, 0]];
  const [letter, acc] = table[p];
  return { letter: letter as Letter, acc, oct: Math.floor(m / 12) - 1 };
}

// ---------------- intervalos ----------------
export interface Interval {
  num: number; // 1 = uníssono, 3 = terça, 8 = oitava...
  semis: number;
}
const PERFECT_BASE: Record<number, number> = { 1: 0, 4: 5, 5: 7 };
const MAJOR_BASE: Record<number, number> = { 2: 2, 3: 4, 6: 9, 7: 11 };
export type Quality = 'J' | 'M' | 'm' | 'A' | 'd';

function simpleNum(num: number) {
  return ((num - 1) % 7) + 1;
}
function baseSemis(num: number) {
  const s = simpleNum(num);
  const octaves = Math.floor((num - 1) / 7);
  return (PERFECT_BASE[s] ?? MAJOR_BASE[s]) + 12 * octaves;
}
export function isPerfectClass(num: number) {
  return [1, 4, 5].includes(simpleNum(num));
}
export function quality(iv: Interval): Quality | null {
  const diff = iv.semis - baseSemis(iv.num);
  if (isPerfectClass(iv.num)) return diff === 0 ? 'J' : diff === 1 ? 'A' : diff === -1 ? 'd' : null;
  return diff === 0 ? 'M' : diff === -1 ? 'm' : diff === 1 ? 'A' : diff === -2 ? 'd' : null;
}
export function semisFor(num: number, q: Quality) {
  const b = baseSemis(num);
  if (isPerfectClass(num)) return b + (q === 'A' ? 1 : q === 'd' ? -1 : 0);
  return b + (q === 'm' ? -1 : q === 'A' ? 1 : q === 'd' ? -2 : 0);
}
/** Intervalo de a até b (b acima de a). */
export function intervalBetween(a: Note, b: Note): Interval {
  return { num: step(b) - step(a) + 1, semis: midi(b) - midi(a) };
}
/** Sobe (ou desce, se dir = -1) um intervalo a partir de uma nota, com a grafia correta. */
export function transpose(n: Note, iv: Interval, dir: 1 | -1 = 1): Note {
  const target = fromStep(step(n) + dir * (iv.num - 1));
  const want = midi(n) + dir * iv.semis;
  return { ...target, acc: want - midi(target) };
}

export function intervalShort(iv: Interval) {
  const q = quality(iv) ?? '?';
  return `${q}${iv.num}`;
}

// ---------------- escalas ----------------
type Deg = [num: number, semis: number];

/**
 * Direção em que a escala é percorrida. Importa para **uma** escala — a menor melódica clássica,
 * que é definida pela assimetria — e por isso `desc` é opcional.
 */
export type Direcao = 'sobe' | 'desce';

export const SCALES = {
  maior: { degs: [[1, 0], [2, 2], [3, 4], [4, 5], [5, 7], [6, 9], [7, 11]] as Deg[] },
  menor: { degs: [[1, 0], [2, 2], [3, 3], [4, 5], [5, 7], [6, 8], [7, 10]] as Deg[] },
  'menor-harmonica': { degs: [[1, 0], [2, 2], [3, 3], [4, 5], [5, 7], [6, 8], [7, 11]] as Deg[] },
  // As DUAS melódicas, e são duas escalas, não uma opção (decisão 70).
  //
  // A clássica é *definida* pela assimetria: sobe com 6ª e 7ª elevadas, desce como menor natural.
  // É a definição que uma prova de conservatório cobra, e é o que `desc` registra.
  //
  // A do jazz é a forma ascendente usada nas duas direções, e é conceitualmente outra escala — é a
  // que gera a alterada e a lídia dominante. Ela não tem `desc` porque desce igual.
  //
  // Mesmo nome, duas coisas: era daí que vinha a ambiguidade, e não da direção. E repare que
  // **subindo as duas são idênticas** — por isso quem pede para distingui-las de ouvido só na
  // subida está pedindo o impossível, e o item tem que recusar (decisão 70).
  'menor-melodica': {
    degs: [[1, 0], [2, 2], [3, 3], [4, 5], [5, 7], [6, 9], [7, 11]] as Deg[],
    desc: [[1, 0], [2, 2], [3, 3], [4, 5], [5, 7], [6, 8], [7, 10]] as Deg[],
  },
  'menor-melodica-jazz': { degs: [[1, 0], [2, 2], [3, 3], [4, 5], [5, 7], [6, 9], [7, 11]] as Deg[] },
  dorico: { degs: [[1, 0], [2, 2], [3, 3], [4, 5], [5, 7], [6, 9], [7, 10]] as Deg[] },
  frigio: { degs: [[1, 0], [2, 1], [3, 3], [4, 5], [5, 7], [6, 8], [7, 10]] as Deg[] },
  lidio: { degs: [[1, 0], [2, 2], [3, 4], [4, 6], [5, 7], [6, 9], [7, 11]] as Deg[] },
  mixolidio: { degs: [[1, 0], [2, 2], [3, 4], [4, 5], [5, 7], [6, 9], [7, 10]] as Deg[] },
  locrio: { degs: [[1, 0], [2, 1], [3, 3], [4, 5], [5, 6], [6, 8], [7, 10]] as Deg[] },
  'penta-maior': { degs: [[1, 0], [2, 2], [3, 4], [5, 7], [6, 9]] as Deg[] },
  'penta-menor': { degs: [[1, 0], [3, 3], [4, 5], [5, 7], [7, 10]] as Deg[] },
  blues: { degs: [[1, 0], [3, 3], [4, 5], [5, 6], [5, 7], [7, 10]] as Deg[] },
} as const;
export type ScaleId = keyof typeof SCALES;
/** Todas as escalas, na ordem em que estão declaradas. É a lista que as telas oferecem. */
export const ALL_SCALE_IDS = Object.keys(SCALES) as ScaleId[];

/** Os graus da escala na direção pedida; `desce` só difere na melódica clássica. */
export function scaleDegs(id: ScaleId, dir: Direcao = 'sobe'): Deg[] {
  const e = SCALES[id] as { degs: Deg[]; desc?: Deg[] };
  return dir === 'desce' && e.desc ? e.desc : e.degs;
}

export function buildScale(tonic: Note, id: ScaleId, dir: Direcao = 'sobe'): Note[] {
  return scaleDegs(id, dir).map(([num, semis]) => transpose(tonic, { num, semis }));
}

/**
 * O rótulo de um grau a partir do número e dos semitons: `3`, `♭3`, `♯4`.
 *
 * Mora aqui, e não no catálogo, porque é grafia de teoria — e porque o teste do catálogo precisa
 * dela para conferir os distratores. Duas implementações disto divergiriam em silêncio.
 */
export function degreeLabel(num: number, semis: number): string {
  const natural = [0, 2, 4, 5, 7, 9, 11][num - 1];
  const delta = semis - natural;
  return `${delta < 0 ? '♭'.repeat(-delta) : delta > 0 ? '♯'.repeat(delta) : ''}${num}`;
}

/**
 * Os rótulos dos graus da escala, **mais a tônica uma oitava acima** — é o que fecha o desenho.
 *
 * A oitava se escreve `8`, e não `1'` como até 09/11/2026. O Paulo perguntou o que `1'` queria
 * dizer, que é a prova de que não queria dizer nada: a linha é a mesma que já escreve 2, 3, 4 e
 * ♭7, e naquela linha a oitava é 8.
 */
export function scaleDegreeLabels(id: ScaleId, dir: Direcao = 'sobe'): string[] {
  return [...scaleDegs(id, dir).map(([num, semis]) => degreeLabel(num, semis)), '8'];
}

/**
 * As alturas MIDI de uma escala, na direção pedida, **incluindo a oitava nas duas pontas**.
 *
 * `sobe` devolve tônica → oitava; `desce` devolve oitava → tônica, usando os graus descendentes
 * quando a escala tem os seus. É o que os itens de ouvido toca.
 */
export function scaleMidi(tonic: number, id: ScaleId, dir: Direcao = 'sobe'): number[] {
  const semis = scaleDegs(id, dir).map(([, s]) => tonic + s);
  return dir === 'sobe' ? [...semis, tonic + 12] : [tonic + 12, ...semis.slice().reverse()];
}

// ---------------- acordes ----------------
// Os nomes por extenso de escalas e acordes ficam nos textos de cada idioma (theory.* em src/i18n).
export const CHORDS = {
  maior: { suffix: { pt: '', en: '' }, degs: [[1, 0], [3, 4], [5, 7]] as Deg[] },
  menor: { suffix: { pt: 'm', en: 'm' }, degs: [[1, 0], [3, 3], [5, 7]] as Deg[] },
  aum: { suffix: { pt: '(♯5)', en: '+' }, degs: [[1, 0], [3, 4], [5, 8]] as Deg[] },
  dim: { suffix: { pt: '°', en: 'dim' }, degs: [[1, 0], [3, 3], [5, 6]] as Deg[] },
  sus2: { suffix: { pt: 'sus2', en: 'sus2' }, degs: [[1, 0], [2, 2], [5, 7]] as Deg[] },
  sus4: { suffix: { pt: 'sus4', en: 'sus4' }, degs: [[1, 0], [4, 5], [5, 7]] as Deg[] },
  // Exigidos pelos campos da menor harmônica e da melódica (grau i e grau ♭III) — ver `harmonicField`.
  m7M: { suffix: { pt: 'm(7M)', en: 'm(maj7)' }, degs: [[1, 0], [3, 3], [5, 7], [7, 11]] as Deg[] },
  '7M#5': { suffix: { pt: '7M(♯5)', en: 'maj7♯5' }, degs: [[1, 0], [3, 4], [5, 8], [7, 11]] as Deg[] },
  '7M': { suffix: { pt: '7M', en: 'maj7' }, degs: [[1, 0], [3, 4], [5, 7], [7, 11]] as Deg[] },
  '7': { suffix: { pt: '7', en: '7' }, degs: [[1, 0], [3, 4], [5, 7], [7, 10]] as Deg[] },
  m7: { suffix: { pt: 'm7', en: 'm7' }, degs: [[1, 0], [3, 3], [5, 7], [7, 10]] as Deg[] },
  m7b5: { suffix: { pt: 'm7(♭5)', en: 'm7♭5' }, degs: [[1, 0], [3, 3], [5, 6], [7, 10]] as Deg[] },
  dim7: { suffix: { pt: '°7', en: 'dim7' }, degs: [[1, 0], [3, 3], [5, 6], [7, 9]] as Deg[] },
  /**
   * **Os acordes com sexta** — decisão dele em 29/11, depois de eu medir o que cadastrá-los
   * arrastava. Quatro notas e nenhuma sétima: a sexta é nota do acorde, não extensão.
   *
   * ⚠️ **Cada um é enarmônico de um acorde que já existia**: `Dóm6` e `Lám7(♭5)` têm as mesmas
   * quatro notas, e `Dó6` e `Lám7` também. Isso não é defeito de cadastro — é um fato da música, e
   * em posição fundamental o baixo distingue os dois. Quem pergunta *qual é a qualidade* precisa
   * tratar o caso; ver a recusa no `ouvido-acorde`.
   */
  '6': { suffix: { pt: '6', en: '6' }, degs: [[1, 0], [3, 4], [5, 7], [6, 9]] as Deg[] },
  m6: { suffix: { pt: 'm6', en: 'm6' }, degs: [[1, 0], [3, 3], [5, 7], [6, 9]] as Deg[] },
  /**
   * ## Extensões e alterações (15/11/2026)
   *
   * Entraram para o `tonica-de-ouvido`, a pedido do Paulo: *"ter acordes alterados também e tal.
   * variar bastante!"*, com o critério delegado a mim — *"vá pelo que é mais comum/aceito no jazz"*.
   *
   * A lista é o vocabulário corrente, e o que ficou **de fora** é tão deliberado quanto o que entrou:
   *
   * - **`7alt` não existe aqui.** É uma família, não um acorde: cada pianista a realiza com um
   *   conjunto diferente de alterações. Um id que não determina as notas não serve a um gerador;
   * - **sem duas alterações simultâneas** (`7♯9♭13` e afins). Multiplicam a nomenclatura e as
   *   enarmonias sem acrescentar nada ao exercício, que pergunta a FUNDAMENTAL;
   * - **11 natural só nos menores.** Sobre acorde maior, o 11 natural bate de semitom com a terça —
   *   ali o uso corrente é ♯11, e é esse que está aqui.
   *
   * Nenhuma delas entra em `ALL_CHORDS`, de propósito: os itens que já existem continuam com as
   * treze de antes, e quem quiser as novas as pede por lista própria.
   */
  '7(9)': { suffix: { pt: '7(9)', en: '9' }, degs: [[1, 0], [3, 4], [5, 7], [7, 10], [9, 14]] as Deg[] },
  '7(13)': { suffix: { pt: '7(13)', en: '13' }, degs: [[1, 0], [3, 4], [5, 7], [7, 10], [13, 21]] as Deg[] },
  '7(b9)': { suffix: { pt: '7(♭9)', en: '7♭9' }, degs: [[1, 0], [3, 4], [5, 7], [7, 10], [9, 13]] as Deg[] },
  '7(#9)': { suffix: { pt: '7(♯9)', en: '7♯9' }, degs: [[1, 0], [3, 4], [5, 7], [7, 10], [9, 15]] as Deg[] },
  '7(#11)': { suffix: { pt: '7(♯11)', en: '7♯11' }, degs: [[1, 0], [3, 4], [5, 7], [7, 10], [11, 18]] as Deg[] },
  '7(b13)': { suffix: { pt: '7(♭13)', en: '7♭13' }, degs: [[1, 0], [3, 4], [5, 7], [7, 10], [13, 20]] as Deg[] },
  '7M(9)': { suffix: { pt: '7M(9)', en: 'maj9' }, degs: [[1, 0], [3, 4], [5, 7], [7, 11], [9, 14]] as Deg[] },
  '7M(13)': { suffix: { pt: '7M(13)', en: 'maj13' }, degs: [[1, 0], [3, 4], [5, 7], [7, 11], [13, 21]] as Deg[] },
  '7M(#11)': { suffix: { pt: '7M(♯11)', en: 'maj7♯11' }, degs: [[1, 0], [3, 4], [5, 7], [7, 11], [11, 18]] as Deg[] },
  'm7(9)': { suffix: { pt: 'm7(9)', en: 'm9' }, degs: [[1, 0], [3, 3], [5, 7], [7, 10], [9, 14]] as Deg[] },
  'm7(11)': { suffix: { pt: 'm7(11)', en: 'm11' }, degs: [[1, 0], [3, 3], [5, 7], [7, 10], [11, 17]] as Deg[] },
  'm7b5(9)': { suffix: { pt: 'm7(♭5)(9)', en: 'm9♭5' }, degs: [[1, 0], [3, 3], [5, 6], [7, 10], [9, 14]] as Deg[] },
} as const satisfies Record<string, { suffix: Record<Convention, string>; degs: Deg[] }>;
export type ChordId = keyof typeof CHORDS;
export const TRIADS: ChordId[] = ['maior', 'menor', 'aum', 'dim'];
export const SEVENTHS: ChordId[] = ['7M', '7', 'm7', 'm7b5', 'dim7'];
/**
 * **As qualidades que são a mesma função com enfeite** — o mesmo núcleo de 1, 3, 5 e 7.
 *
 * Existe para o `tonica-de-ouvido` poder enfeitar o acorde **do grau** em vez de trocá-lo. Em dó
 * maior o V é Sol7, e enfeitá-lo dá Sol7(9), Sol7(♭9), Sol7(♯11)… — que é como as alterações
 * aparecem na música de verdade, sobre o dominante. Trocar a qualidade daria Mim7(♭5) no grau III,
 * um acorde que aquele campo não tem.
 *
 * O núcleo é comparado por grau e semitom, então a conta é de fato musical e não uma tabela escrita
 * à mão que alguém teria de manter em sincronia com `CHORDS`.
 */
export function comMesmoNucleo(base: ChordId): ChordId[] {
  const nucleo = (id: ChordId) => CHORDS[id].degs.filter(([num]) => num <= 7).map(([num, semi]) => `${num}:${semi}`).join(',');
  const alvo = nucleo(base);
  return (Object.keys(CHORDS) as ChordId[]).filter(id => id !== base && nucleo(id) === alvo);
}

/**
 * **Com sexta**: família própria, e não dentro de "tétrades" — são quatro notas sem sétima nenhuma,
 * e enfiá-las na família que se chama "acordes com sétima" faria o rótulo mentir.
 */
export const SEXTAS: ChordId[] = ['6', 'm6'];

/** As extensões diatônicas: nona, décima primeira e décima terceira sem alteração. */
export const EXTENSOES: ChordId[] = ['7(9)', '7(13)', '7M(9)', '7M(13)', 'm7(9)', 'm7(11)'];
/** O vocabulário alterado, mais o meio-diminuto com nona. */
export const ALTERADOS: ChordId[] = ['7(b9)', '7(#9)', '7(#11)', '7(b13)', '7M(#11)', 'm7b5(9)'];

export function buildChord(root: Note, id: ChordId, inversion = 0): Note[] {
  const notes = CHORDS[id].degs.map(([num, semis]) => transpose(root, { num, semis }));
  for (let i = 0; i < inversion; i++) {
    const n = notes.shift()!;
    notes.push({ ...n, oct: n.oct + 1 });
  }
  return notes;
}
/** Cifra: no Brasil a cifra usa letras (C, Am7) mesmo quando as notas são ditas em Dó-Ré-Mi.
 *  O que muda entre os idiomas é o sufixo (C7M/Cmaj7, Cm7(♭5)/Cm7♭5, C°/Cdim). */
export function chordSymbol(root: Pick<Note, 'letter' | 'acc'>, id: ChordId, conv: Convention = 'pt') {
  return noteName(root, 'en') + CHORDS[id].suffix[conv];
}

// ---------------- tonalidades ----------------
export const SHARP_ORDER: Letter[] = [3, 0, 4, 1, 5, 2, 6]; // Fá Dó Sol Ré Lá Mi Si
export const FLAT_ORDER: Letter[] = [6, 2, 5, 1, 4, 0, 3];
/** fifths: -7..7 (bemóis negativos). Devolve a tônica maior. */
export function majorTonic(fifths: number): Note {
  let n = note(0, 0, 4);
  const iv = fifths >= 0 ? { num: 5, semis: 7 } : { num: 4, semis: 5 };
  for (let i = 0; i < Math.abs(fifths); i++) {
    n = transpose(n, iv);
    n.oct = 4;
  }
  return n;
}
export function relativeMinor(fifths: number): Note {
  return transpose(majorTonic(fifths), { num: 6, semis: 9 });
}
/** Acidente de cada letra numa armadura. */
export function keyAccidentals(fifths: number): Record<number, number> {
  const out: Record<number, number> = {};
  if (fifths > 0) SHARP_ORDER.slice(0, fifths).forEach(l => (out[l] = 1));
  if (fifths < 0) FLAT_ORDER.slice(0, -fifths).forEach(l => (out[l] = -1));
  return out;
}
/** Posições (índice diatônico) dos acidentes da armadura na pauta. */
export function keySignatureSteps(fifths: number, clef: Clef): number[] {
  const sharpsTreble = [38, 35, 39, 36, 33, 37, 34]; // Fá5 Dó5 Sol5 Ré5 Lá4 Mi5 Si4
  const flatsTreble = [34, 37, 33, 36, 32, 35, 31]; // Si4 Mi5 Lá4 Ré5 Sol4 Dó5 Fá4
  const shift = clef === 'fa' ? -14 : 0;
  const list = fifths > 0 ? sharpsTreble.slice(0, fifths) : flatsTreble.slice(0, -fifths);
  return list.map(s => s + shift);
}
/** Grafa uma nota de acordo com a armadura (se não tiver acidente explícito). */
export function applyKey(letterStep: number, fifths: number): Note {
  const acc = keyAccidentals(fifths)[mod(letterStep, 7)] ?? 0;
  return fromStep(letterStep, acc);
}

// ---------------- pauta ----------------
export type Clef = 'sol' | 'fa';
/** Índice diatônico da linha de baixo da pauta (Mi4 na clave de sol, Sol2 na de fá). */
export const clefBottom = (clef: Clef) => (clef === 'sol' ? 30 : 18);

// ---------------- campo harmônico ----------------
const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII'];
export interface Degree {
  degree: number; // 1..7
  root: Note;
  chord: ChordId;
  roman: string;
  symbol: string;
}
/**
 * Os modos que têm campo harmônico no app. As duas menores alteradas entraram a pedido do Paulo, e com
 * elas vieram dois acordes novos ao catálogo: `m7M` (grau i) e `7M#5` (grau ♭III).
 */
export type ModoDoCampo = 'maior' | 'menor' | 'menor-harmonica' | 'menor-melodica';

/** Tríades e tétrades de cada grau, por modo. Conferidos nota a nota em Lá. */
const CAMPOS: Record<ModoDoCampo, { triades: ChordId[]; tetrades: ChordId[]; bemol: number[] }> = {
  maior: {
    triades: ['maior', 'menor', 'menor', 'maior', 'maior', 'menor', 'dim'],
    tetrades: ['7M', 'm7', 'm7', '7M', '7', 'm7', 'm7b5'],
    bemol: [],
  },
  menor: {
    triades: ['menor', 'dim', 'maior', 'menor', 'menor', 'maior', 'maior'],
    tetrades: ['m7', 'm7b5', '7M', 'm7', 'm7', '7M', '7'],
    bemol: [2, 5, 6],
  },
  // Lá menor harmônica: Am · B° · C+ · Dm · E · F · G#°
  'menor-harmonica': {
    triades: ['menor', 'dim', 'aum', 'menor', 'maior', 'maior', 'dim'],
    tetrades: ['m7M', 'm7b5', '7M#5', 'm7', '7', '7M', 'dim7'],
    bemol: [2, 5],
  },
  // Lá menor melódica: Am · Bm · C+ · D · E · F#° · G#°
  'menor-melodica': {
    triades: ['menor', 'menor', 'aum', 'maior', 'maior', 'dim', 'dim'],
    tetrades: ['m7M', 'm7', '7M#5', '7', '7', 'm7b5', 'm7b5'],
    bemol: [2],
  },
};

/** A cauda de qualidade de um algarismo romano (`ii` + `ø` = `iiø`). A caixa do romano é de quem
 *  chama; isto aqui só sabe o sufixo — e é um só lugar para `campo-harmonico.ts` rotular os
 *  empréstimos com a MESMA convenção dos graus diatônicos. */
export function romanSuffix(chord: ChordId, conv: Convention = 'pt'): string {
  return chord === 'dim' ? '°' : chord === 'dim7' ? '°7' : chord === 'm7b5' ? 'ø'
    : chord === 'aum' ? '+' : chord === '7M#5' ? '+' + (conv === 'pt' ? '7M' : 'maj7')
    : chord === '7M' ? (conv === 'pt' ? '7M' : 'maj7') : chord === '7' ? '7' : chord === 'm7' ? '7'
    : chord === 'm7M' ? (conv === 'pt' ? '(7M)' : '(maj7)') : '';
}

export function harmonicField(tonic: Note, mode: ModoDoCampo, tetrads = false, conv: Convention = 'pt'): Degree[] {
  const campo = CAMPOS[mode];
  const scale = buildScale(tonic, mode);
  const types = tetrads ? campo.tetrades : campo.triades;
  return scale.map((root, i) => {
    const chord = types[i];
    const minorish = ['menor', 'm7', 'm7M', 'dim', 'm7b5', 'dim7'].includes(chord);
    let roman = ROMAN[i];
    if (minorish) roman = roman.toLowerCase();
    if (campo.bemol.includes(i)) roman = '♭' + roman;
    return { degree: i + 1, root, chord, roman: roman + romanSuffix(chord, conv), symbol: chordSymbol(root, chord, conv) };
  });
}

// ---------------- aleatoriedade ----------------
export const randInt = (lo: number, hi: number) => lo + Math.floor(Math.random() * (hi - lo + 1));
export const pick = <T,>(arr: readonly T[]): T => arr[Math.floor(Math.random() * arr.length)];
export function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
/** Sorteia `count` itens distintos incluindo `must`. */
export function optionsWith<T>(must: T, pool: T[], count: number, eq: (a: T, b: T) => boolean = (a, b) => a === b): T[] {
  const others = shuffle(pool.filter(p => !eq(p, must))).slice(0, count - 1);
  return shuffle([must, ...others]);
}
