// A comparação cega só é cega se **nada além do timbre** mudar entre os candidatos. Estas
// conferências guardam isso: todo candidato tem todas as notas da frase, nada sobra na pasta, e o
// acerto de volume é o medido. Ver `public/amostras/baixo-teste/CREDITOS.txt`.
import { describe, expect, it } from 'vitest';
import { CANDIDATOS, GANHO_DA_AMOSTRA, NOTAS } from './teste-de-baixo';

describe('comparação cega de baixo', () => {
  const noDisco = Object.keys(import.meta.glob('../../public/amostras/baixo-teste/**/*.mp3'))
    .map(p => p.replace('../../public/amostras/baixo-teste/', '').replace('.mp3', ''));

  it('cada candidato gravado tem as quatro notas da frase', () => {
    const faltando = CANDIDATOS.filter(c => c !== 'sintetizado')
      .flatMap(c => NOTAS.map(m => `${c}/${m}`))
      .filter(chave => !noDisco.includes(chave));
    expect(faltando).toEqual([]);
  });

  it('e nada sobra na pasta — arquivo a mais é candidato fantasma', () => {
    const esperados = CANDIDATOS.filter(c => c !== 'sintetizado').flatMap(c => NOTAS.map(m => `${c}/${m}`));
    expect(noDisco.filter(k => !esperados.includes(k)).sort()).toEqual([]);
  });

  it('o sintetizado não tem arquivo nenhum: ele é o candidato de hoje', () => {
    expect(noDisco.filter(k => k.startsWith('sintetizado/'))).toEqual([]);
    expect(CANDIDATOS).toContain('sintetizado');
  });

  it('o acerto de volume repõe exatamente o que o MP3 comeu', () => {
    // 0,45 dB — medido decodificando os doze arquivos no navegador.
    expect(20 * Math.log10(GANHO_DA_AMOSTRA)).toBeCloseTo(0.45, 1);
  });

  it('há crédito de licença ao lado das amostras', () => {
    const creditos = Object.keys(import.meta.glob('../../public/amostras/baixo-teste/*.txt'));
    expect(creditos).toHaveLength(1);
  });
});
