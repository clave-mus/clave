# Decisões provisórias — tomadas sem o Paulo, à espera de aval

> **Por que este arquivo existe.** Em 03/11/2026, à noite, o Paulo autorizou: *"pode tomar algumas
> decisões pelas próximas horas. apenas deixe elas registradas pra que eu possa revisá-las depois."*
>
> A regra nº 1 do projeto diz que a IA não toma decisão de produto. Esta é uma **suspensão explícita
> e com prazo**, não uma revogação — e o preço dela é este arquivo: **toda escolha que normalmente
> exigiria a conversa está aqui**, com o que foi decidido, por quê, e **o que custa reverter**.
>
> ⚠️ **A numeração deste arquivo é por noite, e já colidiu uma vez:** as entradas de 15–16/12 nasceram
> como `P10`–`P14` sobre as de 03/11, que já usavam `P10` e `P11`. Renumeradas para `P12`–`P16`. Quem
> acrescentar entrada aqui: confira o último número do arquivo inteiro, não o da sua seção.
>
> **Como usar:** cada entrada se resolve de um de três jeitos — *aprovada* (vira decisão numerada em
> [decisoes.md](decisoes.md) e sai daqui), *revertida* (o código volta, e o motivo fica em
> [guardados.md](guardados.md)), ou *alterada*. Nada aqui é definitivo até você passar o olho.

**Nada neste arquivo publica exercício nem rotina.** O portão da decisão 91 continua valendo: o que
eu construí à noite nasceu `rascunho`.

---

## P1 · Uma etapa de série faz 12 perguntas

**O que eu decidi:** `PERGUNTAS_POR_ETAPA = 12`, em `src/routines/execucao.ts`.

**Por que precisava de decisão:** o modelo de rotina não guarda esse número, e sem ele a etapa de
série **nunca terminava sozinha** — ficava esperando a pessoa clicar, o que no modo guiado é esquisito.

**E a contradição que resolvi no caminho.** A `F3-2` diz duas coisas incompatíveis: *"série termina em
N perguntas, ou N corretas seguidas, ou no tempo, o que vier primeiro"* e *"ao passar do sugerido, aviso
discreto — não avança, não bloqueia, não some com nada"*. Fiz valer a **segunda**: quem termina a etapa
é a contagem, e o tempo só informa. É a mais explícita e a mais coerente com a decisão 4.

**Reverter custa:** uma constante. Mudar para "o tempo também encerra" custa um pouco mais, mas é
localizado em `Sessao.tsx`.

---

## P2 · Começar uma rotina do time **adota-a**

**O que eu decidi:** apertar *Começar* numa rotina do time cria a cópia da pessoa (`copiarRotina`) e
executa a cópia, com um aviso na tela dizendo que foi isso que aconteceu.

**Por que precisava de decisão:** executar a original não funciona. O rodízio grava `ultimaUsada` e o
tempo praticado mora na rotina — e a rotina do time é um objeto do código, não da pessoa. Executar sem
adotar significaria um rodízio que nunca avança entre sessões.

**A alternativa que recusei:** exigir *Adotar* antes de *Começar*. Dois passos para a coisa mais comum
do app, e o segundo passo não ensina nada a quem está começando.

**Reverter custa:** tirar seis linhas de `iniciar`, em `Sessao.tsx`, e pôr o botão *Começar* só nas
adotadas.

---

## P3 · A autoavaliação aparece no histórico, com as palavras da pessoa

**O que eu decidi:** uma etapa de **tarefa** grava `autoavaliacao: 'consegui' | 'com-ajuda' | 'repetir'`
na atividade (não na tentativa), e o histórico mostra isso em texto — *"Consegui com ajuda"*.

**Por que precisava de decisão:** é informação nova numa tela que a decisão 14 protege de virar placar.

**Por que acho que não vira placar:** não é número, não soma, não compara e não vira percentual. É o que
a pessoa disse sobre a própria prática, com as palavras dela. E **não** entra em `correct`, porque o app
não ouve ninguém tocar — tratar isso como acerto afirmaria uma validação que não existe (decisão 5).

**Reverter custa:** uma linha em `Progresso.tsx`. O campo pode ficar gravado sem aparecer.

---

## P4 · No modo livre não há "etapa 3 de 5", nem barra, nem tempo somado

**O que eu decidi:** a rotina livre abre nos **cartões**, com o cronômetro **escondido por padrão**, sem
numeração de etapa, sem barra de progresso e sem tempo total. Tocar num cartão abre a etapa; concluir
volta aos cartões, em vez de "avançar".

**Por que precisava de decisão:** a `F3-3` diz "cronômetro existe e fica quieto" e "tempo total não
existe no modo livre", mas não diz o que fazer com a numeração e a barra — e as duas sugerem progresso
e ordem, que é justamente o que o modo livre não tem.

**Reverter custa:** três condicionais em `Sessao.tsx`.

## P5 · Quais itens ficam atrás de cada uma das oito portas (D2)

**O que eu decidi:** a tabela porta → itens em `src/catalog/portas.ts`, e **o catálogo passou a abrir
"por objetivo" por padrão**, com "por área" como alternativa.

**Por que precisava de decisão:** é taxonomia, e a `CLAUDE.md` diz que taxonomia é decisão de produto.
A decisão 20 nomeou as oito portas e exigiu "pelo menos 4 itens atrás de cada", mas **nunca disse
quais**.

**Como eu derivei, para você poder conferir rápido:** mecanicamente, das etiquetas que os itens já
declaram — `fretboard.*`/`keyboard.*` na porta do instrumento, `ear.*` no ouvido, `notation.*` na
leitura, `theory.*` na teoria, `obj=ritmo` no ritmo, `primaryModule: technique` na técnica, `obj=harmonia`
e `obj=acordes` na harmonia. **A única porta que não sai de etiqueta é o improviso**, porque não há
etiqueta de improvisar: pus ali o que a decisão 79 diz que ela contém — escalas, arpejos, notas-alvo e
vocabulário.

| Porta | Itens | Declarados |
|---|---|---|
| Dominar as notas no instrumento 🚩 | braco-nota, braco-ache, braco-intervalo, teclado-nota, teclado-tecla, acorde-visual, teclado-acorde, ouvido-tecla | 8 |
| Melhorar o ouvido | ouvido-intervalo, ouvido-acorde, ouvido-escala, ouvido-celulas, ouvido-tecla, ritmo-ouvido, ambiente | 7 |
| Acompanhar e entender harmonia | backing, ouvido-acorde, pauta-acorde, teclado-acorde, acorde-visual, quiz-teoria | 6 |
| Aprender teoria musical | quiz-teoria, pauta-armadura, pauta-intervalo, pauta-escala, pauta-acorde, braco-intervalo | 6 |
| Aprender a ler partitura | pauta-nota, pauta-construir, pauta-intervalo, pauta-acorde, pauta-escala, pauta-armadura, leitura, ritmo | 8 |
| Melhorar ritmo e groove | ritmo-ouvido, ritmo, metronomo, deslocamento-ritmico, acento-deslocado, subdivisao-alternada | 6 |
| Melhorar técnica e precisão | tecnica, metronomo, sustentar-e-cortar, legato-staccato, acento-deslocado, subdivisao-alternada | 6 |
| Improvisar e solar | ouvido-celulas, ouvido-escala, pauta-escala, ambiente, backing, braco-ache | 6 |

**Duas coisas que valem o seu olho:**

1. **Ritmo e técnica têm 6 itens declarados, mas só 3 e 2 visíveis hoje** — o resto é rascunho (os
   cinco da tarefa com metrônomo). Então as duas estão **abaixo dos 4 da decisão 20** para quem usa, até
   você revisar aqueles itens. Não escondi as portas: a decisão 20 admitiu a técnica *"sabendo que ela
   enche depois"*, textualmente. O que o código impede é porta **vazia**.
2. **O mesmo item aparece atrás de várias portas**, de propósito — `pauta-acorde` é leitura, harmonia e
   teoria ao mesmo tempo. Obrigá-lo a escolher uma esconderia dois terços do que ele serve.

**Reverter custa:** editar a tabela. Se você quiser outro critério (um item por porta, por exemplo), é
reescrever o arquivo, mas nada mais depende dele.

---

## P6 · Os sete objetivos antigos são descartados na migração, não convertidos

**O que eu decidi:** quem tem `goals: ['jazz']` salvo no navegador fica com `goals: []` e reescolhe no
Perfil, agora entre as oito portas.

**Por que precisava de decisão:** a alternativa é mapear — "jazz" → harmonia? improviso? ouvido? —, e
**qualquer mapeamento inventa uma escolha que a pessoa não fez**. "Repertorio" e "jazz" não correspondem
a porta nenhuma; eram objetivos de antes da decisão 20, e alimentavam o gerador de sessão que já saiu.

**Reverter custa:** uma tabela de conversão em `state/migrate.ts`. Mas quem já abriu o app depois desta
noite já perdeu o valor antigo, então reverter não o traz de volta.

## P7 · `acorde-visual` no piano era `teclado-acorde` pior, e saiu

**O que eu decidi:** ao fundir `pauta-acorde + teclado-acorde + acorde-visual` em `que-acorde-e-esse`,
a superfície **teclado** usa o gerador que era de `teclado-acorde`, e o ramo "piano" de `acorde-visual`
(`pianoChordQuestion`) foi apagado.

**Por que precisava de decisão:** parecia um conflito — dois geradores diferentes para a mesma
superfície — e conflito de conteúdo é seu. Olhando o código, não era: **os dois montavam o acorde na
posição fundamental e marcavam o teclado**, e as únicas diferenças eram que `pianoChordQuestion` tinha a
lista de cinco qualidades chumbada e **ignorava a cascata** (tonalidade, região, material). Ou seja,
`teclado-acorde` fazia o mesmo e melhor.

**O que isso NÃO é:** não é a tabela de digitações de piano (`FM-6`, as 3 linhas em branco do Bernardo).
Aquela não está no código ainda; quando entrar, entra como formas reais, e aí sim há uma escolha a fazer
sobre acorde montado versus posição real.

**Reverter custa:** ressuscitar 6 linhas do histórico do git. Nada depende delas.

---

## P8 · O membro de um grupo de rodízio passou a ser uma instância, não um id

**O que eu decidi:** `GRUPOS` em `catalog/grupos.ts` passou de `itens: string[]` para
`itens: { itemId, settings? }[]`, e nasceu um grupo novo — **"O teclado"**.

**Por que precisava de decisão:** a fusão por superfície forçou. Antes, "O braço" listava
`braco-nota, braco-ache, braco-intervalo`; depois dela, esses três são os mesmos ids de "Leitura na
pauta". Um grupo que listasse só o id ofereceria **leitura de pauta dentro de "O braço"**.

**O grupo novo é consequência, não escopo extra:** existindo "Leitura na pauta" e "O braço" com os
mesmos quatro itens em superfícies diferentes, o teclado ficava como a única superfície sem grupo — e os
seus itens apareceriam sem companheiro nenhum.

**Reverter custa:** o tipo e os três grupos de superfície. Tirar "O teclado" é apagar seis linhas.

---

## P9 · Como as estatísticas e o histórico atravessam a fusão

**O que eu decidi**, em `state/migrate.ts`:

- **O histórico troca o id e MANTÉM o título antigo.** O título gravado é o que a pessoa viu naquele
  dia; reescrevê-lo falsearia o registro. A tela já prefere o título atual quando o item existe.
- **O `parameters_snapshot` da atividade não é remexido.** Mesmo motivo: é o registro do que aconteceu.
- **As estatísticas por item SOMAM.** `pauta-nota` com 10 tentativas e `braco-nota` com 4 viram
  `que-nota-e-essa` com 14. Eram a mesma pergunta em superfícies diferentes, e separá-las agora perderia
  a prática de uma delas.

**A alternativa que recusei:** guardar a estatística por item **e** superfície. É mais informativo e é
trabalho de verdade (muda a chave de `stats` em todo lugar); e como ninguém olha essa tela com lupa
hoje, somar é a escolha honesta.

**Reverter custa:** quem já abriu o app depois desta noite teve as estatísticas somadas, e **somar não
se desfaz** — os números originais não ficaram guardados. Se você quiser por superfície, é para frente,
não para trás.

## P10 · A ferramenta de harmonia se chama "Harmonia"

**O que eu decidi:** `Harmonia` em português, `Harmony` em inglês. A `A22` fecha.

**Por que foi minha:** o Paulo aprovou **tirar** "Backing track" (decisão 103) e, ao ser perguntado
sobre o nome novo, respondeu *sem preferência* — delegou.

**Por que este entre os quatro candidatos:** é curto (navegação não tem espaço), é o que a coisa é
(ela toca o campo harmônico), e **não promete gravação** — que era o defeito inteiro do nome antigo.
*Tocar por cima* diz o que se faz com ela, mas é comprido; *Campo harmônico* é preciso e opaco para
parte do público; *Acompanhamento* é o mais perto de "backing" e por isso herda a mesma promessa.

**Também trocadas:** as menções em texto de aula ("no backing track, o Clave sugere…" virou "na
ferramenta de harmonia"), e o nome do gênero "Improviso sobre backing track".

**Reverter custa:** quatro linhas de texto, nos dois idiomas.

## P11 · Quatro tópicos novos de teoria em texto, e dois recusados

**O que eu decidi:** quatro tópicos novos para a rotina *Teoria no silêncio*, a pedido do Paulo
(*"será que você não conseguiria pensar em mais questões? faça uma pesquisa em sites como
musictheory.net e seja criativo"*), mais um item novo para abrigar um deles.

**O que a pesquisa achou, e é a parte útil:** o que o musictheory.net tem de **exercício** o Clave já
tem quase todo — identificar e construir nota, armadura, intervalo, escala e acorde, nas três
superfícies, mais treino de ouvido. O que falta está nas **aulas** deles, não nos exercícios.

**A regra que escolheu os quatro: resposta única e calculável.**

| Tópico | Onde entrou | Por que vale |
|---|---|---|
| **Enarmonia** | `teoria-tonalidades` | é o buraco mais prático para quem toca corda: `braco-*` responde por **classe de altura** e nunca cobra a grafia. Inclui os casos de tecla branca (Mi/Fá♭, Si/Dó♭, Fá/Mi♯, Dó/Si♯), que são os que parecem erro e não são |
| **Quais acidentes tem a tonalidade** | `teoria-tonalidades` | o inverso do que existia (*quantos* acidentes). É o que faz a ordem dos acidentes virar útil em vez de decorada |
| **Intervalo entre duas notas, e a inversão** | **`teoria-intervalos`**, item novo | **intervalo em silêncio não tinha onde morar**: `que-intervalo-e-esse` precisa de tela e `ouvido-intervalo` precisa de som |
| **Campo harmônico menor** | `teoria-campo` | o `campo` só cobria **maior**, e os campos menores são metade da harmonia que essa gente toca. `harmonicField` já sabia os quatro modos — era só perguntar |

**Dobrados ficaram fora da enarmonia:** aparecem em música real, mas numa múltipla escolha viram
pegadinha.

**Os dois que eu recusei, e o motivo é o mesmo:**

- **Função harmônica** (*"o IIm7 é tônica, subdominante ou dominante?"*)
- **Nome de cadência** (*"V–I é que cadência?"*)

Os dois **divergem entre tradições** — "perfeita", "autêntica" e "completa" nomeiam coisas diferentes
em escolas diferentes, e a função do II varia com quem ensina. **Item ambíguo não pode gerar "erro do
usuário"** (decisão 13), e um teste trava que nenhum tópico chamado `funcao` ou `cadencia` entre.

**Reverter custa:** apagar cada bloco de `theoryQuestion` e tirar o tópico da lista do item. O item
novo (`teoria-intervalos`) tem migração nenhuma a desfazer — ele nasceu agora.

### Mais três, aprovados pelo Paulo na mesma conversa

| Tópico | Onde | Nota |
|---|---|---|
| **Inversões e cifra com barra** | `teoria-acordes` | nos dois sentidos: *"como se escreve Fá7M com a terça no baixo?"* e *"em C/E, que nota está no baixo?"* |
| **Que modo é cada grau** | `teoria-graus` | os modos **por posição**, que é como quase todo mundo os aprendeu. Hoje eles eram cobrados por grau alterado e por diferença entre dois modos, nunca por "qual é o quarto" |
| **A relativa na volta** | `teoria-tonalidades` | **não é tópico novo:** a relativa já existia, só de maior para menor. Entrou a direção que faltava — quem vê uma música em Fá menor precisa saber que a armadura é a de Lá♭ maior |

**A homônima ficou fora**, a pedido dele.

**E os textos dos quatro itens de teoria foram reescritos:** as descrições diziam só o que o item fazia
antes dos tópicos novos, e descrição desatualizada é a mesma coisa que descrição errada.

---

# Noite de 15–16/12/2026 — o lote CA

> **A autorização:** *"vou sair agora, ficar ausente por várias horas, e quero que você prossiga pelo
> caminho que achar mais lógico sem parar para pedir minha permissão pra continuar. embale todas
> tarefas pendentes de uma vez, não precisa pedir minha opinião pra nada."*
>
> As tarefas `CA-3`, `CA-4` e `CA-5` **não precisaram de decisão nenhuma** — estavam inteiramente
> especificadas pela decisão 111, que você fechou numa sessão de seis rodadas. Só a `CA-1` precisou, e
> é o que está abaixo. Nenhuma entrada aqui publica exercício: tudo que mexi segue `rascunho` ou
> `legado`, como estava.

## P12 · Os cinco atalhos do Mãos livres, e os cinco das Relações

**O que eu decidi:** nomes e recortes dos atalhos de dois itens que não tinham nenhum.

| Item | Atalhos |
|---|---|
| `maos-livres` | Só intervalos · Só qualidades de acorde · Só graus sobre o acorde · Escalas e modos · Tudo misturado |
| `relacoes-melodia-harmonia` | Campo maior, tríades · Campo maior, tétrades · Campo menor · Campo da menor harmônica · Com notas de fora da escala |

**Por que precisava de decisão:** a decisão 100 diz textualmente que *"o nome de cada preset é curadoria
do dono do produto"*, e a `CA-1` está marcada 👤 por isso. Sem atalho, porém, esses itens **não têm nó**
e ficam fora do Caminho — então a alternativa era entregar a `CA-1` pela metade.

**O que eu me obriguei a seguir:** nomear **pelo conteúdo**, nunca por nível; e deixar de fora o que é
preferência da pessoa, não variante do exercício. No `maos-livres` os cinco discordam **só** em
`objetos`, então clicar num deles não mexe no tempo para pensar, nas repetições nem no anúncio. Nas
Relações, `soarMelodia` ficou fora pelo mesmo motivo.

**O que custa reverter:** **renomear é barato** — o nome vive em `presets.*` nos dois idiomas e mais
nada aponta para ele. **Mudar o `id` é caro**: rotina salva, tentativa gravada e nó do Caminho apontam
para ele, e `FORA_DO_CAMINHO`/`caminho.ts` precisariam acompanhar. Mudar o *recorte* (quais
configurações cada atalho leva) é barato: é uma linha em `ambientes.ts`.

## P13 · Os presets do backing migraram para o catálogo

**O que eu decidi:** `backing` passou a declarar uma configuração `preset` (seis opções) e os seis
atalhos correspondentes, exatamente no desenho que o `ritmo` já usava.

**Por que precisava de decisão:** os seis presets dele viviam **só** em `tools/backing-progressao.ts`,
alcançados por `presetId` ou por `?p=` na URL, fora do mecanismo do catálogo — então nem etapa de rotina
nem nó de Caminho conseguiam pedir "blues". A `CA-1` pedia a migração; o que não estava decidido era
*quanto* migrar.

**Migrei só o recorte nomeado**, não as dezenas de chaves de progressão, levada e andamento: o ajuste
fino segue sendo da tela. É o que o `ritmo` faz, e o comentário dele explica o porquê — uma rotina de
quatro etapas variando o recorte é impossível se a configuração mora toda dentro da tela.

**Os nomes não são meus:** são os que já existiam (`backing.presetPop`, `presetIiVI`, …), reaproveitados
em vez de reescritos.

**O que custa reverter:** barato. Tirar `settings`/`presets` do item devolve o estado anterior, e o
`?p=` nunca deixou de funcionar — **há caminho de código conferido para os três** (`presetId` da tela,
`settings.preset` da etapa, `?p=` do link).

## P14 · A linha "Sem veredito" no Caminho de ouvido

**O que eu decidi:** os 16 atalhos novos entraram numa linha nova, `sem-veredito`, marcada
`foraDoEixo`, com três seções — *Sem olhar e sem responder* (`maos-livres`), *A nota contra o campo
inteiro* (`relacoes-melodia-harmonia`) e *O que fica tocando* (`backing`).

**Por que precisava de decisão:** acrescentar linha e nomeá-la é estrutura que a pessoa vê.

**O critério não é meu, é o que você já decidiu:** a linha "audiar" saiu do eixo porque produz
**autoavaliação** em vez de evidência validada. Estes três vão um passo adiante — não há nem resposta
(`validation: 'none'` no `maos-livres` e no metrônomo; `self_report` nos outros). Misturá-los com os nós
conferidos faria o Caminho alternar entre medir e não medir sem avisar, que é a mesma razão pela qual a
visão não deixa juntar atividade, autoavaliação e evidência validada.

**O que custa reverter:** barato — é um bloco em `caminho.ts` e um bloco de texto nos dois
`content.*.ts`. O teste de cobertura volta a acusar os 16 como "sem lugar", que é o aviso correto.

## P15 · O `explorar-padroes-escala` ficou de fora, de propósito

**O que eu NÃO fiz, e por quê:** a `CA-1` listava quatro itens; eu entreguei três. O
`explorar-padroes-escala` tem **zero configuração declarada**, então dar-lhe atalhos exige antes decidir
*o que ele expõe* — e isso é escopo, não nome. Inventar os parâmetros de uma ferramenta de exploração é
exatamente o tipo de "enquanto eu estava aqui, aproveitei para" que o `CLAUDE.md` proíbe.

**Fica como está:** é o único item de Ouvido sem nó no Caminho, e está registrado assim no
[catalogo-hoje.md](catalogo-hoje.md).

## P16 · Dois consertos de infraestrutura, que não são produto

Registro por transparência, não por precisarem de aval — são "como testar", que o `CLAUDE.md` põe
explicitamente fora da regra nº 1.

- **`npm test` e `npm run lint` rodavam tudo duas vezes.** Havia um worktree de agente em
  `.claude/worktrees/` (branch `RV-16-12-varredura`, de outra sessão), e as duas ferramentas o varriam
  junto: **230 arquivos e 4.468 testes onde há 116 e 2.259**. Excluí `.claude/**` no `vite.config.ts` e
  `.claude/worktrees` no `eslint.config.js`, e pus a pasta no `.gitignore`. **Não toquei no worktree
  dele.**
- **O dev server respeita `PORT`.** Duas sessões não conseguiam subir o app ao mesmo tempo porque a
  configuração cravava `--port 5173 --strictPort`. Acrescentei uma configuração `clave-auto` ao
  `launch.json`, sem mexer nas que existiam.

## P17 · Duas escolhas pequenas no "Que nota está no baixo?"

**O item inteiro é decisão sua** — você pediu, escolheu item próprio contra a decisão 15, e definiu os
três estágios e a resposta. Duas coisas dentro dele não foram perguntadas e eu decidi:

**O grau é o da TONALIDADE, não o do acorde.** Você disse *"a resposta seria o grau no baixo"*, e isso
tem duas leituras: `1`/`♭3` (grau da tonalidade) ou "é a terça do acorde" (grau do acorde). Fui pela
primeira, por dois motivos: é o que o motor do campo já guarda, e é a única em que o seu estágio 2
("notas da escala mas não do acorde") é dizível — "fora do acorde" precisa de uma escala para estar
dentro. **Reverter é uma linha** no `expected`, mais os rótulos.

**O item entrou nas portas `ouvido` e `harmonia`.** O conteúdo das portas é curadoria sua; eu propus
estas duas porque é função harmônica (o baixo define a inversão) e é de ouvido. Um teste exige que todo
item esteja atrás de pelo menos uma porta, então deixar vazio não era opção.

**E uma que eu NÃO tomei:** o item **não tem eixo de timbre**, e os outros dez de ouvido têm. O motivo
está no código: `timbre-nos-itens.test.ts` trata "voz de braço no som" como item de braço e exige que o
sorteio não faça a voz passear. Aqui o baixo é **papel de registro**, não superfície — seria um terceiro
caso, e afrouxar a guarda arriscaria esconder regressão nos itens de braço de verdade. O acorde soa no
piano e o baixo na voz de baixo. **Se você quiser timbre variável no acorde, é modelar esse caso.**
