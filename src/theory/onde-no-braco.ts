/**
 * **Onde, e não só qual** — as contas das três perguntas de lugar que ele pediu em 30/11 para o
 * `nota-no-instrumento`:
 *
 * > *"adicionar um modo de pedir a nota em determinada corda — aí pode ser sempre na mesma corda,
 * > ou um modo que a cada rodada pede numa corda diferente. outra ideia boa é pedir 'toque a nota X
 * > mais perto da posição destacada'... ou então pedir a nota dentro de uma área delimitada do braço
 * > (destacada) onde só haja 1 instância da nota."*
 *
 * ## A distância é de MÃO, não de altura
 *
 * Decisão dele, sobre as duas que eu medi: a distância entre duas posições se conta em **casas e
 * cordas**, não em semitons. É o que a mão sente — e medir em altura mediria outra coisa: duas
 * notas a uma casa de distância podem estar a uma oitava uma da outra.
 *
 * ## A área com instância única só existe no baixo
 *
 * Medido antes de escrever, varrendo as janelas possíveis de cada braço:
 *
 * | | janela de 3 casas | de 4 | de 5 |
 * |---|---|---|---|
 * | baixo | 50% das notas têm uma posição só | 33% | 17% |
 * | violão | 25% | **0%** | **0%** |
 *
 * Com seis cordas, toda nota aparece pelo menos duas vezes numa janela de quatro casas. Ele
 * respondeu a isso: *"a área com instância única só serve no baixo, então, tranquilo"*.
 *
 * ⚠️ **Mas a janela que ficou no item é de TRÊS casas**, e aí o violão também tem (25% dos
 * trechos). Medido de novo depois de escolher a largura: com o braço inteiro, **nenhuma das doze
 * notas** fica sem área em nenhum dos dois instrumentos. O modo serve nos dois — a recusa existe
 * para a configuração apertada (num violão entre as casas 5 e 9, seis das doze notas ficam sem).
 */
import { mod } from './core';

export interface Pos { corda: number; casa: number }

/** Todas as posições de uma classe de altura num trecho do braço. */
export function posicoesDaClasse(
  tuning: readonly number[], pc: number, de: number, ate: number, cordas?: readonly number[],
): Pos[] {
  const out: Pos[] = [];
  for (let corda = 0; corda < tuning.length; corda++) {
    if (cordas && !cordas.includes(corda)) continue;
    for (let casa = de; casa <= ate; casa++) if (mod(tuning[corda] + casa, 12) === pc) out.push({ corda, casa });
  }
  return out;
}

/**
 * **A distância de mão** entre duas posições: casas somadas a cordas.
 *
 * Pular de corda custa como pular uma casa — é o que faz "a mesma casa na corda ao lado" ficar mais
 * perto que "três casas adiante na mesma corda", que é como a mão de fato sente.
 */
export const distanciaDeMao = (a: Pos, b: Pos) => Math.abs(a.casa - b.casa) + Math.abs(a.corda - b.corda);

/** As posições mais próximas de uma referência — mais de uma quando há empate, que é comum. */
export function maisPertoDe(alvos: readonly Pos[], de: Pos): Pos[] {
  if (!alvos.length) return [];
  const menor = Math.min(...alvos.map(p => distanciaDeMao(p, de)));
  return alvos.filter(p => distanciaDeMao(p, de) === menor);
}

/**
 * **Uma área do braço em que a classe aparece uma vez só**, com a nota e a janela. `null` quando
 * aquele braço não tem nenhuma — é o caso do violão em janelas de quatro casas ou mais.
 *
 * `rnd` entra por parâmetro para o teste poder fixar o sorteio.
 */
export function areaComUmaSo(
  tuning: readonly number[], largura: number, de: number, ate: number,
  classes: readonly number[], rnd: <T>(xs: T[]) => T,
): { pc: number; janela: [number, number]; posicao: Pos } | null {
  const candidatas: { pc: number; janela: [number, number]; posicao: Pos }[] = [];
  for (let inicio = de; inicio + largura <= ate; inicio++) {
    for (const pc of classes) {
      const ps = posicoesDaClasse(tuning, pc, inicio, inicio + largura);
      if (ps.length === 1) candidatas.push({ pc, janela: [inicio, inicio + largura], posicao: ps[0] });
    }
  }
  return candidatas.length ? rnd(candidatas) : null;
}
