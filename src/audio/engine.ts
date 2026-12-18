// Motor de som do Clave: Web Audio, quase tudo sintetizado. A exceção é o piano, que desde 12/11
// toca amostras (Salamander, ver `piano-amostras.ts`) com o sintetizado de reserva enquanto elas
// não chegam — o som nunca espera a rede.
// O navegador só libera som depois de um toque do usuário, então o contexto é criado sob demanda.

import { amostraDePiano } from './piano-amostras';
import { GANHO_DO_BAIXO, amostraDeBaixo } from './baixo-amostras';

export type Voice = 'piano' | 'violao' | 'pad' | 'baixo' | 'orgao' | 'limpo';
export type Drum = 'bumbo' | 'caixa' | 'chimbal' | 'aro' | 'clique' | 'clique-forte';

let ctx: BaseAudioContext | null = null;
let master: GainNode;
let noise: AudioBuffer;

/** Ganho final de tudo o que o motor toca; o volume das perguntas (vel) vem antes, em cada nota. */
export const MASTER_GAIN = 0.8;

function build(c: BaseAudioContext) {
  ctx = c;
  const comp = c.createDynamicsCompressor();
  comp.threshold.value = -14;
  comp.ratio.value = 4;
  master = c.createGain();
  master.gain.value = MASTER_GAIN;
  // limitador no fim: com o volume dos exercícios mais alto, acordes de várias notas não estouram
  const limiter = c.createDynamicsCompressor();
  limiter.threshold.value = -2;
  limiter.knee.value = 0;
  limiter.ratio.value = 20;
  limiter.attack.value = 0.002;
  limiter.release.value = 0.12;
  master.connect(comp).connect(limiter).connect(c.destination);
  noise = c.createBuffer(1, c.sampleRate, c.sampleRate);
  const d = noise.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
}

/** Troca o contexto de áudio, para renderizar fora do tempo real (testes e medições de volume). */
export function useAudioContext(c: BaseAudioContext) {
  build(c);
}

export function audio(): BaseAudioContext {
  if (!ctx) build(new AudioContext());
  if (ctx!.state === 'suspended' && ctx instanceof AudioContext) void ctx.resume();
  return ctx!;
}
export const now = () => audio().currentTime;
export const hz = (m: number) => 440 * Math.pow(2, (m - 69) / 12);

function env(g: GainNode, t: number, peak: number, attack: number, decay: number) {
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(peak, t + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t + attack + decay);
}

/**
 * Atraso de fase do passa-baixa de um polo do laço, **na frequência pedida**, em amostras.
 *
 * Precisa ser na frequência pedida, não no DC: compensando pelo valor de DC, o violão saía 124
 * cents alto no Mi5 e 230 no Sol♯5. Com o valor exato, zero cent em toda a extensão útil.
 */
function faseDoFiltro(k: number, f: number, sr: number): number {
  const w = (2 * Math.PI * f) / sr;
  const a = 1 - k;
  return Math.atan2(a * Math.sin(w), 1 - a * Math.cos(w)) / w;
}

/** Magnitude do passa-baixa de um polo do laço na frequência pedida. */
function magDoFiltro(k: number, f: number, sr: number): number {
  const w = (2 * Math.PI * f) / sr;
  const a = 1 - k;
  return k / Math.hypot(1 - a * Math.cos(w), a * Math.sin(w));
}

/**
 * O corte do filtro do laço acompanha a nota, no mínimo este múltiplo da fundamental.
 *
 * Sem isto a corda **morria nas agudas**. O ganho do laço é por volta, e a 1000 Hz são mil voltas
 * por segundo: com o corte fixo em 3200, o filtro come 3,2% por volta e `0,968¹⁰⁰⁰` é zero — a nota
 * sumia em 0,1 s. Medido: de MIDI 80 para cima não havia altura nenhuma para medir, e eu quase
 * registrei isso como "desafina" quando o defeito era não soar.
 */
const CORTE_MINIMO_EM_FUNDAMENTAIS = 10;

/** Timbre de cada corda: corte base do laço, tempo de queda de 60 dB, e volume relativo. */
const CORDAS = {
  violao: { corte: 3200, t60: 1.8, vel: 0.55 },
  baixo: { corte: 1800, t60: 2.2, vel: 0.9 },
} as const;

/**
 * Corda pulsada (Karplus-Strong), **calculada em JS e tocada como buffer**.
 *
 * ## O bug que isto conserta (09/11/2026)
 *
 * O Paulo: *"a nota tem o mesmo bug antigo — soa bizarra a primeira vez, depois não soa mais. Esse
 * erro é inato aos sons de cordas."* Ele estava certo na localização e na causa.
 *
 * A versão anterior montava o laço com **nós vivos do WebAudio** — um `DelayNode` realimentado por
 * um `BiquadFilter` e um ganho de perda. Medi o grafo num `OfflineAudioContext`:
 *
 * - **ele divergia.** O pico de amplitude chegava a 2,6 × 10²³ (deveria ser ≤ 1), e não era a
 *   ressonância do filtro: com Q de Butterworth ainda ia a 6 × 10¹³;
 * - **e produzia NaN.** No Lá4, 22.916 amostras não-finitas num render de 3 s;
 * - a altura saía errada em **toda** nota: 440 Hz pedidos soavam 191.
 *
 * O NaN é o que explica a segunda metade do sintoma. `master` é compartilhado e permanente, e NaN
 * que passa por um nó de ganho o envenena — **tudo que tocar depois fica em silêncio**. Daí "soa
 * bizarra uma vez, depois não soa mais".
 *
 * (Um `DelayNode` dentro de um ciclo também não consegue atrasar menos de um bloco de render, 128
 * amostras, o que já impediria qualquer altura acima de ~344 Hz de sair certa.)
 *
 * ## Por que calcular em JS resolve
 *
 * O laço vira uma conta de uma linha por amostra, com ganho `decaimento × |H|` sempre menor que 1 —
 * **não pode divergir**. O resultado é um `AudioBuffer`: se algum dia produzir lixo, o lixo morre
 * com aquela nota, porque não há nó permanente no caminho. E um `BufferSource` **para**, o que
 * conserta de passagem o segundo defeito: `registrar(out, [], …)` recebia lista vazia, então
 * `pararTudo()` não tinha o que parar e a corda anterior seguia soando por cima da seguinte.
 *
 * A parte fracionária do atraso é por interpolação linear. Testei allpass de Jaffe-Smith também, e
 * **linear mediu melhor** (0 cents contra 16 no Mi1).
 */
/**
 * As amostras de uma corda pulsada. **Pura**: nenhum nó de áudio, nada do navegador.
 *
 * Separada de `cordaPulsada` de propósito — é o que torna a conta testável sem AudioContext, e
 * testá-la é o ponto: foi exatamente a falta de teste que deixou o bug de divergência passar.
 * `audio/corda.test.ts` chama esta função, não uma cópia dela.
 */
export function amostrasDeCorda(
  m: number, sr: number, corteBase: number, t60: number, total: number,
  /** Ruído do ataque. Injetável só para o teste poder ser determinístico. */
  rnd: () => number = () => Math.random() * 2 - 1,
): Float32Array {
  const f = hz(m);
  const corte = Math.max(corteBase, f * CORTE_MINIMO_EM_FUNDAMENTAIS);
  const k = 1 - Math.exp((-2 * Math.PI * corte) / sr);
  /**
   * A perda por volta sai do **tempo** de queda, não de um número fixo.
   *
   * Com perda fixa, o decaimento dependia da altura: a mesma perda por volta some muito mais rápido
   * numa nota aguda, que dá mais voltas por segundo. Aqui o alvo é cair 60 dB em `t60` segundos em
   * qualquer altura, e desconta-se o que o filtro do laço já come. O teto de 0,9995 é a trava de
   * estabilidade — ganho de laço igual ou acima de 1 é o que fazia a versão anterior divergir.
   */
  const alvo = Math.exp(-Math.log(1000) / (t60 * f));
  const decaimento = Math.min(0.9995, alvo / magDoFiltro(k, f, sr));
  // comprimento do laço em amostras, descontada a fase do filtro: é isto que afina a corda
  const L = Math.max(3, sr / f - faseDoFiltro(k, f, sr));
  const N = Math.floor(L);
  const frac = L - N;
  const x = new Float32Array(total);
  /**
   * O ataque: um estouro curto de ruído do tamanho de uma volta da corda — é o "dedo".
   *
   * **Filtrado**, e isto foi queixa do Paulo: *"tem um agudo percussivo meio nada a ver que faz
   * parecer mais um pedaço de metal ressoando do que uma corda sendo tocada."* Ruído branco tem
   * energia até 20 kHz, e a primeira volta sai inteira antes de o filtro do laço comer nada — um
   * "tsc" metálico colado na frente da nota.
   *
   * Um dedo ou palheta real injeta muito menos agudo, e é o mesmo passa-baixa do laço que modela
   * isso. Aplicado duas vezes, para a queda ser mais firme que a de uma volta só.
   */
  /**
   * O estouro dura **uma volta inteira da corda** — e isto conserta o bug que o Paulo achou em
   * 12/11: *"o fá da casa 3 da corda ré soou mais grave que o si da corda lá casa 2"*.
   *
   * Havia aqui um teto de 6 ms, posto para o ataque não virar uma rampa longa nas graves. Mas o
   * laço de uma nota grave dura 16–24 ms: com 6 ms, só um terço do atraso recebia energia, e **a
   * amplitude da fundamental passava a ser o que o ruído aleatório tivesse somado naquele pedaço**
   * — sorte. Medido: o período sai certo em toda a extensão (0–3 cents), mas a fundamental saía
   * mais fraca que o 2º harmônico em notas sorteadas, e aí a nota soa uma oitava acima. Como isso
   * acontecia com umas notas e não com outras, **a ordem entre duas posições invertia** — foi
   * exatamente o que ele ouviu.
   *
   * Encher o atraso todo é o Karplus-Strong clássico, e o 2º harmônico deixa de ganhar por acaso.
   * Só muda abaixo de ~167 Hz (onde uma volta já passava de 6 ms); acima disso o ataque é o mesmo.
   */
  const exc = Math.max(2, Math.round(sr / f));
  /**
   * A forma do estouro é um **triângulo com ruído por cima**, não ruído puro.
   *
   * Ruído puro é o Karplus-Strong de manual, e foi o que escondia o bug: a amplitude de cada
   * harmônico é o que o sorteio deu, então em metade das notas o 2º harmônico vencia a
   * fundamental e a nota soava uma oitava acima — medido, 56 de 120 casos.
   *
   * Uma corda pulsada de verdade parte de um **deslocamento triangular**: o dedo puxa num ponto e
   * solta. Esse formato tem fundamental forte e harmônicos caindo com 1/k², o que é também o que
   * se ouve. O ruído entra com peso menor, para o ataque continuar tendo o "dedo" e as notas não
   * saírem idênticas umas às outras.
   *
   * O pico fica a 1/5 do comprimento porque é por ali que se pulsa uma corda — mais perto da
   * ponte, mais harmônico; no meio exato, os pares desaparecem.
   */
  const PONTO = 0.2;
  const PESO_DO_RUIDO = 0.35;
  /**
   * **O estouro entra de nada, não de um degrau** — e isto é o conserto do som percussivo que o
   * Paulo relatou duas vezes (09/11 e 13/11: *"ainda está com um som percussivo bem estranho no
   * começo"*).
   *
   * Medido antes: na janela do ataque, a banda de 2 a 8 kHz estava **6,2× mais forte** que no regime
   * permanente, e a amplitude batia 0,9 em 2,8 ms. A causa é geometria, não timbre: a primeira
   * amostra saía de zero para um valor alto, e um salto assim é um degrau — e degrau tem energia em
   * toda a banda. É o mesmo "tsc" metálico de antes, por outro caminho.
   *
   * A entrada agora é um quarto de cosseno levantado sobre o primeiro quinto do estouro: começa em
   * zero com derivada zero, que é o que não produz clique. O resto do estouro é o mesmo triângulo.
   */
  const ENTRADA = 0.2;
  /**
   * **O ruído do dedo dura milissegundos, não um período da corda** — e esta é a causa de verdade do
   * som percussivo que o Paulo relatou duas vezes.
   *
   * Ele durava `exc`, o laço inteiro: 3 ms no Mi4 do violão (onde soa como o "chiff" de uma palheta,
   * certo) e **24 ms no Mi1 do baixo**, onde vira um "shhh" audível antes da nota. Um contato de
   * dedo não cresce porque a corda é grave.
   *
   * São duas escalas de tempo diferentes no mesmo estouro, e separá-las é o conserto: o **triângulo**
   * ocupa o laço todo, porque é ele que dá a fundamental (a corda parte deslocada em toda a sua
   * extensão); o **ruído** ocupa os primeiros milissegundos, porque é o dedo.
   *
   * Medido: a banda de 2–8 kHz no ataque caiu de 9,2× para 6,4× do regime permanente no Mi1, e de
   * 6,9× para 5,7× no Sol1, **sem** enfraquecer a fundamental (a razão fundamental/2º harmônico ficou
   * em 2,89, igual). O que sobra é a física do modelo: corda pulsada é mais brilhante no ataque.
   */
  const MS_DO_DEDO = 3;
  const nRuido = Math.min(exc, Math.round((sr * MS_DO_DEDO) / 1000));
  /**
   * **O dedo tem banda própria, e ela não acompanha a nota** — terceiro e último capítulo do som
   * percussivo (13/11: *"pode remover ainda mais o agudo percussivo dos dedos, ou deixar ele mais
   * sutil"*).
   *
   * Até aqui o ruído do dedo só era filtrado pelo filtro do laço, cujo corte acompanha a
   * fundamental (`max(corteBase, f × CORTE_MINIMO_EM_FUNDAMENTAIS)`). O efeito disso é
   * fisicamente errado: **quanto mais aguda a corda, mais agudo o dedo**, como se a polpa mudasse
   * de material ao trocar de corda. Medido, a contribuição do dedo na banda de 2–8 kHz em relação
   * ao que a corda produz sozinha: 0,02–0,06 nas graves do baixo e **1,38 no Mi4 do violão** — ali
   * o dedo acrescentava mais agudo que a corda inteira, e é exatamente onde ele ouvia metal.
   *
   * Agora o ruído passa por um passa-baixa **de corte fixo** antes de entrar no estouro, porque o
   * contato dura o mesmo milissegundo em qualquer corda. O ganho compensa a energia que o filtro
   * come (`√(k/(2−k))` é o RMS de um polo sobre ruído branco), para `PESO_DO_RUIDO` continuar
   * significando a mesma coisa se o corte mudar.
   */
  const CORTE_DO_DEDO = 900;
  const GANHO_DO_DEDO = 2.5;
  const kDedo = 1 - Math.exp((-2 * Math.PI * CORTE_DO_DEDO) / sr);
  let ataque = 0;
  let ruido = 0;
  let ruido2 = 0;
  let pico = 0;
  let soma = 0;
  for (let i = 0; i < exc; i++) {
    const u = i / exc;
    const triangulo = u < PONTO ? u / PONTO : (1 - u) / (1 - PONTO);
    const entrada = u < ENTRADA ? 0.5 - 0.5 * Math.cos((Math.PI * u) / ENTRADA) : 1;
    ruido += kDedo * ((i < nRuido ? rnd() * (1 - i / nRuido) : 0) - ruido);
    ruido2 += kDedo * (ruido - ruido2);
    const dedo = PESO_DO_RUIDO * GANHO_DO_DEDO * ruido2;
    ataque += k * (entrada * triangulo + dedo - ataque);
    x[i] = ataque;
    soma += ataque;
  }
  // Tira o valor médio: DC não é altura nenhuma, só um baque — e empurra o laço para um lado.
  const media = soma / exc;
  for (let i = 0; i < exc; i++) {
    x[i] -= media;
    pico = Math.max(pico, Math.abs(x[i]));
  }
  // O filtro tira energia, e quanto ela cai depende da nota. Normalizar o pico devolve o volume
  // sem número mágico — a primeira tentativa multiplicava por 2,2 e estourava amplitude 1.
  /**
   * O estouro é normalizado a **0,7**, não a 0,9.
   *
   * Com 0,9 o ataque era o momento mais alto da nota por larga margem, e isso soma ao clique: ouve-se
   * o transiente antes de ouvir a corda. Uma corda pulsada de verdade também tem pico no ataque, mas
   * não um pico que domina o resto — e o laço reconstrói a amplitude nas primeiras voltas.
   */
  if (pico > 0) for (let i = 0; i < exc; i++) x[i] = (x[i] / pico) * 0.7;
  // o laço: passa-baixa de um polo come os agudos a cada volta, que é o que uma corda real faz
  let estado = 0;
  for (let i = N + 1; i < total; i++) {
    const lido = (1 - frac) * x[i - N] + frac * x[i - N - 1];
    estado += k * (lido - estado);
    x[i] = decaimento * estado;
  }
  return x;
}

function cordaPulsada(m: number, t: number, dur: number, vel: number, corda: typeof CORDAS[keyof typeof CORDAS]) {
  const c = audio();
  const sr = c.sampleRate;
  const total = Math.ceil(sr * (Math.max(dur, 0.35) + 0.5));
  const buf = c.createBuffer(1, total, sr);
  buf.getChannelData(0).set(amostrasDeCorda(m, sr, corda.corte, corda.t60, total));

  const fonte = c.createBufferSource();
  fonte.buffer = buf;
  const out = c.createGain();
  out.gain.value = vel;
  fonte.connect(out).connect(master);
  out.gain.setValueAtTime(vel, t);
  out.gain.setTargetAtTime(0.0001, t + Math.max(dur, 0.35), 0.18);
  fonte.start(t);
  registrar(out, [fonte], t + total / sr);
}

/**
 * Piano amostrado: a amostra mais próxima, transposta por `playbackRate` e normalizada pelo pico
 * para soar no nível do sintetizado (que toca a ~0,3·vel de amplitude). O ataque é o da gravação;
 * o release em `t + dur` é o abafador — sem ele, toda nota duraria os 5 s da cauda da amostra.
 */
/**
 * **Toca uma amostra decodificada** pela mesma cadeia de tudo (o `master`, com o compressor), e a
 * registra para o `pararTudo` alcançar.
 *
 * `ganho` é o fator do buffer, **antes** do `vel`: o piano passa `0,3 / pico`, normalizando pelo pico
 * de cada amostra ao nível do sintetizado; quem já traz o arquivo normalizado passa 1. Era uma conta
 * fixa aqui dentro, e virou parâmetro em 17/12 para a comparação cega de timbres de baixo poder usar
 * este mesmo caminho — comparar timbres por cadeias de áudio diferentes não compara timbre nenhum.
 */
export function tocarAmostra(t: number, dur: number, vel: number, a: { buffer: AudioBuffer; ganho: number; taxa: number }) {
  const c = audio();
  const fonte = c.createBufferSource();
  fonte.buffer = a.buffer;
  fonte.playbackRate.value = a.taxa;
  const out = c.createGain();
  const ganho = a.ganho * vel;
  out.gain.setValueAtTime(ganho, t);
  out.gain.setTargetAtTime(0.0001, t + dur, 0.12);
  fonte.connect(out).connect(master);
  const fim = Math.min(t + dur + 0.7, t + a.buffer.duration / a.taxa);
  fonte.start(t);
  fonte.stop(fim);
  registrar(out, [fonte], fim);
}

/** Toca uma altura MIDI. `t` é o tempo absoluto do contexto (use now() + atraso). */
export function tone(m: number, t: number, dur = 1, voice: Voice = 'piano', vel = 0.7) {
  // violão e baixo são cordas: a síntese por osciladores não dá o timbre delas
  if (voice === 'baixo') {
    /**
     * **Amostra onde há material, corda pulsada fora dela** — o mesmo arranjo do piano, e pelo mesmo
     * motivo. O pacote que ele escolheu de ouvido em 17/12 tem uma oitava (Mi1–Ré♯2) e o app toca até
     * 86; acima do teto a síntese continua, e ela não é provisória (ver `baixo-amostras.ts`).
     */
    const amostra = amostraDeBaixo(m, audio());
    if (amostra) return tocarAmostra(t, dur, vel, { ...amostra, ganho: GANHO_DO_BAIXO });
    return cordaPulsada(m, t, dur, CORDAS.baixo.vel * vel, CORDAS.baixo);
  }
  if (voice === 'violao') return cordaPulsada(m, t, dur, CORDAS.violao.vel * vel, CORDAS.violao);
  if (voice === 'piano') {
    // A primeira chamada dispara o carregamento; até a amostra desta nota decodificar, o
    // sintetizado logo abaixo cobre — o exercício nunca começa em silêncio (§7).
    const amostra = amostraDePiano(m, audio());
    if (amostra) return tocarAmostra(t, dur, vel, { ...amostra, ganho: 0.3 / amostra.pico });
  }
  const c = audio();
  const out = c.createGain();
  const f = c.createBiquadFilter();
  f.type = 'lowpass';
  f.connect(out).connect(master);
  const oscs: OscillatorNode[] = [];
  const add = (type: OscillatorType, mult: number, gain: number, detune = 0) => {
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = type;
    o.frequency.value = hz(m) * mult;
    o.detune.value = detune;
    g.gain.value = gain;
    o.connect(g).connect(f);
    oscs.push(o);
  };
  let stop = t + dur + 0.1;
  if (voice === 'piano') {
    add('triangle', 1, 0.7); add('sine', 2, 0.25); add('sine', 3, 0.06);
    f.frequency.setValueAtTime(4200, t);
    f.frequency.exponentialRampToValueAtTime(900, t + Math.max(0.4, dur));
    env(out, t, 0.32 * vel, 0.006, Math.max(0.6, dur * 1.4));
    stop = t + Math.max(0.6, dur * 1.4) + 0.05;
  } else if (voice === 'limpo') {
    /**
     * **Synth limpo, de sustain longo** — o que o Paulo pediu em três linhas do rascunho: *"ter o
     * synth como opção"*, e para o intervalo harmônico, *"synths de timbre limpo e bom sustain pra
     * segurar o intervalo um pouco"*.
     *
     * Três diferenças em relação ao `piano` sintetizado, e cada uma atende metade do pedido:
     *
     * - **só senoides**, com os harmônicos pares em proporção suave. O triângulo do piano tem
     *   energia em harmônicos ímpares altos, que é o que soa "duro" numa nota longa;
     * - **ataque mais lento** (30 ms contra 6): sem a batida do martelo, o que sobra é a nota;
     * - **sustain de verdade**: o nível se mantém até `dur` e só então cai, em vez de decair desde o
     *   ataque. É isto que faz um intervalo ainda estar soando dois segundos depois — o teste mede.
     *
     * O corte do filtro acompanha a nota em vez de ser fixo: corte fixo come o fundamental das
     * agudas (a lição de `CORTE_MINIMO_EM_FUNDAMENTAIS`, nas cordas).
     */
    add('sine', 1, 0.6); add('sine', 2, 0.18); add('sine', 3, 0.07); add('sine', 4, 0.03);
    f.frequency.value = Math.max(2000, hz(m) * 8);
    out.gain.setValueAtTime(0.0001, t);
    out.gain.exponentialRampToValueAtTime(0.22 * vel, t + 0.03);
    out.gain.setValueAtTime(0.22 * vel, t + Math.max(0.3, dur));
    out.gain.exponentialRampToValueAtTime(0.0001, t + Math.max(0.3, dur) + 0.35);
    stop = t + Math.max(0.3, dur) + 0.4;
  } else if (voice === 'pad') {
    add('sawtooth', 1, 0.3, -7); add('sawtooth', 1, 0.3, 7); add('sine', 0.5, 0.3);
    f.frequency.value = 1100;
    out.gain.setValueAtTime(0.0001, t);
    out.gain.exponentialRampToValueAtTime(0.13 * vel, t + 0.25);
    out.gain.setValueAtTime(0.13 * vel, t + dur);
    out.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.5);
    stop = t + dur + 0.55;
  } else {
    add('sine', 1, 0.6); add('sine', 2, 0.3); add('sine', 4, 0.12);
    f.frequency.value = 3000;
    out.gain.setValueAtTime(0.0001, t);
    out.gain.exponentialRampToValueAtTime(0.16 * vel, t + 0.03);
    out.gain.setValueAtTime(0.16 * vel, t + dur);
    out.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.12);
    stop = t + dur + 0.15;
  }
  oscs.forEach(o => { o.start(t); o.stop(stop); });
  registrar(out, oscs, stop);
}

// ---------------------------------------------------------------------------
// Parar o que está soando
// ---------------------------------------------------------------------------

/**
 * O que ainda pode soar. Sem isto, tocar de novo enquanto o acorde anterior decai **sobrepõe os dois**
 * — e quem está identificando um acorde de ouvido escuta a soma de dois acordes, que é outra coisa.
 */
/** Qualquer fonte que se possa parar: oscilador ou buffer (a corda pulsada é buffer). */
type Paravel = { stop(when: number): void };
const soando = new Set<{ out: GainNode; oscs: Paravel[] }>();

function registrar(out: GainNode, oscs: Paravel[], stop: number) {
  const nó = { out, oscs };
  soando.add(nó);
  // limpa sozinho quando a nota termina, para o conjunto não crescer para sempre
  const atraso = Math.max(0, (stop - now()) * 1000) + 60;
  setTimeout(() => soando.delete(nó), atraso);
}

/**
 * Silencia tudo com um corte curto (25 ms) em vez de instantâneo: cortar o ganho de uma vez produz
 * estalo, que é pior que o som sobreposto.
 */
export function pararTudo() {
  const t = now();
  for (const { out, oscs } of soando) {
    try {
      out.gain.cancelScheduledValues(t);
      out.gain.setValueAtTime(Math.max(out.gain.value, 0.0001), t);
      out.gain.exponentialRampToValueAtTime(0.0001, t + 0.025);
      oscs.forEach(o => o.stop(t + 0.03));
    } catch { /* nó já parado: nada a fazer */ }
  }
  soando.clear();
}

/** Toca grupos de notas em sequência; cada grupo soa junto (acorde) ou arpejado. */
export function playGroups(groups: number[][], opts: { gap?: number; dur?: number; voice?: Voice; arp?: number } = {}) {
  const { gap = 0.75, dur = 0.9, voice = 'piano', arp = 0 } = opts;
  const t0 = now() + 0.05;
  groups.forEach((g, i) => g.forEach((m, j) => tone(m, t0 + i * gap + j * arp, dur, voice)));
  return groups.length * gap;
}

/**
 * ⚠️ **Toda fonte daqui precisa ser REGISTRADA**, senão `pararTudo` não a alcança.
 *
 * Era o defeito que o Paulo ouviu em 16/12/2026: *"às vezes o áudio se sobrepõe, tocando a resposta
 * por cima dela mesma, em um tempo deslocado"*. `tone` registrava e `drum` não, e num exercício que é
 * **só percussão** (o `ritmo-ouvido`) tocar de novo empilhava os dois padrões, deslocados pelo tempo
 * que a pessoa esperou entre um clique e outro. O `pararTudo` do Player rodava e não parava nada.
 *
 * Parar uma fonte agendada para o futuro é seguro: pela especificação, `stop` antes do `start` faz a
 * fonte nunca soar — que é exatamente o que se quer de um compasso que ainda não começou.
 */
export function drum(kind: Drum, t: number, vel = 1) {
  const c = audio();
  const g = c.createGain();
  g.connect(master);
  if (kind === 'bumbo') {
    const o = c.createOscillator();
    o.frequency.setValueAtTime(140, t);
    o.frequency.exponentialRampToValueAtTime(42, t + 0.14);
    env(g, t, 0.9 * vel, 0.003, 0.32);
    o.connect(g); o.start(t); o.stop(t + 0.4);
    registrar(g, [o], t + 0.4);
    return;
  }
  if (kind === 'clique' || kind === 'clique-forte') {
    const o = c.createOscillator();
    o.type = 'square';
    o.frequency.value = kind === 'clique-forte' ? 1760 : 1180;
    env(g, t, 0.22 * vel, 0.001, 0.035);
    o.connect(g); o.start(t); o.stop(t + 0.06);
    registrar(g, [o], t + 0.06);
    return;
  }
  const src = c.createBufferSource();
  src.buffer = noise;
  const f = c.createBiquadFilter();
  src.connect(f).connect(g);
  // O corpo da caixa é um oscilador à parte, com ganho próprio: ele também precisa ser registrado,
  // senão `pararTudo` silencia o ruído e deixa o tom tocando sozinho.
  const extras: Paravel[] = [];
  if (kind === 'caixa') {
    f.type = 'highpass'; f.frequency.value = 1400;
    env(g, t, 0.45 * vel, 0.002, 0.16);
    const o = c.createOscillator(); const og = c.createGain();
    o.type = 'triangle'; o.frequency.value = 190;
    env(og, t, 0.3 * vel, 0.002, 0.08);
    o.connect(og).connect(master); o.start(t); o.stop(t + 0.12);
    registrar(og, [o], t + 0.12);
  } else if (kind === 'chimbal') {
    f.type = 'highpass'; f.frequency.value = 7500;
    env(g, t, 0.18 * vel, 0.001, 0.045);
  } else {
    f.type = 'bandpass'; f.frequency.value = 2600; f.Q.value = 4;
    env(g, t, 0.35 * vel, 0.001, 0.05);
  }
  src.start(t); src.stop(t + 0.3);
  registrar(g, [src, ...extras], t + 0.3);
}

/**
 * Os dois caracteres do drone.
 *
 * `fundo` é o de sempre — serra escura, feita para ficar embaixo sem incomodar. `destaque` nasceu
 * em 07/11/2026 para "Relações entre melodia e harmonia", onde a melodia precisa ser **ouvida
 * como melodia** por cima do acorde: onda triangular, filtro aberto e ataque mais rápido, para
 * falar na frente em vez de somar à massa.
 */
export type Carater = 'fundo' | 'acorde' | 'destaque';
/**
 * As alavancas de timbre de um drone, e o que cada uma muda no que se ouve:
 *
 * | | |
 * |---|---|
 * | `tipo` | o brilho bruto da onda: `sine` é oco, `triangle` é doce, `sawtooth` é cheio, `square` é nasal |
 * | `corte` | quanto do agudo passa — abaixa para escurecer, levanta para o som cortar por cima |
 * | `det` | desafinação entre as duas vozes, em cents. **É o que faz o som "mexer"** — e, passando de ~4, vira tremor audível |
 * | `harm` | um parcial à oitava, bem baixinho. Dá brilho **sem** batimento, que é o outro jeito de mudar o timbre |
 * | `ataque` | quanto tempo até o volume cheio |
 */
interface PerfilDeDrone { tipo: OscillatorType; corte: number; ataque: number; ganho: number; det: number; harm?: number }
const CARATER: Record<Carater, PerfilDeDrone> = {
  // ⚠️ `fundo` é o drone de sempre (Ambiente, Audiar) e **não muda**: ataque longo e dois
  // osciladores desafinados são o que dá corpo a uma nota pedal que fica minutos no ar.
  fundo: { tipo: 'sawtooth', corte: 900, ataque: 1.2, ganho: 0.16, det: 6 },
  // `acorde` e `destaque` nasceram para "Relações entre melodia e harmonia", onde se aperta e se
  // quer ouvir AGORA — ataque longo ali é espera, não corpo (pedido do Paulo, 09/11).
  acorde: { tipo: 'sawtooth', corte: 1100, ataque: 0.05, ganho: 0.17, det: 4 },
  // A melodia andou nos dois extremos: ±6 cents tremia demais, 0 ficou parado demais. ±2,5 é
  // movimento sem batimento perceptível — a ~3 Hz o ouvido ouve tremor, a ~1 Hz ouve vida.
  // O `harm` entra junto: brilho por parcial, que destaca sem mexer na afinação.
  destaque: { tipo: 'triangle', corte: 2800, ataque: 0.03, ganho: 0.2, det: 2.5, harm: 0.12 },
};

/**
 * Todo drone vivo, para nenhum ficar tocando sozinho.
 *
 * Existe porque aconteceu: um drone ficou soando depois que a tela já tinha trocado. Com a
 * limpeza só no efeito do React, qualquer caminho que não passe por ele (um erro no meio, um
 * remonte estranho do modo de desenvolvimento) deixa som órfão — e não há como calá-lo sem
 * recarregar a página.
 */
const vivos = new Set<() => void>();

/** Cala todo drone vivo. A tela chama ao montar e ao sair, e assim nada atravessa a navegação. */
export function pararDrones() {
  for (const parar of [...vivos]) parar();
  vivos.clear();
}

/**
 * Drone contínuo (nota pedal) para estudar com contexto harmônico. Devolve a função que para.
 *
 * ⚠️ `carater` entra **no fim e opcional** de propósito: os chamadores antigos (`Audiar`,
 * `Ambiente`) não mudam uma linha nem um som.
 */
export function drone(midis: number[], vel = 0.7, carater: Carater = 'fundo'): () => void {
  const { tipo, corte, ataque, ganho, det, harm } = CARATER[carater];
  const c = audio();
  const out = c.createGain();
  const f = c.createBiquadFilter();
  f.type = 'lowpass'; f.frequency.value = corte;
  f.connect(out).connect(master);
  const t = c.currentTime;
  out.gain.setValueAtTime(0.0001, t);
  out.gain.exponentialRampToValueAtTime(ganho * vel, t + ataque);
  const vozes = det === 0 ? [0] : [-det, det];
  const oscs = midis.flatMap(m => vozes.map(cents => {
    const o = c.createOscillator();
    o.type = tipo; o.frequency.value = hz(m); o.detune.value = cents;
    o.connect(f); o.start(t);
    return o;
  }));
  // O parcial à oitava: brilho sem batimento. Vai por um ganho próprio, bem abaixo do principal.
  if (harm) {
    const g = c.createGain();
    g.gain.value = harm;
    g.connect(f);
    for (const m of midis) {
      const o = c.createOscillator();
      o.type = 'sine'; o.frequency.value = hz(m + 12);
      o.connect(g); o.start(t);
      oscs.push(o);
    }
  }
  let parado = false;
  const parar = () => {
    if (parado) return; // chamar duas vezes (efeito + `pararDrones`) não pode reagendar nada
    parado = true;
    vivos.delete(parar);
    const s = c.currentTime;
    out.gain.cancelScheduledValues(s);
    out.gain.setValueAtTime(out.gain.value, s);
    out.gain.exponentialRampToValueAtTime(0.0001, s + 0.6);
    oscs.forEach(o => o.stop(s + 0.7));
  };
  vivos.add(parar);
  return parar;
}

/**
 * Relógio com antecedência: chama `onStep` para cada subdivisão um pouco antes da hora,
 * com o tempo exato em que o som deve sair. É o que mantém metrônomo e backing track no tempo.
 */
export class Clock {
  bpm: number;
  stepsPerBeat: number;
  private timer: number | undefined;
  private next = 0;
  private index = 0;
  private onStep: (index: number, time: number) => void;
  /** Context a que `aoResumir` está ligado, para desligar em `stop()`. */
  private ctx: BaseAudioContext | undefined;
  private aoResumir: (() => void) | undefined;
  constructor(bpm: number, stepsPerBeat: number, onStep: (index: number, time: number) => void) {
    this.bpm = bpm;
    this.stepsPerBeat = stepsPerBeat;
    this.onStep = onStep;
  }
  get stepDur() {
    return 60 / this.bpm / this.stepsPerBeat;
  }
  /**
   * B1: o primeiro toque cria o contexto, mas ele some suspenso até o navegador liberar o som —
   * e enquanto suspenso, `now()` fica **congelado**. Ancorar `next` contra um tempo congelado faz
   * os primeiros passos colarem (todos "devidos" assim que o contexto resumir) e depois travar (o
   * relógio nunca mais encontra um `horizon` maior que `next`). Por isso só se ancora quando o
   * contexto já está `running` de verdade — senão, espera o `statechange`.
   */
  start() {
    this.stop();
    this.index = 0;
    const c = audio();
    const comecar = () => {
      this.next = now() + 0.08;
      this.timer = window.setInterval(() => this.tick(), 25);
    };
    if (c.state === 'running') { comecar(); return; }
    this.ctx = c;
    this.aoResumir = () => { if (c.state === 'running') this.pararEspera(comecar); };
    c.addEventListener('statechange', this.aoResumir);
  }
  private pararEspera(depois?: () => void) {
    if (this.ctx && this.aoResumir) this.ctx.removeEventListener('statechange', this.aoResumir);
    this.ctx = undefined;
    this.aoResumir = undefined;
    depois?.();
  }
  private tick() {
    const horizon = now() + 0.12;
    while (this.next < horizon) {
      this.onStep(this.index, this.next);
      this.index++;
      this.next += this.stepDur;
    }
  }
  stop() {
    this.pararEspera();
    if (this.timer !== undefined) window.clearInterval(this.timer);
    this.timer = undefined;
  }
  get running() {
    return this.timer !== undefined || !!this.aoResumir;
  }
}

/** Executa algo exatamente quando o som toca (para animar cursores em sincronia). */
export function atTime(t: number, fn: () => void) {
  const ms = Math.max(0, (t - now()) * 1000);
  return window.setTimeout(fn, ms);
}
