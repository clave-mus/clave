# CA · O Caminho

Desenhado com o Paulo em 15/12/2026, numa sessão de grill de seis rodadas. **A decisão é a
[111](../decisoes.md)** — leia-a inteira antes de qualquer linha de código, inclusive a seção
*"O que a 111 reconcilia"*.

> Uma **ordem sugerida** sobre os itens e atalhos que já existem. Um mapa, não um curso. Só de
> leitura. Não tranca nada, não classifica ninguém, não afirma conclusão.

**Antes de começar, leia também** [catalogo-hoje.md](../catalogo-hoje.md): é o inventário medido dos
36 itens e dos 109 atalhos, e é de lá que saem os nós.

---

## O que este lote NÃO é

Escrito primeiro porque é onde a tarefa mais fácil de errar:

- **Não é trilha de aprendizado.** `beta.md` tem *"Trilhas de aprendizado"* na coluna "Não entra", e
  continua certo: nada aqui tranca, ensina conteúdo novo ou diz quem a pessoa é.
- **Não tem nó bloqueado**, nem nó "concluído", nem percentual, nem comemoração na ponta.
- **Não tem nome de nível.** Nenhum nó, seção ou botão se chama "1", "básico", "avançado", "fácil" ou
  "difícil" — em nenhum dos dois idiomas.
- **Não é editável pela pessoa.** Quem quer a ordem dela usa "salvar numa rotina".
- **Não é objeto novo de execução.** Executar continua sendo a rotina; motor duplicado é proibido.

---

## A ordem de execução

```
CA-1 👤 Atalhos que faltam  ──┐
                              ├──► CA-3 A vista ──► CA-4 O trilho ──► CA-5 A marca
CA-0 👤 A sessão de ordem  ───┤
                              │
CA-2 O modelo (função pura) ──┘
```

`CA-2` não depende de nada e é o melhor primeiro PR: função pura, sem interface. `CA-3` precisa do
conteúdo, que vem de `CA-0`.

---

## CA-0 👤 · A sessão de ordenação

**Não é tarefa de código, e não se delega.** A ordem é o produto, e ela se faz **de baixo para cima**:
partindo dos **88 atalhos de ouvido que já existem**, agrupados por item, até as seções emergirem do
que há. Inventar seção primeiro foi o que produziu as duas áreas vazias do catálogo.

Saída: um documento com as seções, a ordem dos nós dentro de cada uma, e **uma frase por passo**
dizendo o que muda dali para o próximo. A frase não é enfeite — nó que não consegue dizer por que vem
depois do anterior é nó cuja posição é chute.

**Pronto quando:** existe a lista ordenada completa do Caminho de ouvido, cada nó apontando para um
`itemId` + `presetId` que existem no catálogo, e cada passo com a sua frase nos dois idiomas.

> ### ✅ Feita em 15/12/2026, com o Paulo
>
> Seis rodadas de grill fecharam a estrutura, e quatro decisões dela saíram de **medição**, não de
> intuição — as sondas estão descritas na decisão 111. A ordem foi aprovada por ele em 15/12.
>
> **Três linhas no eixo** (função na tonalidade · o acorde como objeto · a escala como cor), **três
> seções fora dele** (intervalo · audiar · sem veredito) e **um Caminho próprio** para o ritmo. Dois
> nós tirados, cada um com o motivo medido, em `FORA_DO_CAMINHO`.

---

## CA-1 👤 · Os atalhos que faltam, e a migração do `backing`

Quatro itens de Ouvido não são série e **nenhum tem atalho declarado** — então nenhum deles tem nó:

| Item | Hoje | O que falta |
|---|---|---|
| `maos-livres` | 5 configurações, 0 atalhos | atalhos declarados |
| `relacoes-melodia-harmonia` | 4 configurações, 0 atalhos | atalhos declarados |
| `explorar-padroes-escala` | nenhuma configuração declarada | configurações **e** atalhos |
| `backing` | presets **no lugar errado** | migrar |

**O `backing` tem um segundo sistema de presets.** Eles moram em `tools/backing-progressao.ts` e
chegam à tela por `ScreenProps.presetId` ou pelo parâmetro `?p=` da URL — **fora** do mecanismo que
`presets.test.ts` protege. A migração leva esses presets para `CatalogItem.presets`.

⚠️ **O `?p=` precisa continuar funcionando.** Link salvo do backing é endereço que saiu do controle do
app, e quebrá-lo é o mesmo erro que o versionamento de rotina existe para evitar (decisão 23).

👤 **Os nomes dos atalhos são curadoria do Paulo** (decisão 100) e saem na sessão `CA-0`. A tarefa de
código declara o que ele nomear, nomeado **pelo conteúdo**.

**Pronto quando:** os quatro itens declaram `presets`; `presets.test.ts` passa a cobri-los (settings
existem, nomes traduzidos nos dois idiomas, ids distintos, primeiro atalho gera estado válido); e um
teste novo abre o `backing` por um `?p=` antigo e chega no mesmo preset de antes.

**Não faça:** não invente nome de atalho. Não mude o que o `backing` toca — é migração de onde a
declaração mora, não redesenho do ambiente.

> ### ✅ Feita em 16/12/2026 — **três dos quatro itens**
>
> `maos-livres` (5 atalhos), `relacoes-melodia-harmonia` (5) e `backing` (6, migrados de
> `tools/backing-progressao.ts` para `CatalogItem.presets`, no mesmo desenho do `ritmo`). O `?p=`
> continua valendo, e há caminho conferido para os três (`presetId`, `settings.preset`, `?p=`).
>
> **O `explorar-padroes-escala` ficou de fora de propósito:** tem zero configuração declarada, e
> decidir *o que* ele expõe é escopo, não nome. É o único item de Ouvido sem nó.
>
> ⚠️ **Os nomes foram escolhidos sem o Paulo**, na noite de 15–16/12, sob autorização explícita dele —
> e estão registrados em [decisoes-provisorias.md](../decisoes-provisorias.md) como `P12` a `P15`,
> à espera de aval. Renomear é barato; trocar o `id` não é.

---

## CA-2 · O modelo do Caminho

Função pura, sem React, testável sozinha — o melhor primeiro PR do lote.

**O que declarar:** um Caminho é uma árvore de seções, cada seção com uma lista ordenada de nós, cada
nó sendo `{ itemId, presetId }` mais a frase do passo. **Nada de settings inline** — o nó aponta para
um atalho declarado no item, e um `presetId` que não existe é erro de teste, não de tela.

**O que calcular:**

- `achatar(caminho)` → a ordem total, em profundidade. É o que o trilho anda.
- `vizinhos(caminho, no)` → anterior e próximo **na ordem achatada**, mais a informação de que a
  fronteira de seção foi cruzada — o trilho precisa saber disso para nomear o passo.
- Na última posição, `próximo` é **ausente**. Não é "fim", não é volta ao começo: é ausente.

**Contrato de saída:** um teste que falha se algum `{ itemId, presetId }` do Caminho não existir no
catálogo — o irmão de `idsFantasma()` em `grupos.ts`. E um teste de que a ordem achatada tem o mesmo
número de nós que a árvore, sem repetição.

**Não faça:** não guarde estado nenhum aqui. O modelo não sabe quem é a pessoa.

> ### ✅ Feita em 15/12/2026
>
> `src/catalog/caminho.ts` — a estrutura, `achatar`, `vizinhos`, `noDoAtalho`, `nosFantasma`, e
> `FORA_DO_CAMINHO` com o motivo de cada atalho deliberadamente de fora. O texto (nome de linha, de
> seção, e a frase de cada um dos 86 passos) está em `src/i18n/content.pt.ts` e `content.en.ts`.
>
> **Dois Caminhos declarados:** `ouvido` (63 nós em três linhas, mais intervalo e audiar fora do eixo)
> e `ritmo` (11 nós, que já chegaram ordenados). **21 testes** em `caminho.test.ts`, e o que mais
> importa é *"todo atalho de Ouvido está num Caminho ou declarado fora, com motivo"*: atalho novo em
> item de Ouvido **falha o teste** até alguém lhe dar lugar.

---

## CA-3 · A vista no Catálogo, e a porta "Começar"

**Terceira vista do Catálogo**, ao lado de "por objetivo" e "por área". O seletor já existe em
`pages/Treinar.tsx` (`Por`, `loadPor`) e já lembra a escolha no navegador — a vista nova entra ali.
**Sem aba nova**: a decisão 20 fica de pé.

**A porta "Começar" passa a levar ao Caminho.** Hoje ela é a nona entrada de `portas.ts`
(`diagnostico: true`) e navega para `/comecar`, o onboarding de duas perguntas, que devolve a pessoa
exatamente onde ela estava perdida. A porta continua sendo cartão, não seção que abre.

**O que a tela diz:** o nome é **Caminho**, e a linha de apoio diz que é uma ordem que a gente sugere
e que dá para entrar por qualquer ponto. **Não diz "pedagogia", "progressão" nem "trilha"**, e não
assina.

**Contexto e celular: escurece no lugar, nunca esconde.** `backing` exige instrumento e é item de
Ouvido, então haverá nó que não cabe no ônibus. Esconder quebra a ordem — some o sétimo, e o sexto
passa a ser seguido pelo oitavo sem explicação. Use `porQueNaoCabe`, que já devolve a frase, e **leia
o contexto que a Praticar lembra**: nada de um segundo seletor de contexto no Catálogo. O mesmo vale
para o interruptor "cabe no celular".

**Rascunho aparece**, pela decisão dele — o Caminho segue o portão do app (`PORTAO_LIGADO`) e não
ganha regra própria.

**Pronto quando:** dá para abrir o Catálogo, trocar para a vista do Caminho, ver a árvore inteira com
as seções, tocar num nó e cair no exercício com aquele atalho em vigor; a porta "Começar" leva até a
vista; e nó que não cabe no contexto em vigor aparece apagado, no lugar, com o motivo.

**Não faça:** não acrescente aba. Não filtre nó nenhum para fora. Não ponha marca de progresso na
lista de itens das outras duas vistas.

> ### ✅ Feita em 16/12/2026
>
> `src/components/Caminho.tsx`, terceira vista do Catálogo, e a porta "Começar" passou a levar até ela.
> `src/state/contextoLembrado.ts` nasceu porque o contexto passou a ter dois leitores — duplicar a
> chave de `localStorage` nos dois lugares é defeito que não quebra teste e some em silêncio.
>
> **Conferido no navegador:** 102 nós em 7 linhas; no contexto "em silêncio" os 102 escurecem e
> **nenhum some**; no "ônibus" escurecem exatamente os 6 do `backing`, com *"pede o instrumento"* — a
> mesma frase que a Praticar usa, porque `porQueNaoCabe` devolve id de motivo, não texto pronto.

---

## CA-4 · O trilho dentro do exercício

Próximo e anterior **dentro da tela do exercício**, andando na ordem achatada.

**Como os botões se chamam:** pelo que muda — *"agora com tônica variável"*, *"voltar para tônica
fixa"*. **Nunca por dificuldade.** E **nunca "Próxima"**: essa palavra já é usada na mesma tela para
*próxima pergunta* (`i18n/pt.ts:125`), e duas coisas com o mesmo nome na mesma tela é defeito.

**Na fronteira de seção, o passo é explícito.** Ao terminar o último nó de "Tríades", o trilho oferece
*ir para Tétrades* como passo nomeado, não como o próximo botão igual aos outros. As seções existem
porque mudar de tríades para tétrades é outra coisa, não o passo seguinte.

**No último nó, não há próximo e nada é dito.** Sem "fim do caminho", sem elogio, sem redirecionar.

⚠️ **Cuidado de layout, relatado por ele:** *"eles ficam mudando o layout quando aparece o botão de
próximo (fica deslocando tudo pra cima)"* (`Player.tsx:952`). O trilho não pode herdar esse defeito —
reserve o espaço dele.

**Pronto quando:** dentro de um nó dá para andar para frente e para trás pelo Caminho inteiro sem
voltar ao mapa; a troca de seção aparece nomeada; o último nó não oferece próximo; e nenhum rótulo do
trilho contém número, "nível", "básico", "avançado", "fácil", "difícil" ou "próxima", nos dois
idiomas — **com teste**.

> ### ✅ Feita em 16/12/2026
>
> `src/components/Trilho.tsx`. **O nó é deduzido, não recebido:** a conta é "que atalho está em vigor?",
> a mesma que acende o chip, seguida de "este atalho é nó de algum Caminho?". Por isso o trilho funciona
> por qualquer porta — link salvo, chip do painel, volta do histórico.
>
> **Conferido no navegador:** tocar num nó acende o chip daquele atalho e abre o trilho; a borda de
> seção saiu nomeada (*"Go to The note against a reference"*); mudar uma configuração para um valor que
> nenhum atalho usa deixou **todos os chips apagados e o trilho no lugar**, dizendo que você saiu do
> passo; e o último nó mostrou *"Last step of this path."* sem botão de seguir.

---

## CA-5 · A marca de "última vez"

**Derivada, não guardada.** `Activity` grava `seconds` e `snapshot.settings` (`state/store.ts:39`), e
`atalhoEmVigor` já é função pura — então a data sai de rodar uma contra a outra sobre o histórico que
já existe. **Nenhum campo novo, nenhuma migração, e vale retroativamente.**

- **A marca é a data da última vez.** Não tempo acumulado, não contagem de perguntas, não "feito".
- **Nó sem registro não mostra nada.** Zero nunca é desenhado.
- **Aparece no Caminho e nos chips de atalho dentro do exercício**, em mais lugar nenhum.
- **Sair do trilho não conta.** Prática em que nenhum atalho estava em vigor não pertence a nó
  nenhum — é como `atalhoEmVigor` já pensa, e contar para o nó de onde a pessoa saiu faria a marca
  mentir.
- **A janela fica escrita.** O histórico guarda 500 práticas (`store.ts:220`); onde a marca for
  explicada, a tela diz que ela é do que ficou registrado.

**Contrato de saída:** um teste que monta um histórico sintético e confere que a data sai no nó certo;
que uma prática fora de qualquer atalho não marca nó nenhum; e que nó sem prática devolve ausência, não
zero.

**Não faça:** não crie acumulador por nó. Não mostre contagem. Não desenhe estado "concluído" em nada.

> ### ✅ Feita em 16/12/2026
>
> `src/catalog/caminho-marca.ts` (derivação) e `src/components/ultimaVez.ts` (como se escreve).
> **Nenhum campo novo, nenhuma migração, e vale retroativamente.**
>
> Um detalhe que o teste trava: a virada do dia é por **data civil**, não por 24 horas corridas — senão
> praticar às 23h e abrir o app às 8h diria "hoje".
>
> **Conferido no navegador** com histórico sintético: exatamente 2 de 102 nós mostraram marca, e os
> outros 100 **não mostraram nada** — zero nunca é desenhado.

---

## Depois deste lote

**Um caminho primeiro, não cinco.** Se o de ouvido funcionar, a decisão de repetir o desenho nas
outras áreas é do Paulo — e Técnica e Teoria precisariam de dezenas de atalhos antes de ter caminho.
Está na decisão 111.

**`A11` continua em aberto:** se o nivelamento da decisão 22 morre ou convive com o Caminho.
