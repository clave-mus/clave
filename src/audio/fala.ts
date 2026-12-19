/**
 * **A fala do mãos livres** — o gabarito dito em voz alta, sem depender do aparelho.
 *
 * O caminho anterior era `speechSynthesis`, a síntese do navegador, e ela **não serve**: o Paulo
 * pediu em 08/12/2026 para não depender do leitor de voz do dispositivo, e o motivo apareceu na
 * primeira máquina em que abri a ferramenta — *"this device has no voice installed for your
 * language"*. Num Android sem a voz portuguesa instalada, a promessa "a resposta é dita" é falsa, e
 * o ciclo caía calado em "o som toca de novo" para sempre.
 *
 * Agora a voz vem **com o app**: arquivos gerados uma vez por um sintetizador neural rodando local
 * (ver `scripts/gerar-fala.mjs`) e guardados em `public/fala/`. Em tempo de execução não há síntese,
 * não há rede e não há aparelho que possa estar sem a voz.
 *
 * As vozes foram escolhidas por ele ouvindo, em testes cegos: **cadu** em português (entre as quatro
 * vozes pt-BR que existem) e **lessac** em inglês (entre quatro americanas, duas delas de qualidade
 * `high`, nível que só o inglês tem).
 *
 * ⚠️ **Isto não é música de IA** — é o nome de um intervalo lido em voz alta. A proibição da visão é
 * de música gerada; ele decidiu explicitamente que voz gerada não é o mesmo caso.
 *
 * ## Frase inteira onde o conjunto é fechado; composição no resto
 *
 * A primeira ideia era um arquivo por gabarito. Medi antes de construir: **18 013 gabaritos
 * distintos**, dos quais 15 810 só do `melodia-de-ouvido` (`6-2-♭3 · Dó-Fá-Fá♯`). Arquivo por frase
 * para tudo é impossível, e o vocabulário passou a ser **composto**.
 *
 * Só que compor tem um preço que só apareceu no ouvido dele, em 11/12: cada termo é sintetizado
 * **sozinho, como uma frase completa**, e ganha entonação de fim de frase — alonga, cai, engole a
 * terminação. Emendadas, as palavras soam como itens de uma lista. Ele descreveu como *"alguém de
 * outro idioma falando"*.
 *
 * Então o desenho é misto, e a linha divisória é **se o conjunto é fechado**:
 *
 * | | como soa | por quê |
 * |---|---|---|
 * | intervalos, acordes, escalas, notas com oitava | frase gravada de uma vez | conjunto fechado |
 * | graus, melodias, campo, nota comum | montado de palavras | combinatório |
 *
 * São **240 arquivos** por idioma — 1,56 MB em português e 1,27 MB em inglês. E a composição
 * continua existindo como **recuo**: uma nota fora da faixa gravada se monta por palavras em vez de
 * ficar muda.
 *
 * ⚠️ **A nota, porém, é um termo só** — e essa foi a única peça que o ouvido dele mudou no desenho.
 * Ver `NOTAS` logo abaixo: em inglês a letra só é lida como letra quando está sozinha na frase, e o
 * acidente é palavra composta.
 *
 * ## O que garante que nada fica mudo
 *
 * `fala.test.ts` gera os gabaritos de cada item que o mãos livres oferece e **falha se algum não se
 * decompõe** em termos existentes. É o mesmo desenho do teste de tradução: a falta grita no CI em
 * vez de aparecer como silêncio no ônibus.
 *
 * Gabarito que não se decompõe devolve `null` — e aí o ciclo cai no que já existia e continua
 * verdadeiro: toca o som de novo. Nunca inventa pronúncia.
 */
import { translate, type Locale, type MessageKey } from '../i18n';
import { semitoneName } from '../theory/names';
import { ALL_SCALE_IDS, CHORDS } from '../theory/core';
import { audio, now } from './engine';

/** Um termo do vocabulário: o id do arquivo e o que o sintetizador diz em cada idioma. */
export type Termo = Record<Locale, string>;

/**
 * **A nota inteira num termo só** — letra e acidente juntos, e isso foi descoberto ouvindo.
 *
 * A primeira versão tinha sete letras e dois acidentes, montando "lá sustenido" de dois clipes. Em
 * português funcionava. **Em inglês, não**: o nome da letra A é /eɪ/, e escrevê-lo como "ay" para o
 * sintetizador deu um som que o Paulo recusou. Testei nove escritas com ele, e as duas que
 * funcionaram dizem a mesma coisa: em inglês a letra só é lida como letra quando está **sozinha na
 * frase** (`A.`), e o acidente é **palavra composta** (`A-sharp`), não palavra solta.
 *
 * Daí a forma composta. E ela vale nos dois idiomas de propósito: uma regra de decomposição
 * diferente por idioma seria dois caminhos para a mesma costura, e o português ganha a prosódia de
 * "Lá sustenido" dito de uma vez.
 *
 * São 35 termos — sete letras × (natural, sustenido, bemol, e os dois dobrados, que aparecem em
 * tonalidade livre).
 */
const NOTAS: Record<string, Termo> = {
  'nota-do': { pt: 'Dó', en: 'C' },
  'nota-do-s': { pt: 'Dó sustenido', en: 'C-sharp' },
  'nota-do-b': { pt: 'Dó bemol', en: 'C-flat' },
  'nota-do-ss': { pt: 'Dó dobrado sustenido', en: 'C-double-sharp' },
  'nota-do-bb': { pt: 'Dó dobrado bemol', en: 'C-double-flat' },
  'nota-re': { pt: 'Ré', en: 'D' },
  'nota-re-s': { pt: 'Ré sustenido', en: 'D-sharp' },
  'nota-re-b': { pt: 'Ré bemol', en: 'D-flat' },
  'nota-re-ss': { pt: 'Ré dobrado sustenido', en: 'D-double-sharp' },
  'nota-re-bb': { pt: 'Ré dobrado bemol', en: 'D-double-flat' },
  'nota-mi': { pt: 'Mi', en: 'E' },
  'nota-mi-s': { pt: 'Mi sustenido', en: 'E-sharp' },
  'nota-mi-b': { pt: 'Mi bemol', en: 'E-flat' },
  'nota-mi-ss': { pt: 'Mi dobrado sustenido', en: 'E-double-sharp' },
  'nota-mi-bb': { pt: 'Mi dobrado bemol', en: 'E-double-flat' },
  'nota-fa': { pt: 'Fá', en: 'F' },
  'nota-fa-s': { pt: 'Fá sustenido', en: 'F-sharp' },
  'nota-fa-b': { pt: 'Fá bemol', en: 'F-flat' },
  'nota-fa-ss': { pt: 'Fá dobrado sustenido', en: 'F-double-sharp' },
  'nota-fa-bb': { pt: 'Fá dobrado bemol', en: 'F-double-flat' },
  'nota-sol': { pt: 'Sol', en: 'G' },
  'nota-sol-s': { pt: 'Sol sustenido', en: 'G-sharp' },
  'nota-sol-b': { pt: 'Sol bemol', en: 'G-flat' },
  'nota-sol-ss': { pt: 'Sol dobrado sustenido', en: 'G-double-sharp' },
  'nota-sol-bb': { pt: 'Sol dobrado bemol', en: 'G-double-flat' },
  'nota-la': { pt: 'Lá', en: 'A' },
  'nota-la-s': { pt: 'Lá sustenido', en: 'A-sharp' },
  'nota-la-b': { pt: 'Lá bemol', en: 'A-flat' },
  'nota-la-ss': { pt: 'Lá dobrado sustenido', en: 'A-double-sharp' },
  'nota-la-bb': { pt: 'Lá dobrado bemol', en: 'A-double-flat' },
  'nota-si': { pt: 'Si', en: 'B' },
  'nota-si-s': { pt: 'Si sustenido', en: 'B-sharp' },
  'nota-si-b': { pt: 'Si bemol', en: 'B-flat' },
  'nota-si-ss': { pt: 'Si dobrado sustenido', en: 'B-double-sharp' },
  'nota-si-bb': { pt: 'Si dobrado bemol', en: 'B-double-flat' },
};

/**
 * Os acidentes **sozinhos** continuam existindo, e não é redundância: eles dizem o grau alterado de
 * uma célula — `♭3` é "três bemol", e ali não há letra nenhuma a que se juntar.
 */
const ACIDENTES: Record<string, Termo> = {
  sustenido: { pt: 'sustenido', en: 'sharp' },
  bemol: { pt: 'bemol', en: 'flat' },
};

/**
 * **Os ordinais, ditos.** A tela escreve "3ª"; a voz diz "terça". São palavras diferentes e não dá
 * para derivar uma da outra sem tabela — daí a tabela.
 *
 * `unissono`, `oitava` e `tritono` entram aqui porque `intervalName` os trata como casos próprios:
 * ele não diz "1ª justa", diz "uníssono justo".
 */
const ORDINAIS: Record<string, Termo> = {
  'ord-2': { pt: 'segunda', en: 'second' },
  'ord-3': { pt: 'terça', en: 'third' },
  'ord-4': { pt: 'quarta', en: 'fourth' },
  'ord-5': { pt: 'quinta', en: 'fifth' },
  'ord-6': { pt: 'sexta', en: 'sixth' },
  'ord-7': { pt: 'sétima', en: 'seventh' },
  /**
   * `ord-9`, `ord-11` e `ord-13` **já existiam** para as extensões de acorde — a nona do `m7(9)` é a
   * mesma palavra da 9ª maior do intervalo. Em 19/12 só faltava a **décima**, que acorde não tem.
   *
   * Eu tinha escrito as três de novo, e o `tsc` pegou: chave repetida no mesmo literal. A medição
   * confirmou antes dele — o gerador criou **sete** arquivos onde eu esperava nove.
   */
  'ord-9': { pt: 'nona', en: 'ninth' },
  'ord-10': { pt: 'décima', en: 'tenth' },
  'ord-11': { pt: 'décima primeira', en: 'eleventh' },
  'ord-13': { pt: 'décima terceira', en: 'thirteenth' },
  unissono: { pt: 'uníssono', en: 'unison' },
  oitava: { pt: 'oitava', en: 'octave' },
  tritono: { pt: 'trítono', en: 'tritone' },
};

/**
 * **As qualidades.** Em português o gênero concorda com o substantivo — "uníssono justo" e "5ª
 * justa" —, e `theory/names.ts` já faz essa escolha ao escrever. Aqui as duas formas existem como
 * termos separados porque são duas palavras diferentes ditas em voz alta.
 */
const QUALIDADES: Record<string, Termo> = {
  'qual-justa': { pt: 'justa', en: 'perfect' },
  'qual-justo': { pt: 'justo', en: 'perfect' },
  'qual-maior': { pt: 'maior', en: 'major' },
  'qual-menor': { pt: 'menor', en: 'minor' },
  'qual-aumentada': { pt: 'aumentada', en: 'augmented' },
  'qual-aumentado': { pt: 'aumentado', en: 'augmented' },
  'qual-diminuta': { pt: 'diminuta', en: 'diminished' },
  'qual-diminuto': { pt: 'diminuto', en: 'diminished' },
};

/**
 * **Os ordinais masculinos**, que existem só por causa de uma coisa: a tela escreve "4º modo" e a
 * voz tem de dizer "quarto modo", não "quarta modo". Em inglês "4th" serve aos dois gêneros e estes
 * termos repetem os femininos — é desperdício de dois arquivos, e é mais barato que um idioma com
 * regra própria escondida no meio do decompositor.
 */
const ORDINAIS_M: Record<string, Termo> = {
  'ordm-1': { pt: 'primeiro', en: 'first' },
  'ordm-2': { pt: 'segundo', en: 'second' },
  'ordm-3': { pt: 'terceiro', en: 'third' },
  'ordm-4': { pt: 'quarto', en: 'fourth' },
  'ordm-5': { pt: 'quinto', en: 'fifth' },
  'ordm-6': { pt: 'sexto', en: 'sixth' },
  'ordm-7': { pt: 'sétimo', en: 'seventh' },
};

/**
 * **As três famílias de modo e os apelidos tradicionais.**
 *
 * As famílias têm termo próprio porque o rótulo da família não é o nome da escala: a tela escreve
 * "Menor melódica" ali e "Menor melódica (clássica)" no nome da escala, e dizer "clássica" num
 * "4º modo da menor melódica" afirmaria uma coisa que a pergunta não disse.
 *
 * Os apelidos com parênteses viram vírgula na fala — "eólio, menor natural" —, porque parêntese não
 * se pronuncia. Os outros (dórico, frígio, lídio, mixolídio, lócrio) **não entram aqui**: a palavra
 * é a mesma do nome da escala, e o decompositor reaproveita aquele arquivo.
 */
const MODOS: Record<string, Termo> = {
  'familia-maior': { pt: 'escala maior', en: 'major scale' },
  'familia-harmonica': { pt: 'menor harmônica', en: 'harmonic minor' },
  'familia-melodica': { pt: 'menor melódica', en: 'melodic minor' },
  'modo-da': { pt: 'modo da', en: 'mode of the' },
  'apelido-eolio': { pt: 'eólio, menor natural', en: 'Aeolian, natural minor' },
  'apelido-frigio-dominante': { pt: 'frígio dominante', en: 'Phrygian dominant' },
  'apelido-lidio-dominante': { pt: 'lídio dominante', en: 'Lydian dominant' },
  'apelido-superlocrio': { pt: 'superlócrio, alterada', en: 'Super Locrian, altered' },
};

/** Os dígitos: oitava de uma nota ("lá sustenido dois") e grau solto ("um três cinco"). */
const NUMEROS: Record<string, Termo> = {
  'num-0': { pt: 'zero', en: 'zero' }, 'num-1': { pt: 'um', en: 'one' },
  'num-2': { pt: 'dois', en: 'two' }, 'num-3': { pt: 'três', en: 'three' },
  'num-4': { pt: 'quatro', en: 'four' }, 'num-5': { pt: 'cinco', en: 'five' },
  'num-6': { pt: 'seis', en: 'six' }, 'num-7': { pt: 'sete', en: 'seven' },
  'num-8': { pt: 'oito', en: 'eight' }, 'num-9': { pt: 'nove', en: 'nine' },
};

/**
 * **Os nomes de escala e de qualidade de acorde são frases inteiras**, e isso é de propósito: o
 * conjunto é pequeno e fixo (13 escalas, 25 acordes), e frase gravada de uma vez tem prosódia — "meio
 * diminuto" dito inteiro soa como alguém falando, montado de dois pedaços soa como máquina.
 *
 * ⚠️ **Os nomes falados dos acordes sem nome na interface precisam do olho dele.** Doze qualidades
 * aparecem na tela só como símbolo (`7(9)`, `m7(11)`, `7(♭13)`…), porque é assim que músico escreve.
 * Dizer um símbolo em voz alta exige escolher palavras, e **palavra que a pessoa ouve é decisão de
 * produto** — então estas estão marcadas abaixo e entram na fila de revisão dele, não como minha
 * escolha silenciosa.
 */
const ESCALAS: Record<string, Termo> = {
  'escala-maior': { pt: 'Maior, jônio', en: 'major, Ionian' },
  'escala-menor': { pt: 'Menor natural, eólio', en: 'natural minor, Aeolian' },
  'escala-menor-harmonica': { pt: 'Menor harmônica', en: 'harmonic minor' },
  'escala-menor-melodica': { pt: 'Menor melódica, clássica', en: 'melodic minor, classical' },
  'escala-menor-melodica-jazz': { pt: 'Menor melódica, jazz', en: 'melodic minor, jazz' },
  'escala-dorico': { pt: 'Dórico', en: 'Dorian' },
  'escala-frigio': { pt: 'Frígio', en: 'Phrygian' },
  'escala-lidio': { pt: 'Lídio', en: 'Lydian' },
  'escala-mixolidio': { pt: 'Mixolídio', en: 'Mixolydian' },
  'escala-locrio': { pt: 'Lócrio', en: 'Locrian' },
  'escala-penta-maior': { pt: 'Pentatônica maior', en: 'major pentatonic' },
  'escala-penta-menor': { pt: 'Pentatônica menor', en: 'minor pentatonic' },
  'escala-blues': { pt: 'Blues', en: 'blues' },
};

const ACORDES: Record<string, Termo> = {
  // Os quinze que já têm nome escrito na interface: a fala repete o que a tela diz.
  'acorde-maior': { pt: 'Maior', en: 'major' },
  'acorde-menor': { pt: 'Menor', en: 'minor' },
  'acorde-aum': { pt: 'Aumentado', en: 'augmented' },
  'acorde-dim': { pt: 'Diminuto', en: 'diminished' },
  'acorde-m7M': { pt: 'Menor com sétima maior', en: 'minor major seventh' },
  'acorde-7M#5': { pt: 'Maior com sétima maior e quinta aumentada', en: 'major seventh sharp five' },
  'acorde-sus2': { pt: 'Suspenso de segunda', en: 'suspended second' },
  'acorde-sus4': { pt: 'Suspenso de quarta', en: 'suspended fourth' },
  'acorde-7M': { pt: 'Maior com sétima maior', en: 'major seventh' },
  'acorde-7': { pt: 'Dominante, com sétima', en: 'dominant seventh' },
  'acorde-m7': { pt: 'Menor com sétima', en: 'minor seventh' },
  'acorde-m7b5': { pt: 'Meio-diminuto', en: 'half-diminished' },
  'acorde-dim7': { pt: 'Diminuto com sétima', en: 'diminished seventh' },
  'acorde-6': { pt: 'Maior com sexta', en: 'major sixth' },
  'acorde-m6': { pt: 'Menor com sexta', en: 'minor sixth' },
  // ⚠️ Daqui para baixo, pronúncia PROPOSTA — ver o aviso acima. A tela mostra só o símbolo.
  'acorde-7(9)': { pt: 'Dominante com nona', en: 'dominant ninth' },
  'acorde-7(13)': { pt: 'Dominante com décima terceira', en: 'dominant thirteenth' },
  'acorde-m7(9)': { pt: 'Menor com sétima e nona', en: 'minor seventh with ninth' },
  'acorde-m7(11)': { pt: 'Menor com sétima e décima primeira', en: 'minor seventh with eleventh' },
  'acorde-7M(9)': { pt: 'Maior com sétima maior e nona', en: 'major seventh with ninth' },
  'acorde-7M(13)': { pt: 'Maior com sétima maior e décima terceira', en: 'major seventh with thirteenth' },
  'acorde-7(b9)': { pt: 'Dominante com nona bemol', en: 'dominant flat ninth' },
  'acorde-7(#9)': { pt: 'Dominante com nona aumentada', en: 'dominant sharp ninth' },
  'acorde-7(b13)': { pt: 'Dominante com décima terceira bemol', en: 'dominant flat thirteenth' },
  'acorde-7(#11)': { pt: 'Dominante com décima primeira aumentada', en: 'dominant sharp eleventh' },
  'acorde-7M(#11)': { pt: 'Maior com sétima maior e décima primeira aumentada', en: 'major seventh sharp eleventh' },
  'acorde-m7b5(9)': { pt: 'Meio-diminuto com nona', en: 'half-diminished with ninth' },
};

/** Cola: as poucas palavras de ligação que algum gabarito usa. */
const COLA: Record<string, Termo> = {
  'fundamental-e': { pt: 'a fundamental é', en: 'the root is' },
  /**
   * `artigo-o` e `grau` servem ao `ouvido-campo`, que **declara** o que dizer em vez de escrever
   * notação romana para a voz tentar ler: *"o terceiro grau, menor com sétima"* — a forma que o
   * Paulo aprovou em 09/12.
   */
  grau: { pt: 'grau', en: 'degree' },
  'artigo-o': { pt: 'o', en: 'the' },
};

/** Os termos de uma palavra só, dos quais as frases inteiras são montadas. */
const BASE: Record<string, Termo> = {
  ...NOTAS, ...ACIDENTES, ...ORDINAIS, ...ORDINAIS_M, ...QUALIDADES, ...NUMEROS,
  ...ESCALAS, ...ACORDES, ...MODOS, ...COLA,
};

/* ------------------------------------------------------------------ *
 * As frases inteiras
 * ------------------------------------------------------------------ */

/**
 * **Um gabarito de conjunto fechado é gravado inteiro**, e não montado de palavras.
 *
 * O Paulo ouviu no celular em 11/12 e descreveu com precisão: *"terça menor soa como tesa meno...
 * como se fosse alguém de outro idioma falando"*. A causa é o jeito como os clipes nascem — cada
 * termo é sintetizado **sozinho, como uma frase completa**, e o sintetizador aplica entonação de fim
 * de frase em cada palavra: alonga, cai, e engole a terminação. Emendadas, soam como itens de lista.
 *
 * O próprio dado dele apontava para isso: *"oitava soa OK"* — porque é uma palavra só, que **é** uma
 * frase inteira. E a medição confirmou: "terça menor" gravada de uma vez leva 0,86 s contra 1,17 s
 * emendada. A diferença não é só a emenda de 60 ms; é o alongamento que cada palavra ganha.
 *
 * ⚠️ **Não dá para fazer isso com tudo**, e o limite é aritmético: o app produz **18 013 gabaritos
 * distintos**, a maioria combinatória (`6-2-♭3 · Dó-Fá-Fá♯` sozinho são 15 810). Frase inteira exige
 * um arquivo por frase, então ela vale onde o conjunto é **fechado** — e o decompositor continua
 * montando por palavras onde não é. Acordes e escalas já eram frases desde o começo, pela mesma
 * razão.
 */
interface Frase {
  termo: string;
  /** Como aparece ESCRITO, por idioma — é o que o decompositor procura. */
  escrito: Record<Locale, string>;
  /** De que termos da base ela é feita, por idioma — é de onde sai o texto falado. */
  partes: Record<Locale, string[]>;
}

/**
 * **Os intervalos**, do `semitoneName` — a mesma função que escreve o gabarito, para não haver
 * segunda lista que divirja.
 *
 * Só os compostos entram: `uníssono`, `trítono` e `oitava` já são uma palavra só, e gravá-los de
 * novo seria um arquivo duplicado dizendo o mesmo. Em português o ordinal vem antes da qualidade
 * ("terça maior") e em inglês o contrário ("minor third") — por isso a ordem das partes é por
 * idioma, e não uma só.
 */
const PAR_DO_INTERVALO: Record<number, [ordinal: string, qualidade: string]> = {
  1: ['ord-2', 'qual-menor'], 2: ['ord-2', 'qual-maior'],
  3: ['ord-3', 'qual-menor'], 4: ['ord-3', 'qual-maior'],
  5: ['ord-4', 'qual-justa'], 7: ['ord-5', 'qual-justa'],
  8: ['ord-6', 'qual-menor'], 9: ['ord-6', 'qual-maior'],
  10: ['ord-7', 'qual-menor'], 11: ['ord-7', 'qual-maior'],
  // Os compostos (19/12): os mesmos seis primeiros, uma oitava acima.
  13: ['ord-9', 'qual-menor'], 14: ['ord-9', 'qual-maior'],
  15: ['ord-10', 'qual-menor'], 16: ['ord-10', 'qual-maior'],
  17: ['ord-11', 'qual-justa'], 18: ['ord-11', 'qual-aumentada'],
};

/**
 * **As notas com oitava.** Ele aprovou a frase inteira também aqui, e a medição diz que o conjunto
 * é fechado na prática: o `ouvido-tecla` produz **58 gabaritos** distintos, dentro de sete letras,
 * três acidentes e as oitavas 1 a 5.
 *
 * Gero as 105 combinações dessa faixa, e não as 58 medidas: as outras 47 custam 300 KB e cobrem
 * configurações que eu não amostrei (outro instrumento, outra região). Fora da faixa, o
 * decompositor monta por palavras como antes — o recuo é o que impede uma nota de ficar muda.
 */
const OITAVAS_COM_FRASE = [1, 2, 3, 4, 5];

const FRASES: Frase[] = (() => {
  const out: Frase[] = [];
  for (const [semis, [ord, qual]] of Object.entries(PAR_DO_INTERVALO)) {
    out.push({
      termo: `frase-iv-${semis}`,
      escrito: { pt: semitoneName(Number(semis), 'pt'), en: semitoneName(Number(semis), 'en') },
      partes: { pt: [ord, qual], en: [qual, ord] },
    });
  }
  for (const [slug, escritoPt, escritoEn] of [
    ['do', 'Dó', 'C'], ['re', 'Ré', 'D'], ['mi', 'Mi', 'E'], ['fa', 'Fá', 'F'],
    ['sol', 'Sol', 'G'], ['la', 'Lá', 'A'], ['si', 'Si', 'B'],
  ] as [string, string, string][]) {
    for (const [sufixo, simbolo] of [['', ''], ['-s', '♯'], ['-b', '♭']] as [string, string][]) {
      for (const oct of OITAVAS_COM_FRASE) {
        out.push({
          termo: `frase-nota-${slug}${sufixo}-${oct}`,
          escrito: { pt: `${escritoPt}${simbolo}${oct}`, en: `${escritoEn}${simbolo}${oct}` },
          partes: { pt: [`nota-${slug}${sufixo}`, `num-${oct}`], en: [`nota-${slug}${sufixo}`, `num-${oct}`] },
        });
      }
    }
  }
  return out;
})();

/**
 * **O texto falado de uma frase é a junção dos termos que ela substitui** — as mesmas palavras, ditas
 * de uma vez. Não há string escrita à mão aqui, e é de propósito: escrever "terça maior" à mão
 * abriria a porta para ela divergir de `ord-3` + `qual-maior` na primeira correção.
 */
const vocabDasFrases = (): Record<string, Termo> => Object.fromEntries(FRASES.map(f => [f.termo, {
  pt: f.partes.pt.map(t => BASE[t].pt).join(' '),
  en: f.partes.en.map(t => BASE[t].en).join(' '),
}]));

/** O vocabulário inteiro: um arquivo de áudio por chave, por idioma. */
export const VOCABULARIO: Record<string, Termo> = { ...BASE, ...vocabDasFrases() };

export const TERMOS = Object.keys(VOCABULARIO);

/* ------------------------------------------------------------------ *
 * A decomposição
 * ------------------------------------------------------------------ */

/**
 * O que se pula sem dizer nada: espaços e os separadores que a tela usa para organizar.
 *
 * ⚠️ **O hífen está nesta lista, e ficar sem ele foi uma regressão minha.** Reescrevendo o
 * decompositor em 09/12 eu o deixei cair, e com isso `melodia-de-ouvido` (`♭2-1-4 · Ré♯-Ré-Sol`) e
 * `reconhecer-padroes-escala` (`3-5-6-1`) ficaram **100% mudos** — sem quebrar nada, porque nenhum
 * dos dois era fonte do mãos livres e o teste de cobertura só varre as fontes. Achado medindo quais
 * itens poderiam entrar na mesa.
 */
const SEPARADOR = /^[\s·—–\-/,()]+/;

/**
 * **A tabela do ESCRITO para o FALADO** — e a distinção entre os dois é o defeito que o teste pegou
 * na primeira rodada.
 *
 * Eu estava casando o gabarito contra o texto que o sintetizador diz, e aí `3ª maior` virava
 * `ord-3 + acorde-maior`: a palavra "maior" da qualidade casava com o nome do acorde "Maior". São
 * duas tabelas diferentes, e esta é a do que está na TELA — montada das mesmas chaves de i18n que
 * escreveram o gabarito, nos dois idiomas, para não haver segunda fonte de verdade.
 *
 * O casamento é **sensível a maiúscula**, e isso não é preciosismo: é exatamente o que separa o
 * acorde "Maior" da qualidade "maior", e a escala "Menor" da qualidade "menor".
 */
const ESCRITO: [string, string][] = (() => {
  const t: [string, string][] = [];
  const por = (escrito: string, termo: string) => { if (escrito.trim()) t.push([escrito, termo]); };
  for (const loc of ['pt', 'en'] as Locale[]) {
    const diga = (k: string) => translate(loc, k as MessageKey);
    for (const id of ALL_SCALE_IDS) por(diga(`theory.scales.${id}`), `escala-${id}`);
    for (const id of Object.keys(CHORDS)) {
      const chave = `theory.chords.${id}`;
      const nome = diga(chave);
      // Doze qualidades não têm nome escrito e aparecem como símbolo — o mesmo recuo do `chordName`.
      por(nome === chave ? CHORDS[id as keyof typeof CHORDS].suffix[loc] : nome, `acorde-${id}`);
    }
    por(diga('scaleOnInstrument.family_maior'), 'familia-maior');
    por(diga('scaleOnInstrument.familyHarmonica'), 'familia-harmonica');
    por(diga('scaleOnInstrument.familyMelodica'), 'familia-melodica');
    por(diga('scaleOnInstrument.mode_dorico'), 'escala-dorico');
    por(diga('scaleOnInstrument.mode_frigio'), 'escala-frigio');
    por(diga('scaleOnInstrument.mode_lidio'), 'escala-lidio');
    por(diga('scaleOnInstrument.mode_mixolidio'), 'escala-mixolidio');
    por(diga('scaleOnInstrument.mode_locrio'), 'escala-locrio');
    por(diga('scaleOnInstrument.mode_eolio'), 'apelido-eolio');
    por(diga('scaleOnInstrument.mode_frigioDominante'), 'apelido-frigio-dominante');
    por(diga('scaleOnInstrument.mode_lidioDominante'), 'apelido-lidio-dominante');
    por(diga('scaleOnInstrument.mode_superlocrio'), 'apelido-superlocrio');
    // "modo da" / "mode of the": o miolo fixo do rótulo de modo, sem os dois valores inseridos.
    const molde = diga('modes.ofFamily');
    por(molde.replace('{degree}', '').replace('{family}', '').trim(), 'modo-da');
    por(diga('handsfree.rootIs'), 'fundamental-e');
  }
  for (const [palavra, termo] of [
    ['justa', 'qual-justa'], ['justo', 'qual-justo'], ['maior', 'qual-maior'], ['menor', 'qual-menor'],
    ['aumentada', 'qual-aumentada'], ['aumentado', 'qual-aumentado'],
    ['diminuta', 'qual-diminuta'], ['diminuto', 'qual-diminuto'],
    ['perfect', 'qual-justa'], ['major', 'qual-maior'], ['minor', 'qual-menor'],
    ['augmented', 'qual-aumentada'], ['diminished', 'qual-diminuta'],
    ['uníssono', 'unissono'], ['unison', 'unissono'],
    ['oitava', 'oitava'], ['octave', 'oitava'],
    ['trítono', 'tritono'], ['tritone', 'tritono'],
    ['a fundamental é', 'fundamental-e'], ['the root is', 'fundamental-e'],
    ['grau', 'grau'], ['degree', 'grau'], ['o', 'artigo-o'], ['the', 'artigo-o'],
    // Os acidentes também como PALAVRA, e não só como símbolo: o `ouvido-campo` declara "o sexto
    // grau bemol", e ali `bemol` está escrito por extenso.
    ['bemol', 'bemol'], ['sustenido', 'sustenido'], ['flat', 'bemol'], ['sharp', 'sustenido'],
  ] as [string, string][]) por(palavra, termo);
  // Do mais longo para o mais curto: "Maior" é prefixo de "Maior com sétima maior", e casar o curto
  // primeiro deixaria "com sétima maior" sobrando sem ninguém para dizer.
  return t.sort((a, b) => b[0].length - a[0].length);
})();

/**
 * O que está escrito quando existe uma frase gravada para aquilo — da mais longa para a mais curta,
 * senão `Dó3` casaria antes de `Dó♯3` e a nota sairia errada.
 */
const ESCRITAS_INTEIRAS: [string, string][] = FRASES
  .flatMap(f => (['pt', 'en'] as Locale[]).map(l => [f.escrito[l], f.termo] as [string, string]))
  .sort((a, b) => b[0].length - a[0].length);

/**
 * **As letras escritas**, nas duas convenções e da mais longa para a mais curta ("Sol" antes de
 * "Si"). O acidente é lido depois, pelo decompositor, e os dois juntos escolhem um termo composto.
 */
const LETRAS_ESCRITAS: [string, string][] = ([
  ['Dó', 'do'], ['Ré', 're'], ['Mi', 'mi'], ['Fá', 'fa'],
  ['Sol', 'sol'], ['Lá', 'la'], ['Si', 'si'],
  ['C', 'do'], ['D', 're'], ['E', 'mi'], ['F', 'fa'],
  ['G', 'sol'], ['A', 'la'], ['B', 'si'],
] as [string, string][]).sort((a, b) => b[0].length - a[0].length);

/** O sufixo do termo composto, pelo que está escrito depois da letra. */
const SUFIXO_DE_ACIDENTE: Record<string, string> = {
  '': '', '♯': '-s', '♭': '-b', '♯♯': '-ss', '♭♭': '-bb',
};

/** As qualidades de acorde que vêm coladas na fundamental: `Gm7`, `A♭7M`, `Cm7(9)`. */
const SUFIXOS: [string, string][] = ESCRITO
  .filter(([, termo]) => termo.startsWith('acorde-'))
  .flatMap(([escrito, termo]) => {
    const ids = Object.keys(CHORDS);
    const id = ids.find(i => termo === `acorde-${i}`);
    const sufixos = id ? [CHORDS[id as keyof typeof CHORDS].suffix.pt, CHORDS[id as keyof typeof CHORDS].suffix.en] : [];
    return [escrito, ...sufixos].filter(Boolean).map(x => [x, termo] as [string, string]);
  })
  .sort((a, b) => b[0].length - a[0].length);

/**
 * **Os termos para dizer um gabarito** — ou `null` quando alguma parte dele não se decompõe.
 *
 * Devolver `null` em vez de aproximar é deliberado: uma pronúncia inventada no ouvido de quem está
 * estudando é pior que repetir o som, que é o que o ciclo faz quando isto falha.
 */
export function termosDoGabarito(texto: string): string[] | null {
  let resto = texto.trim();
  const saida: string[] = [];
  let voltas = 0;

  while (resto.length > 0) {
    // Guarda contra laço infinito: cada volta tem de consumir alguma coisa.
    if (++voltas > 400) return null;

    const sep = SEPARADOR.exec(resto);
    if (sep) { resto = resto.slice(sep[0].length); continue; }

    /**
     * **A frase inteira primeiro.** Onde existe um clipe gravado de uma vez, ele ganha de montar por
     * palavras — é a correção do *"tesa meno"* que ele ouviu.
     *
     * E repare que isto casa **no meio** do gabarito, não só no todo: o `ouvido-tecla` revela tanto
     * `Dó3` quanto `Dó3 · 1`, e no segundo a nota é frase e o grau é termo solto.
     */
    const inteira = ESCRITAS_INTEIRAS.find(([escrito]) => resto.startsWith(escrito));
    if (inteira) { saida.push(inteira[1]); resto = resto.slice(inteira[0].length); continue; }

    // 1. uma nota — ANTES das frases, porque `Dó` começa igual a nada mas `B♭7M` começaria a casar
    //    como acorde sem a fundamental. A nota traz consigo acidentes, sufixo de acorde e oitava.
    /**
     * **A letra só é nota se o que vem depois não for o resto de uma palavra** — senão o "D" de
     * "Dórico" e o "B" de "Blues" seriam notas, e o nome da escala sairia soletrado.
     *
     * ⚠️ Mas a guarda sozinha era rígida demais, e isso foi medido: ela rejeitava `Fm` e `Emaj7`,
     * porque `m` É minúscula — e ali ela é o símbolo do acorde, não o começo de uma palavra. Com
     * isso `nota-comum` tinha 115 gabaritos mudos e o `tonica-de-ouvido` em inglês, 8. A exceção é
     * exatamente esta: minúscula passa quando ela abre um **símbolo de acorde conhecido**.
     */
    const letra = LETRAS_ESCRITAS.find(([nome]) => {
      if (!resto.startsWith(nome)) return false;
      const depois = resto.slice(nome.length).replace(/^[♭♯]+/, '');
      return !/^[a-záéíóúâêôãõç]/.test(depois) || SUFIXOS.some(([e]) => depois.startsWith(e));
    });
    if (letra) {
      let depois = resto.slice(letra[0].length);
      const accs = /^[♭♯]+/.exec(depois)?.[0] ?? '';
      depois = depois.slice(accs.length);
      /**
       * **A letra e o acidente escolhem UM termo.** Acidente triplo não existe em música tonal, mas
       * se aparecesse não haveria arquivo — e aí a regra do módulo vale: devolver `null` em vez de
       * dizer a nota errada.
       */
      const sufixoAcc = SUFIXO_DE_ACIDENTE[accs];
      if (sufixoAcc === undefined) return null;
      const termo = `nota-${letra[1]}${sufixoAcc}`;
      if (!VOCABULARIO[termo]) return null;
      saida.push(termo);
      resto = depois;

      // A qualidade de acorde colada na fundamental: `A♭7M`, `Gm7`, `Cm7(9)`.
      const sufixo = SUFIXOS.find(([e]) => resto.startsWith(e));
      if (sufixo) { saida.push(sufixo[1]); resto = resto.slice(sufixo[0].length); continue; }
      const oit = /^\d/.exec(resto);
      if (oit) { saida.push(`num-${oit[0]}`); resto = resto.slice(oit[0].length); }
      continue;
    }

    // 2. uma frase escrita conhecida: nome de escala, de acorde, de família, de apelido, qualidade
    const frase = ESCRITO.find(([escrito]) => resto.startsWith(escrito));
    if (frase) { saida.push(frase[1]); resto = resto.slice(frase[0].length); continue; }

    /**
     * 3. um ordinal em algarismo. **O gênero decide a palavra**: `3ª` é "terça" e `3º` é "terceiro",
     * e é o `º` do rótulo de modo ("4º modo da menor melódica") que pede o masculino.
     */
    const ord = /^(\d+)(ª|º|st|nd|rd|th)/.exec(resto);
    if (ord) {
      /**
       * Em inglês o sufixo não diz gênero ("1st mode", "3rd" de intervalo), então as duas tabelas
       * servem e a segunda é o recuo. É o que faltava para `1st mode of the Major scale`: em
       * português "1ª" nunca aparece — `intervalName` diz "uníssono" —, e por isso `ord-1` não
       * existe.
       */
      const candidatos = ord[2] === 'º' ? [`ordm-${ord[1]}`] : [`ord-${ord[1]}`, `ordm-${ord[1]}`];
      const id = candidatos.find(c => VOCABULARIO[c]);
      if (!id) return null;
      saida.push(id);
      resto = resto.slice(ord[0].length);
      continue;
    }

    /**
     * 4. um grau alterado, como `♭3` e `♯4` — **o acidente vem antes do número na escrita e DEPOIS
     * dele na fala**: escreve-se "♭3" e diz-se "três bemol". Trocar essa ordem era o erro mais
     * fácil de cometer aqui, e tem teste próprio.
     */
    const grau = /^([♭♯b#])(\d+)/.exec(resto);
    if (grau) {
      const num = `num-${grau[2]}`;
      if (!VOCABULARIO[num]) return null;
      saida.push(num, grau[1] === '♭' || grau[1] === 'b' ? 'bemol' : 'sustenido');
      resto = resto.slice(grau[0].length);
      continue;
    }

    // 5. um número solto: grau, oitava
    const num = /^\d/.exec(resto);
    if (num) { saida.push(`num-${num[0]}`); resto = resto.slice(1); continue; }

    // Sobrou algo que não sabemos dizer: melhor repetir o som que inventar pronúncia.
    return null;
  }

  return saida.length ? saida : null;
}

/** O gabarito é dizível com os arquivos que existem? */
export const dizivel = (texto: string) => {
  const t = termosDoGabarito(texto);
  return !!t && t.every(id => !!VOCABULARIO[id]);
};

/* ------------------------------------------------------------------ *
 * Tocar
 * ------------------------------------------------------------------ */

const cache = new Map<string, AudioBuffer>();
let soando: AudioBufferSourceNode[] = [];

/**
 * **O nome do arquivo de um termo.**
 *
 * Os ids trazem a notação de músico — `acorde-7(♭13)`, `acorde-7M#5` —, e isso não serve como nome
 * de arquivo nem como URL: `#` é o começo de um fragmento, parêntese pede escape, e `♭` não existe
 * em sistema de arquivos antigo. A tradução é fixa e **injetiva**, com teste que prova: dois termos
 * nunca podem cair no mesmo arquivo, porque aí uma qualidade falaria com a voz da outra.
 */
export const arquivoDoTermo = (id: string) => id
  .replace(/[♭]/g, 'b').replace(/[♯#]/g, 'd')
  .replace(/\(/g, '_').replace(/\)/g, '');

export const caminhoDoTermo = (id: string, locale: Locale) =>
  `${import.meta.env.BASE_URL ?? '/'}fala/${locale}/${arquivoDoTermo(id)}.mp3`;

/** Carrega e decodifica um termo, guardando o resultado: o mesmo "maior" soa centenas de vezes. */
async function carregar(id: string, locale: Locale): Promise<AudioBuffer | null> {
  const chave = `${locale}/${id}`;
  const guardado = cache.get(chave);
  if (guardado) return guardado;
  try {
    const r = await fetch(caminhoDoTermo(id, locale));
    if (!r.ok) return null;
    const buf = await audio().decodeAudioData(await r.arrayBuffer());
    cache.set(chave, buf);
    return buf;
  } catch {
    return null;
  }
}

/** Deixa os termos prontos antes de precisar deles — o ciclo não pode esperar rede no meio. */
export async function prepararFala(ids: string[], locale: Locale) {
  await Promise.all([...new Set(ids)].map(id => carregar(id, locale)));
}

export function calarFala() {
  for (const s of soando) { try { s.stop(); } catch { /* já parou */ } }
  soando = [];
}

/**
 * **Diz o gabarito, agendado no relógio do áudio** — e devolve quanto tempo vai levar, em segundos.
 *
 * A emenda entre termos é de 60 ms, medida a ouvido contra 0 e 120: sem pausa "lá bemol dois" sai
 * como uma palavra só, e com 120 ms soa como ditado de telefone.
 *
 * Devolve 0 e não toca nada se qualquer termo faltar — quem chama trata isso repetindo o som, e é
 * por isso que a resposta é o tempo e não um booleano: 0 significa "não falei".
 */
export async function dizer(texto: string, locale: Locale, quando = 0): Promise<number> {
  const ids = termosDoGabarito(texto);
  if (!ids) return 0;
  const bufs = await Promise.all(ids.map(id => carregar(id, locale)));
  if (bufs.some(b => !b)) return 0;

  const EMENDA = 0.06;
  const ctx = audio();
  let t = Math.max(quando, now() + 0.03);
  const comeco = t;
  for (const buf of bufs as AudioBuffer[]) {
    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.connect(ctx.destination);
    src.start(t);
    soando.push(src);
    src.onended = () => { soando = soando.filter(s => s !== src); };
    t += buf.duration + EMENDA;
  }
  return t - comeco;
}

/**
 * **O app tem voz própria neste idioma?** Pergunta ao manifesto que o gerador escreve.
 *
 * Existe porque a resposta muda por idioma e não por aparelho: o português já tem os arquivos, o
 * inglês ainda espera o Paulo escolher a voz. Quem chama usa isto para decidir entre a voz do app e
 * o recuo — e o recuo não é mais a síntese do aparelho como promessa, é "o som toca de novo", que
 * sempre funciona.
 */
const manifestos = new Map<Locale, Promise<boolean>>();
export function temFalaPropria(locale: Locale): Promise<boolean> {
  const guardado = manifestos.get(locale);
  if (guardado) return guardado;
  /**
   * ⚠️ **`r.ok` não basta, e isto foi medido**: em 08/12, quando o inglês ainda não tinha voz, o
   * aviso "este aparelho não tem voz" desapareceu na interface inglesa — porque o servidor devolve o
   * `index.html` com status 200 para qualquer caminho que não existe (é o recuo de aplicação de
   * página única), e o manifesto "existia" sendo HTML. Os dois idiomas têm voz desde 09/12, mas a
   * armadilha continua valendo para o próximo que não tiver.
   */
  const p = fetch(`${import.meta.env.BASE_URL ?? '/'}fala/${locale}/manifesto.json`)
    .then(r => (r.ok ? r.json() : null))
    .then(m => typeof m?.termos === 'number' && m.termos > 0)
    .catch(() => false);
  manifestos.set(locale, p);
  return p;
}
