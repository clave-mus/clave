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
 * não há rede e não há aparelho que possa estar sem a voz. A voz é a **cadu**, escolhida por ele num
 * teste cego entre as quatro vozes pt-BR que existem.
 *
 * ⚠️ **Isto não é música de IA** — é o nome de um intervalo lido em voz alta. A proibição da visão é
 * de música gerada; ele decidiu explicitamente que voz gerada não é o mesmo caso.
 *
 * ## Por que por TOKEN, e não por frase
 *
 * A primeira ideia era um arquivo por gabarito. Medi antes de construir, gerando os gabaritos de
 * todos os itens de ouvido com todos os atalhos: **18 013 gabaritos distintos**, dos quais 15 810 só
 * do `melodia-de-ouvido` (coisas como `6-2-♭3 · Dó-Fá-Fá♯`). Arquivo por frase é impossível.
 *
 * Mas o vocabulário é **composto**, e é aí que a conta vira pequena: nota é letra + acidente,
 * intervalo é ordinal + qualidade, oitava é um dígito. Montando o gabarito de pedaços, são ~120
 * arquivos de ~7 KB — **menos de 1 MB por idioma** para dizer dezoito mil respostas.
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
import { ALL_SCALE_IDS, CHORDS } from '../theory/core';
import { audio, now } from './engine';

/** Um termo do vocabulário: o id do arquivo e o que o sintetizador diz em cada idioma. */
export type Termo = Record<Locale, string>;

/**
 * **As sete letras.** Em português o nome da nota é uma palavra; em inglês é uma letra, e por isso o
 * texto en é escrito como a letra se pronuncia — "C" solto o sintetizador leria como palavra.
 */
const LETRAS: Record<string, Termo> = {
  'nota-do': { pt: 'Dó', en: 'see' },
  'nota-re': { pt: 'Ré', en: 'dee' },
  'nota-mi': { pt: 'Mi', en: 'ee' },
  'nota-fa': { pt: 'Fá', en: 'eff' },
  'nota-sol': { pt: 'Sol', en: 'jee' },
  'nota-la': { pt: 'Lá', en: 'ay' },
  'nota-si': { pt: 'Si', en: 'bee' },
};

/** A ordem das letras como `theory/core.ts` as numera: dó = 0. */
export const LETRAS_POR_INDICE = ['nota-do', 'nota-re', 'nota-mi', 'nota-fa', 'nota-sol', 'nota-la', 'nota-si'];

const ACIDENTES: Record<string, Termo> = {
  sustenido: { pt: 'sustenido', en: 'sharp' },
  bemol: { pt: 'bemol', en: 'flat' },
  // Para os dobrados, que aparecem em tonalidade livre: "fá dobrado sustenido".
  dobrado: { pt: 'dobrado', en: 'double' },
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
  'ord-9': { pt: 'nona', en: 'ninth' },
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
  'acorde-7(b5)': { pt: 'Dominante com quinta bemol', en: 'dominant flat five' },
  'acorde-7(#5)': { pt: 'Dominante com quinta aumentada', en: 'dominant sharp five' },
};

/** Cola: as poucas palavras de ligação que algum gabarito usa. */
const COLA: Record<string, Termo> = {
  'fundamental-e': { pt: 'a fundamental é', en: 'the root is' },
  grau: { pt: 'grau', en: 'degree' },
};

/** O vocabulário inteiro: um arquivo de áudio por chave, por idioma. */
export const VOCABULARIO: Record<string, Termo> = {
  ...LETRAS, ...ACIDENTES, ...ORDINAIS, ...ORDINAIS_M, ...QUALIDADES, ...NUMEROS,
  ...ESCALAS, ...ACORDES, ...MODOS, ...COLA,
};

export const TERMOS = Object.keys(VOCABULARIO);

/* ------------------------------------------------------------------ *
 * A decomposição
 * ------------------------------------------------------------------ */

/** O que se pula sem dizer nada: espaços e os separadores que a tela usa para organizar. */
const SEPARADOR = /^[\s·—–/,()]+/;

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
  ] as [string, string][]) por(palavra, termo);
  // Do mais longo para o mais curto: "Maior" é prefixo de "Maior com sétima maior", e casar o curto
  // primeiro deixaria "com sétima maior" sobrando sem ninguém para dizer.
  return t.sort((a, b) => b[0].length - a[0].length);
})();

/** As letras de nota nas duas convenções, da mais longa para a mais curta ("Sol" antes de "Si"). */
const LETRAS_ESCRITAS: [string, string][] = ([
  ['Dó', 'nota-do'], ['Ré', 'nota-re'], ['Mi', 'nota-mi'], ['Fá', 'nota-fa'],
  ['Sol', 'nota-sol'], ['Lá', 'nota-la'], ['Si', 'nota-si'],
  ['C', 'nota-do'], ['D', 'nota-re'], ['E', 'nota-mi'], ['F', 'nota-fa'],
  ['G', 'nota-sol'], ['A', 'nota-la'], ['B', 'nota-si'],
] as [string, string][]).sort((a, b) => b[0].length - a[0].length);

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

    // 1. uma nota — ANTES das frases, porque `Dó` começa igual a nada mas `B♭7M` começaria a casar
    //    como acorde sem a fundamental. A nota traz consigo acidentes, sufixo de acorde e oitava.
    const letra = LETRAS_ESCRITAS.find(([nome]) => resto.startsWith(nome) && !/^[a-záéíóúâêôãõç]/.test(resto.slice(nome.length)));
    if (letra) {
      const depois = resto.slice(letra[0].length);
      const accs = /^[♭♯]+/.exec(depois);
      const sufixo = SUFIXOS.find(([e]) => depois.slice(accs?.[0].length ?? 0).startsWith(e));
      const oit = /^\d/.exec(depois.slice(accs?.[0].length ?? 0));
      // Letra solta sem nada em volta é nota só quando ela é mesmo um nome de nota no contexto:
      // em português sempre é; em inglês uma maiúscula isolada também, porque a tela só escreve
      // maiúscula de nota ali.
      saida.push(letra[1]);
      resto = depois;
      if (accs) {
        if (accs[0].length > 1) saida.push('dobrado');
        saida.push(accs[0][0] === '♭' ? 'bemol' : 'sustenido');
        resto = resto.slice(accs[0].length);
      }
      if (sufixo) { saida.push(sufixo[1]); resto = resto.slice(sufixo[0].length); continue; }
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
   * ⚠️ **`r.ok` não basta, e isto foi medido**: com a interface em inglês — que ainda não tem voz —
   * o aviso "este aparelho não tem voz" desapareceu, porque o servidor devolve o `index.html` com
   * status 200 para qualquer caminho que não existe (é o recuo de aplicação de página única). O
   * manifesto "existia" sendo HTML. Conferir que é JSON com o campo dentro é o que torna a pergunta
   * verdadeira.
   */
  const p = fetch(`${import.meta.env.BASE_URL ?? '/'}fala/${locale}/manifesto.json`)
    .then(r => (r.ok ? r.json() : null))
    .then(m => typeof m?.termos === 'number' && m.termos > 0)
    .catch(() => false);
  manifestos.set(locale, p);
  return p;
}
