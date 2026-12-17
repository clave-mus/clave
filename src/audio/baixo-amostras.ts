/**
 * **Baixo de amostras** — escolha do Paulo em 17/12/2026, feita de ouvido.
 *
 * Ele perguntou se o baixo podia soar melhor que o sintetizado, "tipo o do piano". A comparação cega
 * de `/som-do-baixo` pôs quatro candidatos lado a lado, no mesmo volume e na mesma afinação, e ele
 * escolheu o **baixo elétrico Yamaha RBX tocado com o dedo** (Freepats, CC0).
 *
 * Este módulo é o irmão de `piano-amostras.ts`, e de propósito: carrega, decodifica e responde "qual
 * buffer serve para esta nota". Tocar é do `engine.ts`.
 *
 * ## A faixa, que é o que não dá para esconder
 *
 * O pacote tem **uma oitava**: Mi1 a Ré♯2 (MIDI 28–39). O app toca de **28 a 86** — medido varrendo o
 * catálogo inteiro —, e a voz de baixo é timbre escolhível em qualquer exercício, além de ser a voz
 * padrão de todo braço de quatro cordas (`vozDoBraco`), que sozinho vai a 55.
 *
 * Então o arranjo é o mesmo do piano, e não um remendo: **amostra onde há material, síntese fora
 * dela.** O piano cobre Dó2–Dó6 e cai na síntese nos extremos; aqui o teto é Sol♯2 (40). Acima
 * disso, a corda pulsada continua — e ela nunca foi provisória: foi escolhida para violão e baixo
 * justamente por dar bend e strum naturais (decisão de 03/11, `A14`/`A15`).
 *
 * ⚠️ **O limite de um semitom é a disciplina do piano, e vale aqui.** Esticar `playbackRate` encurta
 * a nota e sobe os formantes; num baixo isso aparece antes que num piano. O pacote mapeia a própria
 * Ré♯ até Lá2 (`hikey=45`), e eu **não** segui: cinco semitons de esticamento num baixo é outro
 * instrumento. O que sobra dessa escolha está anotado em `docs/tarefas/SOM-DO-BAIXO.md` — no
 * `baixo-de-ouvido` as três notas do topo (41–43) saem sintetizadas, e baixar o teto do exercício é
 * decisão dele.
 */

/** Uma a cada três semitons, como no piano: desvio máximo de 1 semitom até Sol♯2. */
export const AMOSTRAS_DE_BAIXO = [28, 31, 34, 37, 39] as const;
/** Teto do que sai amostrado. Acima disso o motor volta à corda pulsada. */
export const TETO_AMOSTRADO = 40;

/**
 * **O volume, acertado onde ele é ouvido** — e a primeira conta estava errada.
 *
 * O pacote foi normalizado pelo RMS ao do sintetizado (0,092) ainda em PCM, e eu tomei isso por
 * igualdade. Não era: medindo **pelo motor**, renderizando a mesma altura pelos dois caminhos num
 * `OfflineAudioContext`, a amostra saía **1,17 dB mais alta** que a corda pulsada, em média nas treze
 * alturas de 28 a 40 (de 0,16 a 1,81 dB). A conta no PCM ignorava o envelope que `cordaPulsada`
 * aplica depois — e medir o motor é que vale, porque é o motor que toca.
 *
 * Isso importa em dois lugares. Na **emenda** com a síntese, 1,2 dB é degrau audível no meio de um
 * exercício. E na **comparação cega** de 17/12: os três candidatos gravados estavam todos nesse mesmo
 * nível, então a escolha entre eles não muda — mas "gravado contra sintetizado" foi decidido com o
 * gravado um pouco mais alto, que é justamente o viés que eu tinha dito ter fechado. Está anotado em
 * `docs/tarefas/SOM-DO-BAIXO.md`.
 *
 * `0,9202` é `(0,092 / 0,0874) × 10^(−1,168/20)`: repõe os 0,45 dB que o MP3 come e desconta o 1,17
 * dB medido a mais.
 */
export const GANHO_DO_BAIXO = 0.9202;

export interface AmostraDeBaixo { buffer: AudioBuffer }

const decodificadas = new Map<number, AudioBuffer>();
let carregamentoDisparado = false;

/** A amostra mais próxima. Empate desce: transpor para cima clareia menos o timbre. */
export function amostraMaisProximaDeBaixo(m: number): number {
  let melhor: number = AMOSTRAS_DE_BAIXO[0];
  for (const a of AMOSTRAS_DE_BAIXO) if (Math.abs(a - m) < Math.abs(melhor - m)) melhor = a;
  return melhor;
}

export const taxaDeTransposicao = (m: number, base: number): number => 2 ** ((m - base) / 12);

/**
 * Dispara o download e a decodificação, uma vez. Cada amostra fica disponível assim que decodifica —
 * não é tudo-ou-nada. Falha de rede é silenciosa de propósito: a corda pulsada cobre, e o exercício
 * nunca começa em silêncio.
 */
export function carregarAmostrasDeBaixo(c: BaseAudioContext): void {
  if (carregamentoDisparado) return;
  carregamentoDisparado = true;
  for (const m of AMOSTRAS_DE_BAIXO) {
    // try/catch além do .catch: fora do navegador (teste), fetch de URL relativa lança SÍNCRONO.
    try {
      void fetch(`${import.meta.env.BASE_URL}amostras/baixo/${m}.mp3`)
        .then(r => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(String(r.status)))))
        .then(dados => c.decodeAudioData(dados))
        .then(buffer => { decodificadas.set(m, buffer); })
        .catch(() => undefined);
    } catch { /* sem rede, sem amostra: o sintetizado cobre */ }
  }
}

/** O buffer que serve para esta altura, ou `null` — fora da faixa, ou ainda baixando. */
export function amostraDeBaixo(m: number, c: BaseAudioContext): { buffer: AudioBuffer; taxa: number } | null {
  if (m > TETO_AMOSTRADO) return null;
  carregarAmostrasDeBaixo(c);
  const base = amostraMaisProximaDeBaixo(m);
  const buffer = decodificadas.get(base);
  return buffer ? { buffer, taxa: taxaDeTransposicao(m, base) } : null;
}

/** Só para teste: volta ao estado de página recém-aberta. */
export function esquecerAmostrasDeBaixo(): void {
  decodificadas.clear();
  carregamentoDisparado = false;
}
