// **Dois timbres no mesmo instante** (16/12/2026) — o que `comAnterior` existe para permitir.
//
// `vozPorGrupo` dá timbre por grupo e os grupos tocam em sequência, então um baixo com som de baixo
// sob um acorde de piano era impossível: ele saía antes ou depois. `comAnterior` faz o grupo voltar ao
// instante em que o anterior começou.
//
// O teste que mais importa é o do relógio: **ele anda pelo grupo mais longo, não pelo último.** Um
// baixo sustentado sob um arpejo não pode encurtar o arpejo, e um arpejo longo não pode cortar o baixo.
import { describe, expect, it } from 'vitest';
import { DEFAULT_PRESENTATION, schedule } from './presentation';
import type { SoundContent } from '../catalog/types';

const p = { ...DEFAULT_PRESENTATION, gap: 0.75, arp: 0 };
/** Só os instantes, agrupados por índice de grupo. */
const instantes = (c: SoundContent) => {
  const out: Record<number, number[]> = {};
  for (const [, t, g] of schedule(c, p).notes) (out[g] ??= []).push(Number(t.toFixed(4)));
  return out;
};

describe('comAnterior', () => {
  it('sem ele, o segundo grupo começa DEPOIS do primeiro — como sempre foi', () => {
    const t = instantes({ groups: [[60, 64, 67], [36]] });
    expect(t[0]).toEqual([0, 0, 0]);
    expect(t[1]).toEqual([0.75]);
  });

  it('com ele, os dois começam no MESMO instante', () => {
    const t = instantes({ groups: [[60, 64, 67], [36]], comAnterior: [1] });
    expect(t[0]).toEqual([0, 0, 0]);
    expect(t[1]).toEqual([0]);
  });

  it('o grupo seguinte não se sobrepõe ao par', () => {
    const t = instantes({ groups: [[60, 64, 67], [36], [72]], comAnterior: [1] });
    expect(t[2]).toEqual([0.75]);
  });

  /**
   * O caso que motivou a conta do fim: o acorde arpejado dura três `gap`, e o baixo junto dele dura
   * um. O relógio tem de parar no fim do ARPEJO, senão a nota seguinte entra por cima dele.
   */
  it('o relógio anda pelo grupo mais longo, não pelo último', () => {
    const arpejado = { ...p, chord: 'arpeggio' as const };
    const c: SoundContent = { groups: [[60, 64, 67], [36], [72]], comAnterior: [1] };
    const notas = schedule(c, arpejado).notes;
    const inicioDoTerceiro = notas.filter(([, , g]) => g === 2).map(([, t]) => t);
    const fimDoArpejo = Math.max(...notas.filter(([, , g]) => g === 0).map(([, t]) => t));
    expect(inicioDoTerceiro[0]).toBeGreaterThan(fimDoArpejo);
  });

  it('o comprimento total é o do grupo mais longo, não o do último', () => {
    const so = schedule({ groups: [[60, 64, 67]] }, { ...p, chord: 'arpeggio' });
    const comBaixo = schedule({ groups: [[60, 64, 67], [36]], comAnterior: [1] }, { ...p, chord: 'arpeggio' });
    expect(comBaixo.length).toBe(so.length);
  });

  it('o respiro (grupo vazio) continua andando o relógio', () => {
    const t = instantes({ groups: [[60], [], [62]] });
    expect(t[2]).toEqual([1.5]);
  });

  it('cada grupo mantém o próprio índice, que é por onde o timbre é escolhido', () => {
    const { notes } = schedule({ groups: [[60, 64, 67], [36]], comAnterior: [1] }, p);
    expect(notes.filter(([, , g]) => g === 1).map(([m]) => m)).toEqual([36]);
  });
});
