// **A tabela de grafia mora em `fromMidi`, e só lá.**
//
// Este guarda existe porque a recolha de 13/11/2026 falhou pela metade: ela procurou por **nome de
// função** (`notaEscrita`) e recolheu cinco cópias, enquanto outras sobreviveram escritas como
// literal dentro de outra coisa — duas no `Player.tsx`, a catorze linhas uma da outra, uma no
// `voicings.ts` e duas num teste que re-derivava a grafia em vez de perguntá-la ao motor.
//
// Procurar por **literal** é o que acha esse tipo de cópia, e é o que este arquivo faz. Os arquivos
// vêm pelo bundler (`import.meta.glob` com `?raw`), que é como os outros testes deste repositório
// leem texto — não há `node:fs` nos tipos do app.
import { describe, expect, it } from 'vitest';
import { fromMidi } from './core';

const FONTES = import.meta.glob('../**/*.{ts,tsx}', { query: '?raw', import: 'default', eager: true }) as Record<string, string>;

/** Onde a tabela pode morar. Qualquer outro arquivo que a escreva está contornando o motor. */
const PERMITIDO = ['theory/core.ts', 'theory/grafia-unica.test.ts'];

describe('a grafia por altura', () => {
  it('a tabela de doze passos não aparece fora de `core.ts`', () => {
    const semEspaco = (xs: number[]) => JSON.stringify(xs);
    const passos = semEspaco([0, 0, 1, 1, 2, 3, 3, 4, 4, 5, 5, 6]);
    const acidentes = semEspaco([0, 1, 0, 1, 0, 0, 1, 0, 1, 0, 1, 0]);
    const culpados = Object.entries(FONTES)
      .filter(([caminho]) => !PERMITIDO.some(p => caminho.endsWith(p)))
      .filter(([, texto]) => {
        const limpo = texto.replace(/\s/g, '');
        return limpo.includes(passos) || limpo.includes(acidentes);
      })
      .map(([caminho]) => caminho.replace('../', ''));
    expect(culpados, `cópia da tabela de grafia: ${culpados.join(', ')} — use \`fromMidi\``).toEqual([]);
  });

  /** E a tabela do motor é a que sempre foi: se ela mudar, isto grita antes dos itens. */
  it('`fromMidi` grafa as doze classes em sustenido como sempre grafou', () => {
    expect(Array.from({ length: 12 }, (_, pc) => fromMidi(pc, 'sharp').letter)).toEqual([0, 0, 1, 1, 2, 3, 3, 4, 4, 5, 5, 6]);
    expect(Array.from({ length: 12 }, (_, pc) => fromMidi(pc, 'sharp').acc)).toEqual([0, 1, 0, 1, 0, 0, 1, 0, 1, 0, 1, 0]);
  });
});
