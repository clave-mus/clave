// O Caminho (decisão 111): uma **ordem sugerida** sobre os atalhos que já existem.
//
// Não é trilha, não tranca, não classifica ninguém, e é **só de leitura** — quem quer a ordem dele
// usa "salvar numa rotina", que é o objeto para isso. Ver `docs/tarefas/CA-caminho.md`.
//
// **Este arquivo é só estrutura e ordem.** Nenhum texto mora aqui: nome de linha, de seção e a frase
// de cada passo ficam em `src/i18n/content.*.ts`, como todo conteúdo de estudo. E nenhum nó carrega
// configuração: um nó **aponta** para um atalho declarado no item, e é o item que diz o que aquele
// atalho faz. Settings escritos aqui criariam um segundo lugar onde configuração de exercício mora,
// e os testes de `presets.test.ts` valeriam só para um dos dois.
//
// A ordem foi desenhada com o Paulo em 15/12/2026, de baixo para cima a partir dos 88 atalhos de
// Ouvido que já existiam — ver a proposta aprovada e a razão de cada passo no conteúdo.
import { ITEMS } from './index';

/** Um nó: um item do catálogo **e** um atalho declarado nele. Nada mais. */
export interface NoDoCaminho {
  itemId: string;
  presetId: string;
}

export interface SecaoDoCaminho {
  id: string;
  nos: readonly NoDoCaminho[];
}

/**
 * Uma linha do Caminho. As linhas **não são níveis**: são eixos diferentes, e por isso convivem.
 *
 * `foraDoEixo` marca a linha que não se ordena pelo eixo da primeira — intervalo (não ancora em
 * tônica nenhuma) e audiar (produz autoavaliação, não evidência validada). Elas vêm por último na
 * ordem de leitura, e a tela as apresenta como vizinhas, não como continuação.
 */
export interface LinhaDoCaminho {
  id: string;
  secoes: readonly SecaoDoCaminho[];
  foraDoEixo?: true;
}

export interface Caminho {
  id: string;
  linhas: readonly LinhaDoCaminho[];
}

const no = (itemId: string, presetId: string): NoDoCaminho => ({ itemId, presetId });

export const CAMINHOS: readonly Caminho[] = [
  {
    id: 'ouvido',
    linhas: [
      {
        // A · A função dentro de uma tonalidade. O eixo é **quanto contexto você recebe antes de
        // julgar**: uma nota, um acorde, uma cadência. Medido, não opinado — ver a sonda de 15/12.
        id: 'funcao',
        secoes: [
          { id: 'contra-referencia', nos: [
            no('ouvido-tecla', 'tonica-e-quinta'),
            no('ouvido-tecla', 'graus-da-maior'),
            no('ouvido-tecla', 'no-meu-instrumento'),
            no('ouvido-tecla', 'na-pauta'),
          ] },
          { id: 'contra-acorde', nos: [
            no('ouvido-celulas', 'uma-nota'),
            no('ouvido-celulas', 'menor'),
            no('ouvido-celulas', 'par-dois-acordes'),
            no('ouvido-celulas', 'par-campo-inteiro'),
            no('ouvido-celulas', 'relacao-com-o-acorde'),
          ] },
          { id: 'desenho-contra-acorde', nos: [
            no('reconhecer-padroes-escala', 'penta-tres'),
            no('reconhecer-padroes-escala', 'penta-quatro'),
            no('reconhecer-padroes-escala', 'maior-quatro'),
            no('reconhecer-padroes-escala', 'so-tonica'),
            no('ouvido-celulas', 'quatro-alternativas'),
            no('ouvido-celulas', 'tres-notas'),
            no('ouvido-celulas', 'pentatonica'),
            no('ouvido-celulas', 'cinco-notas'),
            no('ouvido-celulas', 'sobre-o-v'),
            no('ouvido-celulas', 'acorde-sorteado'),
            no('ouvido-celulas', 'melodia-por-baixo'),
          ] },
          { id: 'contra-cadencia', nos: [
            no('melodia-de-ouvido', 'tres'),
            no('melodia-de-ouvido', 'graus'),
            no('melodia-de-ouvido', 'cinco'),
            no('melodia-de-ouvido', 'aproximacoes'),
            no('melodia-de-ouvido', 'alteradas-soltas'),
          ] },
          { id: 'grau-no-campo', nos: [
            no('ouvido-campo', 'so-o-numero'),
            no('ouvido-campo', 'maior-triades'),
            no('ouvido-campo', 'maior-tetrades'),
            no('ouvido-campo', 'menor-triades'),
            no('ouvido-campo', 'menor-tetrades'),
            no('ouvido-campo', 'menor-dominante'),
            no('ouvido-campo', 'maior-emprestimos'),
            no('ouvido-campo', 'menor-emprestimos'),
            no('ouvido-campo', 'maior-alterados'),
            no('ouvido-campo', 'melodia-por-cima'),
            no('ouvido-campo', 'melodia-por-baixo'),
            no('ouvido-campo', 'melodia-sorteada'),
          ] },
        ],
      },
      {
        // B · O acorde como objeto. **Não é continuação da A**: aqui não há tonalidade variando —
        // medido, o acorde soa sempre sobre a mesma fundamental (`fundamental: 'fixa'` é o padrão e
        // nenhum atalho mexe nisso). O acorde é o próprio contexto dele.
        id: 'acorde',
        secoes: [
          { id: 'qualidade', nos: [
            no('ouvido-acorde', 'maior-menor'),
            no('ouvido-acorde', 'triades'),
            no('ouvido-acorde', 'suspensos'),
            no('ouvido-acorde', 'com-sexta'),
            no('ouvido-acorde', 'tetrades'),
            no('ouvido-acorde', 'com-nona'),
            no('ouvido-acorde', 'voicings'),
            no('ouvido-acorde', 'dominantes-alterados'),
            no('ouvido-acorde', 'tudo'),
          ] },
          /**
           * **A nota no baixo** (16/12): você reconhece o acorde, agora localize o baixo dele. Os cinco
           * nós são os três estágios que o Paulo descreveu, mais a abertura em tríades e o fim cromático.
           */
          { id: 'nota-no-baixo', nos: [
            no('baixo-de-ouvido', 'do-acorde'),
            no('baixo-de-ouvido', 'do-acorde-tetrades'),
            no('baixo-de-ouvido', 'da-escala'),
            no('baixo-de-ouvido', 'de-fora'),
            no('baixo-de-ouvido', 'todas'),
          ] },
          { id: 'fundamental-cantada', nos: [
            no('tonica-de-ouvido', 'triades'),
            no('tonica-de-ouvido', 'tetrades'),
            no('tonica-de-ouvido', 'coloridos'),
            no('tonica-de-ouvido', 'sem-raiz'),
          ] },
          { id: 'nota-em-funcoes', nos: [
            no('nota-comum', 'so-fundamental'),
            no('nota-comum', 'triades'),
            no('nota-comum', 'com-setima'),
            no('nota-comum', 'com-sexta'),
            no('nota-comum', 'tensoes'),
            no('nota-comum', 'invertidos'),
          ] },
        ],
      },
      {
        // C · A escala como cor: nem função nem acorde.
        id: 'escala',
        secoes: [
          { id: 'escala', nos: [
            no('ouvido-escala', 'tres'),
            no('ouvido-escala', 'modos'),
            no('ouvido-escala', 'modos-harmonica'),
            no('ouvido-escala', 'modos-melodica'),
            no('ouvido-escala', 'modos-todos'),
            no('ouvido-escala', 'todas'),
            no('ouvido-escala', 'livre'),
          ] },
        ],
      },
      {
        /**
         * Intervalo **sai do eixo** porque não ancora em tônica nenhuma: é a distância entre dois
         * sons, medida sem centro. Com `comTonica: false` no padrão e nenhum atalho ligando isso, o
         * par é sempre solto na região. Habilidade vizinha, não degrau.
         *
         * ⚠️ Os dois nós `livre` daqui diferem do irmão **só na grafia**: medido em 15/12, neste item
         * a tonalidade não muda o que soa. Ficaram por decisão do Paulo.
         */
        id: 'intervalo', foraDoEixo: true,
        secoes: [
          { id: 'intervalo', nos: [
            no('ouvido-intervalo', 'melodicos'),
            no('ouvido-intervalo', 'descendo'),
            no('ouvido-intervalo-harmonico', 'harmonicos'),
            no('ouvido-intervalo', 'livre'),
            no('ouvido-intervalo-harmonico', 'livre'),
          ] },
        ],
      },
      {
        /**
         * **Sem veredito**: ambientes e tarefas, onde o app não confere nada.
         *
         * Sai do eixo pelo mesmo critério estrutural que tirou o audiar, um passo adiante: audiar
         * produz **autoavaliação**; aqui não há nem resposta. O `maos-livres` é um ciclo de áudio que
         * você ouve sem olhar e sem responder; o `relacoes-melodia-harmonia` é uma mesa onde a nota
         * fica parada e os acordes passam; o `backing` é o que fica tocando enquanto você pratica.
         *
         * Misturá-los com os nós conferidos faria o Caminho alternar entre medir e não medir sem
         * avisar — que é a mesma razão pela qual a visão não deixa juntar atividade, autoavaliação e
         * evidência validada.
         */
        id: 'sem-veredito', foraDoEixo: true,
        secoes: [
          { id: 'sem-maos', nos: [
            no('maos-livres', 'intervalos'),
            no('maos-livres', 'acordes'),
            no('maos-livres', 'graus'),
            no('maos-livres', 'escalas'),
            no('maos-livres', 'tudo'),
          ] },
          { id: 'nota-sobre-campo', nos: [
            no('relacoes-melodia-harmonia', 'maior-triades'),
            no('relacoes-melodia-harmonia', 'maior-tetrades'),
            no('relacoes-melodia-harmonia', 'menor'),
            no('relacoes-melodia-harmonia', 'harmonica'),
            no('relacoes-melodia-harmonia', 'cromatico'),
          ] },
          { id: 'acompanhamento', nos: [
            no('backing', 'pop'),
            no('backing', 'ii-v-i'),
            no('backing', 'blues'),
            no('backing', 'samba'),
            no('backing', 'andaluz'),
            no('backing', 'modula'),
          ] },
        ],
      },
      {
        /**
         * Audiar **sai do eixo** e o motivo é estrutural, não de gosto: os sete respondem em
         * `surface: 'autoavaliacao'`, e os irmãos de ouvir respondem conferido. Produzem **outro tipo
         * de evidência**, e a visão diz que autoavaliação e evidência validada nunca se misturam.
         *
         * Seis dos sete têm `autoplay: false` — o gabarito fica atrás de um botão, porque audiar
         * antes de ouvir é o exercício.
         */
        id: 'audiar', foraDoEixo: true,
        secoes: [
          { id: 'audiar', nos: [
            no('ouvido-tecla', 'audiar-grau'),
            no('reconhecer-padroes-escala', 'audiar-penta'),
            no('reconhecer-padroes-escala', 'audiar-maior'),
            no('melodia-de-ouvido', 'audiar-graus'),
            no('melodia-de-ouvido', 'audiar-pauta'),
            no('ouvido-intervalo-harmonico', 'audiar-notas'),
            no('ouvido-campo', 'audiar-o-grau'),
          ] },
        ],
      },
    ],
  },
  {
    /**
     * Ritmo é **Caminho próprio**, não seção do de ouvido. Medido: é o único item da área sem
     * altura (`sound.groups` vem vazio; o que soa são ataques) e o único que respeita **zero**
     * parâmetro de prática, contra 11 dos outros 11 que respeitam tonalidade. Não compartilha eixo
     * nenhum com o resto — e, em compensação, já chegou ordenado.
     */
    id: 'ritmo',
    linhas: [
      {
        id: 'figuras',
        secoes: [
          { id: 'celula', nos: [
            no('ritmo-ouvido', 'celula-isolada'),
            no('ritmo-ouvido', 'celula-repetida'),
          ] },
          { id: 'figuras', nos: [
            no('ritmo-ouvido', 'minimas'),
            no('ritmo-ouvido', 'seminimas'),
            no('ritmo-ouvido', 'colcheias'),
            no('ritmo-ouvido', 'semicolcheias'),
          ] },
          { id: 'recursos', nos: [
            no('ritmo-ouvido', 'ligaduras'),
            no('ritmo-ouvido', 'quialteras'),
            no('ritmo-ouvido', 'pontuadas'),
            no('ritmo-ouvido', 'esparsas'),
            no('ritmo-ouvido', 'essenciais'),
          ] },
        ],
      },
    ],
  },
];

/**
 * **Atalhos deliberadamente fora de todo Caminho**, com o motivo.
 *
 * Existe para que o teste consiga distinguir "ninguém colocou este nó ainda" de "este nó não entra" —
 * sem isto, um atalho novo entraria no catálogo e ficaria fora do Caminho em silêncio, que é o modo de
 * falha que este projeto já conhece.
 */
export const FORA_DO_CAMINHO: readonly { itemId: string; presetId: string; motivo: string }[] = [
  {
    itemId: 'ouvido-tecla', presetId: 'sem-ancora',
    motivo: 'toca uma nota sozinha, sem referência, e pede para achá-la no teclado: isso é ouvido '
      + 'absoluto, e não um degrau mais difícil do mesmo exercício',
  },
  {
    itemId: 'ouvido-acorde', presetId: 'livre',
    motivo: 'medido em 15/12: é audivelmente idêntico ao atalho `tudo` — os dois sorteiam o acorde '
      + 'sempre sobre a mesma fundamental, porque `fundamental: \'fixa\'` é o padrão e nenhum dos dois o declara',
  },
];

export const caminhoPorId = (id: string) => CAMINHOS.find(c => c.id === id);

/** Um nó com o lugar dele, como `achatar` devolve. */
export interface NoAchatado extends NoDoCaminho {
  caminhoId: string;
  linhaId: string;
  secaoId: string;
  /** Posição na ordem de leitura do Caminho, começando em 0. */
  indice: number;
}

/**
 * **A ordem de leitura**: a árvore achatada em profundidade, que é por onde o trilho anda.
 *
 * A estrutura é hierárquica para o olho e linear para o próximo/anterior — foi assim que a decisão
 * 111 resolveu as duas exigências sem escolher uma.
 */
export function achatar(caminho: Caminho): NoAchatado[] {
  const out: NoAchatado[] = [];
  for (const linha of caminho.linhas) {
    for (const secao of linha.secoes) {
      for (const n of secao.nos) {
        out.push({ ...n, caminhoId: caminho.id, linhaId: linha.id, secaoId: secao.id, indice: out.length });
      }
    }
  }
  return out;
}

/** Todos os nós de todos os Caminhos, na ordem de leitura de cada um. */
export const todosOsNos = (): NoAchatado[] => CAMINHOS.flatMap(achatar);

export interface Vizinhos {
  atual: NoAchatado;
  anterior?: NoAchatado;
  proximo?: NoAchatado;
  /** O próximo está em outra seção? A tela nomeia essa passagem em vez de só avançar. */
  trocaDeSecao: boolean;
  /** O anterior está em outra seção? */
  voltaDeSecao: boolean;
}

/**
 * Os vizinhos de um nó na ordem de leitura.
 *
 * **No último nó, `proximo` é ausente** — não é "fim", não é volta ao começo, é ausente. A decisão
 * 111 é explícita: toda ponta é um convite a comemorar, e aqui nada é dito. Além disso seria mentira,
 * porque com a marca sendo data e não contagem o app não sabe se alguém concluiu coisa alguma.
 */
export function vizinhos(caminho: Caminho, itemId: string, presetId: string): Vizinhos | null {
  const ordem = achatar(caminho);
  const i = ordem.findIndex(n => n.itemId === itemId && n.presetId === presetId);
  if (i < 0) return null;
  const atual = ordem[i];
  const anterior = i > 0 ? ordem[i - 1] : undefined;
  const proximo = i < ordem.length - 1 ? ordem[i + 1] : undefined;
  return {
    atual, anterior, proximo,
    trocaDeSecao: !!proximo && proximo.secaoId !== atual.secaoId,
    voltaDeSecao: !!anterior && anterior.secaoId !== atual.secaoId,
  };
}

/** Em que Caminho (e onde dentro dele) este atalho aparece. Nulo é o caso comum fora de Ouvido. */
export function noDoAtalho(itemId: string, presetId: string): NoAchatado | null {
  return todosOsNos().find(n => n.itemId === itemId && n.presetId === presetId) ?? null;
}

/** Os nós que apontam para item ou atalho que não existe. Deve ser sempre vazio — ver o teste. */
export function nosFantasma(): string[] {
  const existe = (itemId: string, presetId: string) =>
    ITEMS.find(i => i.id === itemId)?.presets?.some(p => p.id === presetId) ?? false;
  return [...todosOsNos(), ...FORA_DO_CAMINHO.map(f => ({ ...f, indice: -1 }))]
    .filter(n => !existe(n.itemId, n.presetId))
    .map(n => `${n.itemId}/${n.presetId}`);
}

/**
 * O nó que veio no `state` da navegação, quando a pessoa tocou num passo na vista do Caminho.
 *
 * Mesma forma de `lerAbertura` e pelo mesmo motivo: `state` de navegação é dado que vem de fora
 * (link salvo, histórico do navegador, volta de outra tela) e **não se confia nele sem conferir**.
 * Nó que não existe mais devolve `null`, e a tela abre normal em vez de quebrar.
 */
export function lerNoDoCaminho(state: unknown): { caminhoId: string; presetId: string } | null {
  if (!state || typeof state !== 'object') return null;
  const c = (state as { caminho?: unknown }).caminho;
  if (!c || typeof c !== 'object') return null;
  const { caminhoId, presetId } = c as { caminhoId?: unknown; presetId?: unknown };
  if (typeof caminhoId !== 'string' || typeof presetId !== 'string') return null;
  return todosOsNos().some(n => n.caminhoId === caminhoId && n.presetId === presetId)
    ? { caminhoId, presetId }
    : null;
}
