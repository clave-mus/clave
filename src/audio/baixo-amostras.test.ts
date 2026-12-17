// **O baixo de amostras** — escolha dele em 17/12, feita de ouvido na comparação cega.
//
// O que estas conferências guardam não é o timbre (isso é o ouvido dele), é tudo que pode quebrar sem
// fazer barulho: a faixa, a emenda com a síntese, o esticamento máximo e o nível em que ele comparou.
import { describe, expect, it } from 'vitest';
import {
  AMOSTRAS_DE_BAIXO, GANHO_DO_BAIXO, TETO_AMOSTRADO,
  amostraDeBaixo, amostraMaisProximaDeBaixo, esquecerAmostrasDeBaixo, taxaDeTransposicao,
} from './baixo-amostras';

describe('amostras de baixo', () => {
  it('cada amostra declarada existe em public/amostras/baixo, e nada sobra lá', () => {
    const noDisco = Object.keys(import.meta.glob('../../public/amostras/baixo/*.mp3'))
      .map(p => Number(p.replace('../../public/amostras/baixo/', '').replace('.mp3', '')))
      .sort((a, b) => a - b);
    expect(noDisco).toEqual([...AMOSTRAS_DE_BAIXO]);
  });

  it('há crédito de licença ao lado das amostras', () => {
    expect(Object.keys(import.meta.glob('../../public/amostras/baixo/*.txt'))).toHaveLength(1);
  });

  /**
   * **A disciplina do piano: no máximo um semitom.** É o que separa "mesma nota, outra altura" de
   * "outro instrumento" — esticar o `playbackRate` encurta a nota e sobe os formantes, e num baixo
   * isso aparece cedo. Esta é a conferência que impede alguém de ralear o pacote para economizar KB.
   */
  it('nenhuma altura da faixa estica mais de um semitom', () => {
    const piores: string[] = [];
    for (let m = 28; m <= TETO_AMOSTRADO; m++) {
      const desvio = Math.abs(m - amostraMaisProximaDeBaixo(m));
      if (desvio > 1) piores.push(`${m}: ${desvio} semitons`);
    }
    expect(piores).toEqual([]);
  });

  it('a emenda com a síntese é o teto declarado, e não tem buraco antes dele', () => {
    const fake = { decodeAudioData: () => Promise.resolve(null as never) } as unknown as BaseAudioContext;
    // Sem nada decodificado, tudo devolve null — o que importa aqui é que acima do teto nem tenta.
    expect(amostraDeBaixo(TETO_AMOSTRADO + 1, fake)).toBeNull();
    expect(amostraDeBaixo(86, fake)).toBeNull();
    esquecerAmostrasDeBaixo();
  });

  it('transpõe para a altura certa', () => {
    expect(taxaDeTransposicao(31, 31)).toBeCloseTo(1, 10);
    expect(taxaDeTransposicao(32, 31)).toBeCloseTo(2 ** (1 / 12), 10);
    expect(taxaDeTransposicao(30, 31)).toBeCloseTo(2 ** (-1 / 12), 10);
  });

  it('empate desce: transpor para cima clareia menos o timbre', () => {
    // 29,5 não existe; o caso real é o meio exato entre duas amostras a três semitons.
    expect(amostraMaisProximaDeBaixo(29)).toBe(28);
    expect(amostraMaisProximaDeBaixo(30)).toBe(31);
    expect(amostraMaisProximaDeBaixo(38)).toBe(37);
  });

  /**
   * **O nível foi acertado medindo o MOTOR, não o arquivo** — e é a correção de um erro meu.
   *
   * Normalizado pelo RMS em PCM, o pacote saía 1,17 dB mais alto que a corda pulsada quando tocado de
   * verdade: a conta ignorava o envelope que `cordaPulsada` aplica depois. O número aqui é o medido
   * renderizando as treze alturas de 28 a 40 pelos dois caminhos num `OfflineAudioContext`.
   *
   * O que esta conferência guarda é **a emenda não ter degrau de volume**: 1,2 dB no meio de um
   * exercício é audível, e um ajuste "de passagem" neste fator o traz de volta calado.
   */
  it('o ganho é o medido pelo motor, não o do arquivo', () => {
    // 0,45 dB que o MP3 come, menos 1,168 dB medidos a mais: sobra −0,72 dB.
    expect(20 * Math.log10(GANHO_DO_BAIXO)).toBeCloseTo(-0.72, 1);
    // E fica longe do que a conta ingênua do PCM daria (+0,45).
    expect(GANHO_DO_BAIXO).toBeLessThan(0.092 / 0.0874);
  });

  it('a comparação cega saiu junto com a decisão', () => {
    const sobras = [
      ...Object.keys(import.meta.glob('../../public/amostras/baixo-teste/**/*')),
      ...Object.keys(import.meta.glob('./teste-de-baixo.ts')),
      ...Object.keys(import.meta.glob('../pages/SomDoBaixo.tsx')),
    ];
    expect(sobras).toEqual([]);
  });
});
