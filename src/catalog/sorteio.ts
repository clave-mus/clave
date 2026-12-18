/**
 * Sorteio anti-repetição, genérico (`OR-ouvido-relativo.md`, §3.1). A regra é do Paulo: *"nunca a
 * mesma nota duas vezes seguidas, e variar passando por várias, mas com alguma repetição para não
 * ser um shuffle perfeito"*.
 *
 * ## Por que no Player, e não em cada item
 *
 * Toda pergunta nasce num ponto só — o `make` do Player. Em vez de reescrever o sorteio de cada
 * item (cada um sorteia de um jeito: tipo, nota, posição…), o Player faz **amostragem com
 * rejeição sobre a RESPOSTA**: o item gera uniforme como sempre, e a pergunta é aceita com
 * probabilidade igual ao peso da resposta — 0 se ela acabou de sair, subindo a cada rodada. O
 * resultado é exatamente a distribuição com peso que o §3.1 pede, e nenhum item sabe que existe.
 *
 * ## O peso
 *
 * idade 1 (saiu na rodada passada) → 0 · idade 2 → ½ · idade 3 → ¾ · idade 4 → ⅞ … nunca vista → 1.
 * O zero na idade 1 é a regra "nunca duas vezes seguidas"; a subida rápida é o "com alguma
 * repetição" — um shuffle perfeito daria peso 0 até a lista inteira passar.
 *
 * Com o pool minúsculo (duas opções) ou único, as tentativas se esgotam e a última vale: recusar
 * seria pior que repetir — pergunta sempre sai.
 */
import type { Expected, Question } from './types';

/** A identidade da resposta, para efeito de repetição — duas grafias diferentes são respostas diferentes. */
export function assinatura(e: Expected): string {
  switch (e.kind) {
    case 'option': return `o:${e.id}`;
    case 'pitchClass': return `pc:${e.pc}`;
    case 'pitch': return `p:${e.midi}`;
    case 'spelled': return `s:${e.letter}.${e.acc}.${e.oct ?? ''}`;
    case 'chord': return `c:${e.root}.${e.quality}`;
    // A pergunta é o MODO, não um desenho: duas rodadas do mesmo modo são a mesma pergunta, e o
    // anti-eco tem de saber disso.
    case 'digitacao': return `d:${e.familia}.${e.grau}.${e.tonica.letter}.${e.tonica.acc}`;
    // Contorno: a assinatura é o conjunto de alturas, com a ordem quando ela importa.
    case 'contorno': return `k:${(e.ordenada === false ? [...e.midis].sort((a, b) => a - b) : e.midis).join(',')}`;
    // Posição: o conjunto de lugares aceitos. Duas perguntas que pedem o mesmo lugar são a mesma.
    case 'posicao': return `x:${e.posicoes.map(p => `${p.corda}.${p.casa}`).sort().join(',')}`;
  }
}

/** O peso de sair de novo, pela idade (1 = rodada passada). `null` é nunca vista. */
export const pesoDaIdade = (idade: number | null): number => (idade === null ? 1 : 1 - 2 ** (1 - idade));

/**
 * **A curva apertada, para itens de instrumento** — decisão dele em 30/11, depois de medir.
 *
 * Ele pediu "alguma espécie de shuffle" no `nota-no-instrumento`, e medir mostrou que o mecanismo
 * já existia e já cumpria a regra dele de 10/11 (*"nunca a mesma nota duas vezes seguidas... mas
 * com alguma repetição para não ser um shuffle perfeito"*): nota repetida seguida, 0 em 599. O que
 * incomodava estava uma casa adiante — **em cada 12 rodadas saíam 8,5 notas distintas de 12**.
 *
 * A curva apertada zera também a **idade 2**: a nota não volta nas duas rodadas seguintes. Ele foi
 * explícito sobre o limite: *"pode apertar a curva só até idade 2. não 3"* — a idade 3 continua em
 * ¾, e é ela que mantém a repetição que ele quis preservar.
 *
 * ⚠️ **Não é global.** Num exercício de ouvido, reencontrar a mesma coisa cedo é parte do treino;
 * num de braço, com pool de doze notas, é só tédio. Quem quiser declara `antiEcoForte`.
 */
export const pesoApertado = (idade: number | null): number => (idade !== null && idade <= 2 ? 0 : pesoDaIdade(idade));

/** Quantas rodadas a memória alcança. Além disso o peso já passa de 0,98 — não vale a conta. */
const MEMORIA = 6;
const TENTATIVAS = 8;

// Por item, as assinaturas recentes — a mais nova no fim. Vive no módulo de propósito: sobrevive
// ao Player desmontar (trocar de etapa numa rotina e voltar) e morre com a aba, que é o alcance
// certo para "saiu há pouco".
const HISTORICO = new Map<string, string[]>();

/** Só para teste: esquecer um item (ou tudo). */
export function esquecerSorteio(chave?: string) {
  if (chave === undefined) HISTORICO.clear(); else HISTORICO.delete(chave);
}

/**
 * ⚠️ **Na autoavaliação, o gabarito não identifica a pergunta** — e sem isto o anti-eco era inerte
 * em dez itens.
 *
 * Numa pergunta de autoavaliação o `expected` é sempre `{ kind: 'option', id: 'facil' }`: quem julga
 * é a pessoa, então não há resposta a conferir. Com a assinatura constante, `lastIndexOf` achava a
 * pergunta anterior **sempre**, o peso dava quase zero, e o laço sorteava oito vezes para no fim
 * devolver qualquer uma — gastando trabalho e não evitando eco nenhum.
 *
 * Foi o que o Paulo relatou em 17/12 na "Nota em várias funções": *"mesmo enunciado repetindo várias
 * vezes"*. Medido: com os atalhos dele o espaço tem de 4 a 12 perguntas (o atalho `so-fundamental`
 * tem **quatro**), então repetir é inevitável — mas repetir **em seguida** não era.
 *
 * O recuo é a revelação, que é justamente o texto que identifica a pergunta para quem estuda. Só dez
 * itens mudam de comportamento, e todos para melhor; quem tem resposta conferível segue como antes.
 */
const assinaturaPadrao = (q: Question): string =>
  (q.surface.kind === 'autoavaliacao' && q.reveal ? `rev:${q.reveal}` : assinatura(q.expected));

/**
 * Gera uma pergunta evitando resposta recém-saída. `rnd` é injetável para o teste ser
 * determinístico, como em `amostrasDeCorda`.
 */
export function sortearSemEco(
  chave: string, gerar: () => Question, rnd: () => number = Math.random,
  /**
   * Como identificar a pergunta, quando a resposta não a identifica (`CatalogItem.assinatura`).
   *
   * Entrou em 13/11 com o `mapa-do-braco`: ali a resposta são as notas do arpejo e a **pergunta**
   * são as posições no braço, então duas perguntas bem diferentes têm a mesma assinatura de
   * resposta. Sem isto o item precisaria da sua própria memória, duplicando este mecanismo.
   */
  assinar: (q: Question) => string = assinaturaPadrao,
  /** Com `true`, a nota não volta nas DUAS rodadas seguintes — ver `pesoApertado`. */
  apertado = false,
): Question {
  const peso = apertado ? pesoApertado : pesoDaIdade;
  const recentes = HISTORICO.get(chave) ?? [];
  let q = gerar();
  for (let t = 1; t < TENTATIVAS; t++) {
    const pos = recentes.lastIndexOf(assinar(q));
    const idade = pos === -1 ? null : recentes.length - pos;
    if (rnd() < peso(idade)) break;
    q = gerar();
  }
  HISTORICO.set(chave, [...recentes, assinar(q)].slice(-MEMORIA));
  return q;
}
