/**
 * **Comparação cega de timbre de baixo** — instrumento de decisão, não peça do produto.
 *
 * O Paulo perguntou em 17/12 se o baixo podia soar melhor que o sintetizado, "tipo o do piano". Pode:
 * o piano já toca amostras de verdade desde o §7, e a máquina é a mesma. O que falta é **escolher**,
 * e questão de som não se resolve por argumento — se resolve ouvindo, sem saber qual é qual.
 *
 * Este módulo não decide nada: ele toca a MESMA frase com quatro timbres pela MESMA cadeia de áudio.
 * Escolhido um, esta pasta e a de amostras saem, e o vencedor entra no molde do piano.
 *
 * ## Por que a comparação é honesta
 *
 * - **Mesmo caminho de som.** Tudo passa por `tocarAmostra`/`tone`, logo pelo `master` e seu
 *   compressor. Cadeias diferentes não comparam timbre, comparam cadeias.
 * - **Mesmo volume.** Os arquivos vêm normalizados pelo RMS ao do sintetizado (0,092, medido). Sem
 *   isso a escolha seria do mais alto — é o viés clássico de teste de áudio.
 * - **Mesma afinação.** Cada arquivo foi corrigido para a altura exata pela fundamental medida.
 * - **Nenhuma nota esticada.** As quatro alturas são nativas em todos os pacotes.
 */
import { audio, tocarAmostra, tone } from './engine';

export const CANDIDATOS = ['sintetizado', 'dedo', 'palheta', 'contrabaixo'] as const;
export type Candidato = (typeof CANDIDATOS)[number];

/** As quatro alturas da frase. Nativas em todos os pacotes — ver `CREDITOS.txt`. */
export const NOTAS = [28, 33, 36, 31] as const;
/** O acorde que soa por cima, igual em todos: a pergunta do exercício é o que está EMBAIXO. */
export const ACORDE = [60, 64, 67] as const;

const buffers = new Map<string, AudioBuffer>();

/** Baixa e decodifica as amostras de um candidato. O sintetizado não tem o que carregar. */
export async function carregar(cand: Candidato, c: BaseAudioContext = audio()): Promise<void> {
  if (cand === 'sintetizado') return;
  await Promise.all(NOTAS.map(async m => {
    const chave = `${cand}/${m}`;
    if (buffers.has(chave)) return;
    const r = await fetch(`${import.meta.env.BASE_URL}amostras/baixo-teste/${cand}/${m}.mp3`);
    if (!r.ok) throw new Error(`${chave}: ${r.status}`);
    buffers.set(chave, await c.decodeAudioData(await r.arrayBuffer()));
  }));
}

export const carregado = (cand: Candidato) => cand === 'sintetizado' || NOTAS.every(m => buffers.has(`${cand}/${m}`));

/**
 * **O acerto fino do volume**, e ele é medido, não chutado.
 *
 * Os arquivos foram normalizados para RMS 0,092 — o do sintetizado — ainda em PCM. Decodificados no
 * navegador depois do MP3, medem **0,0874**: o filtro do codificador come um pouco de agudo, e com
 * ele 0,45 dB. É menos que o limiar de quem ouve, mas num teste cego o que decide é não haver viés
 * nenhum a explicar — então ele volta aqui, exato.
 */
export const GANHO_DA_AMOSTRA = 0.092 / 0.0874;

/** Uma nota de baixo, no candidato pedido. */
function baixo(cand: Candidato, m: number, t: number, dur: number, vel: number) {
  if (cand === 'sintetizado') return tone(m, t, dur, 'baixo', vel);
  const buffer = buffers.get(`${cand}/${m}`);
  if (buffer) tocarAmostra(t, dur, vel, { buffer, ganho: GANHO_DA_AMOSTRA, taxa: 1 });
}

export interface FraseOpts { comAcorde?: boolean; t0: number; passo?: number; dur?: number; vel?: number }

/** Agenda a frase e devolve quanto ela dura. O acorde é piano, igual em todos — ele é o pano de fundo. */
export function tocarFrase(cand: Candidato, { comAcorde = true, t0, passo = 1.5, dur = 1.3, vel = 0.7 }: FraseOpts): number {
  NOTAS.forEach((m, i) => {
    const t = t0 + i * passo;
    baixo(cand, m, t, dur, vel);
    if (comAcorde) for (const nota of ACORDE) tone(nota, t, dur, 'piano', vel * 0.55);
  });
  return NOTAS.length * passo;
}

/** Só para teste: volta ao estado de página recém-aberta. */
export function esquecer(): void { buffers.clear(); }
