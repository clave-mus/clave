/**
 * **Os nomes menos usuais de uma nota** — Dó♭, Fá♭, Si♯, Mi♯.
 *
 * Pedido dele em 30/11 para o `nota-no-instrumento`: *"adicionar modo que pede outras notas
 * enarmonicamente possíveis em certas tonalidades - como Dó bemol. não ficar só nos nomes
 * 'padrão'"*.
 *
 * ## Por que estes quatro, e não uma lista maior
 *
 * São as grafias que **as tonalidades de verdade produzem**: Dó♭ está na armadura de Sol♭ maior,
 * Fá♭ na de Dó♭ maior, Si♯ na de Dó♯ maior, Mi♯ na de Fá♯ maior. Fora delas, o que existe são
 * acidentes dobrados, e esses pertencem a um acorde ou a uma escala — não a uma nota solta sendo
 * procurada no braço. Inventar "Ré♯♯" aqui seria conteúdo que ninguém revisou.
 *
 * ## Metade das vezes
 *
 * Com o modo ligado e a nota sorteada sendo uma das quatro, o nome raro sai em metade das rodadas.
 * O usual tem de continuar aparecendo: senão o exercício deixa de ser sobre o braço e vira sobre
 * enarmonia, que é outra coisa (e já existe em `teoria-intervalos`).
 */
import { letterName } from '../theory/core';
import type { Ctx } from './types';

/** Classe de altura → letra e acidente do nome raro. A letra é o índice diatônico (0 = dó). */
const RAROS: Record<number, [number, number]> = {
  11: [0, -1], // si → dó bemol
  4: [3, -1],  // mi → fá bemol
  0: [6, 1],   // dó → si sustenido
  5: [2, 1],   // fá → mi sustenido
};

/** O nome raro da classe, ou `null` quando ela não tem um. Sai em metade das chamadas. */
export function nomeRaroDoPc(ctx: Ctx, pc: number): string | null {
  const raro = RAROS[((pc % 12) + 12) % 12];
  if (!raro || Math.random() < 0.5) return null;
  const [letra, acc] = raro;
  return letterName(letra, ctx.naming) + (acc < 0 ? '♭' : '♯');
}

/** As quatro classes que têm nome raro — para os testes e para quem precisar da lista. */
export const COM_NOME_RARO = Object.keys(RAROS).map(Number);
