// A mesa de mistura e o ciclo sem tela.
//
// O que importa travar: uma fonte é **exercício + ajustes** e aponta para um exercício que existe;
// toda fonte **soa** (sem som não há pergunta para quem não olha); a resposta que a voz vai dizer é a
// mesma que o exercício daria por escrito; e **rotina já salva continua funcionando**, que é o único
// jeito de a mesa não apagar o que a pessoa montou antes dela existir.
import { describe, expect, it } from 'vitest';
import { EXERCISES } from './catalog';
import { isSeries, type Ctx, type Question, type SettingValue } from './types';
import { resolveParams } from './params';
import { translate, type MessageKey, type Vars } from '../i18n';
import {
  codificarFonte, decodificarFonte, duracaoDoPasso, ENTRE, fontesDeObjetos, fontesDosSettings,
  ITENS_DE_FONTE, OBJETOS_DE_BOLSO, PENSAR, proximoPasso, REPETICOES, SUGERIDAS, type Fonte,
} from './maos-livres';

const ctx: Ctx = {
  naming: 'pt', conv: 'pt', t: (k: MessageKey, v?: Vars) => translate('pt', k, v),
  params: resolveParams('baixo', {}),
};
const item = (id: string) => EXERCISES.filter(isSeries).find(e => e.id === id);
const fazer = (itemId: string, settings: Record<string, SettingValue>): Question => {
  const ex = item(itemId)!;
  return ex.make({ ...ex.defaults, ...settings }, ctx);
};
const fonteDe = (id: string): Fonte => SUGERIDAS[id];

describe('os itens que podem ser fonte', () => {
  it('todos existem, são de ouvido, e são séries', () => {
    for (const id of ITENS_DE_FONTE) {
      const ex = item(id);
      expect(ex, id).toBeDefined();
      expect(ex!.primaryModule, id).toBe('ouvido');
    }
  });

  /**
   * **Sem som não há pergunta** para quem não olha a tela. É o requisito que exclui o `ritmo-ouvido`
   * — ele não produz altura nenhuma.
   */
  it('toda fonte toca alguma coisa', () => {
    for (const id of ITENS_DE_FONTE) {
      const ex = item(id)!;
      const q = ex.make({ ...ex.defaults }, ctx);
      expect(q.sound?.groups.some(g => g.length), id).toBe(true);
    }
  });

  it('e toda fonte dá a resposta por extenso: é o que será dito em voz alta', () => {
    for (const id of ITENS_DE_FONTE) {
      const ex = item(id)!;
      expect(ex.make({ ...ex.defaults }, ctx).reveal.trim(), id).not.toBe('');
    }
  });

  /** O item que ele pediu primeiro, e que a mesa só passou a oferecer em 09/12. */
  it('o intervalo harmônico está entre as fontes', () => {
    expect(ITENS_DE_FONTE).toContain('ouvido-intervalo-harmonico');
  });
});

describe('as fontes sugeridas', () => {
  it('apontam para exercícios que existem e geram pergunta', () => {
    for (const [id, f] of Object.entries(SUGERIDAS)) {
      expect(item(f.itemId), `${id} → ${f.itemId}`).toBeDefined();
      expect(ITENS_DE_FONTE, `${id} → ${f.itemId}`).toContain(f.itemId);
      expect(() => fazer(f.itemId, f.settings), id).not.toThrow();
    }
  });

  // É a decisão 15 em miniatura: escalas e modos são o MESMO exercício com configurações diferentes.
  it('escalas e modos vêm do mesmo exercício, com listas diferentes', () => {
    expect(SUGERIDAS.modos.itemId).toBe(SUGERIDAS.escalas.itemId);
    expect(SUGERIDAS.modos.settings).not.toEqual(SUGERIDAS.escalas.settings);
  });

  it('cada sugestão tem nome nos dois idiomas', () => {
    for (const id of OBJETOS_DE_BOLSO) {
      for (const loc of ['pt', 'en'] as const) {
        expect(translate(loc, `handsfree.obj_${id}` as MessageKey).trim(), `${loc}:${id}`).not.toBe('');
      }
    }
  });
});

/**
 * **Guardar uma fonte numa chave rasa.** O tipo que guarda ajustes é `string | string[] | boolean |
 * number`, e uma mesa é uma lista de exercício com ajustes — então cada fonte vira uma string.
 */
describe('codificar e decodificar', () => {
  it('ida e volta, com atalho', () => {
    const f: Fonte = { itemId: 'ouvido-intervalo', preset: 'melodicos', settings: {} };
    expect(decodificarFonte(codificarFonte(f))).toEqual(f);
  });

  it('ida e volta, com ajustes à mão — e os TIPOS sobrevivem', () => {
    const f: Fonte = {
      itemId: 'ouvido-intervalo',
      settings: { intervalos: ['3', '4'], direcao: 'sobe', comTonica: true, notas: 2 },
    };
    const volta = decodificarFonte(codificarFonte(f))!;
    expect(volta).toEqual(f);
    // É por isso que os ajustes vão em JSON: `?intervalos=3,4` perderia a lista, o booleano e o número.
    expect(Array.isArray(volta.settings.intervalos)).toBe(true);
    expect(volta.settings.comTonica).toBe(true);
    expect(volta.settings.notas).toBe(2);
  });

  it('só o id também vale: é a forma mais curta', () => {
    expect(decodificarFonte('ouvido-acorde')).toEqual({ itemId: 'ouvido-acorde', settings: {} });
  });

  it('lixo devolve null em vez de uma fonte pela metade', () => {
    expect(decodificarFonte('')).toBeNull();
    expect(decodificarFonte('ouvido-acorde|{isso não é json')).toBeNull();
    expect(decodificarFonte('ouvido-acorde|[1,2]')).toBeNull();
  });

  /**
   * ⚠️ **A conta que vale lembrar**: rotina viaja dentro de um link, e o app já avisa quando uma não
   * cabe. Uma fonte por atalho é curta; uma ajustada à mão é umas quatro vezes maior.
   */
  it('o atalho é muito mais curto que os ajustes à mão', () => {
    const atalho = codificarFonte({ itemId: 'ouvido-intervalo', preset: 'melodicos', settings: {} });
    const mao = codificarFonte({
      itemId: 'ouvido-intervalo',
      settings: { intervalos: ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12'], direcao: 'sobe' },
    });
    expect(atalho.length).toBeLessThan(40);
    expect(mao.length).toBeGreaterThan(atalho.length * 2);
  });
});

/**
 * **Rotina já salva continua funcionando.** A "De bolso" do `doTime.ts` pede
 * `objetos: ['intervalos', 'acordes']`, e havia rotinas no navegador dele com essa forma. Ler só
 * `fontes` apagaria tudo isso em silêncio.
 */
describe('o recuo para os seis objetos antigos', () => {
  it('objetos antigos viram fontes', () => {
    const fs = fontesDosSettings({ objetos: ['intervalos', 'acordes'] });
    expect(fs.map(f => f.itemId)).toEqual(['ouvido-intervalo', 'ouvido-acorde']);
  });

  it('`fontes` tem precedência quando as duas formas estão guardadas', () => {
    const fs = fontesDosSettings({ fontes: ['ouvido-escala@todas'], objetos: ['intervalos'] });
    expect(fs).toEqual([{ itemId: 'ouvido-escala', preset: 'todas', settings: {} }]);
  });

  it('sem nada guardado, começa com uma fonte — não vazia', () => {
    expect(fontesDosSettings(undefined)).toHaveLength(1);
    expect(fontesDosSettings({})).toHaveLength(1);
  });

  /**
   * O exemplo era `ouvido-campo` até ele ganhar fala, em 09/12. Agora o item que sobra de fora é o
   * `ritmo-ouvido`, e por outro motivo: ele não produz altura nenhuma, e o gabarito dele não é um
   * nome que se diga.
   */
  it('fonte apontando para item que não pode ser fonte é descartada', () => {
    expect(fontesDosSettings({ fontes: ['ritmo-ouvido', 'ouvido-acorde'] }))
      .toEqual([{ itemId: 'ouvido-acorde', settings: {} }]);
  });

  it('objeto antigo que não existe mais é ignorado sem explodir', () => {
    expect(fontesDeObjetos(['intervalos', 'inexistente'])).toHaveLength(1);
  });
});

describe('o passo', () => {
  it('sorteia entre as fontes escolhidas, e só entre elas', () => {
    const fs = [fonteDe('intervalos'), fonteDe('acordes')];
    for (let i = 0; i < 40; i++) {
      const p = proximoPasso(fs, fazer, ctx)!;
      expect(['ouvido-intervalo', 'ouvido-acorde']).toContain(p.itemId);
    }
  });

  it('a resposta do passo é o `reveal` da pergunta — não há segunda fonte de verdade', () => {
    const p = proximoPasso([fonteDe('intervalos')], fazer, ctx)!;
    expect(p.resposta).toBe(p.pergunta.reveal);
  });

  it('sem fonte, devolve null — a tela mostra o aviso em vez de rodar vazia', () => {
    expect(proximoPasso([], fazer, ctx)).toBeNull();
  });

  it('com o sorteio no limite, não estoura o índice', () => {
    const todas = OBJETOS_DE_BOLSO.map(fonteDe);
    expect(proximoPasso(todas, fazer, ctx, () => 0.999999)).not.toBeNull();
    expect(proximoPasso(todas, fazer, ctx, () => 0)!.itemId).toBe('ouvido-intervalo');
  });
});

describe('a conta do tempo', () => {
  // Não é precisão de relógio de áudio: é o que diz se dez minutos entregam 30 perguntas ou 8.
  it('o anúncio em voz custa menos que repetir o som', () => {
    const base = { pensar: 6, repeticoes: 1, entre: 2 } as const;
    expect(duracaoDoPasso(3, { ...base, anuncio: 'voz' })).toBeLessThan(duracaoDoPasso(3, { ...base, anuncio: 'repetir' }));
    expect(duracaoDoPasso(3, { ...base, anuncio: 'ambos' })).toBeGreaterThan(duracaoDoPasso(3, { ...base, anuncio: 'repetir' }));
  });

  it('o tempo de pensar entra inteiro na conta', () => {
    expect(duracaoDoPasso(3, { pensar: 10 }) - duracaoDoPasso(3, { pensar: 4 })).toBe(6);
  });

  /** As repetições dele: três vezes, com dois segundos entre elas. */
  it('cada repetição custa o som mais a pausa, e a última não tem pausa depois', () => {
    const uma = duracaoDoPasso(2, { repeticoes: 1, entre: 2 });
    const tres = duracaoDoPasso(2, { repeticoes: 3, entre: 2 });
    // duas repetições a mais = 2 sons (4 s) + 2 pausas (4 s)
    expect(tres - uma).toBe(8);
  });

  it('os padrões estão dentro dos limites que a tela oferece', () => {
    for (const [nome, f, padrao] of [
      ['pensar', PENSAR, PENSAR.padrao], ['repetições', REPETICOES, REPETICOES.padrao], ['entre', ENTRE, ENTRE.padrao],
    ] as const) {
      expect(padrao, nome).toBeGreaterThanOrEqual(f.min);
      expect(padrao, nome).toBeLessThanOrEqual(f.max);
    }
  });
});
