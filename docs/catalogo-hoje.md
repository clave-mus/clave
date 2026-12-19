# O catálogo hoje

**O que existe no app, item por item, medido no código.** Escrito em 15/12/2026.

> ### Este documento não é o [catalogo.md](catalogo.md)
>
> O `catalogo.md` descreve o catálogo **planejado** — as ~95 famílias, os oito motores, a matriz de
> objeto × tarefa, o portão de qualidade. É o mapa de onde queremos chegar.
>
> Este aqui é o **inventário do que está construído**: 36 itens, o que cada um pergunta, com que
> configurações, com que atalhos, em que estado de publicação e em que contexto ele cabe. Quando os
> dois divergirem, **nenhum dos dois está errado**: um diz o plano, o outro diz o estoque.
>
> E não é o [revisao-pendente.md](revisao-pendente.md), que lista os rascunhos **com as perguntas de
> revisão** do Paulo. Lá o recorte é "o que falta conferir"; aqui é "o que tem".
>
> E não é o **Caminho** (decisões 111 e 112), que é uma **ordem sugerida** sobre parte deste estoque —
> 107 dos 128 atalhos, todos de Ouvido. A ordem e a razão de cada passo ficam em
> `src/catalog/caminho.ts` e em `src/i18n/content.*.ts`; aqui o inventário não ordena nada.

> ### Como ele não envelhece
>
> O documento que mente é pior que o documento que falta — é a lição que a tabela de motores do
> `catalogo.md` aprendeu caro. Então **`src/catalog/catalogo-hoje.test.ts` falha** se: um item do
> código não tiver ficha aqui · a ficha citar um id que não existe mais · qualquer número de "Os
> números" ou da tabela por área não bater com a medição · uma ficha disser o número errado de
> atalhos, anunciar atalho onde não há, deixar de marcar uma série **sem atalhos**, errar o estado de
> publicação, ou esquecer de dizer que o item **exige instrumento**.
>
> São treze conferências, e nenhuma delas julga nada — só comparam este texto com o código. Mexeu no
> catálogo, mexa aqui na mesma tarefa: é o passo 7 do [novo-item.md](novo-item.md), *"alguma contagem
> em documento mudou?"*, que é o passo que mais se esquece.

---

## Os números

| | |
|---|---|
| **Itens** | **38** — 26 séries, 9 tarefas, 3 ambientes |
| **Atalhos (presets)** | **126**, em 23 dos 38 itens |
| **Configurações declaradas** | **227** no total |
| **Publicação** | 3 publicados · 19 legados · 16 rascunhos |

Por área (as cinco decididas em 19–20/11, `src/data/modules.ts`):

| Área | Itens | Atalhos |
|---|---|---|
| **Ouvido** | 17 | 99 |
| **Leitura** | 7 | 13 |
| **Mapear o instrumento** | 6 | 8 |
| **Técnica** | 5 | 0 |
| **Teoria** | 3 | 6 |

**O catálogo é, hoje, um catálogo de ouvido.** 17 dos 38 itens e 107 dos 134 atalhos estão numa área
só — e é a área que o beta diz ser a aposta, então o desequilíbrio é escolha, não descuido. Mas é
desequilíbrio, e fica registrado aqui para quem for desenhar navegação em cima disto.

---

## Como ler as fichas

**Tipo** é o término da etapa, propriedade do item e não configuração
([camadas.md](camadas.md#1-os-quatro-níveis)):

- **série** — N perguntas, conferidas → produz **evidência**
- **tarefa** — termina na autoavaliação *consegui / com ajuda / repetir* → produz **autoavaliação**
- **ambiente** — você liga e para quando quiser → produz **atividade**, sem veredito

**Estado** é publicação (decisão 91): `rascunho` (construído, não revisado — o padrão), `legado` (já
existia antes do portão, sem revisão formal), `publicado` (revisado pelo Paulo, com data e nome).
**O portão está desligado até o beta**, então rascunho aparece para todos hoje.

**Confere** é o modo de validação padrão — o primeiro que o item declara.

**Respeita** são os parâmetros de prática que o item de fato lê (decisão 87): `key` (tonalidade),
`range` (região) e `material`. **Não é opinião: é medido** por `contexto-declarado.test.ts`, que
instrumenta as funções de contexto e compara com o que o `make` chama de verdade. Vazio significa
que a tela não oferece esses controles, porque ali eles não mudariam nada.

**Cabe em** são os contextos de prática, **deduzidos** (`src/catalog/context.ts`), não declarados:
de bolso · no ônibus · em silêncio · com o instrumento.

**Atalhos** são os presets nomeados pelo conteúdo (decisão 100). **O primeiro atalho é a porta de
entrada do item**: quem abre sem nada salvo cai nele, settings e tonalidade junto.

---

## Ouvido · 17 itens, 107 atalhos

### Séries

**`ouvido-intervalo` — Intervalo melódico** · série · legado · 12 configurações · confere
determinístico · respeita tonalidade, região e material · cabe no ônibus e com o instrumento
> As notas soam uma depois da outra, subindo ou descendo — ouça e reconheça o intervalo.

Responde entre os intervalos, ou apontando numa superfície (pauta, teclado, braço). Tem modo
**audiar**: a pergunta vem escrita e o gabarito fica atrás de um botão.
**Atalhos (4):** Todos, melódicos (dó maior) · Todos, descendo (dó maior) · Com nonas, décimas e
décimas primeiras · Todos, misto, tonalidade
livre.

**`ouvido-intervalo-harmonico` — Intervalo harmônico** · série · **rascunho** · 11 configurações ·
determinístico · respeita tonalidade, região e material · ônibus, instrumento
> Duas notas soam juntas depois do contexto — diga que intervalo é. Dá para ouvir cada nota sozinha,
> apontá-las na superfície, ou audiá-las uma a uma.

Item separado do melódico **por decisão do Paulo** em 19/11, contra a recomendação da análise:
*"requer outra habilidade — ouvir duas notas juntas e entender que intervalo é aquele"*.
**Atalhos (4):** Todos, harmônicos (dó maior) · Harmônicos, audiando as notas · Com nonas, décimas e
décimas primeiras · Todos, misto,
tonalidade livre.

**`ouvido-acorde` — Qualidades de acordes** · série · legado · 14 configurações · determinístico ·
respeita tonalidade e região · ônibus, instrumento
> Reconheça a qualidade do acorde que soa — maior, menor, com sétima, alterado.

27 qualidades, agrupadas em cinco famílias **por número de notas** (tríades, tétrades, extensões,
alterados, sextas) — as listas compartilhadas de `theory/core.ts` deixariam quatro qualidades órfãs.
**Atalhos (10):** Tétrades e a nona · Dominantes alterados · Tríades e acordes com sexta · Todas as
qualidades · Maior e menor · Só tríades · Só tétrades · Com suspensos · Todas as qualidades,
tonalidade livre · Tétrades em voicings de piano.

**`baixo-de-ouvido` — Que nota está no baixo?** · série · **rascunho** · 4 configurações ·
determinístico · **não respeita nada**, e declara isso · ônibus, instrumento
> Um acorde soa com uma nota no baixo, com som de baixo. Diga que grau do acorde essa nota é.

Ideia dele em 16/12, **redesenhada com ele no mesmo dia**: a primeira versão media o grau contra a
tonalidade, com o acorde vindo do campo; ele corrigiu para o grau do **acorde**, e aí o campo saiu
inteiro. Depois cortou mais — *"apenas notas do acorde ou de fora"* —, e isso **dissolveu a questão de
qual modo serve a qual qualidade**: medindo em graus a partir da fundamental, a nona é "2" e nenhum modo
é afirmado.

**Único item do app com dois timbres simultâneos** — o acorde no piano e o baixo na voz de baixo, o que
exigiu `SoundContent.comAnterior`. E **o único que não respeita nem tonalidade nem região**: registro de
baixo (Mi1–Sol2) é propriedade do instrumento, não da faixa de prática.
**Atalhos (4):** Notas do acorde, tríades · Notas do acorde, tétrades · Notas de fora do acorde · Dentro
e fora, misturadas. *Quatro nós da linha "o acorde como objeto" do Caminho.*

**`ouvido-campo` — Graus do campo harmônico** · série · **rascunho** · **17 configurações** (o item
mais configurável do catálogo) · determinístico · respeita tonalidade e região · ônibus, instrumento
> Ouça a cadência e diga que grau do campo soou — com empréstimos modais, se quiser.

**Atalhos (10):** Campo maior, tétrades · Campo maior, tríades · Maior com empréstimos modais ·
Campo menor, tétrades · Campo menor, tríades · Menor com V7 e vii° · Menor com empréstimos modais ·
Campo maior, dominantes alterados · Ler o grau e audiar o acorde · Responder só o número do grau.

> **Os três atalhos de melodia saíram em 17/12**, com os controles que os sustentavam: a nota sobre o
> acorde passou a morar só em "Notas sobre o acorde" (decisão dele). Ver
> [`NA-notas-sobre-o-acorde.md`](tarefas/NA-notas-sobre-o-acorde.md).

**`tonica-de-ouvido` — Tônica de ouvido** · série · **publicado** (19/11, Paulo) · 11 configurações ·
confere **autoavaliação** · respeita tonalidade · ônibus, instrumento
> Um acorde soa num voicing de piano e você canta ou imagina a fundamental. O app não ouve: quem
> julga é você.

**Atalhos (4):** Tétrades em dó maior · Tríades · Com extensões e alterações · Sem a fundamental, sem
o nome.
*Achado aberto:* em tonalidade livre, 42% das perguntas saíam com acidente dobrado — a tônica
sorteada é sempre grafada com sustenido. Medido em 26/11.

**`nota-comum` — Nota em várias funções** · série · **rascunho** · 8 configurações · autoavaliação ·
respeita tonalidade · ônibus, instrumento
> Uma nota parada, e os acordes em que ela cabe: solfeje o arpejo a partir dela. Inspirado no ear
> training do Tim Collins.

**Atalhos (6):** A nota como fundamental · Fundamental, terça e quinta de tríades · Com sétima ·
Tensões: nona, décima primeira, décima terceira · Acordes com sexta · Com o baixo mudando de lugar.

**`melodia-de-ouvido` — Melodia de ouvido** · série · **rascunho** · 12 configurações ·
determinístico · respeita tonalidade, região e material · ônibus, instrumento
> Ouça poucas notas depois do contexto e diga quais foram — ou leia a melodia e audie antes de
> conferir.

Confere por **contorno**: certo se toda nota está deslocada da esperada pelo mesmo número de oitavas.
**Atalhos (7):** Três notas em dó maior · Três notas, respondendo por grau · Cinco notas em dó maior
· Com aproximações cromáticas · Com notas alteradas soltas · Audiar uma sequência de graus · Audiar a
melodia escrita na pauta.

**`ouvido-escala` — Escalas de ouvido** · série · legado · 8 configurações · determinístico · respeita
tonalidade e região · ônibus, instrumento
> Reconheça a escala ou o modo.

Tem guarda `problema`: as duas menores melódicas soam idênticas subindo (decisão 70), então pedir
para distinguir as duas só na direção ascendente é recusado em vez de corrigido como erro.
**Atalhos (7):** Todas as escalas (dó maior) · Maior, menor e menor harmônica · Os sete modos · Todas,
tonalidade livre · Os modos da menor melódica · Os modos da menor harmônica · Os modos das três
famílias.

**`ouvido-celulas` — Notas sobre o acorde** · série · legado · 11 configurações · determinístico ·
respeita tonalidade e região · ônibus, instrumento
> Um acorde do campo soa com notas por cima. Diga que graus foram, o que cada um é sobre o acorde, ou
> as duas coisas — qual acorde e quais notas.

**Atalhos (5):** Uma nota (escala maior) · Três notas sobre o V · Três notas, acorde sorteado · Uma
nota (escala menor) · Entre quatro alternativas.

> **Em reforma desde 17/12** — ver [`NA-notas-sobre-o-acorde.md`](tarefas/NA-notas-sobre-o-acorde.md).
> Já entraram: o acorde vem do campo da tonalidade (e não da escala escolhida), a melodia é sempre por
> cima, o grau 8 saiu da paleta, a direção virou o eixo, a nota soa junto com o acorde e o voicing de
> piano entrou com as teclas reveladas. **Falta a tela.**
*O primeiro atalho é o mais simples por teste*: uma nota, escala maior, dó maior — e os doze pedem dó
maior, que foi o padrão que o Paulo escolheu.

**`reconhecer-padroes-escala` — Padrões pela escala** · série · **publicado** (19/11, Paulo) · 4
configurações · determinístico · respeita tonalidade e região · ônibus, instrumento
> Um desenho de poucas notas soa começando em algum grau — diga em qual, ou audie o desenho a partir
> de um grau pedido.

Consome `theory/padrao-de-escala.ts` (o motor de padrões, 25 testes). Inspirado num vídeo do
ChicagoBassBuddy, creditado na descrição.
**Atalhos (6):** Três notas na pentatônica · Quatro notas na pentatônica · Quatro notas na escala
maior · Com a tônica sozinha, sem acorde · Audiar na pentatônica · Audiar na maior, de qualquer grau.

**`ouvido-tecla` — Que nota tocou?** · série · legado · 9 configurações · determinístico · respeita
tonalidade, região e material · ônibus, instrumento
> Ouça e toque a tecla certa.

Responde em seis lugares diferentes (teclado, braço, pauta, nomes, graus).
**Atalhos (6):** Tônica e quinta, no teclado · Os sete graus da maior, no teclado · Os sete graus, no
meu instrumento · Os sete graus, respondendo na pauta · Audiar um grau, lendo o número · Sem
referência e sem tonalidade.

**`ritmo-ouvido` — Que ritmo é esse?** · série · **rascunho** · 10 configurações · determinístico ·
respeita nada · ônibus, instrumento
> Ouça um compasso e escolha a escrita certa. Dá para batucar junto.

Desde 11/12 gera pelo `rhythm-gen` (ligadura, quiáltera, métrica composta).
**Atalhos (10):** Uma célula, isolada · Uma célula, repetida · Semínimas · Colcheias · Semicolcheias ·
Ligaduras · Quiálteras · Notas pontuadas · Notas esparsas · Células essenciais. *O atalho* Mínimas *saiu
em 17/12: só com mínimas existe **um** compasso possível em 4/4, então ele não era pergunta.*

### Tarefas e ambientes

**`relacoes-melodia-harmonia` — Relações entre melodia e harmonia** · tarefa · **rascunho** · 4
configurações · autoavaliação · ônibus, instrumento
> Ouça como cada nota soa em cima de cada acorde de um campo harmônico.

**Atalhos (5):** Campo maior, tríades · Campo maior, tétrades · Campo menor · Campo da menor harmônica
· Com notas de fora da escala. *`soarMelodia` fica fora deles de propósito: é preferência de escuta,
não variante do exercício.*

**`explorar-padroes-escala` — Explorar padrões pela escala** · tarefa · **rascunho** · tela própria,
sem configuração no catálogo · autoavaliação · ônibus, instrumento
> Escreva um desenho de poucas notas e ouça cada posição da escala, no seu ritmo, com o contexto
> sustentando embaixo.

**`maos-livres` — Mãos livres** · ambiente · **rascunho** · 5 configurações · sem validação ·
**único item que cabe "de bolso"**
> A pergunta toca, você pensa, a resposta vem. Sem olhar e sem responder.

Declara `semTela`, a única exceção à dedução de olhos e mãos — é um ciclo de áudio puro.
**Atalhos (5):** Só intervalos · Só qualidades de acorde · Só graus sobre o acorde · Escalas e modos ·
Tudo misturado. *Os cinco discordam só em `objetos`, então clicar num deles não mexe no tempo para
pensar, nas repetições nem no modo de anúncio.*

**`backing` — Acompanhamentos** · ambiente · legado · tela própria · autoavaliação · **exige
instrumento**
> Monte o que soa com você: progressão com empréstimos e modulação, levada, baixo, drone, metrônomo e
> a escala de cada acorde.

`backing` + drone viraram um ambiente só em 19/11, com o que soa escolhido por partes. **Não é backing
track** (decisão 103).
**Atalhos (6):** Pop · ii–V–I · Blues · Samba · Andaluza · Com modulação. *Migrados em 16/12 de
`tools/backing-progressao.ts` para `CatalogItem.presets` (CA-1): antes eles viviam fora do mecanismo do
catálogo, e nem rotina nem Caminho conseguiam pedir "blues". O `?p=` da URL continua valendo.*

---

## Leitura · 7 itens, 13 atalhos

**`nota-na-pauta` — Nota na pauta** · série · legado · 3 configurações · determinístico · respeita
tonalidade, região e material · ônibus, instrumento
> Leia a nota escrita, escreva a que for pedida, ou audie antes de conferir. Clave de sol e de fá, na
> região que você escolher.

Ler e escrever são **o mesmo item** desde a reorganização de 09/11.
**Atalhos (4):** Ler na clave de sol · Escrever na clave de sol · Com sustenidos e bemóis · Ler na
clave de fá.

**`intervalo-na-pauta` — Intervalo na pauta** · série · legado · 4 configurações · determinístico ·
respeita tonalidade, material e região · ônibus, instrumento · **sem atalhos**
> Nomeie o intervalo escrito, ou escreva o que for pedido a partir de uma nota.

**`acorde-na-pauta` — Acorde na pauta** · série · legado · 4 configurações · determinístico ·
respeita tonalidade e material · ônibus, instrumento
> Diga a cifra do acorde escrito, ou audie-o antes de ouvir.

**Atalhos (3):** Ler a cifra do que está escrito · Escrever o acorde da cifra · Escrever com inversão.

**`pauta-escala` — Escala na pauta** · série · legado · 7 configurações · determinístico · respeita
tonalidade e material · ônibus, instrumento
> Identifique a escala escrita.

**Atalhos (3):** Ler e dizer que escala é · Escrever a escala pedida · Escrever os modos.

**`tocar-o-que-esta-escrito` — Tocar o que está escrito** · série · **rascunho** · 5 configurações ·
determinístico · respeita tonalidade, região e material · ônibus, instrumento
> Uma frase curta na pauta, e você a toca no seu instrumento, na ordem. O ritmo não conta.

Ideia do Paulo em 30/11. Medido antes de criar: nenhum item do catálogo fazia esse caminho.
**Atalhos (3):** Três notas no instrumento · Quatro notas, grau conjunto · Frase de cinco notas.

**`leitura` — Gerador de leitura** · tarefa · legado · tela própria · sem validação · ônibus,
instrumento
> Partituras infinitas: só notas ou só ritmo, em loop de 4 compassos.

**`ritmo` — Leitura rítmica** · tarefa · legado · 1 configuração (9 pontos de partida) · sem validação
· ônibus, instrumento
> Compassos novos a cada toque, do pulso às quiálteras. Para ler em silêncio ou ouvir com metrônomo.

---

## Mapear o instrumento · 6 itens, 8 atalhos

**`mapa-do-braco` — Mapa do braço** · série · **publicado** (19/11, Paulo) · 11 configurações ·
determinístico · respeita tonalidade · ônibus, instrumento
> Arpejos do campo aparecem no braço e você nomeia uma nota por vez. Cante junto: é o que fixa onde
> cada nota mora.

Único item com `assinatura` própria para o anti-eco: duas perguntas podem pedir as mesmas quatro notas
em posições completamente diferentes, e variar a posição é a razão de o exercício existir.
**Atalhos (4):** Quatro graus sorteados · Três graus sorteados · Tríades em dó maior · Tétrades.

**`nota-no-instrumento` — Nota no instrumento** · série · legado · **11 configurações** ·
determinístico · respeita tonalidade, região e material · ônibus, instrumento · **sem atalhos**
> Diga que nota está marcada, ou ache a que for pedida — no seu instrumento ou no piano.

Três modos de "onde" entraram em 30/11: a nota numa corda dada, a mais perto de uma posição
destacada, e a nota dentro de uma área. Nos três, a altura sozinha não basta — confere por `posicao`.

**`intervalo-no-instrumento` — Intervalo no instrumento** · série · legado · 4 configurações ·
determinístico · respeita tonalidade e material · ônibus, instrumento · **sem atalhos**
> Diga o intervalo entre as duas posições marcadas, ou construa o pedido a partir de uma.

**`acorde-no-instrumento` — Acorde no instrumento** · série · legado · 8 configurações ·
determinístico · respeita tonalidade, região e material · ônibus, instrumento · **sem atalhos**
> Diga a cifra do desenho no braço ou no teclado, ou audie-o antes de ouvir.

Consome `theory/digitacoes.ts` (22 testes).

**`escala-no-instrumento` — Escala no instrumento** · série · **rascunho** · 10 configurações ·
determinístico · respeita tonalidade, material e região · ônibus, instrumento
> Veja o desenho de uma escala no teclado ou no braço e diga qual é — ou leia o nome e marque as
> notas. Dá para ouvi-la a qualquer momento.

O único item que confere por `digitacao`: o certo não é uma lista de posições, é uma **regra** (as
classes do modo, nenhuma repetida, subindo, dentro do vão da mão) — há dezenas de digitações certas
para o mesmo modo. Pede de 1 a 5 desenhos diferentes por rodada, *"pra ajudar a sair do shape"*.
**Atalhos (4):** No piano, ver e nomear · No piano, ler e desenhar · Os sete modos · No braço, nas
casas de baixo.

**`no-instrumento` — Ache a nota no seu instrumento** · tarefa · **rascunho** · 9 configurações ·
autoavaliação · **exige instrumento** (só cabe com o instrumento)
> O Clave mostra a nota, você acha e toca no braço de verdade.

---

## Técnica · 5 itens, 0 atalhos

Nenhum item desta área declara configuração no catálogo: os cinco têm **tela própria**, e o que é
configurável mora dentro dela. Quatro dos cinco exigem o instrumento, então a área inteira só aparece
no contexto "com o instrumento".

**`metronomo` — Metrônomo** · ambiente · legado · sem validação · ônibus, instrumento
> Pulso, compasso, subdivisão e tap tempo.

É o único item de Técnica que não exige o instrumento, e entra em outras áreas como ambiente que fica
rodando — está atrás das portas `ritmo` e `tecnica`.

**`tecnica` — Rotinas de técnica** · tarefa · legado · autoavaliação · **exige instrumento**
> Padrões de mão com metrônomo. O app escolhe a ordem dos dedos; você escolhe o andamento.

O critério da área: *em técnica, a contribuição do app é escolher o que a pessoa não escolheria* —
sozinha ela toca 1-2-3-4 e 4-3-2-1, nunca 2-4-1-3. As rotinas têm publicação própria
(`tools/tecnica-rotinas.ts`).

**`acento-deslocado` — Deslocamento de acento** · tarefa · **rascunho** · autoavaliação · **exige
instrumento**
> As mesmas notas, e o acento muda de lugar a cada rodada. Toque junto com o clique.

**`subdivisao-alternada` — Subdivisão alternada** · tarefa · **rascunho** · autoavaliação · **exige
instrumento**
> O clique fica igual e a subdivisão muda, avisada um compasso antes. Algo que você não consegue
> fazer sozinho.

**`deslocamento-ritmico` — Deslocamento de padrão** · tarefa · **rascunho** · autoavaliação · **exige
instrumento**
> Um padrão de um tempo, tocado em cada um dos seus modos: da primeira subdivisão, depois da segunda,
> e assim por diante.

Consome o enumerador `theory/deslocamento.ts`.

---

## Teoria · 3 itens, 6 atalhos

**`soletrar-acorde` — Solfejar acorde** · série · **rascunho** · 8 configurações · **não confere
nada** · respeita nada · ônibus, instrumento
> Uma cifra, e você diz — ou solfeja — as notas que a formam. Vire o cartão para conferir a grafia,
> ouvir o arpejo e tocar tecla por tecla.

Ideia dele em 18/12, e **o primeiro item do catálogo sem veredito nenhum**: a superfície é o `cartao`
(*"não quero aquela pergunta de como foi... isso só atrapalha"*), então não há acerto, não há
autoavaliação e **nenhuma tentativa é gravada** — a prática entra no histórico como atividade, só
minutos. É também o primeiro item de **série** com `validation: ['none']`: termina em N cartões, e não
afirma nada sobre eles. Ele devolveu a porta `teoria` ao mínimo de quatro itens da decisão 20, e com
isso a exceção `abaixoDoMinimoPorOra` saiu do código.
**Atalhos (6):** Só tríades · Só tétrades · Só os suspensos · Tétrades e a nona · Dominantes alterados
· Todas as qualidades.
*Medido:* 25 dos 324 pares fundamental × qualidade saem com **acidente dobrado** nas notas (`C°7` =
`Dó Mi♭ Sol♭ Si♭♭`) — todos corretos pela teoria, e todos em `°`, `°7`, `m7(♭5)`, `(♯5)`, `7M(♯5)` e
`7(♯9)`.

**`pauta-armadura` — Armadura de clave** · série · legado · 3 configurações · determinístico ·
respeita nada · **sem atalhos** · **ônibus, em silêncio e com o instrumento**
> Diga a tonalidade pela armadura.

**`teoria-intervalos` — Intervalos em texto** · série · legado · 1 configuração · determinístico ·
respeita nada · **sem atalhos** · **ônibus, em silêncio e com o instrumento**
> Nomeie o intervalo entre duas notas, e a inversão dele — sem pauta e sem som.

Estes dois são **os únicos itens sem áudio** do catálogo, e por isso os únicos que cabem no contexto
"em silêncio" — o `soletrar-acorde` **não entra ali**, apesar de ser fazível em silêncio: ele declara
som (o arpejo do gabarito), e a dedução de contexto pergunta se o item tem som, não se ele o exige.
Está registrado como fato medido, não como pendência: mexer na dedução mudaria todo item de audiar,
onde o som **é** o exercício.

A porta `teoria` deixou de estar `abaixoDoMinimoPorOra` em 18/12, quando o `soletrar-acorde` a
devolveu aos quatro itens da decisão 20 — a exceção vinha desde que a revisão de 04/11 (`P7`) tirou
os quatro itens de teoria daqui.

---

## O que a medição mostra

Fatos, não propostas. Cada um destes é decisão de produto de quem quiser mexer.

**1. ~~Os atalhos só existem dentro do painel do exercício.~~** ✅ **Resolvido em 16/12** pelo
**Caminho** (decisões 111 e 112). Era o achado mais importante desta lista: para descobrir que
`ouvido-campo` tinha treze atalhos era preciso abrir `ouvido-campo`, porque a navegação do Catálogo
listava **itens** e os atalhos ficavam um nível abaixo dela.

Hoje a terceira vista do Catálogo mostra **107 dos 128 atalhos** como nós ordenados, com a razão de
cada passo — ver `src/catalog/caminho.ts`. **Os 21 restantes continuam invisíveis de fora**, porque
nenhum Caminho cobre as outras quatro áreas ainda: Leitura (13), Mapear o instrumento (8), e nada em
Técnica e Teoria, que não têm atalho nenhum. **Isso é escolha registrada, não pendência esquecida** —
ver a decisão 114.

**2. Seis séries não têm atalho nenhum:** `nota-no-instrumento` (11 configurações),
`acorde-no-instrumento` (8), `intervalo-na-pauta` (4), `intervalo-no-instrumento` (4),
`pauta-armadura` (3), `teoria-intervalos` (1). Nestes, quem abre cai nos `defaults` crus — e nos dois
primeiros isso são onze e oito configurações sem nenhuma entrada nomeada.

> **Em 16/12 três itens de Ouvido deixaram esta lista** (CA-1): `maos-livres`,
> `relacoes-melodia-harmonia` e `backing` passaram a declarar atalhos, o que lhes deu nó no Caminho.
> Dos itens de Ouvido, só o **`explorar-padroes-escala`** segue sem nenhum — e ali falta antes decidir
> *o que* ele expõe como configuração, que é decisão de produto e não de tarefa.

**3. Duas áreas inteiras estão sem atalhos:** Técnica e Teoria. Nas duas, a razão é a mesma e é
estrutural, não esquecimento: os itens de Técnica têm tela própria (atalho é mecanismo de série, do
`Player`), e os dois de Teoria têm configuração quase nenhuma para atalhar.

**4. O contexto "de bolso" tem um item só** (`maos-livres`). A `visao.md` previu isso — *"contexto
quase vazio, e tudo bem"* — mas listava dois, e o segundo (`audiar`, imaginar-e-conferir) foi
aposentado em 19/11 com a condição de ser absorvido por outros itens. A absorção aconteceu como
**modo** (o `estimulo: 'escrito'` de vários itens), e modo de um item que usa olhos não devolve item
de bolso.

**5. O contexto "em silêncio" tem dois itens**, os dois de Teoria — porque são os dois únicos sem
áudio.

**6. A distribuição de configurações é muito desigual:** de 20 (`ouvido-campo`) a 0 (os cinco de
Técnica, `backing`, `leitura`, `explorar-padroes-escala`). A mediana é 5.

**7. 15 dos 37 itens estão em rascunho** — 9 em Ouvido, 3 em Técnica, 2 em Mapear o instrumento, 1 em
Leitura. E **só 3 estão publicados**, os três revisados pelo Paulo em 19/11. Como o portão está
desligado (decisão 104), rascunho aparece para todo mundo hoje; quando ele voltar a valer, 15 itens
somem. As perguntas de revisão de cada um estão em [revisao-pendente.md](revisao-pendente.md).

---

## De onde vêm estes números

Tudo aqui sai do código, e dá para reconferir:

| O quê | Onde |
|---|---|
| A lista de itens | `src/catalog/catalog.ts` (séries) + `src/catalog/ambientes.ts` (tarefas e ambientes), unidas em `src/catalog/index.ts` |
| Cada família | `src/catalog/items/<id>.ts` |
| Título e descrição | `src/i18n/` — `exercises.<id>.title/desc` e `tools.<id>.title/desc` |
| Configurações | `CatalogItem.settings(ctx)`, resolvido com o instrumento do perfil por `defaultsDo` |
| Atalhos | `CatalogItem.presets`, com a mecânica em `src/catalog/atalhos.ts` |
| Estado de publicação | `CatalogItem.publicacao`, em `src/catalog/publicacao.ts` |
| Área | `primaryModule` (e `tambemEm`), em `src/catalog/taxonomy.ts` |
| Contextos | deduzidos em `src/catalog/context.ts` (`requisitosDe`, `cabeNoContexto`) |
| Parâmetros respeitados | `CatalogItem.respeita`, medido por `contexto-declarado.test.ts` |
| Portas e grupos | `src/catalog/portas.ts` · `src/catalog/grupos.ts` |
