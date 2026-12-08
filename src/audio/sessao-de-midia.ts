/**
 * **Os controles do sistema** — pausar, pular e repetir sem desbloquear a tela.
 *
 * É o que o mãos livres pedia para ser o que o nome diz. O Paulo confirmou em 08/12/2026 que o ciclo
 * **sobrevive à tela bloqueada** (*"está funcionando com a tela bloqueada!"*), e eu havia previsto o
 * contrário — o que muda o valor deste módulo: ele não existe para o som não morrer, existe para a
 * pessoa poder **agir** com o celular no bolso. O mais útil dos três é "anterior": você não ouviu
 * bem, aperta uma vez pelo fone e ouve de novo.
 *
 * ## Por que um elemento de áudio silencioso
 *
 * A `MediaSession` só aparece quando o navegador considera que a página está **tocando mídia**, e
 * som de Web Audio não conta para isso em navegador nenhum: é preciso um `HTMLMediaElement` em
 * reprodução. Então um elemento toca silêncio em laço enquanto o ciclo roda.
 *
 * O silêncio é **gerado em memória** — um WAV de 0,05 s escrito à mão como `data:` —, e não um
 * arquivo: um asset de silêncio é a espécie de coisa que alguém apaga por parecer inútil.
 *
 * ⚠️ **Limitação conhecida, não defeito a corrigir:** em alguns navegadores os controles do sistema
 * aparecem só depois do primeiro gesto da pessoa (apertar "começar" basta), e o iOS pode esconder
 * "anterior" dependendo da versão. Quando a API não existe, este módulo não faz nada e o ciclo segue
 * igual — nada aqui é pré-requisito do exercício.
 */

/** O que o sistema pode pedir. Os nomes são os da tela, não os da API. */
export interface Controles {
  /** O que a pessoa lê na tela de bloqueio. */
  titulo: string;
  pausar(): void;
  retomar(): void;
  proxima(): void;
  /** Repetir a pergunta atual — o "anterior" do sistema. */
  repetir(): void;
}

/**
 * **Um WAV de 0,05 s de silêncio**, montado byte a byte: 44 bytes de cabeçalho e o resto zerado.
 *
 * Mono, 8 kHz, 8 bits — o menor formato que todo navegador aceita. Em base64 dá pouco mais de
 * 500 caracteres, e toca em laço sem custo audível nem de CPU.
 */
function wavDeSilencio(): string {
  const taxa = 8000;
  const amostras = Math.round(taxa * 0.05);
  const bytes = new Uint8Array(44 + amostras);
  const dv = new DataView(bytes.buffer);
  const texto = (pos: number, s: string) => { for (let i = 0; i < s.length; i++) bytes[pos + i] = s.charCodeAt(i); };
  texto(0, 'RIFF');
  dv.setUint32(4, 36 + amostras, true);
  texto(8, 'WAVEfmt ');
  dv.setUint32(16, 16, true);       // tamanho do bloco fmt
  dv.setUint16(20, 1, true);        // PCM
  dv.setUint16(22, 1, true);        // mono
  dv.setUint32(24, taxa, true);
  dv.setUint32(28, taxa, true);     // bytes por segundo
  dv.setUint16(32, 1, true);        // bytes por quadro
  dv.setUint16(34, 8, true);        // bits
  texto(36, 'data');
  dv.setUint32(40, amostras, true);
  // 8 bits sem sinal: o silêncio é 128, não 0 — zerado daria estalo contínuo.
  bytes.fill(128, 44);
  let bin = '';
  for (const b of bytes) bin += String.fromCharCode(b);
  return `data:audio/wav;base64,${btoa(bin)}`;
}

let elemento: HTMLAudioElement | null = null;
let aberta = false;

const temApi = () => typeof navigator !== 'undefined' && 'mediaSession' in navigator;

const ACOES: MediaSessionAction[] = ['play', 'pause', 'nexttrack', 'previoustrack', 'stop'];

/**
 * Liga os controles do sistema. Devolve a função que os desliga — e desligar importa: deixar a
 * sessão aberta depois de parar faz o sistema anunciar que o Clave está tocando quando não está.
 */
export function abrirSessaoDeMidia(c: Controles): () => void {
  if (!temApi()) return () => {};

  if (!elemento) {
    elemento = new Audio(wavDeSilencio());
    elemento.loop = true;
    // Volume zero ainda conta como reprodução para a sessão, e garante que nada vaze no fone.
    elemento.volume = 0;
  }
  void elemento.play().catch(() => { /* sem gesto da pessoa ainda: a sessão aparece no próximo */ });

  const ms = navigator.mediaSession;
  ms.metadata = new MediaMetadata({ title: c.titulo });
  ms.playbackState = 'playing';
  ms.setActionHandler('play', () => { void elemento?.play().catch(() => {}); ms.playbackState = 'playing'; c.retomar(); });
  ms.setActionHandler('pause', () => { ms.playbackState = 'paused'; c.pausar(); });
  ms.setActionHandler('nexttrack', () => c.proxima());
  // "Anterior" é repetir a pergunta atual: num ciclo sem histórico, voltar não tem outro sentido.
  ms.setActionHandler('previoustrack', () => c.repetir());
  ms.setActionHandler('stop', () => { fecharSessaoDeMidia(); c.pausar(); });
  aberta = true;

  return fecharSessaoDeMidia;
}

/** Atualiza o que a pessoa lê na tela de bloqueio, sem mexer nos botões. */
export function tituloDaSessao(titulo: string) {
  if (!temApi() || !aberta) return;
  navigator.mediaSession.metadata = new MediaMetadata({ title: titulo });
}

export function estadoDaSessao(estado: 'playing' | 'paused') {
  if (!temApi() || !aberta) return;
  navigator.mediaSession.playbackState = estado;
}

export function fecharSessaoDeMidia() {
  if (elemento) { elemento.pause(); elemento.currentTime = 0; }
  if (!temApi()) return;
  const ms = navigator.mediaSession;
  for (const a of ACOES) {
    try { ms.setActionHandler(a, null); } catch { /* ação que este navegador não conhece */ }
  }
  ms.metadata = null;
  ms.playbackState = 'none';
  aberta = false;
}
