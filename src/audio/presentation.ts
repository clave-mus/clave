// Perfil de apresentação: COMO o conteúdo de uma pergunta soa (C1). A pergunta só diz quais notas
// tocar; timbre, volume, intervalo entre notas, arpejo e andamento são resolvidos aqui, na hora de
// tocar, a partir de camadas (padrão < global < exercício < configuração da pessoa). Um parâmetro de
// som novo entra só neste arquivo e passa a valer para todo exercício com áudio.
import type { SoundContent } from '../catalog/types';
import { drum, now, tone, type Voice } from './engine';

export interface Presentation {
  voice: Voice;
  /** Intensidade das notas (a "velocidade" que o motor recebe). 2 é o padrão dos exercícios: medido
   *  fora do tempo real, uma nota de piano a 0,7 tinha pico de −21 dBFS, baixo demais; a 2,0 chega
   *  a −12 e o acorde de sétima a −1, sem passar do limitador do motor. */
  volume: number;
  /** Segundos entre um grupo de notas e o seguinte. */
  gap: number;
  /** Segundos entre as notas de um mesmo grupo (0 = juntas). */
  arp: number;
  /** Duração de cada nota, em segundos. */
  dur: number;
  /** Como tocar um grupo de várias notas: junto, arpejado ou arpejado e depois junto. */
  chord: 'block' | 'arpeggio' | 'arpeggio-block';
  /** Andamento dos ritmos (contagem e ataques). */
  bpm: number;
  /**
   * **Semitons somados a tudo que soa** — e a nada do que se responde.
   *
   * Pedido dele em 20/11: *"nos exercícios com superfície de baixo, sempre dê pra escolher ouvir as
   * notas uma ou duas oitavas acima"*. O braço de um baixo chega ao Mi1 (MIDI 28), e ali reconhecer
   * intervalo é outra briga: o fone de celular quase não entrega aquela região, e cantar de volta
   * pede uma voz que a maioria não tem.
   *
   * Mora na apresentação, e **não no gerador**, de propósito: a nota continua sendo a que é, a
   * resposta continua sendo a posição real no braço, e o desenho continua mostrando onde ela mora.
   * Só a altura em que ela chega ao ouvido muda. Por isso é `soPresentation`: trocar a oitava de
   * escuta não sorteia pergunta nova.
   */
  transpor: number;
}

export const DEFAULT_PRESENTATION: Presentation = {
  voice: 'piano', volume: 2, gap: 0.75, arp: 0, dur: 0.9, chord: 'block', bpm: 84, transpor: 0,
};

/** Junta as camadas; as últimas valem mais. Campos ausentes ficam com o valor de baixo. */
export function resolvePresentation(layers: (Partial<Presentation> | undefined)[]): Presentation {
  const out = { ...DEFAULT_PRESENTATION };
  for (const layer of layers) {
    if (!layer) continue;
    for (const [k, v] of Object.entries(layer)) if (v !== undefined) (out as Record<string, unknown>)[k] = v;
  }
  return out;
}

/**
 * Linha do tempo das notas, em segundos a partir do começo: [midi, início][].
 *
 * **`transpor` é somado aqui**, e não em `playContent`, para a soma ser mensurável: esta função
 * devolve o que vai soar, e é por ela que os testes afirmam a altura.
 */
export function schedule(content: SoundContent, p: Presentation): { notes: [number, number, number][]; length: number } {
  // [altura, instante, ÍNDICE DO GRUPO] — o terceiro entrou em 25/11 com `vozPorGrupo`: para dar
  // timbre por grupo, quem toca precisa saber de que grupo cada nota veio.
  const notes: [number, number, number][] = [];
  let t = 0;
  /**
   * Onde o grupo anterior COMEÇOU, para `comAnterior` poder voltar a esse instante — e o fim mais
   * tarde entre os dois, para o relógio andar pelo grupo mais longo em vez de pelo último.
   */
  let inicioAnterior = 0;
  let fimMaisTarde = 0;
  content.groups.forEach((group, g) => {
    const junto = content.comAnterior?.includes(g) ?? false;
    if (junto) t = inicioAnterior;
    inicioAnterior = t;
    /**
     * Um grupo VAZIO é um respiro: nada toca, e o relógio anda um `gap`.
     *
     * Serve ao pedido do Paulo em 12/11 — *"em graus do campo harmônico, precisa de um tempo maior
     * entre o contexto e o acorde"* —, e serve a qualquer item que precise separar duas partes do
     * estímulo sem inventar parâmetro de tempo novo.
     */
    if (!group.length) { t += p.gap; if (t > fimMaisTarde) fimMaisTarde = t; return; }
    /**
     * `arpejaveis` restringe o arpejo a certos grupos (Paulo, 12/11: *"ao selecionar arpejar antes,
     * acho que isso deve se aplicar apenas ao acorde solicitado, não ao contexto"*). Sem a lista,
     * vale para todos — que é como sempre foi.
     */
    const arpeja = p.chord !== 'block' && (content.arpejaveis?.includes(g) ?? true);
    if (group.length > 1 && arpeja) {
      group.forEach((m, i) => notes.push([m + p.transpor, t + i * p.gap, g]));
      t += group.length * p.gap;
      if (p.chord === 'arpeggio') { if (t > fimMaisTarde) fimMaisTarde = t; else t = fimMaisTarde; return; }
    }
    group.forEach((m, i) => notes.push([m + p.transpor, t + i * p.arp, g]));
    t += p.gap;
    if (t > fimMaisTarde) fimMaisTarde = t; else t = fimMaisTarde;
  });
  return { notes, length: t };
}

/** Ajuste de nível de cada timbre, para que todos soem igualmente altos no mesmo volume. Medido fora
 *  do tempo real, a 2,0 e em tríade (e em nota solta): o violão saía ~6 dB abaixo do piano, o baixo ~4
 *  dB e o órgão ~7 dB acima. Sem isso, trocar de timbre no Perfil mudaria o volume sem querer.
 *
 *  `limpo` entrou em 13/11, medido num `OfflineAudioContext` contra o **piano amostrado** (o que a
 *  pessoa ouve desde 12/11): crus, a 0,7 de velocidade e na média de três alturas, limpo dá RMS
 *  0,0674 e piano 0,0513 — daí 0,76.
 *
 *  **Três valores antes deste, e cada erro ensinou algo.** Escrevi 1 por analogia com o piano, e ele
 *  soava 1,79× mais alto. Calibrei contra o piano SINTETIZADO, que é só o reserva de quando as
 *  amostras não chegaram — a referência tinha de ser o som real. E medi uma altura só, em passadas
 *  separadas, com as amostras em estados de carga diferentes: a razão dançava entre 0,66 e 1. Medir
 *  os dois na MESMA passada, em três alturas, é o que deu número estável.
 *
 *  Com 0,76 a razão medida fica em 1,18 — 1,4 dB acima do piano, que o ouvido não registra como
 *  salto. O resto da variação vem da normalização por pico de cada amostra do piano, e persegui-la
 *  com mais casas decimais seria perseguir ruído. */
export const VOICE_LEVEL: Record<Voice, number> = { piano: 1, pad: 1, violao: 1.8, baixo: 0.6, orgao: 0.45, limpo: 0.76 };

/** Reforço dos tambores em relação às notas, para o mesmo volume. O aro é ruído de banda estreita e
 *  soa muito mais baixo que uma nota (pico −29 dBFS contra −21 a 0,7); o clique da contagem é agudo e
 *  já chega perto. Medidos fora do tempo real para ficarem no nível das notas. */
export const DRUM_GAIN = { click: 1.5, accent: 3 };

/** Toca o conteúdo com a apresentação dada. Devolve a duração, em segundos. */
export function playContent(content: SoundContent, p: Presentation): number {
  if (content.drums) {
    const beat = 60 / p.bpm;
    const porCompasso = content.drumsPorCompasso ?? 4;
    const total = content.drumsBeats ?? porCompasso;
    const t0 = now() + 0.1;
    // A contagem: um compasso inteiro antes, com o primeiro tempo marcado.
    for (let i = 0; i < porCompasso; i++) {
      drum(i === 0 ? 'clique-forte' : 'clique', t0 + i * beat, p.volume * DRUM_GAIN.click);
    }
    content.drums.forEach(o => drum('aro', t0 + (porCompasso + o) * beat, p.volume * DRUM_GAIN.accent));
    /**
     * O pulso por baixo cobre **o ritmo inteiro**, e o primeiro tempo de cada compasso soa marcado.
     * Não é entregar resposta: numa transcrição a pessoa sempre sabe onde cai a barra de compasso —
     * o que ela não sabe, e é o que se pergunta, é onde caem os ataques.
     */
    for (let i = 0; i < total; i++) {
      const forte = i % porCompasso === 0;
      drum(forte ? 'clique-forte' : 'clique', t0 + (porCompasso + i) * beat, 0.35 * p.volume * DRUM_GAIN.click);
    }
    return (porCompasso + total) * beat;
  }
  const t0 = now() + 0.05;
  const { notes, length } = schedule(content, p);
  notes.forEach(([m, t, g]) => {
    const voz = content.vozPorGrupo?.[g] ?? p.voice;
    tone(m, t0 + t, p.dur, voz, p.volume * VOICE_LEVEL[voz]);
  });
  return length;
}
