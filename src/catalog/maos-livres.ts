// Mãos livres: a pergunta soa algumas vezes, dá tempo de pensar, a resposta é dita, e o som volta
// uma última vez.
//
// **A pessoa nunca responde nada**: produz atividade, não evidência (`validation: ['none']`), e isso
// é esperado, não um defeito. É o que dá para fazer sem olhar e sem as mãos, com o celular no bolso.
//
// **Não é motor novo, e isso é o ponto.** Ele reaproveita os exercícios de ouvido que já existem:
// `make()` devolve o som **e a resposta por extenso** (`reveal`), que é exatamente o par de que um
// ciclo sem tela precisa.
//
// ## A mesa de mistura
//
// Até 09/12 havia seis "objetos" de conteúdo congelado — `intervalos` eram cinco intervalos subindo,
// e ponto. O Paulo pediu o contrário: *"ele possa configurar se vai ser intervalo melódico, quais
// intervalos melódicos vão ser, ou se vai ser uma mistura de intervalos melódicos e harmônicos, ou
// também escalas, ou acordes"*.
//
// Então uma fonte deixou de ser um objeto fixo e passou a ser **um exercício mais a configuração
// dele** — por atalho, que é um toque e já vem curado musicalmente, ou com o painel inteiro aberto
// para escolher intervalo por intervalo. Decisão dele em 08/12.
import type { Ctx, Question, SettingValue } from './types';

/**
 * **Uma fonte: um exercício de ouvido e a configuração com que ele é chamado.**
 *
 * `preset` guarda de qual atalho a configuração veio, e serve só à tela — para ela poder escrever
 * "Todos, melódicos (dó maior)" em vez de listar doze intervalos. Quem mexeu nos ajustes à mão perde
 * o `preset`, e está certo: aquela configuração já não é mais o atalho.
 */
export interface Fonte {
  itemId: string;
  preset?: string;
  settings: Record<string, SettingValue>;
}

/**
 * **Os itens que podem ser fonte**, e o critério é objetivo e medido: tem de soar, e **a voz tem de
 * saber dizer o gabarito**. Fonte que não fala cala no ônibus, que é o único lugar onde esta
 * ferramenta é usada.
 *
 * Varri os onze itens de ouvido gerando os gabaritos de todos os atalhos nos dois idiomas e
 * conferindo um por um contra o vocabulário da fala. **Onze passam** — todos os que soam.
 *
 * **`ouvido-campo` entrou em 09/12**, quando o Paulo aprovou a forma de dizer uma cifra romana em
 * voz alta: *"o terceiro grau, menor com sétima"*. Quem declara isso é o próprio item, pelo campo
 * `falado` da pergunta — ele já sabe a qualidade do acorde, e ensinar notação romana ao decompositor
 * da fala seria motor duplicado.
 *
 * O único que segue fora é o `ritmo-ouvido`, e por outro motivo: ele não produz altura nenhuma, e o
 * gabarito dele não é um nome que se diga.
 *
 * `fala.test.ts` trava esta lista: acrescentar um item aqui e ele passa a ser exigido como dizível.
 */
export const ITENS_DE_FONTE: readonly string[] = [
  'ouvido-intervalo', 'ouvido-intervalo-harmonico', 'ouvido-acorde', 'ouvido-escala',
  'ouvido-celulas', 'ouvido-tecla', 'tonica-de-ouvido', 'nota-comum',
  'melodia-de-ouvido', 'reconhecer-padroes-escala', 'ouvido-campo',
];

/**
 * **Os seis objetos antigos**, que viram fontes sugeridas.
 *
 * Eles não são legado a tolerar: são um bom ponto de partida, e são o que as rotinas já salvas
 * pedem — a "De bolso" do `doTime.ts` cita `objetos: ['intervalos', 'acordes']`, e quebrar isso
 * apagaria rotina de alguém. `fontesDeObjetos` é a ponte.
 */
export const SUGERIDAS: Record<string, Fonte> = {
  intervalos: { itemId: 'ouvido-intervalo', settings: { intervalos: ['3', '4', '5', '7', '12'], direcao: 'sobe' } },
  acordes: { itemId: 'ouvido-acorde', settings: { tipos: ['maior', 'menor', '7M', '7', 'm7'], arpejo: true, duracao: 2 } },
  escalas: { itemId: 'ouvido-escala', settings: { tipos: ['maior', 'menor', 'menor-harmonica'], direcao: 'sobe' } },
  modos: { itemId: 'ouvido-escala', settings: { tipos: ['dorico', 'frigio', 'lidio', 'mixolidio', 'locrio'], direcao: 'sobe' } },
  graus: { itemId: 'ouvido-celulas', settings: { escala: 'maior', tamanho: '3' } },
  notas: { itemId: 'ouvido-tecla', settings: { referencia: true, pretas: false } },
};

export const OBJETOS_DE_BOLSO = Object.keys(SUGERIDAS);

/**
 * **De qual sugestão esta fonte veio**, ou `null` se ela não é nenhuma delas.
 *
 * Existe por causa de uma legenda que mentia: a tela escrevia "ajustado à mão" na fonte inicial,
 * porque ela tem ajustes e não tem atalho — mas ninguém ajustou nada, é a configuração sugerida. A
 * comparação é por conteúdo, e não por marca guardada, para sobreviver à ida e volta pela string.
 */
export function sugestaoDe(f: Fonte): string | null {
  const igual = (a: SettingValue | undefined, b: SettingValue | undefined) =>
    Array.isArray(a) && Array.isArray(b) ? a.length === b.length && a.every((x, i) => x === b[i]) : a === b;
  for (const [id, s] of Object.entries(SUGERIDAS)) {
    if (s.itemId !== f.itemId) continue;
    const chaves = new Set([...Object.keys(s.settings), ...Object.keys(f.settings)]);
    if ([...chaves].every(k => igual(s.settings[k], f.settings[k]))) return id;
  }
  return null;
}

/** As fontes de uma lista de objetos antigos. Mantém rotina salva funcionando. */
export const fontesDeObjetos = (objetos: readonly string[]): Fonte[] =>
  objetos.map(id => SUGERIDAS[id]).filter(Boolean);

/* ------------------------------------------------------------------ *
 * Guardar uma fonte numa chave rasa
 * ------------------------------------------------------------------ */

/**
 * **Uma fonte cabe numa string**, e isso não é preferência: o tipo que guarda ajustes é raso
 * (`string | string[] | boolean | number`), e uma mesa é uma *lista de exercício com ajustes*. Então
 * a lista de fontes é um `string[]`, com cada fonte codificada.
 *
 * Duas formas, e a curta é a comum:
 *
 * - `ouvido-intervalo@melodicos` — um atalho, que é o caso de quase toda fonte
 * - `ouvido-intervalo|{"intervalos":["3","4"]}` — ajustes à mão
 *
 * **Os ajustes vão em JSON de propósito.** A alternativa — `?chave=valor` — seria mais curta, mas
 * exigiria consultar o painel do item para saber se `"3"` é texto, lista de um ou número, e este
 * módulo não conhece o catálogo. JSON carrega o tipo consigo.
 *
 * ⚠️ **O custo aparece onde a pessoa vê:** rotina viaja dentro de um link, e o app já tem a mensagem
 * *"esta rotina é grande demais para caber num link"*. Uma fonte por atalho custa ~30 caracteres;
 * uma com os doze intervalos escolhidos à mão custa ~120. Cinco fontes ajustadas à mão é da ordem de
 * 600 caracteres — ainda cabe, mas é o que vai empurrar aquele limite primeiro.
 */
export function codificarFonte(f: Fonte): string {
  if (f.preset) return `${f.itemId}@${f.preset}`;
  return `${f.itemId}|${JSON.stringify(f.settings)}`;
}

export function decodificarFonte(bruto: string): Fonte | null {
  const comAtalho = /^([\w-]+)@([\w-]+)$/.exec(bruto);
  if (comAtalho) return { itemId: comAtalho[1], preset: comAtalho[2], settings: {} };
  const i = bruto.indexOf('|');
  if (i < 0) {
    // Só o id: o item com os padrões dele. É a forma mais curta que existe.
    return /^[\w-]+$/.test(bruto) ? { itemId: bruto, settings: {} } : null;
  }
  try {
    const settings = JSON.parse(bruto.slice(i + 1)) as Record<string, SettingValue>;
    if (!settings || typeof settings !== 'object' || Array.isArray(settings)) return null;
    return { itemId: bruto.slice(0, i), settings };
  } catch {
    return null;
  }
}

/** As fontes guardadas numa configuração, com recuo para os objetos antigos. */
export function fontesDosSettings(settings: Record<string, SettingValue> | undefined): Fonte[] {
  const guardadas = settings?.fontes;
  if (Array.isArray(guardadas) && guardadas.length) {
    return guardadas.map(String).map(decodificarFonte).filter((f): f is Fonte => !!f)
      .filter(f => ITENS_DE_FONTE.includes(f.itemId));
  }
  const antigas = settings?.objetos;
  if (Array.isArray(antigas) && antigas.length) return fontesDeObjetos(antigas.map(String));
  return fontesDeObjetos(['intervalos']);
}

/* ------------------------------------------------------------------ *
 * O ciclo
 * ------------------------------------------------------------------ */

/** Quanto tempo a pessoa tem para pensar, em segundos. Ajustável porque ninguém pensa no mesmo ritmo. */
export const PENSAR = { min: 2, max: 20, padrao: 6 };

/**
 * **Quantas vezes a pergunta soa**, e o intervalo entre as repetições.
 *
 * Os dois são pedido dele, com os números dele: *"que soe umas 3 vezes, um número configurável de
 * vezes"* e *"2 segundos entre cada repetição é uma boa"*. As notas são **idênticas** nas
 * repetições — repetir igual é o que fixa o som na memória; variar a altura seria outro exercício.
 */
export const REPETICOES = { min: 1, max: 5, padrao: 3 };
export const ENTRE = { min: 0.5, max: 4, padrao: 2 };

/**
 * Como a resposta chega. O padrão é `ambos`, e nessa ordem: **diz o nome, e o som volta uma última
 * vez** — decisão dele em 08/12, para você ouvir o som já sabendo o que é. É o ciclo do Tim Collins,
 * e é o que torna o exercício autossuficiente sem tela.
 */
export type Anuncio = 'voz' | 'repetir' | 'ambos';

export interface Passo {
  /** O item de onde a pergunta veio, para a tela e para a tela de bloqueio. */
  itemId: string;
  pergunta: Question;
  /** A resposta por extenso, para ser dita. É o `reveal` do próprio exercício. */
  resposta: string;
}

/**
 * Um passo do ciclo: sorteia uma fonte entre as escolhidas e gera a pergunta.
 *
 * `fazer` é injetado porque este módulo **não importa o catálogo** — quem chama passa o `make` do
 * item. Sem isso haveria um ciclo de import, e o teste precisaria do catálogo inteiro para rodar.
 */
export function proximoPasso(
  fontes: readonly Fonte[],
  fazer: (itemId: string, settings: Record<string, SettingValue>) => Question,
  ctx: Pick<Ctx, 't'>,
  random = Math.random,
): Passo | null {
  void ctx;
  if (fontes.length === 0) return null;
  const f = fontes[Math.floor(random() * fontes.length) % fontes.length];
  const pergunta = fazer(f.itemId, f.settings);
  // `falado` quando o item declara um, porque há revelação que o olho lê e a voz não (`iii7`).
  return { itemId: f.itemId, pergunta, resposta: pergunta.falado ?? pergunta.reveal };
}

/**
 * Quanto dura um passo, em segundos: as repetições com as pausas entre elas, o tempo de pensar, e o
 * anúncio.
 *
 * Serve ao ciclo e ao teste. Não é precisão de relógio de áudio — é a conta que diz se uma sessão de
 * 10 minutos entrega 30 perguntas ou 8, que é o que a pessoa sente.
 */
export function duracaoDoPasso(
  segundosDoSom: number,
  { pensar = PENSAR.padrao, repeticoes = REPETICOES.padrao, entre = ENTRE.padrao, anuncio = 'ambos' as Anuncio } = {},
) {
  const soando = segundosDoSom * repeticoes + entre * Math.max(0, repeticoes - 1);
  // A fala leva ~1,5 s num nome curto; o som de volta leva o que o som leva.
  const dito = anuncio === 'repetir' ? 0 : 1.5;
  const devolta = anuncio === 'voz' ? 0 : segundosDoSom;
  return soando + pensar + dito + devolta;
}
