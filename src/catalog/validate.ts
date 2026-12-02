// Conferência das respostas, separada da superfície onde a pessoa responde (C1).
// Compara pelo sentido musical: Dó♯ e Ré♭ são a mesma altura (a menos que a grafia seja o que se
// pede), casas diferentes do braço que dão a mesma nota contam igual, e C7M, Cmaj7 e "C 7M" são a
// mesma cifra.
import { midi, mod, type ChordId } from '../theory/core';
import { formaDaDigitacao, julgarDigitacao } from '../theory/digitacao-de-escala';
import type { ChoiceOption, Expected, Response } from './types';

const NATURAL = [0, 2, 4, 5, 7, 9, 11];
const pcOf = (letter: number, acc: number) => mod(NATURAL[mod(letter, 7)] + acc, 12);

// Sufixos aceitos para cada qualidade, nas convenções brasileira e americana e nas grafias comuns.
// Comparação exata depois de tirar espaços e trocar ♯/♭ por #/b: M (maior) e m (menor) continuam
// diferentes, porque mudam o acorde.
/**
 * **Parcial de propósito** desde 15/11, quando as extensões e alterações entraram no motor.
 *
 * Isto mapeia o que a pessoa DIGITA, e só dois itens pedem cifra digitada — nenhum deles oferece
 * as qualidades novas. Exigir aqui as doze grafias de `7(♯11)`, `m7(♭5)(9)` e companhia seria
 * escrever um dicionário que ninguém lê, e cada entrada não lida é uma chance de erro silencioso.
 *
 * Quem pedir uma qualidade nova numa resposta digitada vai achar esta nota e acrescentar a sua.
 */
const SUFFIXES: Partial<Record<ChordId, string[]>> = {
  maior: ['', 'M', 'maj'],
  menor: ['m', 'min', '-'],
  aum: ['+', 'aug', '(#5)', '#5', '+5'],
  dim: ['°', 'o', 'dim'],
  sus2: ['sus2'],
  sus4: ['sus4', 'sus'],
  m7M: ['m7M', 'm(maj7)', 'mM7', 'm(7M)', 'minmaj7', '-Δ'],
  '7M#5': ['7M(#5)', 'maj7#5', 'M7#5', '+7M', '+maj7', 'Δ#5'],
  '7M': ['7M', 'maj7', 'M7', 'Δ', 'Δ7', '7+'],
  '7': ['7'],
  m7: ['m7', 'min7', '-7'],
  m7b5: ['m7(b5)', 'm7b5', 'ø', 'ø7', 'm7(-5)', '-7b5'],
  dim7: ['°7', 'o7', 'dim7'],
};
const BY_SUFFIX = new Map<string, ChordId>(
  (Object.entries(SUFFIXES) as [ChordId, string[]][]).flatMap(([q, list]) => list.map(sfx => [sfx, q] as [string, ChordId])),
);

/** Lê uma cifra (C7M, Cmaj7, Bbm7(b5), F#°…) como fundamental + qualidade. Null se não reconhecer. */
export function parseChordSymbol(text: string): { root: number; quality: ChordId } | null {
  const s = text.replace(/\s+/g, '').replace(/♯/g, '#').replace(/♭/g, 'b');
  const m = /^([A-Ga-g])(##|bb|#|b)?(.*)$/.exec(s);
  if (!m) return null;
  const letter = 'CDEFGAB'.indexOf(m[1].toUpperCase());
  const acc = m[2] === '#' ? 1 : m[2] === '##' ? 2 : m[2] === 'b' ? -1 : m[2] === 'bb' ? -2 : 0;
  const rest = m[3];
  // só as palavras (maj, min, dim, aug, sus) valem em qualquer caixa; "M7" nunca vira "m7"
  const lower = rest.toLowerCase();
  const quality = BY_SUFFIX.get(rest) ?? (/^(maj|min|dim|aug|sus)/.test(lower) ? BY_SUFFIX.get(lower) : undefined);
  return quality ? { root: pcOf(letter, acc), quality } : null;
}

/** A resposta que uma opção representa. */
export function optionResponse(o: ChoiceOption): Response {
  return o.value ?? { kind: 'option', id: o.id };
}

/** A resposta está certa? */
export function validate(expected: Expected, r: Response): boolean {
  switch (expected.kind) {
    case 'option':
      return r.kind === 'option' && r.id === expected.id;
    case 'pitchClass':
      if (r.kind === 'pitchClass') return r.pc === expected.pc;
      if (r.kind === 'pitch') return mod(r.midi, 12) === expected.pc;
      if (r.kind === 'spelled') return pcOf(r.letter, r.acc) === expected.pc;
      return false;
    case 'pitch':
      if (r.kind === 'pitch') return r.midi === expected.midi;
      if (r.kind === 'spelled' && r.oct !== undefined) return midi({ letter: mod(r.letter, 7) as 0, acc: r.acc, oct: r.oct }) === expected.midi;
      return false;
    /**
     * **A posição, e não a altura**: aceita qualquer uma da lista. Sem corda e casa na resposta não
     * há o que conferir — é o caso do teclado, onde posição não existe —, e aí ela é falsa em vez
     * de passar por engano.
     */
    case 'posicao':
      if (r.kind !== 'pitch' || r.corda === undefined || r.casa === undefined) return false;
      return expected.posicoes.some(p => p.corda === r.corda && p.casa === r.casa);
    case 'spelled':
      // a grafia é o que se pede: uma altura tocada não diz como foi escrita
      if (r.kind !== 'spelled') return false;
      return mod(r.letter, 7) === mod(expected.letter, 7) && r.acc === expected.acc && (expected.oct === undefined || r.oct === expected.oct);
    case 'chord': {
      if (r.kind !== 'chord') return false;
      const c = parseChordSymbol(r.text);
      return !!c && c.root === expected.root && c.quality === expected.quality;
    }
    /**
     * **Digitação de escala**: o certo é a regra, não uma lista de posições — ver o `Expected`.
     * Sem as posições não dá para julgar o vão da mão, e é por isso que a superfície que acumula
     * manda `posicoes` junto das alturas.
     */
    case 'digitacao': {
      if (r.kind !== 'pitches' || !r.posicoes?.length) return false;
      const quantos = expected.desenhos ?? 1;
      const porDesenho = r.posicoes.length / quantos;
      if (!Number.isInteger(porDesenho)) return false;
      const assinaturas = new Set<string>();
      for (let k = 0; k < quantos; k++) {
        const desenho = r.posicoes.slice(k * porDesenho, (k + 1) * porDesenho);
        if (!julgarDigitacao(desenho, expected).certo) return false;
        /**
         * **Diferentes em FORMA** — é o ponto do modo: repetir o mesmo desenho não sai do shape, e
         * o mesmo desenho uma oitava acima é o mesmo desenho (ele relatou isso em 25/11, sobre as
         * sugestões; vale igual aqui).
         */
        const a = formaDaDigitacao(desenho);
        if (assinaturas.has(a)) return false;
        assinaturas.add(a);
      }
      return true;
    }
    case 'contorno': {
      if (r.kind !== 'pitches') return false;
      if (r.midis.length !== expected.midis.length) return false;
      // Acorde desenhado: a ordem dos cliques não é a resposta, o conjunto é.
      const minhas = expected.ordenada === false ? [...r.midis].sort((a, b) => a - b) : r.midis;
      const certas = expected.ordenada === false ? [...expected.midis].sort((a, b) => a - b) : expected.midis;
      const desloc = minhas[0] - certas[0];
      // Deslocamento tem de ser em OITAVAS inteiras, e o MESMO para todas (a regra do §4).
      if (mod(desloc, 12) !== 0) return false;
      return minhas.every((m, i) => m - certas[i] === desloc);
    }
  }
}
