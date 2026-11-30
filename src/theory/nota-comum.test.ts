// **O motor da nota comum**, conferido contra os exemplos que ele escreveu em 26/11.
//
// Os exemplos vieram numerados na mensagem dele, e são o teste: se o motor não os reproduz nota por
// nota, ele não é o exercício que foi pedido.
import { describe, expect, it } from 'vitest';
import { arpejoDoPapel, alteracaoDoGrau, inversoesDe, papeisDa, PERCURSOS, semisDoGrau } from './nota-comum';
import { pcNameUm } from './core';

/** Dó4 — a nota comum dos exemplos dele. */
const DO = 60;
/**
 * ⚠️ O nome aqui é só para o teste se ler como os exemplos dele. **A grafia de verdade é do
 * catálogo**, que sabe a tonalidade — por isso o lado da enarmonia entra como parâmetro: os
 * exemplos 3 e 4 dele estão em bemóis, e `pcName` sem pedir escolhe sustenido.
 */
const nomes = (ms: number[], bemol = false) => ms.map(m => pcNameUm(((m % 12) + 12) % 12, 'pt', bemol)).join(' ');

describe('os exemplos do Paulo', () => {
  it('1) dó é a fundamental de um acorde maior: dó mi sol', () => {
    const a = arpejoDoPapel(DO, { qualidade: 'maior', grau: 1 })!;
    expect(nomes(a.alturas)).toBe('Dó Mi Sol');
    expect(a.fundamental).toBe(DO);
  });

  /**
   * *"dó lá dó mi pq a ideia é sempre começar no dó"* — a âncora primeiro, depois o acorde do chão
   * para cima. A terça do lá menor é o próprio dó, e por isso ele aparece duas vezes.
   */
  it('2) dó é a terça de um acorde menor: dó lá dó mi', () => {
    const a = arpejoDoPapel(DO, { qualidade: 'menor', grau: 3 })!;
    expect(nomes(a.alturas)).toBe('Dó Lá Dó Mi');
    expect(a.alturas[0]).toBe(DO);
    // A fundamental fica ABAIXO da nota comum: lá3 contra dó4.
    expect(a.fundamental).toBe(DO - 3);
  });

  it('3) dó é a terça de um acorde maior: dó láb dó mib', () => {
    const a = arpejoDoPapel(DO, { qualidade: 'maior', grau: 3 })!;
    expect(nomes(a.alturas, true)).toBe('Dó Lá♭ Dó Mi♭');
  });

  it('4) dó é a quinta de um acorde maior: fá maior', () => {
    const a = arpejoDoPapel(DO, { qualidade: 'maior', grau: 5 })!;
    expect(nomes(a.alturas)).toBe('Dó Fá Lá Dó');
  });

  it('5) dó é a sétima de um menor com sétima: ré menor', () => {
    const a = arpejoDoPapel(DO, { qualidade: 'm7', grau: 7 })!;
    expect(nomes(a.alturas)).toBe('Dó Ré Fá Lá Dó');
  });

  it('6) dó é a sétima de um dominante: ré7', () => {
    const a = arpejoDoPapel(DO, { qualidade: '7', grau: 7 })!;
    expect(nomes(a.alturas)).toBe('Dó Ré Fá♯ Lá Dó');
  });

  it('7) dó é a nona bemol de um dominante: si7(♭9)', () => {
    const a = arpejoDoPapel(DO, { qualidade: '7(b9)', grau: 9 })!;
    expect(a.fundamental).toBe(DO - 13);
    expect(nomes(a.alturas)).toBe('Dó Si Ré♯ Fá♯ Lá Dó');
    expect(alteracaoDoGrau('7(b9)', 9)).toBe(-1);
  });

  /**
   * **O exemplo 8, que faltava até 29/11.** Ele pedia *"sexta de um acorde menor com sexta"*, e
   * `CHORDS` não tinha `m6` — cadastrar qualidade nova era decisão dele, e ele decidiu: família
   * própria "Com sexta", porque são quatro notas sem sétima nenhuma.
   */
  it('8) dó é a sexta de um acorde menor com sexta: mi♭ menor com sexta', () => {
    const a = arpejoDoPapel(DO, { qualidade: 'm6', grau: 6 })!;
    expect(nomes(a.alturas, true)).toBe('Dó Mi♭ Sol♭ Si♭ Dó');
    expect(a.fundamental).toBe(DO - 9);
    expect(semisDoGrau('m6', 6)).toBe(9);
  });

  /**
   * ⚠️ **A sexta é enarmônica de um acorde que já existia**, e isso é fato da música, não defeito:
   * `Dóm6` e `Lám7(♭5)` têm as mesmas quatro classes. Quem pergunta *qual é a qualidade* precisa
   * tratar o caso; quem **diz** a qualidade e pede o arpejo, como este item, não.
   */
  it('m6 e m7(♭5) são as mesmas quatro notas, a uma terça de distância', () => {
    const seis = arpejoDoPapel(DO, { qualidade: 'm6', grau: 1 })!;
    const meio = arpejoDoPapel(DO, { qualidade: 'm7b5', grau: 3 })!;
    const classes = (ms: number[]) => [...new Set(ms.map(m => ((m % 12) + 12) % 12))].sort((a, b) => a - b);
    expect(classes(seis.acorde)).toEqual(classes(meio.acorde));
  });
});

describe('a inversão é quem fica no chão', () => {
  /** A tabela que ele aprovou em 26/11, com dó como terça de lá menor. */
  it.each([
    [1, 'Dó Lá Dó Mi'],
    [3, 'Dó Mi Lá'],
    [5, 'Dó Mi Lá Dó'],
  ])('baixo no grau %i: %s', (baixo, esperado) => {
    const a = arpejoDoPapel(DO, { qualidade: 'menor', grau: 3 }, { baixo })!;
    expect(nomes(a.alturas)).toBe(esperado);
    // O chão é mesmo o grau pedido, e nada soa abaixo dele.
    expect(Math.min(...a.acorde)).toBe(a.acorde[0]);
    expect(((a.acorde[0] - a.fundamental) % 12 + 12) % 12).toBe(semisDoGrau('menor', baixo));
  });

  it('com a nota comum no baixo, o desenho começa subindo', () => {
    const a = arpejoDoPapel(DO, { qualidade: 'menor', grau: 3 }, { baixo: 3 })!;
    expect(a.alturas[0]).toBe(DO);
    expect(a.acorde[0]).toBe(DO);
    // Sem repetir a âncora: ela É o chão.
    expect(a.alturas.filter(m => m === DO)).toHaveLength(1);
  });

  it('toda inversão de toda qualidade sobe sem repetir altura', () => {
    for (const q of ['maior', 'menor', '7', 'm7', '7M', 'dim7', '7(b9)', 'm7b5'] as const) {
      for (const papel of papeisDa(q)) {
        for (const baixo of inversoesDe(q)) {
          const a = arpejoDoPapel(DO, papel, { baixo });
          expect(a, `${q} grau ${papel.grau} baixo ${baixo}`).toBeTruthy();
          const subida = a!.acorde;
          for (let i = 1; i < subida.length; i++) {
            expect(subida[i], `${q}: ${subida}`).toBeGreaterThan(subida[i - 1]);
          }
          // Toda nota do acorde aparece uma vez, e a nota comum está entre elas.
          expect(new Set(subida.map(m => ((m % 12) + 12) % 12)).size).toBe(subida.length);
          expect(subida.map(m => ((m % 12) + 12) % 12)).toContain(0);
        }
      }
    }
  });

  /**
   * **O desenho cabe na voz.** Não é conforto, é viabilidade: um arpejo de cinco notas com a
   * fundamental treze semitons abaixo da âncora já passa de duas oitavas, e aí o exercício vira
   * ginástica de registro em vez de ouvido.
   */
  it('nenhum desenho passa de duas oitavas', () => {
    for (const q of ['maior', 'menor', '7', 'm7', '7M', '7(b9)', '7(13)'] as const) {
      for (const papel of papeisDa(q)) {
        for (const baixo of inversoesDe(q)) {
          const a = arpejoDoPapel(DO, papel, { baixo })!;
          const vao = Math.max(...a.alturas) - Math.min(...a.alturas);
          expect(vao, `${q} grau ${papel.grau} baixo ${baixo}: ${vao} semitons`).toBeLessThanOrEqual(24);
        }
      }
    }
  });
});

/**
 * **Os três percursos** — implementados lado a lado em 29/11 a pedido dele, porque "qual soa
 * melhor" se decide cantando.
 */
describe('os percursos', () => {
  /**
   * **O maior salto de cada percurso** — o fato que mais deve pesar na escolha dele, e que só
   * apareceu medindo: em `ancora-e-sobe` a voz **pula** da âncora para o chão, e num acorde com ♭9
   * isso é uma nona menor (13 semitons). Os que descem caminham, e nenhum salto passa da oitava.
   */
  it('quem desce caminha; quem sobe salta da âncora para o chão', () => {
    const maiorSalto = (percurso: typeof PERCURSOS[number]) => {
      let maior = 0;
      for (const q of ['maior', 'menor', '7', 'm7', 'm6', '7(b9)', '7(13)'] as const) {
        for (const papel of papeisDa(q)) for (const baixo of inversoesDe(q)) {
          const a = arpejoDoPapel(DO, papel, { baixo, percurso })!;
          for (let i = 1; i < a.alturas.length; i++) maior = Math.max(maior, Math.abs(a.alturas[i] - a.alturas[i - 1]));
        }
      }
      return maior;
    };
    expect(maiorSalto('ancora-e-sobe')).toBeGreaterThan(12);
    expect(maiorSalto('desce-e-para')).toBeLessThanOrEqual(12);
    expect(maiorSalto('desce-e-volta')).toBeLessThanOrEqual(12);
  });

  /** A tabela do tipo `Percurso`, com dó como quinta de fá maior: a âncora é a mais aguda. */
  it.each([
    ['ancora-e-sobe', 'Dó Fá Lá Dó'],
    ['desce-e-para', 'Dó Lá Fá'],
    ['desce-e-volta', 'Dó Lá Fá Lá Dó'],
  ] as const)('%s, com a âncora no topo: %s', (percurso, esperado) => {
    const a = arpejoDoPapel(DO, { qualidade: 'maior', grau: 5 }, { percurso })!;
    expect(nomes(a.alturas)).toBe(esperado);
  });

  /**
   * ⚠️ **Com a âncora no meio, os dois que descem são iguais** — e isso não é bug, é a definição:
   * descer não passou por tudo, então os dois sobem de volta. A diferença mora só no topo.
   */
  it('com a âncora no meio, descer-e-parar e descer-e-voltar coincidem', () => {
    const [para, volta] = (['desce-e-para', 'desce-e-volta'] as const)
      .map(percurso => arpejoDoPapel(DO, { qualidade: 'menor', grau: 3 }, { percurso })!);
    expect(nomes(para.alturas)).toBe('Dó Lá Dó Mi');
    expect(nomes(volta.alturas)).toBe(nomes(para.alturas));
  });

  it('com a âncora no chão, os três começam subindo', () => {
    for (const percurso of PERCURSOS) {
      const a = arpejoDoPapel(DO, { qualidade: 'maior', grau: 1 }, { percurso })!;
      expect(nomes(a.alturas), percurso).toBe('Dó Mi Sol');
    }
  });

  /** Invariantes que valem nos três: começa na âncora, e canta todas as notas do acorde. */
  it('todo percurso começa na nota comum e cobre o acorde inteiro', () => {
    for (const percurso of PERCURSOS) {
      for (const q of ['maior', 'menor', '7', 'm7', 'm6', '7(b9)'] as const) {
        for (const papel of papeisDa(q)) {
          for (const baixo of inversoesDe(q)) {
            const a = arpejoDoPapel(DO, papel, { baixo, percurso })!;
            expect(a.alturas[0], `${percurso} ${q} ${papel.grau}/${baixo}`).toBe(DO);
            for (const m of a.acorde) expect(a.alturas, `${percurso}: faltou ${m}`).toContain(m);

          }
        }
      }
    }
  });
});
