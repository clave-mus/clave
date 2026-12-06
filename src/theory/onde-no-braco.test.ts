// **Onde no braço** — as contas de lugar, medidas antes de virarem exercício (30/11).
import { describe, expect, it } from 'vitest';
import { areaComUmaSo, distanciaDeMao, maisPertoDe, posicoesDaClasse } from './onde-no-braco';
import { TUNINGS } from '../components/music/Fretboard';

const TODAS = Array.from({ length: 12 }, (_, i) => i);

describe('a distância de mão', () => {
  /** Decisão dele: casas e cordas, não semitons — é o que a mão sente. */
  it('a corda ao lado está mais perto que três casas adiante', () => {
    const aqui = { corda: 2, casa: 5 };
    expect(distanciaDeMao({ corda: 1, casa: 5 }, aqui)).toBe(1);
    expect(distanciaDeMao({ corda: 2, casa: 8 }, aqui)).toBe(3);
    expect(distanciaDeMao({ corda: 1, casa: 5 }, aqui)).toBeLessThan(distanciaDeMao({ corda: 2, casa: 8 }, aqui));
  });

  /** ⚠️ E ela não é distância de ALTURA: a mesma casa na corda vizinha é uma quarta de salto. */
  it('perto na mão pode ser longe no som', () => {
    const perto = { corda: 1, casa: 5 }, aqui = { corda: 2, casa: 5 };
    expect(distanciaDeMao(perto, aqui)).toBe(1);
    const alturas = Math.abs((TUNINGS.baixo[1] + 5) - (TUNINGS.baixo[2] + 5));
    expect(alturas, 'cinco semitons de diferença, e um passo de mão').toBe(5);
  });

  it('o empate devolve as duas', () => {
    const alvos = [{ corda: 1, casa: 4 }, { corda: 3, casa: 4 }, { corda: 2, casa: 9 }];
    expect(maisPertoDe(alvos, { corda: 2, casa: 4 })).toHaveLength(2);
  });
});

describe('a área com uma instância só', () => {
  /** A tabela que decidiu o desenho: no violão ela não existe, e o item precisa saber disso. */
  it.each([
    ['baixo', TUNINGS.baixo, 3, true],
    ['baixo', TUNINGS.baixo, 4, true],
    ['violão', TUNINGS.violao, 3, true],
    ['violão', TUNINGS.violao, 4, false],
    ['violão', TUNINGS.violao, 5, false],
  ])('%s, janela de %i casas: existe? %s', (_nome, tuning, largura, existe) => {
    const achou = areaComUmaSo(tuning, largura as number, 0, 12, TODAS, xs => xs[0]);
    expect(!!achou).toBe(existe);
  });

  it('quando existe, a nota aparece MESMO uma vez só na janela', () => {
    for (let i = 0; i < 50; i++) {
      const a = areaComUmaSo(TUNINGS.baixo, 3, 0, 12, TODAS, xs => xs[Math.floor(Math.random() * xs.length)])!;
      const ps = posicoesDaClasse(TUNINGS.baixo, a.pc, a.janela[0], a.janela[1]);
      expect(ps).toHaveLength(1);
      expect(ps[0]).toEqual(a.posicao);
    }
  });

  it('respeita as classes oferecidas', () => {
    const a = areaComUmaSo(TUNINGS.baixo, 3, 0, 12, [0], xs => xs[0]);
    expect(a?.pc).toBe(0);
  });
});
