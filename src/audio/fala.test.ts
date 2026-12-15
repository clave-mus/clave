// **A trava da fala.** O que importa travar é um só fato, e ele é o que decide se a ferramenta
// cumpre o que promete: *todo gabarito que o mãos livres pode sortear tem como ser dito*.
//
// Sem este teste, um gabarito novo (uma qualidade de acorde acrescentada, um modo novo) não quebra
// nada visível — ele só faz a voz calar no ônibus, e ninguém descobre. É o mesmo desenho do teste de
// tradução: a falta grita no CI.
import { describe, expect, it } from 'vitest';
import { EXERCISES } from '../catalog/catalog';
import { isSeries, type Ctx, type SettingValue } from '../catalog/types';
import { resolveParams } from '../catalog/params';
import { translate, type MessageKey, type Vars } from '../i18n';
import { ITENS_DE_FONTE } from '../catalog/maos-livres';
import { CHORDS } from '../theory/core';
import { arquivoDoTermo, dizivel, termosDoGabarito, TERMOS, VOCABULARIO } from './fala';

const ctx = (conv: 'pt' | 'en'): Ctx => ({
  naming: conv, conv, t: (k: MessageKey, v?: Vars) => translate(conv, k, v),
  params: resolveParams('baixo', {}),
});

/**
 * **A lista vem da ferramenta, não daqui.** Era uma cópia até 09/12, e cópia divergiria: alguém
 * acrescentaria uma fonte à mesa e este teste continuaria aprovando o silêncio dela. Agora
 * acrescentar um item a `ITENS_DE_FONTE` passa a exigir, aqui, que ele fale.
 */
const FONTES = ITENS_DE_FONTE;

const gabaritos = (id: string, conv: 'pt' | 'en', quantos = 600) => {
  const ex = EXERCISES.filter(isSeries).find(e => e.id === id);
  if (!ex) throw new Error(`item inexistente: ${id}`);
  const confs: Record<string, SettingValue>[] = [{}, ...(ex.presets ?? []).map(p => p.settings as Record<string, SettingValue>)];
  const vistos = new Set<string>();
  for (const conf of confs) {
    for (let i = 0; i < quantos; i++) {
      try {
        const q = ex.make({ ...ex.defaults, ...conf }, ctx(conv));
        // O que se confere é o que a VOZ vai dizer, que não é sempre o que a tela escreve.
        vistos.add(q.falado ?? q.reveal);
      } catch { break; }
    }
  }
  return [...vistos];
};

describe('o vocabulário', () => {
  it('não tem termo sem texto em nenhum idioma', () => {
    for (const id of TERMOS) {
      expect(VOCABULARIO[id].pt.trim(), id).not.toBe('');
      expect(VOCABULARIO[id].en.trim(), id).not.toBe('');
    }
  });

  /**
   * ⚠️ **Dois termos no mesmo arquivo seriam uma qualidade falando com a voz da outra** — e em
   * silêncio: nada quebra, só sai errado no ouvido de quem estuda.
   */
  it('o nome de arquivo de cada termo é único e seguro para URL', () => {
    const vistos = new Map<string, string>();
    for (const id of TERMOS) {
      const arq = arquivoDoTermo(id);
      expect(arq, `${id} → ${arq}`).toMatch(/^[A-Za-z0-9_-]+$/);
      expect(vistos.get(arq), `${id} e ${vistos.get(arq)} caem no mesmo arquivo: ${arq}`).toBeUndefined();
      vistos.set(arq, id);
    }
  });

  /**
   * ⚠️ **A nota é um termo só, e isso veio do ouvido dele.** Em inglês a letra só é lida como letra
   * quando está sozinha na frase, e o acidente é palavra composta (`A-sharp`) — montar de dois
   * clipes dava um som que ele recusou. O teste trava a forma composta nos dois idiomas.
   */
  it('a nota com acidente é um termo só, nos dois idiomas', () => {
    expect(termosDoGabarito('Lá♯')).toEqual(['nota-la-s']);
    expect(termosDoGabarito('A♯')).toEqual(['nota-la-s']);
    expect(VOCABULARIO['nota-la-s'].en).toBe('A-sharp');
    expect(VOCABULARIO['nota-mi-b'].en).toBe('E-flat');
    // E o acidente sozinho sobrevive, porque o grau alterado precisa dele: "três bemol".
    expect(termosDoGabarito('♭3')).toEqual(['num-3', 'bemol']);
  });

  /**
   * ⚠️ **Toda qualidade de acorde precisa de pronúncia, e nenhuma pronúncia pode sobrar.**
   *
   * Os dois lados já estavam errados quando este teste nasceu: faltavam `7M(#11)` e `m7b5(9)` — que
   * apareciam mudos no `tonica-de-ouvido` —, e sobravam `7(b5)` e `7(#5)`, que eu inventei e que não
   * existem no catálogo: dois arquivos gerados que ninguém tocaria nunca.
   */
  it('cada qualidade de acorde tem pronúncia, e nenhuma pronúncia é órfã', () => {
    const ids = Object.keys(CHORDS);
    for (const id of ids) expect(VOCABULARIO[`acorde-${id}`], `sem pronúncia: ${id}`).toBeDefined();
    const orfas = TERMOS.filter(t => t.startsWith('acorde-') && !ids.includes(t.slice('acorde-'.length)));
    expect(orfas, `pronúncia sem acorde: ${orfas.join(', ')}`).toEqual([]);
  });

  /**
   * **O orçamento mudou de razão, não só de número.**
   *
   * O limite era 200, justificado por "menos de 1 MB por idioma". Essa justificativa caiu em 11/12,
   * quando ele ouviu no celular e pediu **frase inteira** onde o conjunto é fechado: as frases
   * custam arquivos e compram prosódia, e o teto virou o do conjunto fechado, não o do peso.
   *
   * 300 é onde o conjunto fechado acaba: doze intervalos compostos e as notas com oitava das
   * oitavas 1 a 5. Passar disso significa que alguém começou a gravar **combinatória** como frase —
   * e aí não é um arquivo a mais, são milhares. É o que este número guarda.
   */
  it('cabe no conjunto fechado: menos de 300 arquivos por idioma', () => {
    expect(TERMOS.length).toBeLessThan(300);
  });

  /**
   * ⚠️ **A frase ganha, mas a composição tem de continuar existindo.** Uma nota fora da faixa
   * gravada (oitava 6, dobrado sustenido) não pode ficar muda — ela se monta por palavras, como
   * antes. Sem esse recuo, acrescentar uma região ao app criaria silêncio.
   */
  it('a frase inteira ganha, e a composição é o recuo', () => {
    expect(termosDoGabarito('3ª maior')).toEqual(['frase-iv-4']);
    expect(termosDoGabarito('Lá♯2')).toEqual(['frase-nota-la-s-2']);
    // fora da faixa gravada: monta
    expect(termosDoGabarito('Lá♯8')).toEqual(['nota-la-s', 'num-8']);
    expect(termosDoGabarito('Dó♯♯3')).toEqual(['nota-do-ss', 'num-3']);
    // e a frase casa NO MEIO do gabarito, não só no todo
    expect(termosDoGabarito('Dó3  ·  1')).toEqual(['frase-nota-do-3', 'num-1']);
  });

  /** As palavras da frase são as mesmas da composição — gravadas de uma vez, não reescritas. */
  it('o texto da frase é a junção exata dos termos que ela substitui', () => {
    expect(VOCABULARIO['frase-iv-4'].pt).toBe(`${VOCABULARIO['ord-3'].pt} ${VOCABULARIO['qual-maior'].pt}`);
    expect(VOCABULARIO['frase-iv-4'].en).toBe(`${VOCABULARIO['qual-maior'].en} ${VOCABULARIO['ord-3'].en}`);
    expect(VOCABULARIO['frase-nota-la-s-2'].pt).toBe(`${VOCABULARIO['nota-la-s'].pt} ${VOCABULARIO['num-2'].pt}`);
  });
});

describe('decompor um gabarito', () => {
  it.each([
    ['3ª maior', ['frase-iv-4']],
    ['5ª justa', ['frase-iv-7']],
    ['oitava justa', ['oitava', 'qual-justa']],
    ['uníssono justo', ['unissono', 'qual-justo']],
    ['Menor harmônica', ['escala-menor-harmonica']],
    ['Meio-diminuto', ['acorde-m7b5']],
    ['Lá♯2', ['frase-nota-la-s-2']],
    ['Mi♭', ['nota-mi-b']],
    ['4 3 2', ['num-4', 'num-3', 'num-2']],
  ])('%s', (texto, esperado) => {
    expect(termosDoGabarito(texto)).toEqual(esperado);
  });

  /**
   * ⚠️ **O acidente troca de lado entre a escrita e a fala**: escreve-se "♭3" e diz-se "terceiro
   * bemol". É o erro mais fácil de cometer neste arquivo, e por isso tem teste próprio.
   */
  it('num grau alterado, o acidente é dito DEPOIS do número', () => {
    expect(termosDoGabarito('♭3')).toEqual(['num-3', 'bemol']);
    expect(termosDoGabarito('♯4')).toEqual(['num-4', 'sustenido']);
  });

  it('o que não se sabe dizer devolve null, e não uma aproximação', () => {
    expect(termosDoGabarito('bidu')).toBeNull();
    expect(termosDoGabarito('')).toBeNull();
  });

  it('todo termo devolvido existe no vocabulário', () => {
    for (const t of termosDoGabarito('Lá♯2 · 3ª maior · Menor harmônica')!) {
      expect(VOCABULARIO[t], t).toBeDefined();
    }
  });
});

describe('toda fonte do mãos livres fala', () => {
  for (const conv of ['pt', 'en'] as const) {
    for (const id of FONTES) {
      it(`${id} (${conv})`, () => {
        const mudos = gabaritos(id, conv).filter(g => !dizivel(g));
        expect(mudos, `${mudos.length} gabarito(s) sem como dizer: ${mudos.slice(0, 6).join(' | ')}`).toEqual([]);
      });
    }
  }
});
