# Sessão de 15 a 17/12/2026 — o Caminho, o baixo de ouvido e as varreduras

Registro do que foi feito e, sobretudo, **do que ficou pendente**. Escrito para sobreviver à
compactação da conversa: tudo que importa está nos documentos de sempre, e este arquivo é o índice.

---

## O que foi decidido (e onde mora)

| Decisão | O quê |
|---|---|
| **111** | **O Caminho** — ordem sugerida sobre os atalhos que já existem. Só de leitura, não tranca, não classifica. Seis rodadas de grill |
| **112** | O **nivelamento morre** (`A11`), e `A5` morre com ele. **"Trilhas de aprendizado" passa a entrar** no escopo do beta |
| **113** | As seis provisórias do lote CA (`P12`–`P17`) viram decididas |
| **114** | **Os 21 atalhos fora do Caminho ficam fora, por ora** — Leitura (13) e Mapear o instrumento (8). Escolha registrada, não esquecimento |

Tarefa: [CA-caminho.md](CA-caminho.md), com `CA-0` a `CA-5` marcadas feitas.
Inventário medido: [catalogo-hoje.md](../catalogo-hoje.md) — **37 itens, 128 atalhos**.

## O que foi construído

- **O Caminho**: `catalog/caminho.ts` (ordem e trilho), a vista no Catálogo, o trilho dentro do
  exercício, a marca de "última vez" derivada do histórico. A porta "Começar" leva a ele.
- **"Que nota está no baixo?"** (`baixo-de-ouvido`), nascido e **redesenhado no mesmo dia**: o grau é
  do **acorde**, não da tonalidade; dois estágios (do acorde / de fora); baixo em registro de baixo.
- **`SoundContent.comAnterior`**: dois timbres no mesmo instante. Primeiro item do app a usar.

---

## ⚠️ O que espera o Paulo

### Aval

- **`P1` a `P11`** em [decisoes-provisorias.md](../decisoes-provisorias.md), de 03/11. Onze entradas;
  **duas não se desfazem** — `P6` (objetivos antigos descartados) e `P9` (estatísticas somadas sem
  guardar os números originais).
- **Os 14 rascunhos** de [revisao-pendente.md](../revisao-pendente.md). É o portão do beta.

### Curadoria

- **A semibreve não tem chip.** O motor suporta `w` e a lista do `ritmo-ouvido` é `h, q, 8, 16` — não
  há como pedir semibreve em lugar nenhum do app. Dar `w` só ao primeiro degrau quebra a escada
  cumulativa (que tem teste); dar a todos muda os cinco.
- **A ordem de entrada de dois itens** diverge do Caminho de propósito: `tonica-de-ouvido` (tríades
  antes) e `nota-comum` (sextas antes das tensões). Decidir se o item acompanha.
- **`explorar-padroes-escala`** segue sem configuração e sem nó (decisão 113, `P15`).

### Em aberto no `decisoes.md`

`A6` e `A7` (time, calibrados no beta) · `A8` e `A10` (dele, sem prazo) · **`C7`, que não é falta de
decisão, é falta de pessoa** — ninguém no time é canhoto.

---

## Achados medidos que ninguém pediu, e o que eles ensinaram

Nove defeitos vieram de **medir**, não de ler. Vale o padrão:

1. **`pararTudo` não alcançava percussão.** `tone` registrava as fontes em `soando` e `drum` não — num
   exercício só de percussão, tocar de novo empilhava os padrões. *Ele ouviu; eu localizei.*
2. **O "Que ritmo é esse?" não podia ser feito como promete.** A revelação visual só aparecia depois de
   responder, e o julgamento estava trancado atrás de um botão que tocava a própria pergunta.
3. **Dois atalhos do ritmo ofereciam uma alternativa só**, por causas diferentes: a identidade de um
   compasso era **cega ao modo esparso** (usava `cells`, que lá é vazio) e *Mínimas* tinha um compasso
   possível. O segundo saiu do catálogo.
4. **`esparsas · montar` oferecia ZERO alternativas** — a paleta sai das células, e esparso não tem.
5. **`ouvido-acorde` · alterados · desenhar no braço** dava **uma qualidade em 60 sorteios**: não se
   toca acorde de cinco notas em quatro cordas. O filtro estava certo e a **guarda** errada — media
   "nenhuma cabe" em vez de "a superfície tirou a escolha".
6. **A rotação tinha precedências opostas em duas linhas vizinhas**: a instância vencia em `params` e
   perdia em `settings`, e `ALVO_DA_ROTACAO` manda dois eixos para um e **seis** para o outro.
7. **O grau do acorde saía com grafia errada**: `♭6` no aumentado, `6` no diminuto.
8. **O botão "Baixo" tocava piano** — tocar um *pedaço* é outro caminho de código, e ele lê `parte.voz`.
9. **54 das 63 células de ritmo não tinham nome traduzido**, e o rótulo cru aparecia na tela: no modo
   *montar*, a casa preenchida da sequência mostrava `rhythm.cellNames.q` por extenso, e o botão da
   paleta dizia o mesmo no `aria-label`. A tabela cobria as nove células da configuração *Células*; a
   paleta do montar sai do **gerador**, cujos ids são outros. `translate` devolve a chave quando não
   acha o texto, e `as MessageKey` cala o compilador — a guarda de tradução confere chave contra
   chave, nunca **id contra chave**. Passou meses despercebido porque o botão **desenha** o ritmo: o
   texto só aparece depois de escolher, e só naquele modo.

**E três erros meus de medição**, que valem tanto quanto:

- um teste que **repetia a conta** da Sessão em vez de chamá-la (desfiz a precedência na tela e ele
  ficou verde) — daí `resolverComRotacao` ter saído do componente;
- uma guarda que **não pegava o próprio caso de origem**, por varrer só a configuração declarada;
- uma varredura que acusou dez itens de audiar porque media "respostas distintas" em autoavaliação,
  onde o `expected` é sempre `facil`.

> **A lição que se repetiu:** teste que duplica a lógica guarda a cópia, não o app. E guarda nova se
> confere **desfazendo o conserto** — se ela passa verde, ela não guarda nada.

---

## Duas coisas estruturais que a sessão descobriu e não resolveu

- **A rotação não tem interface.** Procurei `ROTACIONAVEIS` em todo `.tsx`: nada, nem rótulo de eixo.
  As zero rotinas do time que a usam não são escolha — **não dá para escolher**. O Paulo disse que vai
  **refazer todas as rotinas em breve**, e decidiu deixar assim até lá.
- **Rótulo montado por id não tem guarda de tipo.** O achado 9 é uma instância; o padrão
  `ctx.t(\`grupo.${id}\` as MessageKey)` está também em figuras, recursos, timbres e materiais.
  `rotulo-cru.test.ts` varre o que a pessoa **vê** — rótulo de opção e de configuração, em todo item,
  atalho e modo, nos dois idiomas — porque conferir tabela contra tabela nunca pegaria isto.
- **O inventário tem teste contra envelhecer** (`catalogo-hoje.test.ts`, 13 conferências). Toda mexida
  no catálogo precisa atualizá-lo na mesma tarefa — ele já acusou desatualização três vezes nesta
  sessão, que é exatamente o que ele existe para fazer.
