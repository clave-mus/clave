# SA · Solfejar acorde

O cartão de soletrar acorde: a cifra de um lado, as notas do outro, **sem veredito nenhum**.

Ideia do Paulo em 18/12/2026, desenhada com ele na mesma conversa:

> *"um acorde aleatório. ex.: Gsus4♯9. aí pede pro usuário as notas que compõem esse acorde e,
> opcionalmente, pra ele solfejar o arpejo. estou pensando em ser em estilo flashcard
> (autoavaliação). aí ao 'ver a resposta', já pode vir (ou nao) o som do arpejo. e aí é legal que o
> usuário possa ouvir nota por nota se quiser, pra corrigir seu solfejo, como nos voicings de piano."*

## As cinco decisões dele, antes de qualquer linha

| | O que ele decidiu |
|---|---|
| **Veredito** | **Não tem.** Nada de *como foi?* — *"eu acho que isso só atrapalha"*. Vale também para a pergunta de confiança que às vezes aparece depois de dez respostas: sem tentativa gravada, ela não aparece aqui |
| **Item ou modo** | **Item novo**, ciente de que `teoria-acordes` já existiu e foi cortado em 04/11 por ter par na pauta |
| **Vocabulário** | **Pode ampliar** com os diferentões — alterações simultâneas, suspensos com tensão —, *"nesse exercício especificamente é útil"*. Com uma condição: **qualidade nova fica só aqui** |
| **Voz** | O item **não exige voz**. `requires.voz` é filtro de contexto, não validação: declará-lo esconderia o item de todo lugar onde não dá para fazer barulho, e dizer as notas mentalmente funciona no ônibus |
| **Nome** | **Solfejar acorde** · *Spell the chord* · id `soletrar-acorde` |

## SA-1 · O cartão ✅ *feita em 18/12/2026*

**Pronto quando:** abrindo o item, uma cifra aparece sem som; *Ver a resposta* mostra as notas
escritas e nomeadas no teclado (tocando o arpejo, ou não, conforme a configuração); cada tecla do
acorde toca sozinha; **nenhuma pergunta de julgamento aparece**; e a suíte inteira passa, incluindo o
inventário. ✅

### A peça nova: a superfície `cartao`

Não era a `autoavaliacao` com os três botões escondidos. **Ali o julgamento é a resposta** — é dele
que sai a tentativa gravada. Aqui não há resposta nenhuma, e isso muda quatro coisas na máquina:

- a pergunta **nunca sai da fase `ask`**: sem fase de veredito, o Player não escreve "Acertou!", não
  avança sozinho e não mostra a resposta como correção;
- **nenhuma tentativa é gravada.** Um registro exige uma `Response`, e inventar uma ("visto")
  afirmaria um gesto que não houve;
- o **placar some** do cabeçalho — `0/12 acertos` num item que não confere nada é mentira que
  desanima. Fica a contagem de cartões, que move a barra e o alvo de uma etapa de rotina;
- o histórico grava **só minutos**: `correct`/`total` virariam `0/12` na lista do Progresso.

**É o primeiro item de série com `validation: ['none']`**: termina em N cartões (por isso `serie`) e
não afirma nada sobre eles (por isso `none`). As duas pontas estão travadas nos dois sentidos em
`cartao-sem-veredito.test.ts` — item com cartão declara `none`, item que confere não mostra cartão.

### E `ParteDoSom.aoRevelar`

O pedaço marcado assim toca ao virar o cartão, em vez de esperar um clique. Declarado e não
deduzido, pela mesma razão de `partes` ser opt-in: quem sabe se o som ajuda ou estraga é o item — e
aqui é configuração de quem estuda (*Tocar o arpejo ao ver a resposta*, ligado por padrão).

### Contrato de saída

| O quê | Onde |
|---|---|
| As duas pontas do cartão, nos dois sentidos | `cartao-sem-veredito.test.ts` |
| A revelação é exatamente o que soou, com nome em toda tecla | idem |
| O gabarito cabe na voz (48–81) e nada soa antes de a pessoa pedir | idem |
| O arpejo automático liga e desliga, e o botão de ouvir fica | idem |
| As 27 qualidades chegam à tela, e as famílias cobrem a lista toda | `vocabulario-do-cartao.test.ts` |
| A grafia das notas vem de `buildChord`, qualidade por qualidade | idem |
| Nenhuma cifra com acidente dobrado na fundamental, em 400 sorteios | idem |
| **Por onde uma qualidade nova vazaria** (ver `SA-2`) | idem |
| O inventário medido bate | `catalogo-hoje.test.ts`, 13 conferências |

**Medido, e é para o Paulo ver antes de publicar:** 25 dos 324 pares fundamental × qualidade (8%)
saem com **acidente dobrado** nas notas — `C°7` = `Dó Mi♭ Sol♭ Si♭♭` —, todos corretos pela teoria
(decisão dele em 20/11) e todos em `°`, `°7`, `m7(♭5)`, `(♯5)`, `7M(♯5)`, `7(♯9)`. Se incomodarem, a
saída é restringir a fundamental por qualidade, nunca a grafia.

**Dois efeitos colaterais, os dois de propósito:**

1. A porta **Teoria** voltou aos quatro itens da decisão 20, e a exceção `abaixoDoMinimoPorOra` saiu
   do código — ela estava lá desde que a revisão de 04/11 esvaziou a porta.
2. O item **não cabe em "em silêncio"**, apesar de ser fazível em silêncio: ele declara som (o arpejo
   do gabarito) e a dedução de contexto pergunta se o item *tem* som, não se ele o *exige*. Mexer na
   dedução mudaria todo item de audiar, onde o som **é** o exercício. Fica como fato medido.

**Fora de propósito:** nenhum grupo de rodízio em `grupos.ts`. O critério é *"faz sentido na mesma
etapa de rotina"*, e não há grupo de teoria — dois itens com o mesmo propósito já seriam um, e é
curadoria do Paulo propor o primeiro.

## SA-2 · Ampliar o vocabulário de acordes 👤 *aprovada, não feita*

O `Gsus4(♯9)` do exemplo dele **não existe**: `CHORDS` recusa duas alterações simultâneas, e a razão
escrita lá é de outro item (*"não acrescenta nada ao exercício, que pergunta a fundamental"*). Ele
aprovou ampliar.

**Por que é tarefa à parte:** ampliar junto misturaria duas revisões dele — *"o exercício está
certo?"* e *"este acorde se escreve assim?"*.

**O que ela custa, medido antes:**

1. ⚠️ **Qualidade nova vaza sozinha para dois itens de ouvido.** `comMesmoNucleo()` devolve toda
   qualidade com o mesmo miolo 1-3-5-7, e é assim que `tonica-de-ouvido` e `ouvido-campo` enfeitam o
   V. Um `7(♯9♭13)` novo entraria ali **sem ninguém escrever uma linha** — verificado desfazendo:
   acrescentar a qualidade faz cinco conferências falharem, entre elas a dos enfeites. A condição
   dele é *"fica só aqui"*, então a tarefa precisa tirá-la do alcance de `comMesmoNucleo` (ou levar a
   pergunta de volta para ele).
2. **Pronúncia obrigatória, e o mp3 é gerado à mão.** `fala.test.ts` exige texto em pt e en para toda
   qualidade de `CHORDS`; o áudio é pré-gerado por `scripts/gerar-fala.mjs` (piper local, 241
   arquivos por idioma, teto de 300). **Texto faltando quebra a suíte; arquivo faltando não quebra
   nada e some em silêncio** no mãos livres.
3. **As listas de família são explícitas** e por isso não crescem sozinhas: a qualidade nova precisa
   entrar na família do cartão, e `vocabulario-do-cartao.test.ts` falha enquanto ela não entrar.

**Não faça:** não publique nada (o item nasce `rascunho`, e publicar é passo dele — decisão 51); não
invente nomenclatura para acorde que a música escreve de mais de um jeito; não acrescente qualidade
sem grafia conferida nas doze fundamentais.
