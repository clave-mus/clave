import type ptContent from './content.pt';
import type { Shape } from './index';

const enContent: Shape<typeof ptContent> = {
  modules: {
    ouvido: { name: 'Ear', short: 'Recognising what you hear' },
    instrumento: { name: 'Mapping the instrument', short: 'Where every note lives on the neck and the keys' },
    leitura: { name: 'Reading', short: 'From the written note to the sound' },
    tecnica: { name: 'Technique', short: 'Motor control and evenness' },
    teoria: { name: 'Theory', short: 'The names and the reasons' },
  },
  instruments: {
    piano: 'Piano / keyboard',
    violao: 'Guitar',
    baixo: 'Bass',
  },
  // The nine doors (decisions 20, 79 and 80). Not literal translations: what matters is each line
  // doing in English what it does in Portuguese — describing the content, never labelling the reader.
  portas: {
    'notas-no-instrumento': { nome: 'Master the notes on your instrument', apoio: 'Know where every note is, without hunting for it.' },
    ouvido: { nome: 'Improve your ear', apoio: 'Recognise what you hear — intervals, chords, scales, degrees.' },
    harmonia: { nome: 'Follow and understand harmony', apoio: 'Diatonic chords, chord symbols and voice leading: what holds the music up.' },
    teoria: { nome: 'Learn music theory', apoio: 'The names and the reasons behind what you already play.' },
    leitura: { nome: 'Learn to read sheet music', apoio: 'From the written note to the sound, without stalling.' },
    ritmo: { nome: 'Rhythm and internal pulse', apoio: 'Subdivision, rhythm reading, and playing in time.' },
    tecnica: { nome: 'Improve technique and precision', apoio: 'Coordination, finger independence, and control of your sound.' },
    improviso: { nome: 'Improvise and solo', apoio: 'What prepares improvisation: scales, arpeggios, target notes, and vocabulary.' },
    comecar: { nome: "I don't know where to start", apoio: 'Three questions and a suggested routine. You can change all of it later.' },
  },
  goals: {
    improvisar: 'Improvise fluently',
    harmonia: 'Write beautiful progressions',
    'tirar-de-ouvido': 'Learn songs by ear',
    'ler-partitura': 'Read sheet music',
    agilidade: 'Build agility',
    jazz: 'Play jazz',
    repertorio: 'Learn songs',
  },
  // O Caminho (decisão 111): a ordem sugerida, a razão de cada passo. Estrutura em
  // `src/catalog/caminho.ts`; aqui só o texto.
  caminhos: {
    ouvido: {
      nome: 'Ear', apoio: 'An order we suggest for anyone starting out on the subject. Begin wherever you like.',
      linhas: {
        funcao: {
          nome: 'Function within a key', apoio: 'What grows here is the context you get before you judge: a note, a chord, a cadence.',
          secoes: {
            'contra-referencia': 'The note against a reference',
            'contra-acorde': 'The note against a chord',
            'desenho-contra-acorde': 'The shape against a chord',
            'contra-cadencia': 'The melody against a cadence',
            'grau-no-campo': 'The degree within the field',
          },
        },
        acorde: {
          nome: 'The chord as an object', apoio: 'There is no key here: the chord is its own context. That is why this line sits beside the first one rather than continuing it.',
          secoes: {
            qualidade: 'The quality',
            'nota-no-baixo': 'The note in the bass',
            'fundamental-cantada': 'The root, sung',
            'nota-em-funcoes': 'One note, many functions',
          },
        },
        escala: {
          nome: 'The scale as a colour', apoio: 'Neither function nor chord: recognising a scale by how the whole of it sounds.',
          secoes: {
            escala: 'The scale',
          },
        },
        intervalo: {
          nome: 'Interval', apoio: 'It sits beside the three lines because it anchors to no tonic: it is the distance between two sounds, measured without a centre.',
          secoes: {
            intervalo: 'Interval',
          },
        },
        'sem-veredito': {
          nome: 'No verdict', apoio: 'Environments and tasks: nothing is checked here. You switch it on, you practise, you stop when you like.',
          secoes: {
            'sem-maos': 'No looking, no answering',
            'nota-sobre-campo': 'The note against the whole field',
            acompanhamento: 'What plays along',
          },
        },
        audiar: {
          nome: 'Audiate', apoio: 'Here you produce instead of recognising, and you are the judge — so what comes out of this is self-assessment, not measurement.',
          secoes: {
            audiar: 'Audiate',
          },
        },
      },
      passos: {
        'ouvido-tecla': {
          'tonica-e-quinta': 'Two degrees only, and the fifth is the most stable relation there is.',
          'graus-da-maior': 'The same reference, now with the whole scale in play.',
          'no-meu-instrumento': 'Same question, different surface: now you also need to know where the note lives on your neck.',
          'na-pauta': 'Same question with the notation layer on top.',
          'audiar-grau': 'Read the number, sing the degree, check afterwards.',
        },
        'ouvido-celulas': {
          'uma-nota': 'The reference stops being a note and becomes a triad. More support, and the answer becomes the degree.',
          menor: 'The same, in a minor field.',
          'par-dois-acordes': 'The same note against two chords: the note stays, the function changes.',
          'par-campo-inteiro': 'The same, with all seven degrees as the context chord.',
          'relacao-com-o-acorde': 'What you say changes: not the degree of the key, but what the note is of that chord.',
          'quatro-alternativas': 'Back to naming degrees, but among four options.',
          'tres-notas': 'No options: you name all three degrees.',
          pentatonica: 'Five notes, pentatonic — more notes to hold, fewer candidates.',
          'cinco-notas': 'Five notes in the major scale.',
          'sobre-o-v': 'The context chord stops being the tonic.',
          'acorde-sorteado': 'And becomes any degree of the field.',
          'melodia-por-baixo': 'The melody moves below the chord, where it is harder to pick out.',
        },
        'reconhecer-padroes-escala': {
          'penta-tres': 'Three notes instead of one — and you only have to say where the shape started.',
          'penta-quatro': 'One more note to hold.',
          'maior-quatro': 'From pentatonic to major: from five candidates to seven.',
          'so-tonica': 'The context shrinks: a single note instead of the triad.',
          'audiar-penta': 'A four-note shape, starting from a given degree.',
          'audiar-maior': 'In the major scale, from any degree.',
        },
        'melodia-de-ouvido': {
          tres: 'The context becomes a whole cadence — more tonal support than anything before it.',
          graus: 'The same melody, answered by degree instead of on the surface.',
          cinco: 'Five notes to hold.',
          aproximacoes: 'Notes from outside the scale come in, but they resolve.',
          'alteradas-soltas': 'And now loose, without resolving.',
          'audiar-graus': 'A written sequence of degrees, to sing before hearing it.',
          'audiar-pauta': 'The same thing, read on the staff.',
        },
        'ouvido-campo': {
          'so-o-numero': 'The lone chord goes, the cadence arrives — and the answer is just the degree number.',
          'maior-triades': 'The answer becomes the chord, not the number.',
          'maior-tetrades': 'With sevenths.',
          'menor-triades': 'The same, in a minor field.',
          'menor-tetrades': 'With sevenths.',
          'menor-dominante': 'The V7 and the vii° come in — the two outsiders minor always uses.',
          'maior-emprestimos': 'Modal interchange in the major field.',
          'menor-emprestimos': 'And in the minor field.',
          'maior-alterados': 'Altered dominants.',
          'melodia-por-cima': 'A note held above the chord — two things at once.',
          'melodia-por-baixo': 'The same note, below.',
          'melodia-sorteada': 'And now a random note, which you also have to find.',
          'audiar-o-grau': 'Read the degree and audiate the whole arpeggio.',
        },
        'ouvido-acorde': {
          'maior-menor': 'Two qualities. This is the door.',
          triades: 'All four triads.',
          suspensos: 'The suspended chords come in, neither major nor minor.',
          'com-sexta': 'And the sixths.',
          tetrades: 'The five seventh chords.',
          'com-nona': 'With the ninth.',
          voicings: 'The same seventh chords, spread in a piano voicing instead of stacked.',
          'dominantes-alterados': 'The altered dominants.',
          tudo: 'All thirteen qualities together — a terminal node, not a way in.',
        },
        'baixo-de-ouvido': {
          'do-acorde': 'The chord sounds with one of its own notes in the bass, played on a bass: say which degree. This is recognising inversions by ear.',
          'do-acorde-tetrades': 'With sevenths: one more chord tone that can sit underneath.',
          'da-escala': 'Now the bass is a scale note that is not in the chord — the slash chord, like C/D.',
          'de-fora': 'And now from outside the scale: chromatic pedal, passing bass.',
          'todas': 'Any of the twelve — a terminal node, not a way in.',
        },
        'tonica-de-ouvido': {
          triades: 'You stop recognising and start producing: the chord sounds, you sing the root. You are the judge.',
          tetrades: 'With sevenths.',
          coloridos: 'With extensions and alterations, where the root hides further.',
          'sem-raiz': 'And now the root does not sound, and the chord name is not shown.',
        },
        'nota-comum': {
          'so-fundamental': 'The view flips: the note stays put and the chords move underneath it.',
          triades: 'It can be root, third or fifth.',
          'com-setima': 'And seventh.',
          'com-sexta': 'And sixth.',
          tensoes: 'And ninth, eleventh, thirteenth.',
          invertidos: 'With the bass moving around.',
        },
        'ouvido-escala': {
          tres: 'Three scales that sound clearly apart.',
          modos: 'The seven modes, which are one scale seen from seven places.',
          'modos-harmonica': 'The modes of the harmonic minor.',
          'modos-melodica': 'Those of the melodic minor.',
          'modos-todos': 'The three families mixed together.',
          todas: 'Everything together — a terminal node.',
          livre: 'The same, transposed: here the key really does change what sounds.',
        },
        'maos-livres': {
          intervalos: 'The same material, without looking and without answering: the question plays, you think, the answer comes.',
          acordes: 'Chord qualities, in the same cycle.',
          graus: 'Degrees over the chord.',
          escalas: 'Scales and modes.',
          tudo: 'Everything mixed, which is how it turns up in music.',
        },
        'relacoes-melodia-harmonia': {
          'maior-triades': 'The note stays put and all seven chords move underneath it. Nothing is checked: you listen and compare.',
          'maior-tetrades': 'With sevenths in the chords.',
          menor: 'In the minor field.',
          harmonica: 'In the harmonic minor field, where the leading note changes everything.',
          cromatico: 'With notes from outside the scale, which is where the comparison gets interesting.',
        },
        backing: {
          pop: 'A simple progression playing while you practise whatever you like over it.',
          'ii-v-i': 'The ii–V–I, which is the context of most nodes on this path.',
          blues: 'Twelve bars of blues.',
          samba: 'With a samba groove.',
          andaluz: 'The Andalusian cadence, in minor.',
          modula: 'Modulating to the relative minor — two keys in one lap.',
        },
        'ouvido-intervalo': {
          melodicos: 'Two notes, one after the other, going up.',
          descendo: 'Going down, which is harder to hear.',
          livre: 'It differs from the first only in how the notes are spelled: in this exercise the key does not change what sounds.',
        },
        'ouvido-intervalo-harmonico': {
          harmonicos: 'The two notes together, which is a different skill.',
          livre: 'Same note: here the key only changes the spelling.',
          'audiar-notas': 'The two notes sound together and you sing each one — the only step here that plays first.',
        },
      },
    },
    ritmo: {
      nome: 'Rhythm', apoio: 'A path of its own, not a section of the ear one: there is no pitch here at all, only attacks in time.',
      linhas: {
        figuras: {
          nome: 'From note values to devices', apoio: 'It starts from a single cell and adds what makes a bar hard to write down.',
          secoes: {
            celula: 'A single cell',
            figuras: 'The note values',
            recursos: 'The devices',
          },
        },
      },
      passos: {
        'ritmo-ouvido': {
          'celula-isolada': 'One cell, played once.',
          'celula-repetida': 'The same cell looped, which gives you time to hear inside it.',
          minimas: 'A whole bar, half notes only.',
          seminimas: 'Quarter notes come in.',
          colcheias: 'Then eighth notes.',
          semicolcheias: 'Then sixteenth notes.',
          ligaduras: 'Back to longer values, now tied to each other.',
          quialteras: 'Tuplets, which do not fit the binary division.',
          pontuadas: 'Dotted notes.',
          esparsas: 'Few notes in a lot of space, which is hard to count.',
          essenciais: 'The essential cells, everything at once.',
        },
      },
    },
  },
};

export default enContent;
