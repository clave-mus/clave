// As oito portas por objetivo (decisão 20), com os textos da decisão 79.
//
// **Uma porta é uma pergunta que a pessoa se faz, não uma categoria do app.** Ela não é módulo (o
// módulo diz onde o item mora), não é etiqueta de habilidade (a etiqueta diz o que o item testa) e
// não é contexto. É a frase "o que eu quero conseguir" ligada aos itens que servem àquilo — e o
// mesmo item serve a várias portas, de propósito: "qual acorde é esse?" é leitura **e** harmonia.
//
// A regra da decisão 20: **uma porta só existe se tiver pelo menos 4 itens atrás dela.** Há teste.
//
// **Este arquivo não importa o catálogo, de propósito.** O estado guardado (`state/migrate.ts`) precisa
// de `PORTA_IDS` para limpar objetivos antigos, e o catálogo alcança o estado — importar daqui fecharia
// um ciclo que quebra a inicialização em silêncio. É o mesmo motivo de `catalog/registro.ts` existir.
// O que precisa do catálogo mora em `portasView.ts`.
//
// **Nenhum texto diz nada sobre quem a pessoa é** (decisão 11 aplicada ao texto): todos dizem o que
// há atrás da porta. Os nove textos estão em `src/i18n/content.*.ts`, nos dois idiomas.

/**
 * A nona entrada (`comecar`) **não é uma porta por objetivo**: é a saída para quem não sabe escolher.
 * Fica aqui porque aparece na mesma lista, e é por isso que ela é a única sem itens.
 *
 * Ela levava ao **nivelamento** da decisão 22 — um diagnóstico por objetivo que nunca foi construído, e
 * que **morreu na decisão 112** (16/12/2026). Hoje leva ao **Caminho**, que responde a mesma pergunta
 * ("por onde eu começo") sem medir ninguém. O campo se chamava `diagnostico` e passou a mentir.
 */
export const PORTA_IDS = [
  'notas-no-instrumento', 'ouvido', 'harmonia', 'teoria', 'leitura', 'ritmo', 'tecnica', 'improviso', 'comecar',
] as const;
export type PortaId = (typeof PORTA_IDS)[number];

export interface Porta {
  id: PortaId;
  /** Itens de catálogo atrás da porta. Vazio só em `comecar`. */
  itens: string[];
  /** A porta carro-chefe (decisão 20). Uma só. */
  destaque?: boolean;
  /** Leva ao Caminho em vez de listar itens (decisões 111 e 112). */
  levaAoCaminho?: boolean;
  /**
   * Abaixo do mínimo de 4 itens da decisão 20, **por ora** — a revisão de 04/11 (`P7`) tirou os
   * itens de teoria, e isso esvaziou esta porta. O Paulo decidiu deixar assim enquanto não decide o
   * destino (completar com outros itens, ou fundir/remover a porta). Sem este campo o teste da
   * regra dos 4 falha de propósito — é para não apodrecer em silêncio como as outras portas.
   */
  abaixoDoMinimoPorOra?: true;
}

export const PORTAS: readonly Porta[] = [
  {
    id: 'notas-no-instrumento', destaque: true,
    // "Saber onde cada nota está, sem procurar": o braço e o teclado, nomear e achar.
    itens: ['nota-no-instrumento', 'mapa-do-braco', 'intervalo-no-instrumento', 'acorde-no-instrumento', 'no-instrumento', 'ouvido-tecla'],
  },
  {
    id: 'ouvido',
    // Tudo o que tem etiqueta `ear.*`, mais o ambiente de cantar/tocar com referência.
    itens: ['ouvido-intervalo', 'ouvido-intervalo-harmonico', 'ouvido-acorde', 'tonica-de-ouvido', 'nota-comum', 'ouvido-campo', 'baixo-de-ouvido', 'melodia-de-ouvido', 'ouvido-escala', 'ouvido-celulas', 'ouvido-tecla', 'ritmo-ouvido', 'maos-livres', 'relacoes-melodia-harmonia', 'backing'],
  },
  {
    id: 'harmonia',
    // "Campo harmônico, cifras e condução": os acordes em todas as superfícies, e a harmonia tocando.
    // Deixou de estar abaixo do mínimo em 07/11, quando "Relações entre melodia e harmonia" entrou:
    // são quatro, e a exceção da decisão 20 não é mais necessária aqui.
    // 👤 `baixo-de-ouvido` entrou nas duas portas em 16/12. **Proposta minha, não curadoria dele:**
    // é função harmônica (o baixo define a inversão) e é de ouvido. Está em `decisoes-provisorias.md`.
    itens: ['backing', 'ouvido-acorde', 'ouvido-campo', 'baixo-de-ouvido', 'acorde-no-instrumento', 'relacoes-melodia-harmonia'],
  },
  {
    id: 'teoria',
    // "Os nomes e as razões": o que tem etiqueta `theory.*` — nomear, não executar.
    //
    // ⚠️ **A exceção `abaixoDoMinimoPorOra` saiu em 18/12**, com o `soletrar-acorde`: a porta voltou a
    // ter os quatro itens que a decisão 20 pede. Ela estava marcada desde que a revisão de 04/11
    // (`P7`) levou os quatro itens de teoria embora — e era para ser temporária, não permanente.
    itens: ['teoria-intervalos', 'soletrar-acorde', 'intervalo-na-pauta', 'acorde-na-pauta'],
  },
  {
    id: 'leitura',
    // "Da nota escrita ao som": tudo com etiqueta `notation.*`, altura e ritmo.
    itens: ['nota-na-pauta', 'intervalo-na-pauta', 'acorde-na-pauta', 'pauta-escala', 'pauta-armadura', 'leitura', 'ritmo', 'tocar-o-que-esta-escrito'],
  },
  {
    id: 'ritmo',
    // "Subdivisão, leitura rítmica e tocar no tempo".
    itens: ['ritmo-ouvido', 'ritmo', 'metronomo', 'deslocamento-ritmico', 'acento-deslocado', 'subdivisao-alternada'],
  },
  {
    id: 'tecnica',
    // Entra sabendo que enche depois — é o que a decisão 20 diz dela, textualmente.
    itens: ['tecnica', 'metronomo', 'acento-deslocado', 'subdivisao-alternada'],
  },
  {
    id: 'improviso',
    // "O que prepara o improviso: escalas, arpejos, notas-alvo e vocabulário". Não há exercício de
    // improvisar, e o rótulo da porta é "Improvisar e solar" de propósito (decisão 80).
    itens: ['ouvido-celulas', 'explorar-padroes-escala', 'reconhecer-padroes-escala', 'ouvido-escala', 'pauta-escala', 'escala-no-instrumento', 'backing', 'nota-no-instrumento'],
  },
  { id: 'comecar', itens: [], levaAoCaminho: true },
];

export const portaPorId = (id: string) => PORTAS.find(p => p.id === id);

/** Em quantas portas um item aparece. Zero é o sinal de item sem porta — há teste. */
export const portasDoItem = (itemId: string) => PORTAS.filter(p => p.itens.includes(itemId)).map(p => p.id);
