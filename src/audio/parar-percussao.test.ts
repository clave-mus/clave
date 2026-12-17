// **`pararTudo` precisa alcançar a percussão** — 16/12/2026.
//
// O Paulo ouviu no "Que ritmo é esse?": *"às vezes o áudio se sobrepõe, tocando a resposta por cima
// dela mesma, em um tempo deslocado"*. A causa era precisa: `tone` registrava as fontes em `soando` e
// `drum` **não**. `pararTudo()` rodava e não parava tambor nenhum — e num exercício que é só
// percussão, tocar de novo empilhava os dois padrões, deslocados pelo tempo entre um clique e outro.
//
// **Por que o teste é de contrato e não acústico.** Nenhum teste deste repositório renderiza áudio: as
// medições em `OfflineAudioContext` dos comentários foram manuais, e o ambiente do vitest não tem Web
// Audio. Então o que se afirma aqui é o contrato que quebrou — *toda fonte que `drum` cria recebe
// `stop()` quando `pararTudo` roda* —, com um contexto de mentira que registra as chamadas.
//
// Parar uma fonte agendada para o futuro é seguro: pela especificação, `stop` antes do `start` faz a
// fonte nunca soar, que é exatamente o que se quer de um compasso que ainda não começou.
import { beforeEach, describe, expect, it } from 'vitest';
import { drum, pararTudo, tone, useAudioContext, type Drum } from './engine';

/**
 * ⚠️ **`drum` já chama `stop()` sozinho** no agendamento normal (`o.stop(t + 0.4)`), então "recebeu
 * stop" não distingue nada. O sinal de que `pararTudo` alcançou a fonte é o **stop a mais**, e num
 * instante anterior ao do agendamento — foi assim que a primeira versão deste teste se enganou.
 */
interface Fonte { tipo: string; stops: number[] }
let fontes: Fonte[] = [];

/** O mínimo de `BaseAudioContext` que o motor usa, anotando quem recebeu `stop`. */
function contextoDeMentira(): BaseAudioContext {
  const param = () => ({
    value: 0, setValueAtTime: () => param(), exponentialRampToValueAtTime: () => param(),
    linearRampToValueAtTime: () => param(), cancelScheduledValues: () => param(),
    setTargetAtTime: () => param(), setValueCurveAtTime: () => param(),
  });
  const node = () => ({ connect: (d: unknown) => d, disconnect: () => undefined, gain: param(), frequency: param(), detune: param(), Q: param(), type: '', threshold: param(), ratio: param(), knee: param(), attack: param(), release: param() });
  const fonte = (tipo: string) => {
    const f: Fonte = { tipo, stops: [] };
    fontes.push(f);
    return { ...node(), buffer: null, start: () => undefined, stop: (quando: number) => { f.stops.push(quando); } };
  };
  return {
    currentTime: 0,
    sampleRate: 44100,
    destination: node(),
    state: 'running',
    createGain: () => node(),
    createBiquadFilter: () => node(),
    createDynamicsCompressor: () => node(),
    createOscillator: () => fonte('oscilador'),
    createBufferSource: () => fonte('buffer'),
    createBuffer: () => ({ getChannelData: () => new Float32Array(44100), sampleRate: 44100, length: 44100 }),
  } as unknown as BaseAudioContext;
}

beforeEach(() => {
  fontes = [];
  useAudioContext(contextoDeMentira());
  fontes = []; // o `build` do contexto cria nós próprios; só interessa o que vier depois
});

const TAMBORES: Drum[] = ['bumbo', 'caixa', 'chimbal', 'aro', 'clique', 'clique-forte'];

describe('pararTudo alcança a percussão', () => {
  it.each(TAMBORES)('%s: toda fonte criada é parada', kind => {
    for (let i = 0; i < 8; i++) drum(kind, i * 0.25, 1);
    expect(fontes.length, 'o tambor não criou fonte nenhuma').toBeGreaterThan(0);
    const antes = fontes.map(f => f.stops.length);
    pararTudo();
    const semCorte = fontes.filter((f, i) => f.stops.length === antes[i]).map(f => f.tipo);
    expect(semCorte, `${kind}: fontes que o corte não alcançou`).toEqual([]);
  });

  /**
   * A caixa tem **duas** fontes: o ruído filtrado e um oscilador de corpo com ganho próprio. Sem
   * registrar o segundo, `pararTudo` silenciava o ruído e deixava o tom tocando sozinho — um defeito
   * mais estranho que o original.
   */
  it('a caixa registra as duas fontes dela, não só o ruído', () => {
    drum('caixa', 0, 1);
    expect(fontes.map(f => f.tipo).sort()).toEqual(['buffer', 'oscilador']);
    const antes = fontes.map(f => f.stops.length);
    pararTudo();
    expect(fontes.every((f, i) => f.stops.length > antes[i]), 'o corte deixou uma das duas soando').toBe(true);
  });

  it('as notas continuam sendo paradas, como já eram', () => {
    tone(60, 0, 2, 'orgao', 1);
    expect(fontes.length, 'a nota não criou fonte nenhuma').toBeGreaterThan(0);
    const antes = fontes.map(f => f.stops.length);
    pararTudo();
    expect(fontes.every((f, i) => f.stops.length > antes[i])).toBe(true);
  });

  /**
   * Parar não pode impedir o som SEGUINTE — é o que acontece a cada pergunta nova. O som novo recebe
   * **um** stop, o do próprio agendamento, e nenhum corte por cima.
   */
  it('o que for criado depois do corte recebe só o stop do agendamento', () => {
    drum('aro', 0, 1);
    pararTudo();
    fontes = [];
    for (let i = 0; i < 4; i++) drum('aro', 1 + i * 0.1, 1);
    expect(fontes.every(f => f.stops.length === 1), 'o som novo nasceu cortado').toBe(true);
    expect(fontes.every(f => f.stops[0] >= 1), 'o stop não é o do agendamento').toBe(true);
  });
});
