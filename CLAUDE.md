# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

Jogo de física em HTML5 (Vite + Planck.js + Canvas 2D), sem framework, feito para
publicação na Poki. Código, comentários e documentação estão em português; siga o
mesmo idioma ao escrever.

## Comandos

```bash
npm run dev          # servidor de desenvolvimento em 127.0.0.1:5173
npm run build        # dist/ (versao Poki) com caminhos relativos
npm run preview      # serve o build em 127.0.0.1:4173
npm run check        # build + verify-build + sdkcheck

npm run build:lisa   # dist-lisa/ (versao sem plataforma)
npm run preview:lisa # serve dist-lisa em 127.0.0.1:4174
npm run verify:lisa  # conformidade da versao lisa (precisa do preview:lisa no ar)

npm run build:app            # dist-app/ (Android/iOS), anúncios de TESTE
npm run build:app:producao   # dist-app/ com as unidades reais da AdMob
npm run preview:app          # serve dist-app em 127.0.0.1:4175 (backend simulado)
npm run verify:app           # conformidade do app (precisa do preview:app no ar)
npm run verify:app:producao  # idem, e reprova unidade de teste ou unidade real vazia
npm run appcheck             # política do app sobre o backend simulado (preview:app no ar)
npm run android:sync         # build:app + cap sync android
npm run android:run          # instala e abre no aparelho/emulador
npm run android:aab          # build de produção + AAB assinado em android/app/build/outputs/bundle/
npm run android:aab:teste    # o mesmo AAB com anúncios de TESTE, para o teste interno/fechado
npm run ios:sync             # build:app + cap sync ios + versão do package.json no Xcode
npm run icones               # ícone e splash (marketing/icone/) para assets/, android/ e ios/

npm run build:crazy          # dist-crazy/ (CrazyGames, SDK v3)
npm run preview:crazy        # serve dist-crazy em 127.0.0.1:4176 (SDK em modo local)
npm run verify:crazy         # conformidade da versão CrazyGames (precisa do preview:crazy no ar)
node tools/crazygames.mjs    # capas da CrazyGames em marketing/crazygames/capas/ (--videos: e os dois vídeos)

npm run portais              # os 6 portais (Y8, Playgama, Yandex, GameMonetize, GameDistribution, GamePix):
                             # zips em dist-portais/ e o material em marketing/portais/<portal>/
npm run portais -- --so=builds --portal=y8   # so o zip desse portal (--so=arte: so o material)
npm run portais:check        # os 6 builds com o SDK falso de cada portal (porta 4185, depuracao 9119)
VITE_PLATAFORMA=yandex npm run build         # um portal so, em dist-yandex/
node tools/thumbnail.mjs --perfil y8 --largura 1920 --altura 1080 --vista 960x540 \
  --video hexa-drop-video-continuo-1920x1080.mp4 --folha quadros-video-continuo.png --sem-marca --crf 18
                             # o trecho continuo da Y8 (sem corte), que o npm run portais converte (~10 min)

npm run build:wavedash       # dist-wavedash/ (Wavedash: o SDK e injetado por ela, sem anuncio)
npm run preview:wavedash     # serve dist-wavedash em 127.0.0.1:4177 (sem window.Wavedash, como fora dela)
npm run verify:wavedash      # conformidade da Wavedash (precisa do preview:wavedash no ar)
npm run test:wavedash        # teste de unidade do adaptador, dos pacotes de moedas e da nuvem (node --test, Node puro)
npm run portais -- --portal=wavedash --so=builds   # o zip, em dist-portais/hexa-drop-wavedash-<versao>.zip
npm run portais -- --portal=wavedash --so=builds --versao=1.0.20   # outro rotulo so no nome do zip
node tools/thumbnail.mjs --perfil wavedash         # o video de previa 16:9 (~22 s) em marketing/portais/wavedash/

npm run build:itch           # dist-itch/ (itch.io: o build da Wavedash sem SDK nenhum, sem pacotes nem nuvem)
npm run preview:itch         # serve dist-itch em 127.0.0.1:4178
npm run verify:itch          # conformidade da itch.io (precisa do preview:itch no ar)
npm run portais -- --portal=itch --so=builds --versao=1.0.21 --destino=<pasta>
                             # o zip em dist-portais/hexa-drop-itch-1.0.21.zip, e uma copia dele em <pasta>,
                             # com o mesmo zip extraido ao lado (<pasta>/hexa-drop-itch-1.0.21/)
npm run portais -- --portal=itch --so=arte   # capa 630x500 e telas do proprio dist-itch em marketing/portais/itch/
node tools/portaischeck.mjs itch             # a itch no banco dos portais (sem SDK, loja, localStorage dividido)

npm run build:gamepush       # dist-gamepush/ (GamePush: o build da itch com o SDK dela, anuncios e russo)
npm run preview:gamepush     # serve dist-gamepush em 127.0.0.1:4179 (o SDK espera ate 8 s e segue sem ele)
npm run verify:gamepush      # conformidade da GamePush (precisa do preview:gamepush no ar; barra os CDNs dela)
npm run test:gamepush        # teste de unidade do adaptador, do russo e das regras do pacote (node --test)
npm run portais -- --portal=gamepush --so=builds --versao=1.0.21 --destino=<pasta>
                             # o zip, conferido por tools/gamepush-regras.mjs (sai com 1 se reprovar)
npm run portais -- --portal=gamepush --so=arte --destino=<pasta>
                             # icones, capas, fundo, 20 telas (en e ru/) e os dois videos de 20 s, tambem em <pasta>

npm run build:californiagames   # dist-californiagames/ (California Games, PlataformaSDK em /sdk/v1/)
npm run preview:californiagames # serve dist-californiagames em 127.0.0.1:4180 (sem a SDK: o jogo abre sem ela)
npm run verify:californiagames  # conformidade do California Games (precisa do preview:californiagames no ar)
npm run pacote:californiagames  # o zip e o .sha256 em ../distribuicao/hexadrop/californiagames/build/
                                # (a prova e as midias moram em jogos/distribuicao: node ferramentas/provar.mjs hexadrop)
```

O app pede **Node 22** (`~/programas/node-v22.*`, no PATH pelo `~/.bashrc`; o
`/usr/bin/node` do sistema é o 18), **JDK 21** (`~/programas/jdk-21.*`, apontado por
`org.gradle.java.home` em `~/.gradle/gradle.properties`; o `JAVA_HOME` global
continua no JDK 15) e o **Android SDK** em `~/Android/Sdk` (emulador `hexadrop`,
Pixel 7 com Android 16 e Google Play). O WebView do app se depura pelo DevTools:
`adb forward tcp:9339 localabstract:webview_devtools_remote_<pid>`.

Geração de fases (grava `src/game/levels.gen.js`):

```bash
npm run levels                                   # 100 fases, um worker por núcleo
npm run levels:quick                             # menos seeds, para iterar
node tools/generate-levels.mjs --levels 1-20     # só um trecho; o resto do arquivo é preservado
```

Verificação — **todas as ferramentas de `tools/` sobem `google-chrome --headless=new`
em uma porta de debug fixa (9111/9222/9333/9444/9555/9666/9777/9888/9998/9999), então rode uma por vez**,
e todas precisam de um servidor já no ar:

```bash
npm run verify           # conformidade Poki; lê VERIFY_URL, padrão :5173 (dev)
npm run verify:sdk       # ordem dos eventos do SDK; lê SDK_URL, padrão :4173 (preview)
npm run verify:audio     # AUDIO_URL, padrão :4173
npm run playsweep        # joga fases de verdade no navegador; SWEEP_URL :4173
SWEEP_LEVELS=42,43 npm run playsweep             # só essas fases
node tools/playtest.mjs http://127.0.0.1:5173/prototypes/neon.html
node tools/shot.mjs '[{"name":"home","url":"...","w":430,"h":880,"mobile":true}]'   # PNGs em /tmp/shots
npm run thumbnail        # thumbnails da Poki em marketing/thumbnail/ (~60 s)
node tools/savecheck.mjs # saves de exemplo pela migracao e a sequencia exata dos hexagonos; Node puro
node tools/economia.mjs  # renda de cada mundo jogada pelo solucionador e preco da barra (~100 s)
node tools/economia.mjs --sem-regras    # o mesmo, com as regras de fase desligadas, para comparar
node tools/regrascheck.mjs              # regras de fase: casos e assinatura das fases sem regra; Node puro
node tools/regrascheck.mjs --base       # grava a assinatura (rode ANTES de mexer em world.js ou solver.js)
```

Regras de fase (grava `src/game/regras.gen.js`, ~8 min com 16 workers; rode sozinha,
sem Chrome nem thumbnail ao mesmo tempo):

```bash
npm run regras                                    # todas as fases que a agenda marca
node tools/validate-rules.mjs --levels 21-25      # so um trecho; o resto e preservado
node tools/validate-rules.mjs --retomar           # continua de onde parou (~/.cache/hexadrop-regras/)
node tools/validate-rules.mjs --conferir          # so confere seeds e assinaturas; entra no npm run check
```

`npm run thumbnail` é a exceção à regra do servidor no ar: copia o projeto para uma
pasta temporária, faz o próprio build, serve em 127.0.0.1:4190 e captura quadro a quadro
com relógio virtual — 60 fps cravados e o mesmo arquivo a cada execução. Sai o
`.mp4` animado (1080x1080, 5,55 s, sem áudio) em três cenas (toque no mundo 1, TNT,
pouso e cascata), duas estáticas 1080x1080 e uma folha de quadros; as opções estão no
topo de `tools/thumbnail.mjs`. A máquina de desenvolvimento vive perto do limite de
memória e o `earlyoom` mata o maior processo: a ferramenta sobe o próprio
`oom_score_adj` para 1000 (Chrome, vite e ffmpeg herdam), grava os quadros em
`~/.cache/hexadrop-thumb/` e não em `/tmp`, que aqui é RAM, e confere a memória antes
de cada cena. Rode de novo depois de mexer em arte, e depois de `npm run levels`, porque o roteiro
escolhe as fases pelas seeds atuais.

A **capa comercial** (`marketing/thumbnail/hexadrop-capa.png`) não sai da captura: é
uma composição em `marketing/capa/` que usa os mesmos pintores do jogo (céu do mundo 1,
peças de gelatina, hexágono da skin padrão) e só acrescenta encenação — o vão com a
peça estourando, o brilho dourado e os raios atrás do hexágono, os cantos escurecidos.
Abra `/marketing/capa/` no `npm run dev` e capture com `tools/shot.mjs` a 1080x1080
(sai 2160 e desce para 1080).

`npm run check` roda `verify-build` (padrão :5173) e `sdkcheck` (padrão :4173): ou
deixe `dev` e `preview` no ar ao mesmo tempo, ou aponte `VERIFY_URL` para o preview.

Não há framework de teste nem linter. A verificação é essa automação sobre o Chrome.

## Arquitetura

**Camadas, da mais pura para a mais suja.** `core/` e `physics/` e `game/` não tocam
no DOM — é isso que permite o validador offline rodar exatamente o mesmo código do
jogo dentro do Node. Só `main.js`, `poki.js`, `app/`, `crazy/`, `render/` e `core/{input,loop,viewport,audio,storage,i18n}.js`
usam `window`/`document`. **Ao mexer em `src/physics/` ou `src/game/`, não introduza
nenhuma referência a `window`, `document` ou `performance`**: `tools/generate-levels.mjs`
importa esses módulos direto e quebra.

**`GameScene` (`src/game/scene.js`) é o jogo.** Junta viewport, input, loop, câmera,
partículas e renderer. Tanto `main.js` quanto os protótipos em `prototypes/` carregam
essa mesma classe — um protótipo é o jogo final com outra arte e um HUD de depuração,
nunca uma reimplementação.

**Os protótipos não entram no build.** São oficina: rodam em `npm run dev`, que serve
qualquer HTML do projeto direto da fonte. Enquanto estiveram nas entradas do
`vite.config.js`, `cssCodeSplit: false` juntava `prototypes/proto.css` na **mesma folha**
que o `index.html` carrega — e, vindo depois, o `.stat` do HUD de depuração vencia o do
jogo: na home os contadores de coração e moeda viravam caixinhas com o número embaixo do
ícone, e o `:root` do protótipo ainda trocava `--ink`, `--accent` e `--panel` até a
primeira fase carregar. **Isso só aparecia no build**: em dev cada página carrega a sua
folha e o jogo ficava certo. Daí a regra: conferir sempre o `dist/` servido, não o
servidor de desenvolvimento — é o que `tools/` já faz por padrão.

**`Session` (`src/game/session.js`) são as regras**, em volta de `PhysicsWorld`. Não
desenha e não fala com o DOM; comunica por callbacks (`onStar`, `onEnd`, `onFirstTap`,
`onDestroy`, `onImpact`). Quem quer efeito visual/sonoro embrulha esses callbacks — é
o que `GameScene.load()` faz.

**`main.js` é o único lugar que decide telas, progressão e quando falar com a plataforma.**
Ele importa `@plataforma`, um alias de `vite.config.js` que aponta para `src/poki.js`
(Poki e lisa), `src/app/nativo.js` (app) ou `src/crazy/crazy.js` (CrazyGames), e nenhum
outro módulo do jogo importa nenhum deles. Mantenha assim.

### Mundos e o tamanho de cada um

`WORLD_SIZES` em `src/game/levelgen.js` é a **única fonte de verdade** sobre fronteira
de mundo: vinte mundos de cinco fases, 100 fases, 300 estrelas. Dele saem
`LEVEL_COUNT`, `WORLD_COUNT`, `worldOf()`, `worldStart()`, `worldSize()` e
`indexInWorld()`, e é por essas funções que todo mundo pergunta — **nunca por `/5`,
`% 5` ou `w * 5`**. O `10` da época de dez fases por mundo esteve literal em dezenove
lugares de cinco arquivos, e enquanto esteve bastava esquecer um para o mapa abrir uma
fase e o portão cobrar outra. O trecho de ensino de `levelConfig()` vai até
`fimDoTutorial = worldStart(2)` (a fase 10), e não um número cravado.

**Os cenários rodam em ciclo.** `WORLD_THEMES` lista os nove temas uma vez, e quem
pergunta o tema de um mundo usa `worldTheme(w)`, que é `w % 9`: o mundo 10 volta ao
puzzle e o 20 é o classic. O índice direto deixaria os mundos 10 a 20 sem tema, e o
`THEMES[theme].label` de `main.js` quebraria a tela.

O jogo já teve quinze mundos de dez fases, e antes disso um mundo 1 de vinte. Três
funis da Poki guiaram as trocas:

- **1.0.1, 719 partidas.** A perda de uma fase para a seguinte era **exatamente** a
  fração que não concluía a fase (`gameplays(N+1) ≈ gameplays(N) × completed%(N)`, erro
  abaixo de 2% nas dezenove transições). O que matava o tempo de sessão era cada fase
  durar dez segundos — média de 4,7 toques nas vinte primeiras.
- **1.0.2, 265 partidas.** A mesma lei, e quem saía nas fases 1 a 6 saía **no meio da
  fase sem ter perdido**: falha de 2% a 7%, abandono de 5% a 11%; na fase 1 saíram 11%
  e só 2,3% perderam. Não era muro, era tédio — torre de 6x6 de bloco com pedestal de
  1,9 vez a torre, que se vencia tocando ao acaso. Daí os mundos de cinco (cenário novo
  a cada cinco fases), tudo estreando até a fase 10, borracha no mundo 1, pedestal
  estreito e torre mais alta.
- **1.0.3, 563 partidas; Player Fit Test reprovado** (média 2m48, 21% de engajados —
  a Poki conta como engajado quem passa de 3 min, e a barra é média ≥ 3 min **e**
  ≥ 25%). A lei continuou, mas o "tédio" da 1.0.2 não se confirmou. A derrota ficou
  entre 18% e 28% da fase 1 à 7, **plana**, e cerca de 36% de quem perde uma fase
  desiste nela: metade da perda das dez primeiras fases veio logo depois de uma
  derrota, e 61% das partidas viram o cartão de derrota. Cortado por aparelho, o
  abandono no meio da fase 1 é coisa do **desktop** (18%, contra 5,6% no celular),
  onde a câmera deixava o pedestal fora da janela; o celular perde por derrota
  (22% a 45% nas fases 1 a 8). Picos: a fase 8 (cristal e balanço estreando juntos,
  37%) e a 13 (a primeira torre de cinco colunas, com balanço, bomba e TNT, 50%).
  Daí a 1.0.4: derrota sem parada, pedestal largo de novo no começo, câmera pelo tipo
  de ponteiro e dica automática. **Corte o funil por aparelho** (filtro Device
  Category do painel): o total esconde que cada um perde por um motivo.
- **1.0.4, 194 partidas; Player Fit Test interrompido** (o painel do teste mostra 0,
  mas Game Events guarda o que entrou). Até a fase 8 o funil melhorou — 54% chegam à
  fase 5 e 23% à 10, contra 44% e 17% —, o abandono da fase 1 no desktop caiu de 18%
  para 2,9% e o cartão de derrota de 61% para 19% das partidas. Mas as fases ficaram
  rápidas (~17 s cada, contando a transição; a 10 começa aos 157 s, contra 180 s), e os
  3 minutos caíram entre a 11 e a 12 — justo onde a 1.0.4 perdia **mais** que a 1.0.3:
  26%, 18%, 24% e 29% nas fases 9 a 12, contra 15% a 19%. Pela conta da 1.0.3 (a fase
  que começa aos 180 s era alcançada por 17%, e o teste mediu 21%), a 1.0.4 daria uns
  22% de engajados. Mais da metade de quem viu o cartão de derrota saiu sem tocar em
  nada. Daí a 1.0.6: derrota que troca de layout antes do cartão e o ensino inteiro
  sem derrota. **O que o teste mede é tempo, não
  fase alcançada**: a mediana de início de cada fase aparece ao expandir a linha dela
  em Progress Events.
- **1.0.7, Web Fit Test reprovado** (02/10/2026): conversão 71,2% (passa; referência
  ~66,4%), **tempo na página 5:54 contra ~8:52** de referência, CTR 0,19%. O WFT mede
  tempo na *página*, em ~10 mil visitantes de verdade, contra a média das categorias do
  teste — e a régua de puzzle é alta. No painel (2.466 partidas): 67% chegam à fase 2,
  50% à 5, 31% à 10, 12% à 20, 3% à 50 e 1,6% à 99; a 10 começa aos 185 s e a 25 aos
  445 s, **~17 s por fase do começo ao fim**. A perda é de ~10% por fase e constante nas
  fases 1 a 20, **inclusive nas 1 a 10, onde não existe derrota**, e a nota é 4,7 (93%
  positivos): o jogador não saía frustrado, saía sem motivo para a fase seguinte. A
  moeda não tinha destino visível e quem entra jogando nunca passava pela loja. E a
  fase 100 tinha 85 partidas, mais que a 57: quem terminava o jogo ficava rejogando a
  última. Como fases jogadas ≈ 1/(1−p), a alavanca é a perda por fase, não a duração
  da fase. Daí a 1.0.8: prêmio a cada mundo, fases depois da 100 e a torre um pouco
  mais alta nas fases 4 a 47.
- **1.0.9, dois Player Fit Tests do mesmo build**, os dois com público de Block, Puzzle
  e Physics (o da 1.0.7 foi de todas as categorias): **3:51 e 4:20**. A diferença é
  ruído — a maior sessão de cada um durou 87 e 108 min, e uma só soma ~12 s à média de
  500. Pela lista de durações, com a média aparada em 15 min, a 1.0.7 fez 192 s e a
  1.0.9 fez 217 e 218 (+13%); passaram de 3 min 37,6% contra 44%, mas de 10 min **6,2%
  contra 6,2% e 6,8%**: a cauda longa, que é o que pesa na média, não mexeu. E parte do
  ganho é público. Por usuário novo, em fração de quem começou a fase 1, a 1.0.9 é
  **igual ao público real do Web Fit Test da 1.0.7 até a fase 11** (fase 10: 35,5%
  contra 36,5%) e **da 12 em diante cai para o Player Fit Test da 1.0.7** (fase 20: 6,6%
  contra 6,4%, quando o público real teve 11,7%). Projeção para o Web Fit Test: entre
  ~6:00 e ~6:40. No público real da 1.0.7 a perda por fase não é constante na **11**:
  18% de quem a começa não a conclui (23% na 1.0.9), contra ~10% nas fases 2 a 10, e
  de 43% a 57% a perdem ao menos uma vez — ali chegavam juntas a primeira derrota, a
  estreia do pedestal que balança, o pedestal caindo de 1,45 para 1,1 e menos barras. E
  o **desktop** era 32% dos jogadores novos, com o funil ~35% pior que o do celular em
  toda a extensão e 24% sem concluir a fase 1, contra 9%. Daí a 1.0.10: derrota em
  rampa e HUD nas laterais no desktop.
- **1.0.10, dois Player Fit Tests** (mesmo público): **4:05 e 4:13**, média aparada de
  212 e 229 s — empate com a 1.0.9. A rampa consertou a fase 11 (perda de 25% para 12%,
  derrota de 41% para 18%), mas a perda média por fase continuou em 10–12% e o desktop
  não mudou. Juntando os mil jogadores de cada versão, a saída é **~0,3 jogador por
  minuto, constante do minuto 1 ao 7**, em todas as versões desde a 1.0.7, e só cai
  depois disso: quem joga há cinco minutos sai tanto quanto quem joga há um. Nas fases
  sem derrota, a perda de cada fase acompanha a altura (correlação +0,83) e a duração
  (+0,65), e por minuto jogado fica em ~0,35 — o jogador sai pelo relógio, não no fim
  da fase, então **fase mais longa não rende tempo e facilitar não segura ninguém**,
  fora de uma parede. O mundo 3 (gelo) continuava o ponto quente: 12 e 13 perdendo 22%
  cada, ~0,65 por minuto jogado. E a moeda não tinha destino: de 1.018 jogadores novos,
  56 viram a tela inicial, 6 abriram a loja e 2 compraram algo. Daí a 1.0.12: a barra
  do próximo hexágono, a chuva de moedas no fim de cada mundo e o mundo 3 com uma linha
  a menos.
- **1.0.11, um Player Fit Test** (só desktop: a mão em 0,6 s, o cartão sobre a torre, o
  cursor e o `tap1`): **4:19**, média aparada de 219 s — empate de novo. O teste teve
  **43% de desktop**, contra 28% na 1.0.10; com a mesma mistura de aparelhos, o modelo
  de sobrevivência por fase deu 196 contra 191. O `tap1` explicou a fase 1 do desktop:
  **15,8% abrem e nunca tocam** (3,6% no celular), e quem toca toca logo — metade em
  3 s, 90% em 8 s — e conclui a fase 1 como no celular (~92%). Esses 16% não estavam
  jogando, e mudança de jogo não os alcança. O desktop ainda perde ~14% por fase nas 2 a
  10, contra ~10% no celular.
- **1.0.12 e 1.0.15, um Player Fit Test cada, e o segundo Web Fit Test** (a 1.0.13 e a
  1.0.14 nunca foram enviadas). A 1.0.12 fez **5:31**, mas a média aparada foi de 202 s, a
  pior das recentes: duas sessões de 9,9 h e 4,7 h puxaram a média. A 1.0.15 fez 4:10,
  com aparada de 220 s. Sete testes de cinco versões ficaram entre 202 e 229 s. O **Web
  Fit Test da 1.0.15** (08 a 15/10, reprovado em 16/10) deu C2P de 71,9% contra ~66,7%,
  **6:10 contra ~8:27** e CTR de 0,15%. Oito versões renderam +16 s sobre a 1.0.7. O funil
  dos jogadores novos por aparelho ficou praticamente igual ao do Web Fit Test da 1.0.7:
  - celular, fase 10: 40,9% → 40,3%; desktop: 26,4% → 24,8%;
  - só o trecho 11 a 20 melhorou (o mundo 3 consertado: 12 e 13 em 10% e 9%);
  - o desktop subiu de 32% para 40% dos novos.

  Prêmio, barra, chuva, skins e a transição do stringcut não mexeram na perda por fase.
  Nos marcos do Web Fit Test, 40,2% passam de 3 min, 13,5% de 10 e 8,5% de 15, e um terço
  da média vem de quem passa dos 15 min. Até 3 min o Player Fit Test é igual ao Web Fit
  Test; depois o público real segura mais gente (10 min: 13,5% contra 9,4%), e o Web Fit
  Test deu 1,68 vez a aparada do Player Fit Test. O que levaria a 8:27 é uma saída por
  minuto ~18% menor na sessão inteira, ou ~8% de perda por fase em vez de ~10%. O
  jogador sai aos poucos, sem muro, e a recompensa já foi tentada: a aposta seguinte é
  **desafio novo a cada mundo**, porque até a 1.0.15 tudo estreava até a fase 11. A
  análise completa está na nota do Hexa Drop no vault do Obsidian
  (`POKI/40 Projetos/Hexa Drop.md`). Daí a 1.0.16: as regras de fase, a jogada perfeita,
  o primeiro clique do desktop e as edições de ouro (ver "Regras de fase").
- **1.0.18, um Player Fit Test com todas as categorias** (17/10; a 1.0.16 e a 1.0.17 não
  foram testadas), como o da 1.0.7 e ao contrário dos da 1.0.9 à 1.0.15: **3:17**, aparada
  de **188 s**, 5,0% acima de 10 min. A 1.0.7, com o mesmo público, tinha feito 192 s e
  6,0%. **Onze versões e a curva de sobrevivência é a mesma até 7 min** (1 min: 74% e 75%;
  3 min: 36% e 37%; 5 min: 20% e 19%), com saída plana de 0,25 a 0,31 por minuto. A
  "melhora" da 1.0.9 à 1.0.15 era o filtro de categoria. O que a 1.0.16 trouxe:
  - **o limite de toques fez da fase 16 um muro**: dos 66 que concluíram a 15, 31
    concluíram a 16 (53% de perda, 65% no celular, contra 10% na mesma fase da 1.0.15), e
    49 das 68 partidas que viram o limite perderam por ele. Ali chegavam juntos o limite, o
    pedestal que balança (0,446), o fim da dica automática e uma derrota sem cartão. A
    cauda pagou: 10 min em 5,0% contra 6,0%, 15 min em 1,4% contra 2,2%;
  - o primeiro clique funcionou: a fase 1 do desktop conclui 77%, contra 62% na 1.0.7. Dos
    205 carregamentos de desktop, 51 nunca mexeram o mouse sobre a cena, e quem nunca
    clica são praticamente esses;
  - fora a 16, a perda é de ~13% por fase das 2 às 15 com este público; nas fases sem
    derrota, de 26% a 46% das partidas derrubaram o hexágono ao menos uma vez (`rewind`),
    e a dica automática acendeu em 92% delas.

  Daí a 1.0.19: sem a regra de toques. Ela é o controle de duas apostas no próprio laço,
  testadas como versões irmãs com o mesmo público: **peso no toque** (pausa de impacto,
  tremor, estilhaço, moeda saindo da peça, combo desde a fase 1) e **estrelas que se pegam**
  (as três estrelas viram objetos na trajetória do hexágono, vitória com 0 a 3).

**Como ler o painel.** A perda de uma fase é **1 − Completed**, e não *Left*: *Left* só
conta quem sai com a fase começada e nada depois, e quem sai depois de uma volta de
jogada, de uma derrota ou da dica fica de fora — na fase 1 da 1.0.9 *Left* deu 3,3% e
14% não a concluíram. Entre uma fase e a seguinte não se perde ninguém: completes(N) ≈
starts(N+1). A média do Player Fit Test oscila com uma ou duas sessões de mais de uma
hora; a lista com a duração de cada partida vem na API que a própria página do teste
chama (`player_fit_tests`, campo `durations`), e a comparação justa é a média aparada
em 15 min e as frações acima de 3, 5 e 10 min. E só se compara teste com o mesmo
público (categorias e aparelhos): o filtro de categoria sozinho muda o começo do funil.
Para pedir outra revisão, a barra é média aparada de **~300 s** e **11%** das partidas
passando de 10 min, em dois Player Fit Tests com o público da 1.0.9. A conta vem do fator
de 1,68 entre a aparada do Player Fit Test e o Web Fit Test da 1.0.15: 507 s ÷ 1,68 ≈ 300.
Com **todas as categorias** (o público da 1.0.7 e da 1.0.18) o fator foi de 1,84 (192 s no
Player Fit Test, 354 s no Web Fit Test), e a barra fica em **~275 s** e ~10% acima de 10 min.

**A mistura de aparelhos muda de um teste para outro** (28% de desktop na 1.0.10, 43%
na 1.0.11), e o desktop perde mais: a média de dois testes só se compara com a mesma
mistura. A lista de durações não diz o aparelho; quem diz são os **marcos de tempo**
(`tempo / min-N / visible`, 1.0.12), contados por partida com o filtro de aparelho e de
usuário novo — a curva de sobrevivência por aparelho. E um teste só não enxerga
mudança de ~10%: 500 partidas dão uns ±18 s na média aparada, e o mesmo build da
1.0.10 variou 17 s entre duas rodadas. **Rode dois testes por versão.**

**Altura é a alavanca do tempo de fase; pedestal e altura decidem o perdão.** Medido
com seis colunas, sobre o pedestal largo antigo:

| altura | 6 | 7 | 8 | 9 | 10 | 11 | 12 |
|---|---|---|---|---|---|---|---|
| toques | 4,7 | 4,8 | 5,9 | 7,2 | 8,9 | 9,7 | 9,8 |
| melhor perdão de dez | 1,00 | 1,00 | 1,00 | 1,00 | 1,00 | 1,00 | 0,50 |

E com borracha, seeds sem filtro:

| torre | pedestal | perdão | competente vence | toques |
|---|---|---|---|---|
| 6x6 | 1,9x | 0,75 | 5 de 6 | 6,8 |
| 6x8 | 1,5x | 0,33 | 4 de 6 | 9,8 |
| 6x12 | 1,5x | 0,17 | 4 de 6 | 13,3 |
| 6x14 | 1,2x | ~0,12 | 2 de 4 | 13,5 |
| 6x18 | 1,2x | 0 | 1 de 4 | ~20 |

Borracha contra bloco mede quase igual em 6x14: quem tira o perdão é altura e pedestal.

**A torre para em 18 linhas**, e não nas ~35 da fase 27 do jogo de referência. Uma
torre de 35 fica de pé sozinha, mas o jogador competente do solucionador não vence
nenhuma de 24 ou 32 linhas, e cada partida simulada ali custa de 8 a 13 s. A rampa: 8
linhas na fase 1 (o roteiro, 8, 8 e 9), 13 na 10, 15 na 15, 15 a 16 na faixa 20 a 40,
16 na 47, 17 na 50 e 18 da 70 em diante; a fase final de cada mundo ganha **uma**
linha. A 1.0.8 subiu **uma** linha nas fases 4 a 47 (regra em `levelConfig`, depois da
fórmula): o trecho onde mais gente joga, e onde a linha rende toque — pedestal largo
nas 4 a 10, piso de perdão ainda segurando no mundo 3. O mundo 3 chegou a levar
**duas**, e a 1.0.12 devolveu a uma: as fases 12 e 13 perdiam 22% cada nos testes da
1.0.9 e da 1.0.10, o dobro das vizinhas, com a solução da 12 em 12,8 toques.
Ela encosta sozinha na rampa antiga quando chega a 16 linhas (fase 48), e as fases 1
a 3 e 48 a 100 ficaram como estavam. Rende pouco, e é para isso que serve saber:
pelas contas, de 5 a 15 s no tempo médio. A contraprova está no painel da 1.0.7 — a
fase 25, três linhas mais alta que a 10 sobre pedestal de 1,1x, conclui em 14 s
contra 17 s: com pedestal estreito a torre desaba em blocos. Medido no gerador, os
toques da melhor solução foram de 7,1, 8,5, 9,6, 10,7 e 10,3 nos mundos 1 a 5 para
7,5, 8,8, 10,7, 11,0 e 10,9, com o perdão dos mundos 1 a 3 em 70%, 39% e 25%. Em **cinco** colunas a mesma altura perdoa bem
menos — 5x13 mediu 0,17 de perdão máximo —, então os quatro primeiros mundos são todos
em seis colunas (`worldStart(4)`), cinco colunas nunca saem com pedestal que balança
antes da fase 30 e, a partir da fase 51, a chance de cinco colunas volta a 30%. Elas já
começavam na fase 11, e a primeira delas, a 13 da 1.0.3, derrubou metade dos jogadores.

**O pedestal** vai de 1,9 vez a largura da torre (fases 1 a 3) a 1,7 (4 e 5), 1,45 (6 a
10), 1,1 (11 a 25), 1,0 — a largura da torre, como na referência — (26 a 50) e 0,92 (51
a 100). Na 1.0.3 ele abria em 1,5 e 1,3, e a derrota do começo ficou entre 18% e 28%:
o pedestal é a alavanca do perdão, a altura a do tempo de fase, então a torre continuou
alta e só o pedestal voltou a abrir largo.

**Depois do ensino, alargar o pedestal não amacia nada — medido.** Na 1.0.4 as fases 9
a 12 perderam de 18% a 29% dos jogadores, e na fase 11 o pedestal cai de 1,45 para 1,1
junto com as barras (`barBias` de 0,12 para 0,06) e a estreia do balanço. Um degrau por
mundo (1,28 e 1,16, barras em 0,09) foi gerado para as fases 11 a 20 e medido contra as
variantes em uso, com o mesmo solucionador e 12 partidas de cada política por variante:
competente de 64% para 67% e ao acaso de 20% para 20%, dentro do ruído. O validador
persegue a curva de perdão, e as seeds aprovadas sobre o pedestal largo compensam no
resto do layout. A mudança foi desfeita. Se o trecho 11 a 20 precisar mesmo de perdão,
a alavanca é a própria curva (`forgivenessBand`) ou a altura — e altura menor é fase
mais curta, que é justamente o que a 1.0.4 mostrou custar tempo de sessão.

**Torre grande não basta: `minPar` é o piso de toques.** O validador escolhe a
variante mais próxima do *alvo de perdão*, e nada nesse critério olha para o tamanho
da solução — numa torre de dez linhas ele pode ficar com a seed que desaba em três
toques, que é exatamente a fase de dez segundos. O piso é
`min(8, max(3, round(rows * 0,6)))`: folgado de propósito, porque 6x10 entrega 8,9
toques na média, e com teto em 8 porque torre alta sobre pedestal estreito já recusa
muita seed por si, e pedir mais ali só obrigaria a afrouxar. `softenConfig` reduz o piso junto com a torre e
o zera no degrau 3, onde o objetivo já é só a fase existir.

**As três primeiras fases são roteiro, não ponto da curva** (`PRIMEIRAS_FASES` em
`levelgen.js`, aplicado por cima da curva). Elas fixam a torre — 6x8, 6x8 e 6x9 de
borracha —, as barras e duas exigências que só o gerador lê: `minPieces` (10: nada de
torre só de barras) e `minPar` (4). O roteiro já exigiu `minForgiveness: 1`, toda
partida ao acaso vencendo, e depois a faixa comum abrindo em 0,5; hoje ela abre em
0,85. Toda fase da régua de perdão (1 a 25) tem orçamento de seeds seis vezes maior e
joga as políticas ingênuas duas vezes cada — quatro vezes até a fase 10 (`naiveRuns:
12` na configuração). Com seis partidas o perdão só assume sete valores, e as variantes
da 1.0.3 saíram quase todas em 0,33 da fase 3 à 8: o piso não separava nada.

`GATE_STARS` (`game/content.js`) tem uma entrada por mundo e foi re-escalado pela
mesma fração do que já estava disponível em cada ponto, para o aperto percebido
continuar igual ao da primeira versão. Cada mundo vale 15 estrelas, e o último portão
pede 275 das 300. O portão **não** é um gargalo de retenção: toda vitória cruza as
três linhas de estrela, então duas fases já abrem o mundo 2 — e com o fluxo contínuo
até a fase 100 ele nem para o jogo corrido: vale para quem escolhe o mundo no mapa ou
na home.

### A peça que define cada mundo

`THEME_MATERIALS` (`levelgen.js`) dá a cada tema `{ base, apoio, assinatura, teto }`.
A `base` é a peça dominante da torre; o `apoio` a sustenta e assume enquanto a base
ainda não estreou; a `assinatura` é o material que aquele cenário empurra para frente.

Antes disso `baseMaterial()` devolvia **madeira para catorze dos quinze mundos**:
trocar de mundo trocava o céu e a paleta, nunca a peça. Medido sobre as seeds
aprovadas, o mundo 2 inteiro era 68% madeira, 27% pedra e 5% obsidiana. O mundo 1
escondia o problema porque a base do tema puzzle sorteia sete cores da marca pela
posição na grade — sai do mundo 1 e o arco-íris acaba.

**O puzzle é de borracha**, e não mais de bloco: o jogo começa nele, e a torre de bloco
das primeiras fases era a que se vencia tocando ao acaso. A borracha quica e agarra. O
arco-íris continua: `arcoIris()` em `render/sprites.js` pinta a base do puzzle, bloco
ou borracha, com as cores da marca — sem isso a torre do mundo 1 sairia inteira no
verde-limão do traço da borracha.

Duas regras que nasceram de medição:

- **`teto` limita bases frágeis.** Gelo tem atrito 0,09 e vidro quebra por pancada:
  uma torre feita quase só deles é um escorregador que o validador só aprova no degrau
  3 de afrouxamento — o degrau que apaga toda a variedade. Onde há teto, os outros
  pesos encolhem em vez de a base inflar.
- **O degrau 3 usa `baseMaterial(theme, level, true)`**, que troca base frágil pelo
  apoio. Ali o objetivo é só a fase existir, e um degrau 3 feito de gelo sairia mais
  difícil que o original.

**Peças e mecânicas estreiam até a fase 11** — `MATERIAL_DEBUT` (`physics/materials.js`)
para as peças e `HAZARD_DEBUT` (`levelgen.js`) para as mecânicas que não são material.
Desde a 1.0.16 as **regras de fase** continuam a fila, uma por mundo: joia na 21, cadeado
na 26 e dourado na 31 (ver "Regras de fase"; o limite de toques, que estreava na 16, saiu na
1.0.19):

| fase | estreia |
|---|---|
| 1 | borracha (a base do mundo 1) |
| 4 | pedra e gelo |
| 5 | obsidiana |
| 6 | vidro e metal |
| 7 | bomba e espuma |
| 8 | cristal |
| 9 | TNT |
| 10 | cera e vento |
| 11 | pedestal que balança |

O pedestal que balança é a exceção: estreava na 8, junto com o cristal, e a fase 8 da
1.0.3 derrubou 37% dos jogadores (45% no celular). Ele estreia sozinho na 11, a
primeira depois do trecho de ensino. A amplitude continua crescendo a partir da 8
(`BALANCO_RAMPA_DESDE`): ela entra no layout, e mover a rampa junto trocaria o pedestal
de toda fase com balanço e invalidaria as seeds assadas das fases 26 a 100.

A regra antiga — cada material estreia no mundo anterior àquele em que vira dominante —
espalhava as estreias pelo jogo inteiro (a TNT só na fase 81), e o jogador do funil ia
embora antes de ver novidade. Três consequências que precisam continuar valendo:

- **A fase de estreia não encolhe.** Ela perdia duas linhas e um tier; com uma estreia
  por fase isso desfaria a torre maior. No lugar, a novidade aparece com certeza:
  obsidiana, bomba e TNT valem 1 sem sorteio (antes a fase 81 anunciava "TNT!" sem ter
  TNT), o material de peso sobe para peso 4, o gerador recusa a seed em que ele não
  aparece, e `softenConfig` devolve a estreia depois de afrouxar.
- **Cada torre leva no máximo dois extras** (três a partir da fase 50) além do kit do
  tema, e a estreia conta entre eles. Com tudo disponível desde a fase 10, sem esse
  limite toda torre sortearia os onze materiais e a base cairia para um quinto das
  peças — o fim da peça que define o mundo.
- **O cartão do tutorial mostra todas as estreias da fase, em fila** (`showTutorial`
  em `main.js`). As fases 1 a 3 continuam com os textos fixos — objetivo e toque em
  fila na 1, objetivo na 2, estrelas na 3 —, e por isso as estreias com cartão começam
  na 4. Cada estreia mostra **a peça**, uma célula pintada pelo `SpriteCache` da fase
  (`debutIcon`), ou um ícone desenhado para o balanço e o vento (`hazardIcon`), com o
  nome em destaque e a dica curta — e não mais "Material novo: Metal - Pesadíssima…".
  A Poki: *"Walls of text intimidate, and English text excludes a lot of our global
  audience. Use images, animations, and gestures instead."* Nas fases 1 a 3 a dica
  automática vem com **a mão tocando a peça** (`render/hand.js`, ligada por
  `scene.tapHand`): desce, aperta e solta, com uma onda saindo do ponto tocado, na
  célula da peça mais perto do meio dela (`hintSpot`; o meio da caixa cai no vazio de
  um L).

Depois da estreia, pedestal que balança e vento aparecem em uma fase de cada cinco,
subindo até uma em duas, e nunca os dois juntos antes da fase 30.

### Determinismo e as fases assadas

`src/game/levelgen.js` é puro e determinístico: a mesma seed produz o mesmo layout no
validador em Node e no cliente. `src/game/levels.gen.js` guarda só o degrau de
afrouxamento e as seeds aprovadas — o layout é reconstruído no cliente.

Consequências práticas:

- **Nunca edite `src/game/levels.gen.js` à mão.** A regeneração parcial reencontra as
  linhas preservadas por regex no formato `{ s: N, v: [...] }`; mudar a formatação
  quebra o merge.
- **Qualquer mudança em `levelgen.js`, `core/rng.js`, `physics/shapes.js`,
  `physics/materials.js` ou nas constantes de `physics/world.js` invalida as seeds
  assadas.** Rode `npm run levels` depois — senão fases validadas viram fases
  possivelmente impossíveis. Isso inclui `WORLD_SIZES`, `MATERIAL_DEBUT`,
  `THEME_MATERIALS` e a regra de impacto do `pre-solve`. **E rode `npm run regras` logo
  depois**: `regras.gen.js` guarda a seed e a assinatura de cada peça, e com as seeds novas
  as regras deixam de bater e são descartadas no jogo (`--conferir` acusa, e está no
  `npm run check`). Nunca edite `regras.gen.js` à mão.
- Bumpar `GENERATOR_VERSION` em `tools/generate-levels.mjs` troca todas as seeds.
- O validador aceita uma variante só quando ela vence por caminhos diferentes e
  continua vencendo com as posições iniciais perturbadas. É essa folga que permite
  usar um motor de física que não é determinista entre plataformas.
- **O orçamento de seeds é adaptativo.** O laço para assim que a faixa tem quatro
  variantes; passado o orçamento base, ele prorroga até quatro vezes esse valor,
  perseguindo a **contagem** e não a faixa — encher a faixa é preferência, ter quatro
  layouts é o que o jogador percebe.

  Sem isso, 67 das 160 fases da versão anterior saíam com menos de quatro variantes e
  treze com **uma só** — e fase de variante única é fase em que todo jogador pega o
  mesmo layout, sem nada a sortear e sem o botão de embaralhar. Foram exatamente elas
  que apareceram no funil: a fase 23, de variante única, reprovou 42% das tentativas, e
  a 40, de duas, 41%, contra 3% a 9% das fases vizinhas.

  A prorrogação tem três freios, e os três são de medição. Ela para quando o degrau
  aceitou **zero** variantes com o orçamento base (aí o problema não é sorte de seed, é
  a configuração, e insistir só adia o afrouxamento). Ela vale **só no degrau 0**, que é
  onde a fase ainda pode sair certificada — sem essa restrição uma única fase de doze
  linhas segurou a geração por mais de doze minutos sozinha. E a triagem ganhou um corte
  exato do `minPar`: como `par` é o *mínimo* de toques entre as partidas vencidas, uma
  triagem que já venceu com menos toques que o piso condena a seed sem gastar a
  avaliação completa, que são dez a quinze rollouts. O relatório do gerador lista as
  fases magras e as de variante única.

  Na mesma conta entra a **ordem dentro de `evaluateVariant`**: as partidas ao acaso,
  que medem o perdão, rodam depois de `smartWins` e da perturbação, e não antes.
  `accepted` é `smartWins >= minSmartWins && robust`, e o perdão só é lido de uma
  variante aceita — medindo primeiro, toda seed reprovada pagava de três a seis
  rollouts à toa, e os ingênuos são os mais caros do conjunto porque uma política que
  não encerra a fase toca até acabar o que há.

`src/game/solver.js` serve aos dois lados: prova a jogabilidade no validador e escolhe
a peça destacada quando o jogador pede dica no jogo.

### A rampa de dificuldade, e as duas réguas

Antes disto só as fases 1 a 3 exigiam algo do validador; da quarta em diante ele ficava
com a primeira seed que um jogador competente vencesse. Medida, a dificuldade não era
rampa, era serrote — e em vários trechos andava para trás. Os números abaixo são da
numeração antiga, quando o mundo 1 tinha vinte fases:

- a fase 12 perdoava 83% das partidas ao acaso e a 13, ao lado, perdoava 17%;
- a fase 21 perdoava 83% e a 22 perdoava 8%, na virada do mundo 2;
- as fases 19 e 20 perdoavam 8% ainda dentro do mundo do tutorial;
- as fases 40 e 50 perdoavam **zero**: tocando ao acaso não se ganhava nunca;
- o mundo 4 (21%) era mais difícil que o 5 (29%), como o 12 (5%) que o 13 (11%).

Hoje cada fase carrega uma **faixa** `[piso, teto]` e um **alvo**, calculados em
`levelgen.js`. O piso é exigência: seed abaixo dele é recusada. O teto é preferência: o
laço só para quando há variantes suficientes dentro dele, e o desempate escolhe as mais
próximas do alvo. Teto sem piso deixa a curva subir a esmo — medido, uma fase de piso
50% saiu com 96%. Piso sem teto deixa o começo mais fácil do que era. **Escolher a
variante de menor perdão, em vez da mais próxima do alvo, também não serve**: onde o
piso é zero ele puxa a fase para o fundo do que foi sorteado, e a curva que devia fechar
em 13% fechava em 2%.

As curvas são retas em escala **logarítmica**, não em perdão: rampa linear de
dificuldade é taxa constante. Reta em perdão poria a fase 80 em 0,54 quando o jogo
entrega 0,16 ali, e um piso desses no fim obrigaria o validador a afrouxar quase tudo.

**São duas réguas, e cada uma vale onde ela mede** (`SMART_RULER_FROM`, que é
`worldStart(5)` — a fase 26, e não um número cravado):

- **Perdão** (vitórias de um jogador tocando ao acaso) nas fases 1 a 25, de 0,85 a 0,12.
  É a régua que importa onde a retenção se decide. Já abriu em 1,0 e depois em 0,5 —
  e com 0,5 a 1.0.3 derrubou de 18% a 28% dos jogadores em cada uma das sete
  primeiras fases.
- **Taxa do jogador competente** da fase 26 em diante. O perdão satura ali: a torre
  passa de 14 linhas, o pedestal encosta na largura da torre e toda peça especial já
  estreou. Na versão de 150 fases a mesma saturação só chegava no mundo 8, e no mundo
  15 seis das dez fases tinham *todas* as variantes em zero. A curva não descia porque
  o jogo endurecia, descia porque a medida acabava.

Nenhuma fase usa as duas, senão elas se brigam. Nada disso mexe em linha, largura,
material ou pedestal: são exigências de **validador**, não de layout — por isso dá para
regerar um trecho sem invalidar as seeds do resto (`--levels 26-100`).

**O que não fechava na versão de 150 fases**, e deve continuar valendo aqui: os mundos
12 a 15 subiam de volta (competente 48, 58, 50, 61) quando o alvo ali era 43 a 35. O
motivo é que o alvo fica abaixo do que existe: para ser aceita, a variante tem que ser
vencida pelo menos 2 de 6 vezes **e** resistir à perturbação, e as que passam esse filtro
se agrupam acima de 50%. A régua do competente tem pouca amplitude no fim do jogo (47%
a 67%), então uma rampa linear nela é quase plana. Se for para insistir, a medida com
amplitude no fim é **toques da melhor solução** (6,6 a 9,3 naquela versão), e ela também
não é monótona.

### Física

Planck.js (Box2D 2.4 em JS puro, sem WebAssembly). Uma célula da grade é um metro;
cada peça é um corpo rígido com um retângulo por bloco maximal do poliminó
(`shapes.toRects`). Passo fixo de 1/60 com acumulador e no máximo 4 passos por quadro
(`core/loop.js`) — **a simulação nunca recebe o delta do `requestAnimationFrame`
direto**, senão uma tela de 120 Hz muda o resultado.

A razão entre a maior e a menor densidade em `physics/materials.js` é 10:1, que é o
limite a partir do qual o empilhamento do Box2D degrada. Não passe disso.

Impacto é medido no `pre-solve` pela velocidade de aproximação **vezes o quinhão de
massa do outro corpo**, nunca pelo impulso do `post-solve`: numa torre alta o impulso
mede o peso estático da pilha e o vidro da base estilhaçaria sozinho.

O quinhão (`quinhaoDeMassa`, `physics/world.js`) é `2 * outra / (outra + minha)`,
dobrado de propósito para que **massas iguais continuem valendo 1** — é nesse ponto
que os `breakSpeed` de `materials.js` foram calibrados, então a regra antiga continua
valendo para o caso simétrico. Corpo estático (pedestal, obsidiana) tem massa zero no
Box2D e vale como massa infinita, senão vidro que cai no chão nunca quebraria.

Sem o quinhão, só a velocidade contava, e foi o que o jogador viu: medido no próprio
motor, uma espuma de densidade 0,35 quebrava o vidro exatamente como um bloco de metal
de densidade 3,2, e uma torre inteira parada em cima dele não fazia nada. Pior, como
numa torre a peça de cima raramente cai os 0,8 de célula que valem 4,0 m/s, o metal
batia a ~3 m/s e o vidro sobrevivia. Queda mínima para estilhaçar o vidro, medida
depois da correção:

| quem cai | densidade | queda |
|---|---|---|
| espuma | 0,35 | nunca, na prática |
| madeira | 1,0 | 1,5 célula |
| vidro (massa igual) | 1,3 | 1 célula — **como era antes** |
| pedra | 2,2 | 0,75 célula |
| metal | 3,2 | 0,4 célula |

A TNT subiu de 3,2 para 4,5 de `breakSpeed` na mesma mudança: com o quinhão, 3,2 fazia
a caixa detonar com um metal roçando de um quarto de célula. 4,5 devolve o gatilho de
antes para uma peça pesada e cobra bem mais de uma leve, que é o que "pancada forte"
sempre quis dizer. Peça parada em cima não quebra nada: seis metais empilhados sobre
um vidro dão 1,26 m/s, longe dos 4,0.

`PhysicsWorld.evaluate()` devolve `playing | won | lost | stuck`. `stuck` (acabaram as
peças destrutíveis e tudo parou fora do pedestal) conta como vitória para o jogador
quando ele já tem pelo menos uma estrela — ver `onLevelEnd` em `main.js`.

`stuck` também cobre o hexágono **encalhado** (`hexStranded()`): **tudo o que o sustenta
é imóvel**. O toque destrói peças, nunca as empurra, então parado sobre obsidiana o
hexágono só sai dali se uma explosão o empurrar. A fase acaba assim que ele dorme com
apoio só de obsidiana, nada do nível dele para cima ainda se mexe e não há bomba nem TNT
ao alcance da explosão.

`_hexSupport()` só conta como apoio o contato **abaixo do centro** do hexágono: o que
pesa em cima ou encosta acima do meio não o segura, e tirar essa peça não o faz descer.
Um apoio vivo mantém a fase — o jogador ainda pode tirar o chão dele. O repouso exigido
é só das peças da altura dele para cima (`_restAboveHex`), e não o `everythingAtRest()`
global: sobre um pedestal que balança as peças nunca repousam, e o veredito ficaria
preso.

A regra anterior perguntava se alguma peça "ainda o alcançava", e contava **toda** peça
viva acima da base dele, sem limite de altura e com uma folga lateral que cobria a
torre inteira — além de qualquer peça encostada, até a que só pesava em cima. Na prática
o jogador tinha que destruir tudo acima do hexágono para a fase acabar, e como a câmera
segue o hexágono e não rola, a peça que sobrava lá no alto saía da tela e não havia mais
como tocá-la: a fase ficava em `playing` para sempre.

O gatilho continua sendo o corpo do hexágono **dormindo** no Box2D, e não
`hexAtRest()`: meio segundo abaixo de 0,01 m/s contra 0,16, o que impede encerrar a
fase enquanto ele ainda tomba devagar pela quina. Todo toque o acorda (`wakeAround`),
então o relógio recomeça a cada jogada. Como a obsidiana nunca fica nas duas linhas de
baixo, o encalhe típico fecha a fase com uma ou duas estrelas — vitória.

### Combo, trilha e pausa

**Combo.** Cada toque abre uma jogada (`comboOpen` em `session.js`); tudo que cair
por causa dele entra na conta, e a jogada fecha quando a torre para
(`everythingAtRest`) ou quando estoura `COMBO_WINDOW`. Esperar o repouso, e não o
quadro seguinte, é o que faz o combo enxergar o desabamento inteiro. Peça que sai
da tela (`cleanup`) e peça da celebração (`bonus`) não contam — nenhuma das duas é
mérito do jogador. Vale `n²` em moedas e `n` em XP, somados no fim da fase.

**A contagem sobrevive ao embrulho.** `Session` passa o seu próprio `_onDestroy`
para o `PhysicsWorld` e guarda o hook externo em `_destroyHook`. `GameScene.load()`
embrulha `world.onDestroy` depois, para os estilhaços; se a contagem estivesse no
hook externo, o embrulho a substituiria.

**Trilha.** Cada mundo tem escala, raiz, andamento, timbre, pad e um **motivo**
melódico próprio (`MUSIC` em `main.js`); o desenho rítmico e a forma de 32 compassos
moram em `core/audio.js`. A tela inicial tem tema próprio (`MAIN_THEME`): antes ela
herdava a música do mundo em cartaz, e deslizar o carrossel trocava a trilha — a
identidade sonora do jogo dependia de onde o jogador tinha parado. `holdMusic()` na
pausa e `releaseMusic()` ao voltar: quem pulsa o sequenciador é o passo da cena, que
segue rodando, e ele não sabia de pausa nenhuma. **Desde a 1.0.16 a música começa
desligada** (`musicOn` em `core/audio.js`, decisão do Evandro): só toca para quem a liga
nos ajustes ou na pausa, e a escolha fica salva. Os efeitos continuam ligados.

**Pausa.** O cartão diz onde o jogador está (mundo, fase, estrelas, toques e meta) e
traz os botões de som e música. Nada disso é decoração: pausar é o momento em que o
jogador quer saber como está indo.

### Celebração de fim de fase

**O fim de fase é a transição do stringcut** (1.0.15, `render/transicoes.js`, que veio
do Blumgi Bounce medido quadro a quadro). O Evandro a trouxe porque o stringcut passou
no Player Fit Test com 4m54s. No instante da vitória vêm o flash branco, um feixe sobre
o hexágono e um soco de câmera de 6,5%. Aos 0,08 s entra **o grito**: texto branco com
contorno colorido que troca de cor e extrusão 3D, na Fredoka (`ui/fontes`, OFL em
`public/LICENCAS.txt`). As três estrelas pulam embaixo dele, o confete sai de canhões
nas duas laterais, e o grito e as estrelas saem por cima entre 1,3 e 1,6 s. Aos 2,3 s
a fase seguinte entra por baixo do confete com zoom de 1,25 recuando para 1 e lavada de
branco. Tudo é função pura do tempo; quem conta o tempo é `main.js`
(`passoTransicao`, no `onUpdate` da cena), e por isso o intervalo comercial, que pausa
o laço, congela a transição no ponto da troca até voltar.

**O grito depende de quão boa foi a jogada** (`notaDaJogada` em `game/content.js`):

- **perfeita**: pousou com toques ≤ `par`, a meta da variante (a do cartão de pausa e a
  que o `Progress` já premia). Ganha grito 10% maior, contorno dourado fixo e confete
  dobrado;
- **ótima**: até dois toques acima da meta, ou um combo de 4;
- **boa**: o resto, inclusive o hexágono encalhado.

Cada nível tem uma lista por língua (`gritoBoa`, `gritoOtima`, `gritoPerfeita` no i18n),
sorteada sem repetir o anterior, e o texto encolhe até caber em 86% da largura — "JA!"
e "MÜKEMMEL!" não têm o mesmo tamanho.

**A sobra da torre estoura em rajada debaixo do grito**, de cima para baixo
(`session.startBonus()` / `_stepBonus()`): o primeiro estouro aos 0,3 s, a fila inteira
em `BONUS_BURST_TIME` (0,8 s), seja de cinco peças ou de trinta. Embaixo das estrelas um
contador "+N" com a moeda sobe a cada estouro (só número, nada a traduzir), cada peça
solta uma moeda voando para o HUD (até `MOEDAS_DA_RAJADA`), e quando a gravação sai o
contador salta para o total da fase. Cada peça intacta continua valendo
`BONUS_COINS_PER_PIECE` moedas e `BONUS_XP_PER_PIECE` de XP (`game/content.js`): os
preços da barra, medidos pelo `economia.mjs`, não mudaram.

**Tempo fixo, como no stringcut: o toque não adianta nada** — nem o grito, nem a
revelação do prêmio, nem a troca. Até a 1.0.14 um toque apertava a cascata
(`Session.hurryBonus`) e pulava o selo, pela frase da Poki sobre *"waiting and
downtime"*; o Evandro escolheu o tempo fixo do stringcut. O `skipWait` continua só para
o selo "Quase!" da derrota.

Três invariantes:

1. **`evaluate()` não roda durante a rajada.** `step()` desvia para `_stepBonus`
   enquanto `session.bonus` é true. Sem isso, esvaziar a torre dispararia `stuck`
   por cima do resultado que o jogador acabou de conquistar.
2. **O resultado só é gravado quando a rajada termina** (`finishWin()` em `main.js`),
   e **a troca espera a gravação**: com `pendingWin` de pé, `passoTransicao` segura o
   relógio na troca (e na revelação, no fim de mundo). As peças que sobraram fazem
   parte do prêmio.
3. **`onLevelEnd` ignora reentrada** (`pendingWin` preenchido ou tela diferente de
   `game`). Durante a rajada a torre se desfaz e o hexágono desce; um segundo
   veredito no meio disso recomeçaria a contagem com a torre já vazia e apagaria o
   prêmio — foi exatamente o que aconteceu no primeiro teste.

A camada da transição usa o `onOverlay` da cena, e o zoom o `zoomFx`, que só escala o
desenho: câmera, cache de sprites e toque continuam no zoom da fase, e
`GameScene.desfazZoom` devolve o toque ao ponto que o jogador vê (a fase nova já se toca
durante o zoom de entrada). A automação (`flowLevels` falso) fica sem transição: a
thumbnail sobrescreve o `onOverlay` e não pode ter texto, e o `playsweep` mede uma fase
por vez, com a rajada e o cartão. Ele espera a tela sair de `game` antes de anotar o
resultado.

No cartão de vitória, **"tentar de novo" só existe abaixo de três estrelas**: com as
três o botão não leva a lugar nenhum e ainda divide a fileira com "próxima", que é para
onde o jogador quer ir. Escondido, "próxima" ocupa a fileira inteira sozinha — a regra
`.card .row .btn` já é `flex: 1 1`.

**Na última fase de cada mundo a rajada vira a chuva de moedas** (1.0.12,
`startCelebration` em `main.js`): a mesma rajada, com cada peça que sobrou valendo
`CHUVA_COINS_PER_PIECE` (o dobro da intacta de uma fase comum), o contador sob o grito
dourado e com "x2", o confete dobrado e o brilho pulsando nas bordas da cena. **Não
depende de toque.** A primeira versão era um frenesi de 8 s em que o jogador estourava
as peças tocando, e o Evandro a trocou por uma cascata sozinha: a recompensa de chegar
ao fim do mundo não pode depender de o jogador entender que tinha que tocar. É o
momento diferente a cada cinco fases, antes do prêmio do mundo, para o trecho depois
da 11, em que só mudavam céu e dificuldade. Só no jogo corrido: o `playsweep` e o
`thumbnail` desligam o fluxo e não a veem.

### Prêmios de fim de mundo

**Concluir um mundo dá um prêmio, dentro do fluxo** (`WORLD_PRIZES` em
`game/content.js`): os mundos ímpares (1, 3 … 19) dão um hexágono novo, **equipado na
hora** — o jogador vê a peça trocar na própria cena e entra na fase seguinte com ela —,
e os pares dão um nível de melhoria, nove prêmios que são exatamente os 3×3 níveis de
`UPGRADES`, com a estabilidade primeiro (fase 10), que firma o hexágono antes do
pedestal que balança estrear na 11. A fase 100 dá um baú de 500 moedas. Depois dela,
os mundos 21 a 34 (fases 101 a 170) dão as **edições de ouro** (1.0.16, `TRILHA_OURO` e
`PREMIOS_ALEM` em `content.js`): os mesmos quatorze desenhos da trilha, com o corpo em ouro
velho, o miolo seguindo o contraste do original e uma marca por cima (reflexo e centelha)
que separa a dourada do Feliz e do Queijo, que já são amarelos. Também se compram na loja,
e o nome é montado pelo i18n (`skinOuro`). Quem já tinha passado desses mundos as recebe
sem equipar (`migrarDouradas`). Do mundo 35 em diante volta o baú de 300. A vitrine para
conferir é `prototypes/douradas.html` (no `npm run dev`). É a meta longa que a 1.0.7 não tinha (ver o funil acima): a
Poki pede metas curtas e longas, e o jogador saía em ritmo constante sem nada pela
frente.

O prêmio é do mundo **concluído**, e não do mundo em que se entra: assim o primeiro
cai na fase 5, que metade do funil alcança, e é um hexágono — visível. Ele é gravado
pelo próprio `Progress.finishLevel`, na mesma gravação da vitória, e por isso
`commitPendingWin` (quem sai no meio da celebração) também o leva. Pular a última
fase com vídeo não dá o prêmio; ele fica pendente até o jogador vencê-la.

**É revelação, não cartão, no meio da transição.** No fim de mundo os pips da fita
voam para o centro e estouram (1,45 a 1,95 s), e ali abre a revelação (`#prizeReveal`,
`showPrize`): a cena escurece atrás de um véu, o prêmio entra grande e girando sobre
raios, com "Mundo concluído", o nome e as moedas da fase, `audio.prize()`, a skin
trocando na cena aos 120 ms e o confete. Ela fica `PREMIO_DUR` (2,2 s) fixos, sem botão
e sem toque, porque a lição medida continua valendo: o cartão de fim de mundo custou 15%
na passagem da 20 para a 21. Quando ela sai, uma varredura diagonal na cor do mundo
seguinte cobre a troca com "MUNDO N" por cima (`temposDoMundo`), e sai revelando o mundo
novo; enquanto ela cobre, o toque fica travado. Sem prêmio (mundo rejogado) os tempos
são os do stringcut: "MUNDO N" no centro desde que os pips estouram e a troca aos 3,3 s.
A fita do mundo e o contador ficam por cima do véu (é para lá que as moedas voam), o
toast de patente espera a revelação sair, e o cartão de estreia de material sai quando
a fase termina (`onLevelEnd`). A primeira versão do prêmio era só uma linha a mais no
selo, e o Evandro não a viu: quem vinha tocando para avançar a via por 0,7 s.

**O HUD mostra a fita do mundo** embaixo do nome da fase: um pip por fase, saídos de
`worldSize` — cinco cravado no HTML seria o erro do dez de antes —, e no fim o ícone
do prêmio. O kit muda só o formato do pip. Tudo ali é só exibição, fora da exceção de
`.screen.pass`. A fase 2 ainda mostra o primeiro prêmio no cartão do tutorial ("conclua
o mundo e ganhe isto"): a meta só puxa se o jogador souber que ela existe.

**A moeda compra o hexágono sozinha** (1.0.12; regra atual da 1.0.14). Embaixo das
moedas do HUD fica a barra do hexágono que vem — o ícone, a barra e `moedas/preço`
(`#gameMeta`, `atualizaMeta()`) —, e o fim do mundo o compra, equipa e mostra na
revelação. O motivo: no teste da 1.0.10, de 1.018 jogadores novos, 6 abriram a loja.

**A sequência é exata: um hexágono novo a cada cinco fases até a 45.** `WORLD_PRIZES`
é a fonte única. Os mundos ímpares dão o da trilha como prêmio. Nos pares 2 a 8 o prêmio
traz também o campo `barra`: no fim desses mundos a barra compra o hexágono dela **na
mesma revelação da melhoria** — o hexágono é a manchete e a melhoria entra numa pílula
embaixo do nome (`#revealExtra`; `showPrize(premio, moedas, extra)`).

| fase | chega | em uso |
|---|---|---|
| 5 | Feliz | 6–10 |
| 10 | Descolado (barra) + Estabilidade 1 | 11–15 |
| 15 | Melancia | 16–20 |
| 20 | Basquete (barra) + Aderência 1 | 21–25 |
| 25 | Robô | 26–30 |
| 30 | Pizza (barra) + Fortuna 1 | 31–35 |
| 35 | Futebol | 36–40 |
| 40 | Controle (barra) + Estabilidade 2 | 41–45 |
| 45 a 95 | Queijo, Bravo, Ovo, Relógio, Escocês e Caveirinha nos ímpares; as cinco melhorias restantes nos pares | 10 fases cada |

Três regras seguram essa tabela (`Progress.contaBarra`, `compraDaBarra`, `barraAlvo`):

- **A barra conta só as moedas do próprio mundo par**, do zero (`barraDe` e
  `barraMoedas` no save). Ela não aparece no mundo 1 nem nos ímpares: ali o próximo
  hexágono é o prêmio do fim da fita.
- **Só o fim do mundo compra**, nunca antes, mesmo com a barra cheia.
- **Se a barra não encheu, o saldo completa**: a compra só falha quando o saldo não cobre
  o preço (o jogador gastou na loja), e aí ela espera ele vencer de novo a última fase
  daquele mundo. Quem já tem o hexágono da barra (o Descolado também sai por vídeo na
  loja) fica só com a melhoria.

**O preço é o que um mundo rende, não o saldo.** `tools/economia.mjs` joga as fases com
o solucionador e o `Progress` de verdade, em dois perfis. O perfil mediano faz 224
moedas no mundo 1 — o Evandro fez 223. A renda dos mundos pares é quase plana: 255,
245, 275 e 327 de mediana do mediano. O preço é 80% disso, arredondado: **200, 200, 220
e 260**. Com esses preços a barra enche sozinha até a chuva do fim do mundo em 11 ou
12 de 12 partidas, e nos dois perfis cada hexágono do Feliz ao Controle fica cinco
fases.

Antes desta já houve três versões:

- a primeira comprava a skin mais barata de qualquer tipo, e o prêmio do mundo 1 virava
  o do mundo 3 duas fases depois;
- a segunda segurava o primeiro prêmio por dois mundos (a barra só a partir do 4,
  custando 700), e o Evandro a desfez;
- a terceira (1.0.13) media o **saldo inteiro** e comprava na primeira vitória do mundo
  par. Os preços (220, 300, 450, 500) contavam ~35 moedas por fase, mas o mundo 1 rende
  ~223 com a chuva: o Descolado saía na fase 6, o Feliz durava **uma fase**, e a barra
  mostrava o Descolado desde a fase 1.

Prêmio de skin já comprada (só pela loja, agora) continua virando as moedas do preço.

O save ganhou `prizes` (mundos entregues) **sem trocar `SAVE_VERSION`**. Um save da
versão 3 sem o campo passa por `migrarPremios()`, uma vez: recebe os prêmios dos
mundos que já concluiu, sem equipar, com skin já comprada virando as moedas do preço e
melhoria no máximo passando para a próxima (`resolvePrize`). A loja acende um ponto e a
home avisa. `tools/savecheck.mjs` cobre esses perfis.

**As skins da trilha são os desenhos da galeria** (ver "O hexágono e seus modelos"), e
comprar antes é adiantar, nunca perder: a loja diz "Conclua o mundo N" com o preço, e
quando o mundo chega as moedas voltam. Fora da trilha ficam só as quatro da barra; a
primeira delas, o Descolado, é também a skin de vídeo da loja (moedas OU vídeo, nunca só
o vídeo).

### O primeiro carregamento entra jogando

`isNewcomer()` (`game/progress.js`: nenhuma fase liberada além da primeira e nenhuma
partida contada) manda o boot para `startLevel(1)` em vez de `show('home')`. A tela
inicial só existe a partir do momento em que ela tem para onde voltar.

Medido no funil da Poki: de **719 partidas carregadas, 571 chegaram a começar a fase
1** — 21% viram o menu e foram embora sem tocar em nada, quase três vezes a perda de
qualquer fase individual. Das quarenta gravações de playtest da 1.0.1, doze duram menos
de trinta segundos, que é o tempo de ler a tela e desistir. A home pedia que o jogador
entendesse um carrossel de quinze mundos, dois botões secundários, corações, moedas e
patente antes do primeiro toque de jogo.

`gameLoadingFinished()` vem **antes** de entrar na fase: `startLevel` dispara
`measure('level', 1, 'start')`, e um evento de progresso antes do fim do carregamento
inverte a ordem que o `sdkcheck` cobra. O critério olha `plays` além de `unlocked`
porque quem jogou a fase 1 e perdeu continua com `unlocked` em 1 — e para ele a home já
é uma tela conhecida.

### Fluxo contínuo entre fases

**Vencer não abre tela, do começo ao fim do jogo.** A transição do stringcut (ver
"Celebração de fim de fase") leva da vitória à fase seguinte em 2,3 s fixos:
`finishWin()` grava o prêmio no meio dela, as moedas voam para o contador `#gameCoins`
do HUD, e `trocaDeFase()` passa pelo intervalo comercial e chama
`startLevel(alvo, undefined, true)`, que monta a fase nova com o zoom de entrada e
deixa a transição de pé por cima dela até o confete acabar. Ninguém clica em nada. A
cortina de 200 ms (`.wipe`) e o selo de vitória com o `+moedas` saíram na 1.0.15.

`flowContinues()` só para na **fase 100** — nem o fim de mundo abre o cartão de vitória.
Ele ainda aparece na fase final e quando a automação desliga o fluxo (`flowLevels`).

**Nas fases 1 a 10, perder não existe** (o primeiro trecho de `VOLTAS_POR_FASE` em
`main.js`, até `worldStart(2)`: o ensino inteiro, até a última estreia de material). Quando o hexágono cai, `Session.step` chama `rewind()` em vez de
encerrar: a torre volta ao `checkpoint`, o estado de antes do último toque dado **com o
hexágono parado** (um toque dado com ele já tombando levaria a volta para dentro da
queda). Nada de `fail` nem `gameplayStop` — sai só `measure('level', N, 'rewind')`, que
cai na aba Other —, o selo "Quase!" passa sem texto e a dica acende em 1,2 s. A Poki cita
o Subway Surfers: *"players can't die during onboarding; they just try again until it
clicks."* O toque que derrubou tudo continua contado, e as estrelas que a queda tinha
cruzado apagam de novo. Na 1.0.5 eram só as três do roteiro; na 1.0.4 as fases 4 a 10
ainda perdiam de 20% a 36% das tentativas, e a 7 (bomba) e a 9 (TNT) levaram 19% e 26%
dos jogadores — cada uma é a estreia de uma peça. A mão que toca a peça continua só nas
três do roteiro (`FASES_COM_MAO`).

**Depois do ensino, a derrota chega em rampa** (`VOLTAS_POR_FASE` em `main.js`, montada
com `worldStart`): no mundo 3 as duas primeiras quedas de cada tentativa ainda voltam
uma jogada, no mundo 4 a primeira, e só do mundo 5 em diante toda queda perde. Quem
conta é `Session.rewindLimit` contra `Session.rewinds`, que zera a cada tentativa porque
cada recomeço monta uma `Session` nova; a volta paga do cartão de derrota entra na mesma
conta. Até a 1.0.9 a derrota começava inteira na fase 11, e a 11 foi a fase que mais
perdeu jogador depois da primeira (18% no público real do Web Fit Test da 1.0.7, 23% no
Player Fit Test da 1.0.9, contra ~10% nas fases 2 a 10) — a *"sudden wall"* que a página
de engajamento da Poki manda evitar. É coerente com `QUEDAS_ATE_O_COMECO`: cair de novo
e de novo leva ao começo, só que aqui pelo recomeço de sempre.

**A volta tem saída.** Nada garante que do ponto de volta exista jogada: um cristal ou
uma cera que já cediam voltam com o mesmo relógio, e uma TNT que ia detonar detona de
novo. Da terceira queda seguida do mesmo ponto (`QUEDAS_ATE_O_COMECO` em `session.js`)
a volta vai para **o começo da fase** — esse o validador provou que se vence. O ponto
"andou" quando o segundo toque depois de uma volta sai com o hexágono parado: o primeiro
sai do próprio ponto de volta.

**Perder também não abre tela, nas quatro primeiras vezes.** Na derrota, `onLevelEnd`
manda o `fail` e chama `flowRetry()`: o mesmo selo, agora com
"Quase!" na tinta do tema (`.flow.miss`), e ~900 ms depois `retryLevel()` passa pelo
intervalo comercial e recomeça, com a mesma entrada da vitória (zoom e lavado). As duas primeiras derrotas seguidas repetem
a **mesma variante** (`RETRIES_MESMO_LAYOUT`); a terceira e a quarta trocam de variante
sozinhas, de graça, com "Novo layout" no selo; só a quinta (`RETRIES_SEM_CARTAO`) abre o
cartão de derrota, onde moram pular fase e voltar uma jogada. Na 1.0.3 o cartão de
derrota era a única parada em tela cheia do jogo, 61% das partidas passaram por ele e
cerca de 36% de quem perdia uma fase desistia dela. No cartão, 63% tocavam em "tentar
de novo" e 13% em "embaralhar": por isso o recomeço automático começa repetindo o
layout. Na 1.0.4, com o cartão abrindo na terceira derrota, mais da metade de quem o
viu saiu sem tocar em nada, e quem tocou escolheu mais "embaralhar" (22%) que
"repetir" (19%): três derrotas no mesmo layout pedem outro layout. O recomeço
acende a dica em 1,2 s (`DICA_NO_RECOMECO_S`), e o cartão que ainda existe mora em
`loseTimer`, com guarda: sem ela, um toque em voltar nos 650 ms depois da derrota abria
o cartão por cima da tela seguinte. Um toque no selo "Quase!" adianta o recomeço.

A medida vem de um playtest da Poki relatado por outro desenvolvedor: tirando as telas
de "fase concluída", o tempo médio de sessão dele foi de 3 min 49 s para 7 min 05 s em
quatro dias, e cerca de dois minutos do salto vieram só dessa mudança. O benchmark da
Poki é 3 minutos de mínimo aceitável e 5 de jogo que dá certo — e o cartão a cada fase
cobrava cinco segundos de parada mais um clique, cento e sessenta vezes.

O fim de mundo já foi parada, e depois parada só a partir da fase 30 (`FASES_SEM_CARTAO`,
que não existe mais). Na versão em que o mundo 1 tinha vinte fases, a passagem da 20
para a 21 foi o **único** ponto do jogo em que a perda não se explicava por quem deixou
de concluir a fase: pela taxa de conclusão da fase 20 deviam seguir 91 jogadores,
seguiram 77. Os 15% que faltam são o preço de três coisas que aconteciam só ali e todas
juntas — o primeiro cartão em tela cheia do jogo inteiro, o intervalo comercial de
`advanceLevel()` e a troca de tema e de música. Nas outras dezenove transições do mundo
o desvio ficou abaixo de 2%: o fluxo contínuo não perde jogador, a parada perde. Com
mundos de cinco fases o cartão pararia o jogo a cada cinco, e a decisão foi não parar
nunca. O custo é que o vídeo de dobrar prêmio sai do jogo corrido — ele rende 5%,
contra os 15% que cada parada custou.

**O mapa só anima uma coisa: o jogador andando da fase anterior até a atual**
(`playMapStep`), uma vez por fase alcançada — o save guarda até onde já andou
(`mapaAte`), e rejogar uma fase antiga não conta como chegar. Já houve também a
encenação de "mundo aberto", guardada por mundo em `gatesSeen`, e o fluxo contínuo a
deixava para trás: o jogador atravessava as fronteiras jogando, e ao abrir "Fases" na
fase 51 o mapa rolava até o portão do mundo 5, animava lá embaixo e só depois subia —
um mundo velho a cada visita. Ela saiu.

Quatro coisas que esse fluxo precisa respeitar:

- **O intervalo comercial termina antes de `startLevel`, e passa pelo funil da classe.**
  `startLevel` dispara `measure('level', N, 'start')`, e a Poki não aceita evento nenhum
  dentro de um intervalo — por isso o `await this.commercialBreak()` mora em
  `trocaDeFase()` (e em `advanceLevel()`, o caminho do cartão), antes da troca de cena,
  com a transição parada. E é `this.commercialBreak()`, não `poki.commercialBreak()`: o
  direto pularia a carência de `FASES_SEM_INTERVALO`.
- **O vídeo de dobrar prêmio não cabe no selo.** A Poki exige um botão padrão de tamanho
  igual ou maior ao lado do vídeo, e um par de botões sobre a cena é o cartão de volta.
  Então `#winDouble` continua só no cartão — ou seja, na fase 100. É o custo desta
  mudança.
- **As estrelas pulam sob o grito**, como no stringcut, além de acenderem na fileira do
  HUD durante a jogada. Até a 1.0.14 o selo não as repetia, para não dar o mesmo recado
  duas vezes; na transição elas são parte do momento, junto do contador de moedas.
- **O HUD fica fora do ar da celebração até a fase seguinte.** `startCelebration()`
  chama `travaHud()`, que tira `gameBack` e `gamePause` do ar, e `flowRetry()` os
  desliga do mesmo jeito; quem os devolve é o `liberaHud()` de `startLevel`.
  `pauseLevel()` também recusa enquanto `pendingWin`, `flowTimer`, `advancing`,
  `loseTimer` ou a transição antes da troca estiverem de pé, e com a sessão já
  terminada — senão `Escape` entrava por trás dos botões desabilitados, ou escondia o
  cartão de derrota a caminho e deixava uma fase terminada sem saída.

`flowLevels = false` é o que mantém o `playsweep` medindo uma fase por vez — ele desliga
também a derrota sem parada, e cada derrota volta a abrir o cartão. Ele também marca
todos os prêmios de mundo como entregues antes de varrer: uma melhoria ganha no meio
mudaria a medição das fases seguintes. Quem cobre o caminho do fluxo é o `sdkcheck`:
ele joga a fase 1 (a 2 tem que entrar sozinha), força cinco derrotas seguidas na 2 (as
quatro primeiras recomeçam sozinhas com `fail` → `start`, a terceira já em outro
layout, e a quinta abre o cartão), confere que a vitória da fase 1 abre a transição
com um grito da lista do nível da jogada (e o `notaDaJogada` em casos puros), confere a
rampa de derrota (10 sem limite, 11 e 15 com duas voltas, 16 e 20 com uma, 21 sem volta)
e que três quedas de verdade na 11 dão volta, volta e derrota, vence pela força a 20 (a
transição tem que ser de fim de mundo, com a chuva de moedas, sem toque nenhum) e a 30
(fronteiras de mundo, que não param e revelam o prêmio) e a 5 (o hexágono novo equipado
na 6), confere a barra (oculta na fase 1, em 0
na 6; com a bolsa cheia não compra na 7 nem na 12, e compra na 10 e na 20, com a
melhoria na mesma revelação), confere que só a 100 para o fluxo, e segue do cartão da
100 para a 101 e a 102. A vitória forçada grava as estrelas em
`world.starsCrossed` — `Session.stars` é só um getter — e dispara o `onFirstTap`, senão
a partida nunca teria `gameplayStart`. Da 1.0.16 ele confere também: o cartão "Clique"
de pé na fase 1 e o par `entrada/mouse`; a rampa com uma volta no mundo 4 (16 a 20), duas
na estreia da joia (21) e nenhuma na 25; a dourada equipada no fim do mundo 21 (fase 105);
na 21, o chip e o cartão de estreia, o toque na joia recusado sem começar a partida e a
derrota pela regra (`fail`, motivo no selo, `regra/joia/perdeu`), que recomeça a fase
sozinha.

### Além da fase 100

**Da 101 em diante o jogo continua, sem gerar fase nenhuma** (`game/alem.js`): cada
fase reusa uma fase já validada da segunda metade (51 a 100), com a mesma seed e o
mesmo degrau. Os mundos depois do 20 seguem o ciclo de `worldTheme()` sem emenda — a
101 é gelo —, a origem de cada um é o mundo da segunda metade com o mesmo tema, e cada
volta pelo mesmo tema usa a variante seguinte. **Tudo vem da fase de origem**, layout,
pele, música e kit, porque o tema faz parte do layout (`THEME_MATERIALS`).

**`LEVEL_COUNT` continua 100 e não pode mudar por causa disto**, com a mesma ênfase de
`WORLD_SIZES`: ele entra nas curvas do gerador, e mudá-lo troca o layout das cem fases.
Quem fala de fase em cartaz usa `this.origem` (`faseDeOrigem`), nunca
`levelConfig(this.level - 1)` nem `worldOf(this.level - 1)`: com o clamp, a 137 viraria
"fase 100" — tema clássico, todo fim de fase seria fim de mundo.

O save ganhou `alem` (a próxima fase depois da 100), também sem trocar a versão; quem
já tinha vencido a 100 começa na 101. Depois da 100 não há estrela gravada (o total de
300 e os portões medem a campanha), `unlocked` continua com teto de 100 e a parcela de
moeda que cresce com a fase para na 100. A home ganha uma posição no carrossel e o mapa
uma faixa acima do mundo 20, as duas só com `alem > 100` e com regra própria de "aberto"
— senão cairiam no último portão, de 275 estrelas. O cartão da 100 continua, como fim
da campanha e único lugar do vídeo de dobrar prêmio, e "próxima" leva à 101.

O motivo é o mesmo funil: a fase 100 tinha mais partidas que a 57, de quem terminava o
jogo e ficava rejogando a última fase porque a home só oferecia "Jogar 100".

### Renderização

Canvas 2D. Cada combinação de forma, material e tema vira um sprite desenhado uma vez
fora da tela, com o brilho embutido; cada quadro é `drawImage` sob transformação
(`render/sprites.js`). **Isso só funciona porque o zoom é fixo durante a fase** — o
cache é remontado em `GameScene.refit()`, que roda no resize e ao carregar a fase.

**Nunca use o `ctx.roundRect` nativo**: ele só existe do Chrome 99 e do Safari/iOS 16 em
diante, e onde falta o desenho lança erro no meio do quadro. Use `roundRect` ou
`roundRectPath` de `render/draw2d.js`. A mão do tutorial quebrava no iOS 15, e as marcas
das regras de fase (1.0.17) fizeram o mesmo: no Chrome sem `roundRect` a fase 26 abria sem
o hexágono e o `startLevel` parava no meio. Para conferir, carregue a página com
`delete CanvasRenderingContext2D.prototype.roundRect` antes do jogo (o `pre` do
`tools/shot.mjs`) e veja se sai algum erro.

O material é um **estilo de pintura**, escolhido em `lookFor()` (`render/sprites.js`).
São cinco, e cada um existe porque um material precisava dele:

- `toon` — corpo chapado, faixa escura na metade de baixo, triângulo de luz e contorno
  fino. É o padrão (madeira, bloco).
- `toon-cel` — três faixas (luz, meio, sombra) e um quadradinho de brilho: pedra.
- `toon-hq` — contorno mais grosso com um filete claro logo por dentro, que lê como
  chapa polida: metal e obsidiana.
- `gelatina` — corpo quase transparente com miolo claro e um reflexo oval: gelo,
  vidro, cristal, cera, espuma e borracha — e **todas as peças do mundo 1**.
  A borda é **só um filete fino**, por dentro da silhueta e colado nela, num tom um
  pouco mais escuro da própria cor da peça (`darken(fill, 0,16)`). Já foi um traço
  escuro grosso centrado na silhueta (entre duas peças vizinhas as bordas somavam uma
  faixa escura dupla) e depois uma linha escura com um filete claro por dentro; o
  Evandro ficou com a linha fina, na cor da peça.
- `glow` — o tubo de neon do **mundo neon**, copiado do jogo de referência medindo a
  foto pixel a pixel.

**Luz e textura (30/12/2026, técnicas aprovadas pelo Evandro; versão 1.1.0):** tudo
pintado uma vez e copiado por quadro, com os auxiliares em `render/luz.js`.

- **Gelatina:** corpo em degradê (alto 12% mais fundo, terço de baixo aceso) e um filete
  claro por dentro da beira de baixo. O reflexo sai da casa mais alta à esquerda
  (`casaDoReflexo`), e não da caixa da peça: em L e T ele era cortado.
- **Sombra de contato só na beira de baixo** da peça (`sombraDeContato`), nunca nos quatro
  lados: entre vizinhas viraria a faixa escura dupla já recusada. O neon não tem.
- **No pedestal**, a sombra segue as casas que estão pousadas nele (`drawSombraDaTorre`); o
  hexágono tem uma oval na peça em que se apoia (`drawSombraDoHexagono`).
- **Vinheta e acerto de cor ficam atrás da torre:** a peça aparece sempre na cor cheia.
- O pedestal é uma imagem por tema e tamanho (`imagemDoPedestal`): os brilhos dele nasciam de
  novo em todo quadro. Pedestal novo que passe de ~1,3x a largura do tampo pede mais folga ali.

**O mundo 1 é de gelatina desde a 1.0.5**, pelo campo `pecas` do tema (`themes.js`), que
força um estilo só para todas as peças por cima da escolha por material de `lookFor()` —
e faz `usaTubo()` responder de acordo. Até a 1.0.4 ele era o tubo, e o tubo era a parte
do jogo mais parecida com a referência, justo na primeira impressão e na arte da
thumbnail; a Poki recusa jogo que *"overlaps too much with what's already on Poki"*. O
Evandro escolheu entre cinco estilos desenhados na fase 5 (tubo, `toon`, `gelatina`,
`toon-hq`, `toon-cel`). O `glow` do puzzle desceu para **0,4**, o ponto exato em que nada
muda além das peças: acima de 0,45 toda peça que não é tubo ganha o halo borrado de
`paintPiece`, e abaixo de 0,4 o hexágono cai no ramo de tema claro e ganha sombra.

**O contorno é a própria peça, um passo adiante** (`contorno()` em `sprites.js`), e não
uma tinta preta cravada: peça clara escurece 46%, peça já escura **clareia** 34%. A
inversão não é enfeite — sem ela a obsidiana, que é o corpo mais escuro da paleta e é
justo a peça que não se move, ficava um borrão preto com moldura preta em volta. Numa
paleta viva o preto passava; no papel e no rústico a torre lia como uma grade preta com
cor dentro, e o que se via primeiro era a linha, não a peça.

A largura também é **fina de propósito**: 0,046 de célula no `toon`, 0,042 no `toon-cel`
e 0,044 no `toon-hq`. No `toon-hq` a linha e o filete vão **por dentro do recorte**, do
mais largo para o mais estreito — um traço de largura 2L cobre L para dentro. Antes o
filete claro era pintado antes do contorno, na mesma linha de centro e com menos da
metade da largura: o contorno o cobria inteiro, e o estilo da chapa polida era só um
`toon` de tinta mais grossa.

O peso é do **tema**, não do estilo: `traco` (`themes.js`) multiplica a largura do
contorno nos três estilos de tinta, na gelatina e na borda da TNT, e vale 1 quando
ausente. Hoje nenhum tema pede diferente — o puzzle chegou a pedir zero (gelatina sem
contorno) e voltou atrás a pedido do Evandro. Zero tira o contorno, e
cada pintor testa `traco > 0` antes de traçar — o canvas ignora `lineWidth = 0` e
traçaria com a largura que estava antes. `traco` afina só a linha,
nunca a silhueta, então nada do encaixe muda.

O `glow` **não é uma borda dupla**, embora pareça: o que se vê na referência é um
fio vivo, uma faixa escura fina logo por dentro dele, um brilho que decai para o
miolo, e um **vão de fundo entre uma peça e a vizinha** — a "segunda linha" era a
borda da peça de baixo. Perfil medido, em frações de célula (a célula tinha 107 px
na foto):

| profundidade | o que é | valor |
|---|---|---|
| 0 – 0,055 | vão, fundo puro | as peças não se encostam |
| 0,055 – 0,102 | fio vivo | cor cheia, 0,047 de espessura |
| 0,102 – 0,130 | faixa escura | a própria cor a 27%, não preto |
| daí para dentro | miolo | 19% da cor sobre 50% do fundo |

Quina: raio de 0,055 na borda visível — bem mais dura do que parece de olho.

A referência ainda tem um **halo por fora e um brilho difuso para dentro** (pico em
51% da cor, decaindo até ~0,29 de célula). Os dois foram medidos, implementados e
depois **removidos a pedido do Evandro**: na tela grande o borrão comia a quina e a
peça perdia a forma. Se voltarem, são dois passes de `shadowBlur` — um antes do
recorte, outro logo depois do preenchimento do miolo.

Tudo sai de traços concêntricos dentro do recorte: um traço de largura L cobre de 0
a L/2 para dentro, então pintar do mais largo para o mais estreito empilha as
faixas na ordem certa. O vão vem por último e **fora do recorte**, em
`destination-out`: ele apaga de `vao` para dentro e de `vao` para fora, e é a parte
de fora que importa — sem ela o núcleo duro do halo pintava uma linha cheia dentro
do vão da peça de baixo, e duas peças vizinhas viravam uma só com borda dupla.
Deslocar o caminho para conseguir as faixas não funciona num poliminó: em quina
reentrante o deslocamento se cruza sozinho.

Duas armadilhas já pagas no `glow`:

- **O vão tem que ser aberto fora do recorte.** Dentro dele, o apagador herda a
  mesma borda serrilhada do recorte que acabou de pintar, e as duas meias
  coberturas não se cancelam: sobra um fio de um pixel exatamente em cima da
  silhueta, em volta de toda peça.
- **O realce (dica e peça sob o ponteiro) entra por dentro da silhueta**, na
  geometria do tubo (`TUBO` em `sprites.js`), e sem sombra. Desenhado por fora
  com a quina do tema — 0,28 contra os 0,11 do tubo — ele virava uma moldura
  solta e borrada em volta da peça. A cor do realce é a da própria peça acesa
  (`pieceHighlight`), não a cor de destaque do tema: pintar de magenta fazia a
  torre perder o arco-íris justamente na hora de escolher qual quebrar.

O miolo é translúcido de propósito (50% do fundo passa). Opaco demais a torre vira
um bloco de cor; transparente demais duas peças vizinhas viram a mesma mancha — o
que separa as duas é o fio, não a opacidade.

No mundo puzzle a cor da base não vem do material: cada peça sorteia uma das sete cores
da marca pela posição de origem (`PUZZLE_BLOCK_COLORS`), que é o que dá o arco-íris da
torre — no fio, quando era tubo, e no corpo, desde que é gelatina. Por isso a posição entra na chave do cache de sprites — sem ela, todas as barras
iguais sairiam da mesma cor.

A **bomba** é desenhada inteira dentro de **uma célula**, a mais próxima do centro da
peça (`paintBombMark`). Desenhada no centro geométrico e grande o bastante para o pavio
passar da silhueta, ela só ficava certa quando a bomba era a peça do topo: em qualquer
outra a vizinha de cima cobria o pavio e sobrava uma bola preta sem nada. O corpo da
peça é vinho, não preto neutro — obsidiana é fria, bomba é quente.

A TNT ganha listras diagonais em qualquer tema (`hazardStripes` em `sprites.js`),
porque só a cor não separava a TNT laranja da madeira âmbar — e confundir as duas
custa a fase. O gatilho é o material que quebra por pancada **e** explode, que é só a
TNT: a bomba espera o dedo do jogador e o vidro não espalha nada.

### O hexágono e seus modelos

`src/render/hexmodels.js` separa o **estilo de construção** do hexágono da cor, como
`lookFor()` faz com as peças. `paintHexModel(ctx, cx, cy, r, modelo, cores, glow)`
tem doze modelos (`joia`, `liso`, `cristal`, `neon`, `placa`, `nucleo`, `gema`, `favo`,
`vidro`, `origami`, `ouro`, `selo`); a vitrine deles é `prototypes/hexagonos.html`,
que desenha com a mesma função, sobre os mesmos temas e as mesmas cores de skin.

**A silhueta é a mesma em todos os modelos** — seis vértices em `(PI/3)*i`, topo e
base planos. Ela está copiada em dois lugares independentes: `physics/world.js:301`
(o polígono do corpo rígido) e `hexPath()` em `hexmodels.js`, de onde sai todo o
desenho — jogo, loja e vitrine. Um modelo que mudasse a silhueta faria o jogador ver
a peça encaixar num canto que fisicamente não existe, e invalidaria o balanceamento
de todas as fases já validadas. A variação vem do miolo, das arestas, do ornamento e
do brilho.

**A skin escolhe o modelo**, no campo `model` de `SKINS` (`game/content.js`); ausente
vale `joia`. `Sprites.hexagon()` não desenha mais hexágono nenhum: chama
`paintHexModel` com a cor da skin — ou a do tema, quando a skin não define a sua — e
carimba `skin.mark` por cima, porque a marca é ornamento **sobre** o modelo, não parte
dele (o circuito e o véu da Aurora continuam valendo em qualquer construção). O Ouro
**não tem mais marca**: o anel branco que havia ali era um círculo no meio de uma peça
de seis lados e brigava com a varredura de luz do modelo — o que se via era o círculo,
não o metal. A vitrine
da loja (`paintSkinSwatch` em `main.js`) chama o mesmo pintor com o mesmo modelo, no
tema corrente: o cartão mostra exatamente o que vai para a fase.

Antes disso o jogo desenhava o `liso` para as oito skins e o cartão da loja era um
quadrado arredondado com o azul do tema neon cravado — a skin "Original" aparecia azul
mesmo no mundo puzzle, onde o hexágono é amarelo, nenhuma tinha forma de hexágono, e a
loja vendia cor.

**As skins da 1.0.12 são os quatorze da galeria.** O Evandro não gostou dos hexágonos da
1.0.8 e escolheu estes entre os 92 de `prototypes/galeria.html` — que desenha cada
candidato num céu escuro e num claro, nos tamanhos grande, de fase e de HUD, e guarda a
seleção no navegador. Os escolhidos viraram modelos em `DESENHOS` (`hexmodels.js`),
copiados traço por traço da galeria: corpo chapado, faixa de luz e de sombra, aro grosso
por dentro e **tudo recortado pela silhueta**, que é o que garante que nenhum detalhe
(pavio, orelha, bandeirinha) passe do corpo físico. O corpo vem do `fill` da skin; o
resto é do desenho. Na ordem em que o jogador ganha: `smiley` (feliz), `shades`
(descolado, barra), `watermelon`, `basketball` (barra), `robot`, `pizza` (barra),
`soccer`, `gamepad` (barra), `cheese`, `grumpy`, `friedegg`, `clock`, `tartan` e
`skully` — alternando rosto, comida, bola e objeto, para dois seguidos nunca serem do
mesmo tipo. O primeiro tem rosto de propósito: é o prêmio que mais gente vê.

**As skins da 1.0.8 e as oito de antes foram aposentadas** (`retired: true`): o Evandro
não gosta delas, e as de miolo aceso (`nucleo`, `vidro`, `cristal`) tinham a mancha
radial que ele já tinha rejeitado no hexágono padrão. Elas saem da loja e da trilha, mas
quem as tem continua podendo equipar — por isso continuam em `SKINS`, e os modelos delas
em `hexmodels.js`.

**Skin nova é sem halo** (`halo: false`): `brilhoDaSkin()` (`render/sprites.js`) passa
no máximo 0,4 de brilho ao modelo, o ponto em que `contorno()` não vira halo borrado nem
a sombra projetada dos temas claros entra.

**O padrão é a joia chapada, e não mais o `liso`.** O `liso` era um degradê radial com o
`core` quase branco no meio, e o que o jogador via era um disco claro dentro de uma peça
amarela — uma lâmpada —, cercado por um halo borrado que as peças do mundo 1 já não
tinham. O Evandro achou amador. A `joia` tem seis facetas em tons chapados (luz de
cima) em volta de uma mesa central, contorno fino por dentro da silhueta e **nenhum
halo, centelha ou mancha redonda**: o que a separa da torre é ser um objeto sólido no
meio de peças de contorno. Foi escolhida olhando quatro candidatas desenhadas na fase 1
de verdade — tubo aceso, emblema, joia e com rosto.

A skin Original continua **na cor de cada mundo** (e não amarela fixa: essa também foi
posta lado a lado e perdeu). Como só ela lê as cores do tema, o `hexagon.fill` de
`themes.js` é o **corpo da joia** e tem que ser opaco e saturado: translúcido o hexágono
some no céu, claro demais vira adesivo pálido. Em sete temas ele repete o `stroke`;
puzzle e rústico ficam com o `fill` próprio. O `stroke` continua pintando o `--w-hex` da
interface. O contorno escurece o corpo (clareia se ele for escuro), como o das peças, com
limiar mais baixo que o de `sprites.js` para o azul do clássico escurecer como os outros.

### A tela de fases

É uma **fita**: uma rolagem só, mas cada mundo é uma faixa com a própria pele. A faixa
recebe as variáveis `--w-*` do seu tema por `paintWorld()` (`main.js`), e o fundo da
tela é fixo e escuro.

Isso resolve o defeito que a fazia parecer amadora: o mapa herdava as variáveis de
`applyUiTheme()`, que só roda ao carregar uma cena — ou seja, a tela inteira era
pintada com a paleta da **última fase jogada**. Vindo do mundo puzzle, que é claro,
saía branco sobre branco.

Quatro decisões que valem a pena manter:

- **O cabeçalho da faixa fica embaixo** (`flex-direction: column-reverse`). A fita é
  lida de baixo para cima — progredir é subir —, então o nome do mundo tem que estar
  na entrada dele, não depois de o jogador já ter passado por tudo.
- **Mundo fechado é cartaz, não parede.** Antes os quinze mundos montavam sempre ~150
  botões e os travados só ganhavam opacidade. Agora um mundo fechado vira uma faixa
  de arte com selo, e o portão logo abaixo é quem diz quantas estrelas faltam — dizer
  nos dois é ruído.
- **Fase ainda não alcançada mostra o próprio número**, apagado. Dez cadeados iguais
  em fila não dizem para onde se está indo.
- **O portão carrega o céu do mundo que protege.** Com fundo escuro fixo, a tinta
  clara dos temas claros (clássico, doce, papel) ficava ilegível sobre ele.

`nodeSpot(i, n)` recebe o tamanho do mundo: o número de ondas da serpentina acompanha
`n`, senão um mundo maior que os outros viraria uma cobra esticada. A altura da trilha
sai de `--nos` pela mesma razão.

O cabeçalho fixo diz em que mundo a rolagem está (IntersectionObserver em
`watchMapWorlds`), e o atalho `#mapHere` só aparece quando o nó atual saiu da tela.
Atenção: `#s-map > *` tem `position: relative` e vence `.map-here` por
especificidade — por isso a regra do atalho é `#s-map > .map-here`.

### Tema na interface

`applyUiTheme()` (`src/render/uitheme.js`) leva a paleta do tema da fase para variáveis
CSS a cada `scene.load`. Três temas (classic, candy, paper) pedem interface clara: a
polaridade vai em `data-ui` no root, e superfícies usam `var(--wash)` em vez de branco
cravado. `.btn.ad` fica fora do tema — a Poki exige que o botão de vídeo seja constante.

Além da paleta, o mundo escolhe um **kit** de cromado (`render/uikit.js` → `data-kit` no
root): `atelier`, `hexdeck`, `ficha` ou `queda` mudam o botão primário, o cartão de fim
de fase e onde ficam as estrelas do HUD. São quatro e não oito porque o kit é a cara de
uma família de mundos, não da fase. O kit muda o cromado, nunca o que cabe na tela: em
paisagem baixa a regra de `@media` recoloca as estrelas no canto para qualquer kit.

Dois desses kits — `ficha` e `atelier` — pintam o cartão modal (pausa, ajustes, fim de
fase) **escuro venha de que mundo vier**, e por isso o cartão sai da polaridade de
`data-ui`: num tema claro `--ink` é tinta escura, e era assim que o cartão de pausa do
mundo doce mostrava "DOCE · NÍVEL 48", "Toques 0 · Meta 10" e os dois interruptores em
roxo sobre verde-escuro, ilegíveis. O cartão **reabre as próprias variáveis**
(`--ink`, `--ink-soft`, `--panel`, `--edge`, `--wash`, `--starOff`, `--accent2`) em vez
de acertar cor por elemento: tudo que mora dentro dele já pedia essas variáveis e passa
a ler os valores certos de uma vez.

O feltro desse cartão vem do **tema**, não de uma cor cravada: `applyUiTheme()` emite
`--felt` e `--felt-deep` a partir do véu do mundo (`lift()`, com ganho e piso — o véu
cru deixaria o cartão do mundo lava quase preto). Antes o verde de cassino da `ficha`
aparecia inteiro por cima do céu rosa do mundo doce. A borda é `var(--gold)`, a mesma
cor da estrela do mundo: o cromado continua sendo o do kit, a cor passa a ser a do
mundo. Como o feltro nasce do véu, atrás de um cartão de feltro o véu fecha mais
(0,9 em vez de 0,72) — senão o cartão e o fundo ficariam no mesmo tom e só a borda
dourada os separaria.

O **botão primário de cada kit é um degradê da cor do mundo**, não uma cor chapada:
`applyUiTheme()` emite `--accent-lite`/`--accent-vivid` (o acento com L e S subidos por
`vivid()`, em HSL — misturar com branco clareia mas lava a cor), `--gold-lite`/
`--gold-deep` e `--on-accent`, que resolve a tinta do texto por luminância. O cobre
chapado que o `atelier` usava parecia o botão secundário da dupla ao lado do azul do
vídeo, justo na hora em que "próxima" é o que o jogador quer acertar.

A tela inicial é um **carrossel de mundos** — a cena de fundo é uma fase real do mundo em
cartaz, e deslizar (ou tocar nas bolinhas) troca de mundo entre os já abertos. O rótulo
do botão de jogar sai de `buildHomeWorlds()`, junto com as bolinhas, e não de
`refreshScreen()`: deslizar não passa por lá, e o botão prometia uma fase e abria outra.

### Materiais que cedem com o tempo

`crystal` e `wax` têm `holdTime`: cedem depois de N segundos **com o hexágono apoiado
em cima**, contados em `PhysicsWorld._updateHoldTimers`. Três invariantes:

1. **`holdTimer` entra em `snapshot()`/`restore()`.** Sem isso o solucionador vaza tempo
   entre os ramos que simula, a prova de que a fase é vencível fica falsa, e no jogo
   `requestHint()` — que roda sobre o mundo real — envelheceria a peça sob o jogador.
2. **`everythingAtRest()` retorna false enquanto algo carrega.** Senão o validador toca
   antes de o tempo passar e certifica uma fase que na prática não existe.
3. **`holdTime` tem que caber em `2 × holdTime × 60 + 120 < 420`**, o teto de
   `MAX_SETTLE`. Daí o limite de 2,5 s, documentado em `materials.js`.

A bandeira `_hasHold` desliga toda a varredura em fases sem esses materiais, o que
mantém as fases antigas idênticas passo a passo.

`tnt` não precisou de campo novo: `breakSpeed` + `explodeRadius` já compõem "detona com
pancada forte". A cera é assinatura da lava e tempero raro nos outros mundos, por peso
em `levelConfig`, e não por uma bandeira no `LevelLayout` — assim `PhysicsWorld` segue
sem conhecer tema.

### Regras de fase

**Um objetivo novo por mundo depois do ensino** (1.0.16, `game/regras.js`), sem mudar o
layout. O Web Fit Test da 1.0.15 mostrou o jogador indo embora aos poucos, sem muro, e a
página de engajamento da Poki separa os dois casos: travar é dificuldade, ir embora aos
poucos pede *"a reward or a new challenge"*. Recompensa já tinha sido medida (prêmio,
barra, chuva, skins); desafio novo não existia depois da fase 11.

**O limite de toques saiu na 1.0.19.** Ele estreava na 16 (limite = `par` + 50%), e no
Player Fit Test da 1.0.18 a fase 16 perdeu 53% de quem chegou nela, 65% no celular (ver o
funil acima). Quem toca sem planejar nunca vence com limite nenhum — a validação já tinha
medido perdão zero nas fases 16 a 19 —, e esse é o jogador do funil. O mundo 4 ficou sem
regra e o rodízio do mundo 8 em diante passou a três. Como meta sem derrota, contar toques
já existe: é a jogada perfeita (toques ≤ `par`).

| regra | estreia | o que é |
|---|---|---|
| `joia` | 21 | uma peça da torre vira joia: não se toca, e destruída ou abaixo de y = −1 perde a fase |
| `cadeado` | 26 | duas a quatro peças presas: não se tocam (continuam dinâmicas e estouram por explosão) |
| `dourado` | 31 | o hexágono tem que repousar na faixa dourada do pedestal; nunca com pedestal que balança |

**A agenda** (`regraDaFase`): nada até a 20, na última fase de cada mundo nem em fase
afrouxada; no mundo de estreia as quatro primeiras levam a regra; do mundo 8 em diante três
das quatro primeiras, em rodízio de três regras, com a fase livre mudando de lugar a cada
mundo; o dourado que cairia em pedestal que balança vira cadeado. Depois
da 100 a regra vem da fase de origem (51 a 100). O cartão de estreia sai na primeira fase
em que a regra aparece de fato (`PRIMEIRA_FASE`), nunca com `origem.alem`.

**A regra mora no mundo, e não na `Session`.** `comRegra` anexa `layout.regra` DEPOIS de
`generateLayout`, sem consumir sorteio; `PhysicsWorld.build` só marca `piece.joia` e
`piece.presa`, e `step()` não muda. Por isso o validador (`rollout`, `evaluateVariant`), a
dica (`requestHint`) e a `Session` enxergam a regra sem código paralelo, e as seeds de
`levels.gen.js` continuam valendo. Sem regra, `evaluate()` é o texto de sempre: o ramo com
regra é `_evaluateComRegra`, e `tools/regrascheck.mjs` confere bit a bit, em doze fases, que
o rollout sem regra não mudou. Invariantes:

- **A regra só transforma `playing` em `lost`, nunca em `stuck`**: `stuck` com estrela é
  vitória em `onLevelEnd`. A ordem do `evaluate` com regra é queda, joia, vitória (no
  dourado, dentro da faixa), acabaram as tocáveis e, por último, o encalhe.
- `destroyPiece(..., 'tap')` recusa peça não tocável (joia e presa) para todo mundo que toca
  direto no mundo: o solucionador, a economia e a automação.
- **O motivo da derrota** (`world.motivo`) é copiado para `session.motivo` antes do rewind,
  e o `restore` o limpa (senão vazava dos ramos que o solucionador simula). Joia e dourado
  voltam jogada como uma queda: ali a jogada anterior ainda é uma saída.
- **`_travado`**: peça presa ou joia parada sobre o estático conta como apoio imóvel, senão
  o hexágono em cima dela deixaria a fase em `playing` para sempre.
- **A rajada da vitória poupa a joia**: fora da fila, e com `world.celebrando` a explosão
  e o `burstAt` passam por cima dela.
- **Só variantes aprovadas** (`variantesPermitidas`): sorteio, `visita` depois da 100,
  embaralhar e a troca automática da 3ª derrota andam só dentro delas; `regrasLigadas =
  false` (thumbnail) joga a variante como o gerador a validou.
- **No mundo de estreia da regra, duas voltas por tentativa** (`mundoDeEstreia`, em
  `startLevel`): no `economia.mjs` o jogador mediano desistia das estreias da joia três
  vezes mais que sem regra.

**A validação** (`tools/validate-rules.mjs`) roda, por variante, os seis rollouts
competentes sem regra e tenta os candidatos (`candidatosDaRegra`, de um Rng próprio) com
`evaluateVariant(..., {naiveRuns: 0})`; aceita o primeiro com `smartWins ≥ max(2, base − 2)` e
robustez. Fase com menos de duas variantes aprovadas tenta a regra seguinte do rodízio, e
sem nenhuma fica sem regra. Na 1.0.16 eram 54 fases com regra, 38 das 65 do mundo 8 em
diante. Na estreia da joia as candidatas vão da mais baixa para a mais alta, e o perdão
ficou igual ao da fase sem regra (0,13 → 0,13 na 22).

**Desenho** (`render/regras.js`): a gema e o cadeado por cima da peça, na célula do meio
(o sprite é cacheado e não pode mudar); a faixa dourada desce pela face do pedestal, porque
o topo fica escondido atrás da torre; o chip `#gameRegra` (só exibição) mostra o ícone e
sacode no toque recusado. Sem halo borrado em nada.

**Jogada perfeita** (toques ≤ `par`, `jogadaPerfeita` em `content.js`): toda vitória
continua com três estrelas, e a perfeita paga `BONUS_PERFEITA` (15; até a 1.0.15 eram 6
somados sem aviso), ganha a coroa sobre a estrela do meio na transição, a coroa no nó do
mapa e na pausa, e entra na **coleção de perfeitas** (`perfeitas` no save, sem trocar
`SAVE_VERSION`), com baú nos marcos de 10, 25, 50 e 100 (`BAUS_PERFEITAS`). Contam fases
distintas, inclusive depois da 100.

### Idiomas

Sete: `en`, `pt`, `es`, `fr`, `it`, `de` e `tr` (`core/i18n.js`), escolhidos pela ordem
da Poki — *"English, French, Italian, German, Spanish"* e *"We recommend adding Turkish
to this first batch"* —, com o idioma do navegador detectado pelo prefixo da tag.
Todas as tabelas têm as mesmas chaves de `en`; chave que falta cai para o inglês, e
chave que não existe em nenhuma aparece crua na tela. Português e espanhol levam acento
em **toda** string exibida (até a 1.0.4 saíam sem nenhum: "Leve o hexagono ate a
plataforma"); os comentários de código continuam em ASCII. O nome do mundo também passa
pelo i18n (`themeLabel()` em `main.js`, chaves `theme*`): o `label` de `themes.js` é só o
nome interno, e era ele, em português, que aparecia no HUD, na pausa e no mapa para
qualquer idioma. Botão com texto comprido (alemão, turco) quebra em duas linhas na
fileira dos vídeos do cartão de derrota, e o seletor de idioma dos ajustes quebra em
quantas linhas precisar.

**Os gritos da vitória são arrays** (`gritoBoa`, `gritoOtima`, `gritoPerfeita`): o `t()`
devolve o valor cru, e `escolheGrito()` sorteia na lista. Cada língua tem as próprias
palavras, não traduções umas das outras. Elas são desenhadas no canvas com a Fredoka do
subconjunto latin, então **só levam letras do Latin-1**: um İ ou um ş turco sairia em
outra fonte no meio da palavra — por isso o turco não tem "HARİKA" nem "MÜTHİŞ". O
francês leva o espaço fino antes do "!" como ` `.

### Quatro versoes: Poki, lisa, app e CrazyGames

O alvo do build entra por `VITE_PLATAFORMA` e vive em `src/core/platform.js` (a mesma
lista esta em `vite.config.js`; valor desconhecido vira `poki` nos dois).
`poki` (padrao, sai em `dist/`) carrega o SDK, mostra intervalo comercial e oferece
os videos recompensados. `lisa` (`npm run build:lisa`, sai em `dist-lisa/`) nao tem
plataforma nenhuma — e a versao para hospedar em qualquer lugar. `app`
(`npm run build:app`, sai em `dist-app/`) e o jogo empacotado pelo Capacitor para
Android e iOS — ver "Versão app (Android/iOS)". `crazy` (`npm run build:crazy`, sai em
`dist-crazy/`) e a CrazyGames — ver "Versão CrazyGames".

O que muda na versao lisa:

- **O carregador do Poki SDK sai do HTML**, removido no build pelo plugin
  `semPlataforma` em `vite.config.js`. Nao basta o wrapper se virar sem SDK: o
  arquivo publicado nao pode nem *pedir* o script, senao a versao lisa continua
  fazendo requisicao externa e dependendo de um dominio de terceiro para carregar.
- **`sdk()` devolve `null` e `commercialBreak`/`rewardedBreak` saem na primeira
  linha** (`src/poki.js`), entao nada espera por um anuncio que nao vem.
- **Todo botao de video some**, por uma regra so:
  `html[data-plataforma='lisa'] .btn.ad { display: none }`. Ao lado de cada um
  deles ja existia o caminho padrao — a Poki nunca deixou o video ser a unica
  rota —, entao nada fica inalcancavel. Na loja o botao de assistir nem chega a
  ser criado, e o subtitulo passa a mostrar o preco em moedas.
- `tools/verify-build.mjs` reconhece a versao lisa pela ausencia do carregador e
  **inverte a exigencia**: em vez de cobrar o script da Poki, cobra que nao exista
  script externo nenhum. A pasta conferida sai de `DIST_DIR` (padrao `dist`).

`sdkcheck`, `audiocheck` e `playsweep` continuam valendo para a versao Poki, que e
a que precisa passar na QA.

### Versão app (Android/iOS)

O app é o mesmo jogo web dentro do **Capacitor 8** (WebView com os arquivos de
`dist-app/`, servidos de `https://localhost` no Android e `capacitor://localhost` no
iOS). Física, render, áudio sintetizado e save rodam sem mudar; o que muda é a camada
de plataforma, `src/app/`, que só entra no build `app`:

| arquivo | papel |
|---|---|
| `inicio.js` | a entrada do build `app` (o plugin `entradaDoApp` de `vite.config.js` troca o `main.js` do `index.html` por ele): hidrata o save e só então importa `main.js` |
| `nativo.js` | a plataforma, com a mesma interface de `poki.js` mais `loja`, `privacidade` e os ganchos de ciclo de vida; decide a **frequência** dos anúncios |
| `anuncios.js` | mecânica de anúncio: consentimento, carga, validade, exibição, vigia |
| `analise.js` | `measure()` → Firebase Analytics |
| `compras.js` | a compra que tira os anúncios |
| `save.js` | a cópia do save no Preferences |
| `backend.js` | o único que fala com os plugins (AdMob, Firebase, compras, App, splash) |
| `simulado.js` | o mesmo formato de `backend.js`, falso, para o navegador local (`appcheck`) |
| `config.js` | IDs da AdMob e os números da política |

**Decisões do Evandro**: ID `br.com.emtech.hexadrop`; **AdMob já com mediação**
(AppLovin e Unity Ads, em bidding); intersticial entre fases e vídeo recompensado,
**sem banner**; Firebase Analytics; compra "Remover anúncios".

**A frequência é nossa.** Na Poki quem decide é a Poki, e o jogo não pode ter cooldown
próprio; a AdMob mostra o que pedirem. `Game.commercialBreak(ponto)` diz de onde o
intervalo vem (`troca`, `proxima`, `recomeco`, `repetir`, `retomar`) — a Poki ignora — e
`nativo.js` aplica, além da carência de `FASES_SEM_INTERVALO`:

- `INTERSTICIAL_INTERVALO_S` (120 s) desde o último anúncio de **qualquer** tipo, e
  desde a abertura do app. O funil da Poki mostra o jogador saindo pelo relógio (~0,3
  por minuto); o valor começa alto e é para calibrar com o Firebase.
- **nunca ao `retomar`** da pausa: a pausa abre sozinha quando o app vai para o
  segundo plano, e um anúncio na volta é anúncio de abertura disfarçado (proibido pela
  AdMob);
- nada com o app escondido nem nos `CARENCIA_VOLTA_S` (20 s) depois de voltar: os
  timers do fluxo (o "Quase!", a transição congelada) seguem correndo em segundo plano e
  chegariam à troca de fase logo na volta;
- sem anúncio carregado, **não espera**: a troca segue na hora e a carga recomeça;
- nada para quem comprou "Remover anúncios".

**Todo anúncio termina.** O jogo para tudo enquanto ele está na tela (`tr.anuncio`,
`advancing`, toque e laço desligados), e um evento de fechar perdido prenderia o
jogador. `Anuncios.mostrar()` resolve no `Dismissed`, no `FailedToShow`, na rejeição do
`show()`, no **vigia** do Android (o app voltou a ficar ativo e visível com o anúncio
ainda "aberto": no Android o anúncio é uma Activity própria) ou num prazo longo de
segurança (no iOS o anúncio é um view controller por cima, sem evento de visibilidade, e
um prazo curto soltaria o jogo por baixo de um vídeo). O prêmio do recompensado só vale
com o evento `Rewarded`, e espera ~500 ms depois do fechar porque alguns adaptadores de
mediação mandam o prêmio atrasado.

**O véu do vídeo.** O recompensado nem sempre está carregado. O clique liga `inBreak` e
o véu `#adVeil` ("carregando…") na hora, e espera até `ESPERA_RECOMPENSADO_S` (8 s);
sem o véu a tela seguia viva e o vídeo podia abrir por cima de outra tela (`skipByAd`
não confere a tela depois do `await`). Sem vídeo, toast `videoIndisponivel` e nenhum
prêmio.

**Consentimento antes de tudo.** UMP (GDPR e estados dos EUA) → ATT no iOS →
`initialize` → pré-carga, e só depois que a splash sai (`gameLoadingFinished`): o
`init()` do app não bloqueia o boot, e a primeira abertura offline não espera nada. Os
ajustes ganham "Privacidade" quando o UMP diz que as opções são obrigatórias. AppLovin e
Unity (4.19+) leem o consentimento do UMP sozinhos (TCF e AC string): não há código de
consentimento por rede, mas as duas têm que estar na lista de parceiros da mensagem GDPR
no painel da AdMob. O Firebase nasce com `ad_*` negado (manifesto e `Info.plist`) e
`nativo.js` concede quando o UMP responde `NOT_REQUIRED`; com o formulário respondido, o
Firebase lê as strings TCF que o UMP grava.

**Telemetria.** `analise.js` traduz `measure(categoria, oque, acao)`: `level/N/start` vira
`level_start {level_name, n}` e `complete`/`fail` viram `level_end {…, success}` (os
eventos de jogo do GA4); o resto vira `<categoria>_<acao>` com `{oque, n}`, onde `n` é o
número no fim de `oque`. São uns doze nomes, e o funil por fase sai do filtro em `n`.

**O save tem cópia no Preferences** (UserDefaults/SharedPreferences): no iOS o sistema
pode limpar o localStorage do WebView. `core/storage.js` continua o único que toca o
localStorage, e ganhou `hidratar()` e `definirEspelho()`. A ordem em `inicio.js` é a
regra: hidratar **antes** de qualquer módulo do jogo ser avaliado (o idioma e o som são
lidos do storage na avaliação, o save no construtor do `Game`), e só **depois** ligar o
espelho — ligado antes, o save novo de um `Progress` vazio sobrescreveria a cópia boa.
Quem decide entre o local e a cópia é `rev`, que `Progress.flush()` incrementa (e
`reset()` preserva): o Chromium grava o localStorage com atraso, e morto logo depois de
uma fase o app voltava com o save mais velho. Medido no emulador: localStorage apagado,
app morto e reaberto, as moedas voltaram.

**"Remover anúncios"** (`remover_anuncios`, não consumível) tira só o intersticial; o
vídeo recompensado continua, porque só existe quando o jogador escolhe. A flag mora na
chave `semAnuncios`, **fora do save** (`reset()` zera o save, e apagar o progresso não
pode devolver anúncio a quem pagou), e uma consulta à loja vazia ou com falha nunca a
desliga. No Android a compra tem que ser reconhecida em 3 dias ou o Play estorna: o
plugin reconhece na compra, e `Compras.verificar()` (no boot e a cada volta do segundo
plano) reconhece a que escapou — uma compra pendente que se concluiu com o app fechado.
"Restaurar compras" é exigência da Apple.

**Voltar e segundo plano.** O botão voltar do Android chama `Game.voltar()` — pausa na
fase, continua na pausa, `TECLA_VOLTA` nas outras telas, a home do cartão de fim de fase
e, na home, o app vai para trás (`minimizeApp`). O Esc continua em `onKey` como era: na
Poki ele não faz nada nos cartões. Ir para o segundo plano (o `pause` do Capacitor **e**
o `visibilitychange`, porque no iOS o `pause` pode chegar só na volta) abre a pausa com a
fase em jogo — nunca durante anúncio, que no Android dispara o mesmo `pause`. Depois de
anúncio ou da volta, se o AudioContext não voltou a `running` (no iOS ele fica
"interrupted"), o gesto que destrava o som é armado de novo (`rearmaSom`).

**Tela.** Só retrato (`screenOrientation`, e `appCategory="game"`, sem o que o Android 16
ignora a orientação em tela grande). Barras escondidas (`SystemBars.hidden`). O
`MainActivity` chama `EdgeToEdge.enable()` **depois** do `super.onCreate()`: antes, a
janela nascia com o tema da abertura e a ActionBar "Hexa Drop" cobria o HUD (aconteceu).
Com WebView abaixo do 140 o Capacitor encolhe o WebView para baixo do recorte da câmera
e zera o safe-area; do 140 em diante o WebView vai de borda a borda e o safe-area vem por
`--safe-area-inset-*` (injetado, `insetsHandling: "css"`) ou `env()`. As `--safe-*` de
`game.css` leem os dois, e **só no app** `aplicaHud()` soma o safe-area à margem da
câmera, medido numa sonda com `ResizeObserver` (o valor chega depois do primeiro
`startLevel` e não dispara `resize`). `setTextZoom(100)`: a fonte grande do sistema
estourava o HUD de medidas fixas. O fundo da janela é o do jogo (`fundo_jogo`), senão a
faixa do recorte ficava clara.

**`window.__game` não existe no aparelho**: o app também roda em `localhost`, e a trava
por endereço passou a exigir `!Capacitor.isNativePlatform()`. Fora do aparelho, no
navegador local, os ganchos continuam — é por eles que o `appcheck` joga.

**Builds e chaves.** IDs de anúncio de **teste** por padrão; os reais (`REAL` em
`src/app/config.js`) só com `VITE_ANUNCIOS=producao` (`build:app:producao`, que o
`android:aab` usa), e o `verify:app:producao` reprova unidade de teste ou real vazia. O
ID do **app** na AdMob (com `~`) mora em `android/gradle.properties`
(`hexadrop.admobAppId`) e no `GADApplicationIdentifier` do `Info.plist`; o release do
Android recusa sair com o de demonstração (`-Phexadrop.permitirAdmobTeste=true` libera,
para um AAB de teste interno antes de a conta existir) e sem `android/keystore.properties`
(fora do git, com `storeFile`, `storePassword`, `keyAlias`, `keyPassword` da chave de
upload; a chave em si fica fora do repositório, com backup). A chave existe desde
08/10/2026: `~/chaves/hexadrop-upload.jks`, alias `upload`, senha em
`android/keystore.properties`. Cada AAB enviado ao Play precisa de `versionCode` maior
que o anterior, ou seja, de versão nova no `package.json`. `versionName` e
`versionCode` saem do `package.json` (1.0.15 → 10015) no Gradle; no iOS, por
`tools/versao-app.mjs`. O build web do app tira `console.*` (esbuild `drop`), porque as
implementações web dos plugins falam por `console.log`, e desvia `firebase/analytics`
para `src/app/firebase-web.js`, senão o SDK web do Firebase entraria no pacote.

**iOS pronto para compilar, não publicado.** `ios/` foi gerado no Linux (SPM, sem
CocoaPods). O `Info.plist` tem o ID de demonstração da AdMob, 156 SKAdNetwork (Google,
AppLovin, Unity), o texto do ATT traduzido nos 7 idiomas (`xx.lproj/InfoPlist.strings`),
`CFBundleLocalizations` (sem ele o `navigator.language` do WKWebView cai sempre em
`en`), só retrato e `UIRequiresFullScreen`. Os adaptadores de mediação entram como
pacotes SPM do próprio projeto Xcode (o `Package.swift` do CapApp é do Capacitor). O
workflow `.github/workflows/ios.yml` compila para o simulador num runner macOS; assinar
e mandar para o TestFlight pede a conta Apple Developer e um Mac ou segredos no CI.

**Ícone e splash** saem de `marketing/icone/` com os pintores do jogo, como a capa: o
hexágono da skin padrão sobre o céu do mundo 1 e a torre de gelatina cortada, em
camadas (o ícone adaptativo do Android é frente + fundo, e a frente cabe no círculo
seguro de 66%). `tools/icone.mjs` lê os pixels do canvas (com o alfa) para `assets/`, e
o `@capacitor/assets` gera os tamanhos. A splash é fundo liso com o hexágono: com o céu,
cada PNG passava de 0,5 MB, em dezenas de tamanhos.

**Fora do código, para publicar** (`site/` tem a política de privacidade em pt e en e o
modelo de `app-ads.txt`, os dois com campos `[[...]]` a preencher):
- AdMob: o app, as unidades intersticial e recompensado, os grupos de mediação com
  AppLovin e Unity, a mensagem GDPR (com as duas redes na lista de parceiros) e a de
  estados dos EUA;
- Firebase: o projeto, `google-services.json` em `android/app/` e
  `GoogleService-Info.plist` no Xcode (sem eles o plugin só não liga a telemetria);
- Play Console: público-alvo 13+ (abaixo disso a Families Policy restringe os SDKs de
  anúncio), Data safety (ID de publicidade, analytics, compras), o produto
  `remover_anuncios` e o teste fechado — conta **pessoal** criada depois de 11/2023 exige
  12 testadores por 14 dias seguidos antes da produção;
- o `app-ads.txt` na raiz do site informado como do desenvolvedor.

### Versão CrazyGames

O build `crazy` troca o carregador da Poki pelo **SDK v3 da CrazyGames** no HTML
(`semPlataforma` em `vite.config.js`), aponta `@plataforma` para `src/crazy/crazy.js` e
entra por `src/crazy/inicio.js`, como o app: o idioma e o som são lidos do storage na
avaliação dos módulos, então antes de `main.js` vêm, nesta ordem, o `init` do SDK (com
prazo; sem SDK ou com o ambiente `disabled` tudo segue sem ele), o `loadingStart`, o save
vindo do módulo Data e o idioma do site.

| arquivo | papel |
|---|---|
| `sdk.js` | o `init` uma vez só, com prazo; pequeno de propósito, porque roda antes do jogo |
| `save.js` | o save no módulo Data (a nuvem da conta CrazyGames) |
| `crazy.js` | a plataforma, com a interface de `poki.js` |

**O save vai para o módulo Data**, que a CrazyGames exige (*"do not depend on local
saves"*). O jogo continua no `core/storage.js`; `save.js` hidrata o localStorage com o
Data e liga o espelho, como o `src/app/save.js` faz com o Preferences. O Data não lista
as próprias chaves, por isso `CHAVES` (`save`, `sfxOn`, `musicOn`, `lang`, `quality`):
**chave nova no storage entra nessa lista**. Quem vence é o Data, menos quando o save
local é do **mesmo dono** e tem `rev` maior — o Data grava com atraso de 1 a 30 s. O dono
(`crazyDono`, só no localStorage) é o id da conta ou `visitante`: sem ele, entrar numa
conta com progresso de outro aparelho deixaria o save do visitante por cima. Saindo da
conta, o save local que o Data não tem é apagado. **No envio, a opção Progress Save tem
que estar ligada**, senão o módulo responde `dataModuleDisabled` e o jogo fica só no
localStorage.

**Anúncios.** A frequência é do SDK (um midgame a cada 3 min, contando o recompensado),
sem cooldown nosso; a carência de `FASES_SEM_INTERVALO` continua em `main.js`. O
`crazy.js` não pede midgame ao `retomar` da pausa (navegação) nem no `repetir`, que sai
do cartão de derrota — ao lado do vídeo de voltar uma jogada, e a CrazyGames não aceita
midgame e *"watch rewarded to keep playing"* entre as mesmas duas fases. O jogo para no
pedido (`onAdStart`), mas **só silencia quando o vídeo começa** (`adStarted` →
`onAdPlay`; `silencioNoVideo` diz a `main.js` que o som não sai no `onAdStart`): pedido
sem anúncio não cala o jogo. O recompensado mostra o véu (`#adVeil`) até o vídeo entrar e
só paga com `adFinished`. No **Basic Launch** a CrazyGames desliga todo anúncio
(`adsDisabledBasicLaunch`): da primeira resposta dessas em diante o midgame nem é pedido
e o botão de vídeo responde com o toast `videoIndisponivel`, porque botão de vídeo que
não faz nada é reprovação.

**O mudo do site vence o do jogo**: `settings.muteAudio` chega por `onSilencio` em
`audio.setPlatformMute()`, que zera o ganho mestre e fica por cima dos botões de som e
música e do fim do anúncio.

**O resto do SDK sai de eventos que o jogo já emite.** `measure('level', N, 'start')`
vira `setGameContext({ level })`, que acompanha o feedback dos jogadores;
`plataforma.progresso(fases)` (`informaProgresso()` em `main.js`, na carga e a cada
vitória) vira `reportGameCompletedPercentage` — fases **com estrela** sobre as cem, e não
`unlocked`, porque fase pulada com vídeo não foi concluída —; e o `happytime`, que a
CrazyGames pede *"sparingly"*, só sai no fim da campanha e nos marcos de jogadas
perfeitas. Poki e app têm `progresso()` vazio.

**O idioma vem do site** (`systemInfo.locale`, `idiomaDaPlataforma()` em `core/i18n.js`),
com o inglês quando ele não serve; a escolha feita nos ajustes continua valendo, e o
idioma do site não é gravado. **P também pausa e continua**: na tela cheia da CrazyGames
o Esc sai da tela cheia.

Para testar, `npm run build:crazy && npm run preview:crazy`: em `127.0.0.1` o SDK roda no
ambiente `local`, com o vídeo trocado por uma sobreposição de ~5 s, um usuário de
demonstração e o Data no localStorage; `?muteAudio=true` liga o mudo do site.

**Capas, vídeos e textos** moram em `marketing/crazygames/` (`ficha.md` tem o que colar em
cada campo do portal). As três capas (1920x1080, 800x1200, 800x800) são a cena da capa
comercial (`pintaCapa` de `marketing/capa/capa.js`) levada a cada formato por escala e
deslocamento, com a logo por cima — na CrazyGames o nome do jogo é o único texto aceito
na capa. Os vídeos (1920x1080 e 1080x1620, ~17,5 s, sem som) são o `tools/thumbnail.mjs`
com `--perfil crazygames` (`ROTEIRO_CRAZY`, seis cenas de cenários diferentes) e a capa
como primeiro quadro (`--abertura`), que a CrazyGames pede; `tools/crazygames.mjs
--videos` roda os dois.

### Portais de distribuição

Y8, Playgama, Yandex Games, GameMonetize, GameDistribution e GamePix (2026-10-20), a Wavedash
(2026-11-03) e a itch.io (2026-11-07), as duas abaixo. Cada um é um
`VITE_PLATAFORMA` (`y8`, `playgama`, `yandex`, `gamemonetize`, `gamedistribution`, `gamepix`, `wavedash`, `itch`), sai em
`dist-<portal>/` e tem a implementação de `@plataforma` em `src/portais/<portal>.js`, sobre
`src/portais/base.js` (a interface de `poki.js`, os prazos, o prêmio só com o fim do vídeo e a pausa do
portal). A entrada é `src/portais/inicio.js`, que inicia o SDK e prepara idioma e save antes de
`main.js`, como o `src/crazy/inicio.js`, e bloqueia o menu de contexto na página inteira (a Yandex
reprova o do navegador). O SDK de cada um no HTML, os hosts aceitos e os arquivos a mais (a config da
Playgama) moram em `tools/portais-sdk.mjs`, que `vite.config.js` e `tools/verify-build.mjs` leem (o
verify reconhece o portal pela pasta `dist-<portal>`).

**Os ids do painel** (Y8: `appId` e `gameId`; GameDistribution e GameMonetize: `gameId`) ficam em
`marketing/portais/ids.json` e entram no bundle por `define`. Sem eles o SDK nem carrega e o zip sai
`-sem-id`, só para teste. A GamePix, a Playgama e a Yandex não pedem id.

O que muda de um portal para outro (fontes em `marketing/portais/<portal>/ficha.md`):

- **Onde o intervalo sai** (`pontos` em `base.js`): nas passagens de fase (`troca`, `proxima`,
  `recomeco`); na Y8 só de clique (`proxima`, `repetir`, `retomar`), porque lá o automático é proibido.
- **GameMonetize não tem vídeo premiado**: `COM_ANUNCIOS` é falso nela, como na versão lisa, e o caminho
  gratuito fica no lugar dos botões de vídeo (game.css).
- **GameDistribution**: pre-roll obrigatório em `_preparar`, antes do jogo abrir.
- **Playgama**: save pelo `bridge.storage` (`src/portais/save.js`), e o "voltar uma jogada" por vídeo sai
  do cartão de derrota (regra 6.3: nada de "+1 vida" a cada derrota).
- **Pausa do portal** (botão de pausa do site, `game_api_pause`, `GamePix.on.pause`...): abre a tela de
  pausa, e a volta fecha e segue sozinha (`pausaDoPortal` em main.js). **Aba escondida**: a tela de
  pausa, que fica 0,8 s na volta e retoma sozinha (`pausaDaAba`). Foi o que o Testing Toolkit da
  GamePix cobrou: congelado sem tela a pausa não se via, e a pausa que esperava o jogador não "voltava".
  A volta sozinha não pede intervalo (`resumeLevel(false)`).
- **GamePix**: os ganchos de pausa e som ficam declarados antes do `loaded()`, em `GamePix.on.*` e em
  `GamePix.*` (o SDK v3 procura o primeiro, depois o segundo).

**Wavedash** (`src/portais/wavedash.js`): a versão lisa com o `Wavedash.init()` e a barra de carregamento.
A Wavedash injeta `window.Wavedash` antes dos scripts do jogo (`injetado` em `tools/portais-sdk.mjs`): nada
no HTML e nenhuma URL de fora, porque o jogo roda isolado (COEP `require-corp`). Regras:

- **`Wavedash.init()` uma vez só, no `gameLoadingFinished` de main.js**, por fora do `ready` do SDK.
  Nunca de um quadro: num iframe de outra origem escondido o Chrome não roda o rAF, e o jogo ficaria atrás
  da tela de carregamento dela para sempre. Também não espera foco, aba visível nem o fim de uma pausa.
  Se o carregamento não chegar lá, a reserva por timer chama o init 8 s depois da avaliação do módulo
  (`RESERVA_MS`). `updateLoadProgressZeroToOne` sai nas etapas do carregamento (`CARGA`), antes do init.
- **Sem anúncio:** `COM_ANUNCIOS` é falso, os botões de vídeo somem e fica o caminho gratuito da versão
  lisa. A regra que esconde os botões mora no adaptador, e não em game.css, para a folha dos outros builds
  continuar a mesma. O intervalo sai na hora e o vídeo premiado responde `false`.
- **Idioma:** `getUserLanguage()` só quando é um dos sete; senão, o do navegador.
- **Nenhuma marca de outro portal no zip** (`semMarcas`): `vite.config.js` tira do CSS os seletores das
  outras plataformas e os comentários do index.html (que citam a Poki). Esc não é a única pausa: P, Espaço e
  o botão do HUD também pausam (na Wavedash o Esc sai da tela cheia antes).
- **Prova do zip:** `node distribuicao/provar-wavedash.mjs <zip> --porta <n>`, na raiz `em_tech/` (fora
  deste repositório): o zip num iframe isolado, oculto até o init, com um `window.Wavedash` falso. O
  material (capa 1920x1080 só com a logo, vídeo de `--perfil wavedash`) fica em `marketing/portais/wavedash/`.
- **Pacotes de moedas** (Paid Content consumível, zip 1.0.20): `coins-1500` (+1.500, US$ 1,99) e `coins-5000`
  (+5.000, US$ 4,99), ofertas criadas no painel (Monetization → Paid Content). Só este build os tem, e os outros
  saíram byte a byte iguais (sha256 de cada arquivo e do conteúdo de cada zip). Para isso, `COM_PACOTES`
  (`core/platform.js`) é uma comparação única que o Rollup resolve; em `main.js` tudo fica em ramos
  `if (COM_PACOTES)` e em **funções de módulo**, nunca em métodos de `Game` (o Rollup tira função que ninguém
  chama, mas não método de classe); os textos ficam em `TEXTOS_PACOTES` de `i18n.js`, fora de `STRINGS`
  (`textosDosPacotes()`); e o save não ganhou campo em `blank()`. O resto mora em `game/pacotes.js` (o crédito
  no save) e `src/portais/wavedash-pacotes.js` (o protocolo do SDK).
  - A loja mostra a seção no topo das três abas: a quantidade, sem preço (quem mostra o preço é o checkout
    dela), e "Comprar" chama `triggerPaywall`. Sem SDK com `on`, `triggerPaywall` e `fulfillPurchase`, a seção
    não aparece.
  - O crédito vem só do `PURCHASE_COMPLETED`, nunca da resposta do checkout. O ouvinte nasce com o adaptador,
    antes do `init` (as compras sem fulfill chegam **dentro** dele), e uma fila espera `main.js` ligar o crédito.
  - Moedas no saldo e o `purchaseId` em `compras` vão na mesma gravação, e só depois sai o `fulfillPurchase`.
    Compra já creditada recebe só o fulfill; NOT_FOUND desfaz o crédito que acabou de entrar; id desconhecido
    não credita nem recebe fulfill. Sem localStorage que dure, a compra vale na sessão e não recebe fulfill, e
    volta na abertura seguinte.
  - `getUnfulfilledPurchases()` sai uma vez depois do init, como segunda chance do fulfill que falhou, e de novo
    se o checkout confirmar e o evento não chegar em 6 s. Nada disso atrasa o init.
  - `compras` entrou no save sem trocar `SAVE_VERSION`, criada na primeira compra. "Apagar progresso" zera as
    moedas e guarda a lista (`zeraGuardandoCompras`): a compra cujo fulfill falhou não credita de novo.
  - As moedas compradas não entram na barra do mundo (`barraMoedas`), e a sequência de hexágonos não muda.
  - Conferido por `npm run test:wavedash` (SDK falso com a fila até o init e um servidor de compras que
    sobrevive à reabertura), pelo `savecheck` e pelo `portaischeck` da Wavedash: a loja, a compra, a entrega
    repetida, a reentrega na abertura e o SDK sem as funções pagas.
  - O zip leva o rótulo de `--versao`, e o `package.json` continua em 1.0.19, porque a versão dele entra no
    bundle do app.
- **Save na nuvem** (Remote Storage, zip 1.0.21, `src/portais/wavedash-nuvem.js`). **Cada build da Wavedash
  roda noutra origem** (`<id>-c21ee9ed-<build>.builds.wavedashcdn.com`; medido no playtest da 1.0.20, o build #1
  e o #2 tinham o último trecho diferente, e o #1 abriu com 0 moedas quando o #2 tinha 1.500): o localStorage
  de um build não aparece no seguinte, e cada atualização publicada zeraria o progresso de todo jogador, moedas
  compradas inclusive. O jogo continua gravando só pelo `core/storage.js`, com o padrão hidratar + espelho da
  CrazyGames e da Playgama (`src/portais/save.js` não foi reaproveitado: mexer nele mudaria a Playgama e a GamePix).
  - **Antes de `main.js`** (`_preparar` do adaptador), com prazo de `PRAZO_LEITURA_MS` (3 s): baixa
    `hexadrop-save.json` (um JSON de chave → texto cru das `CHAVES`), e devolve ao localStorage o que falta nele
    e o `save` quando o da nuvem tem `rev` maior. O idioma vem depois, porque a nuvem pode trazer o que o
    jogador escolheu nos ajustes (o i18n leu o storage antes dela). O `Wavedash.init()` não espera nada disso
    além do prazo, e a reserva de 8 s continua armada desde a avaliação do módulo.
  - **Sem ler a nuvem não há espelho.** Download que não responde no prazo, ou que falha sem ser "não existe"
    (o `remoteFileExists` separa os dois, porque o download só diz "404" na mensagem), deixa a sessão no
    localStorage: gravar por cima de um arquivo não lido apagaria o progresso. A leitura segue no fundo (e tenta
    de novo aos 10 e 30 s); se chegar e a nuvem não for mais nova, o espelho liga ali.
  - **`nuvemLida`** (só no localStorage, nunca sobe) marca que este localStorage já leu a nuvem. Save local sem a
    marca nasceu numa sessão que não a leu (o primeiro carregamento de um build novo com a rede fora) e perde para
    a nuvem mesmo com `rev` maior. Se a leitura tardia encontrar a nuvem mais nova, a marca sai.
  - **Envio só nos pontos que contam:** o jogo grava no fim de fase, no fim de mundo, na loja, nos ajustes e na
    compra; cada gravação marca o mapa como sujo, e o envio sai `ESPERA_MS` (4 s) depois da primeira mudança e
    no mínimo `INTERVALO_MS` (15 s) depois do anterior (no pior caso 4 por minuto, 240 por hora). A compra e a
    página escondida (`visibilitychange`, `pagehide`; o SDK manda arquivo pequeno com `keepalive`) sobem na
    hora. Uma janela deslizante segura tudo em 25 por minuto e 280 por hora, abaixo dos 30 e 300 da Wavedash.
    Envio que falha volta depois de 30 s, dobrando até 5 min, ou do tempo que o SDK mandou esperar.
  - **A ordem da compra: crédito → gravação local → envio imediato → `fulfillPurchase` só com o envio
    confirmado** (`garante`, ligado em `pacotes.duravel`). Se a nuvem não confirmar em 3 min (fora do ar, limite,
    página fechando), não há fulfill: a Wavedash entrega a compra de novo na abertura seguinte, e o save que a
    nuvem devolver ali ou já tem o `purchaseId` (só recebe o fulfill) ou não tem (credita de novo, porque o save
    que tinha a moeda nunca chegou à nuvem). Na ordem contrária, um fulfill antes de a moeda subir perderia a
    compra no build seguinte. `compras` vai na nuvem junto com o save, e o dedupe sobrevive aos builds.
  - Sem as funções de Remote Storage no SDK, a nuvem fica `ausente` e vale o localStorage, como na 1.0.20.
  - Conferido por `npm run test:wavedash` (36 casos, com uma nuvem falsa que sobrevive a uma origem nova) e pelo
    `portaischeck` da Wavedash (a compra sobe antes do fulfill; "build novo" com as `hexadrop.*` apagadas devolve
    moedas e compras sem crédito duplo; SDK sem Remote Storage fica no localStorage).

**itch.io** (`src/portais/itch.js`, 2026-11-07): o build da Wavedash sem nada da Wavedash. Jogo HTML na itch não
tem SDK, anúncio nem compra dentro do jogo (só doação pela página), então o adaptador é quase vazio
(`semSdk` em `tools/portais-sdk.mjs`: nada no HTML):

- **Sem anúncio, sem pacotes, sem nuvem:** `COM_ANUNCIOS` é falso (a `itch` entra antes da GameMonetize na
  comparação de `core/platform.js`, e os outros builds saíram byte a byte iguais), os botões de vídeo somem pela
  mesma regra que o adaptador da Wavedash põe na página, e fica o caminho gratuito da versão lisa: voltar uma
  jogada de graça, pular fase depois de três derrotas e o bônus diário sem vídeo. `COM_PACOTES` só vale na
  Wavedash: a loja não tem a seção de moedas. O save fica só no localStorage.
- **O localStorage é dividido:** o iframe roda em `html-classic.itch.zone/html/<upload>/`, a mesma origem de todos
  os jogos HTML da itch. O `core/storage.js` já grava tudo com o prefixo `hexadrop.` e nunca limpa nem varre o
  storage; não mude isso. Em compensação essa origem não muda de um upload para outro, e o save passa de uma
  versão para a seguinte (o contrário da Wavedash).
- **Idioma:** o do navegador, como fora dos portais (não há API de idioma).
- **Caminho relativo:** o jogo roda numa subpasta da CDN; caminho absoluto dá 404 (o `verify:itch` cobra).
- **Nenhuma marca de outro portal** (`semMarcas`): a mesma guarda da Wavedash, com a Wavedash na lista (a
  `marca` de cada portal em `tools/portais-sdk.mjs`; no build da Wavedash a lista ganha a itch.io).
- **Material:** `npm run portais -- --portal=itch --so=arte` faz a capa 630x500 (a da capa comercial com a logo) e
  quatro telas tiradas do próprio `dist-itch/` servido pelo `vite preview` (`doBuild`): três na vista de 960x600
  do embed recomendado, no dobro, e uma de celular em pé. O pacote vai para `distribuicao/hexa-drop/itch/`,
  fora deste repositório, com o `--destino`; a prova do zip é o `distribuicao/provar-itch.mjs`.
- O zip leva o rótulo 1.0.21 (o mesmo código da Wavedash 1.0.21, menos o adaptador); o `package.json` fica.

**GamePush** (`src/portais/gamepush.js`, 2026-11-08): o build da itch com o SDK da GamePush, os anúncios dela e
o russo. A GamePush publica o jogo em nome do dono na Yandex, VK, OK, GameDistribution e outras; o zip vai em Game
Hosting. Regras:

- **O SDK:** o carregador oficial do painel no `<head>` (`carregadorGamePush` em `tools/portais-sdk.mjs`, com o
  projectId e o publicToken de `marketing/portais/ids.json`), e antes dele um script que guarda o `gp` em
  `window.__gpPronto` pelo `onGPInit`: os módulos rodam depois do SDK. O adaptador espera no máximo `ESPERA_SDK_MS`
  (8 s) desde a abertura, com a barra do `#loader` andando; sem SDK o jogo abre como o da itch. O SDK que chega
  depois liga ali (gameStart, pausa, som, anúncios, e o idioma dele ao vivo).
- **`gp.gameStart()`** uma vez por carga, no `gameLoadingFinished` (ou quando o SDK chega). Gameplay pelos pontos de
  `base.js`.
- **Intersticial:** só nos `pontos` de `base.js`, com a carência de `main.js`, com `isFullscreenAvailable` e 180 s
  (`INTERVALO_MIN_S`) desde o gameStart e desde o anúncio anterior, premiado incluído. Sem preloader nem sticky.
- **Vídeo premiado decidido na hora:** `VIDEO_NA_HORA` (`core/platform.js`, comparação única como `COM_PACOTES`).
  Em `main.js` cada `COM_ANUNCIOS` de botão de vídeo virou `VIDEO_NA_HORA ? <na hora> : COM_ANUNCIOS`, e o que é só da
  GamePush está em `if (VIDEO_NA_HORA)` e em funções de módulo (`videoAgora`, `rotuloDeVideo`, `dobrarNaHora`):
  nos outros builds o Rollup tira tudo e eles saem byte a byte iguais. **Cuidado:** `!(VIDEO_NA_HORA ? a : COM_ANUNCIOS)`
  mudou o bundle da Poki (o `!Ts` virou `!1` e os nomes minificados andaram); a forma que fica igual repete a
  expressão antiga inteira no ramo de fora. O botão de vídeo só aparece com `plataforma.haVideo()` (SDK pronto e
  `isRewardedAvailable`), perguntado a cada vez que ele é mostrado, e diz que é vídeo (`comVideo`, `verVideo`). Sem
  vídeo fica o caminho grátis da itch. O clique vale o que o botão mostrou (`classList.contains('ad')`).
- **Som e pausa:** `gp.on('pause'|'resume')` é a pausa do portal; `gp.sounds` é o mudo da plataforma (`mute` pelo de
  `base.js`; `mute:sfx` e `mute:music` pelos barramentos de `audio.js`, sem tocar em `sfxOn`/`musicOn`).
- **Russo:** só neste build (`src/portais/gamepush-textos.js`, por `acrescentaTextos` de `core/i18n.js`, que nos outros
  builds o Rollup tira). Plural de verdade por `plural()`, um objeto com `replace` que o `t()` chama. A Fredoka não tem
  cirílico: a Nunito Black cirílica (OFL, `src/ui/fontes/nunito-cyrillic-900-normal.woff2`) entra na família
  'Fredoka' por `unicode-range`, só neste build, e o `LICENCAS.txt` dele ganha a licença dela.
- **A logo num lugar só** (checklist): neste build saem a logo dos cartões de vitória e derrota e o título em texto do
  `#loader` (um `<style>` no HTML, `MARCA_UMA_VEZ`).
- **O empacotador reprova** (`tools/gamepush-regras.mjs`): carregador diferente do oficial ou com outros ids, `onGPInit`
  depois dele, URL de fora dos quatro hosts, caminho absoluto, outro portal, `localStorage` fora de `core/storage.js`
  ou sem o prefixo, `clear()`, `console.log`, `window.open`, `alert`, zip sem `index.html` ou acima de 200 MB, pasta
  diferente do zip.
- **Prova do zip:** `node distribuicao/provar-gamepush.mjs <zip> --porta <n> --projeto 32798 --token ... --prefixo
  hexadrop.`, na raiz `em_tech/`. As telas e o `verify:gamepush` barram os CDNs da GamePush: nada daqui fala com o
  projeto real.

**California Games** (`src/portais/californiagames.js`, 2026-11-17): o portal californiagames.io, pela PlataformaSDK
1.1.0 e só pela documentação pública dela (`/developers/sdk`). Regras:

- **A SDK não vai no zip:** `<script src="/sdk/v1/plataforma-sdk.js">` no `<head>` (`html` em `tools/portais-sdk.mjs`),
  servido pela origem de jogos do portal. É o único caminho absoluto aceito (`absolutos`, que o `verify-build` lê);
  fora do portal o arquivo não existe e o jogo abre sem SDK.
- **`init()` e `gameLoadingStart()` na avaliação de `inicio.js`**, o progresso nas etapas (`CARGA`; a SDK descarta
  fração a menos de 100 ms da anterior) e `gameLoadingFinished()` pelo de main.js. Gameplay pelos pontos de `base.js`.
- **Intervalo em todo ponto natural** (`pontos`: `troca`, `proxima`, `recomeco`, `repetir`; nunca `retomar`), e **sem a
  carência** das cinco primeiras fases: `SEM_CARENCIA` (`core/platform.js`, comparação única) zera
  `FASES_SEM_INTERVALO` só neste build, porque o portal limita sozinho (30 s de gameplay, 1 a cada 120 s).
- **Recompensado sempre com objeto** (`rewardedBreak({ size, onStart })`; a forma da Poki, com função, é ignorada em
  silêncio pela SDK). Com `isAdBlocked()` os botões de vídeo somem pela regra do adaptador, e fica o caminho grátis.
- **Sinais:** `pause`/`resume` são a pausa do portal e `mute`/`unmute` o mudo da plataforma (`base.js`). O portal manda
  `pause`/`mute` também no começo de cada intervalo e `resume`/`unmute` antes de a promessa resolver: `base.js` ignora a
  pausa do portal com o intervalo aberto, senão o `gameplayStart` sairia com o anúncio em andamento.
- **Idioma:** `getLanguage()` no `_preparar`; o adaptador corta `LANGS` para `en`, `pt` e `es` (o portal só manda esses),
  então o seletor dos ajustes mostra três. A escolha feita nos ajustes continua valendo.
- **`COM_ANUNCIOS` começa por `PLATAFORMA === 'californiagames' ||`:** sem isso a comparação que sobra no bundle seria a
  da GameMonetize, o nome de outro portal dentro do zip (`semMarcas`). Os outros 13 builds saíram byte a byte iguais.
- **Prova:** `node ferramentas/provar.mjs hexadrop` em `jogos/distribuicao` (fora deste repositório): o zip num iframe
  de outra origem, com a SDK publicada e um host que imita o portal; o roteiro mora em
  `distribuicao/hexadrop/californiagames/roteiro.mjs`. O `portaischeck` não cobre este portal.

`tools/portaischeck.mjs` monta cada portal com ids de teste em `.tmp/portaischeck/` e serve o SDK falso
pela mesma URL do de verdade (o da Wavedash entra antes dos scripts da página, como ela faz): confere carregamento, idioma, intervalo com som calado, prêmio, pausa do
portal, aba escondida, save e pre-roll. As imagens (`tools/portais.mjs`) saem da capa em qualquer
proporção (`marketing/portais/capa/`), do ícone do app e de telas do jogo em inglês com um toque na peça
da dica; JPG desce de qualidade até caber no peso do portal.

### Poki

`src/poki.js` é um wrapper blindado. O script v2 da Poki é só um carregador, sem
`onerror` nem timeout: com bloqueador de anúncios o core nunca chega e as promessas
ficam pendentes para sempre. Por isso toda chamada passa por `withTimeout` e por uma
guarda de existência, e **o jogo se comporta igual nos dois casos, sem jamais
mencionar bloqueador de anúncios**.

Regras de evento que `tools/sdkcheck.mjs` cobra:

- `gameLoadingFinished` exatamente uma vez;
- `gameplayStart` só no primeiro toque real do jogador, nunca no carregamento;
- `gameplayStop` em toda interrupção (pausa, menu, fim de fase, intervalo);
- nenhum evento durante um intervalo, nenhum par repetido em sequência, nunca
  `complete` e `fail` na mesma tentativa;
- `commercialBreak` só ao sair de uma parada natural rumo ao jogo, e sem cooldown
  próprio — a frequência é decisão da Poki;
- **nenhum intervalo antes de o jogador vencer `FASES_SEM_INTERVALO` fases**
  (`main.js`, hoje 5), e o intervalo de volta depois disso. A frequência é da Poki,
  mas o começo é nosso: com o intervalo liberado desde a fase 1 o anúncio chegava
  justo quando o jogador ainda decidia se o jogo valia a pena, e ele saía ali. Conta o
  progresso salvo (`unlocked`), não a sessão. Todo intervalo passa por
  `Game.commercialBreak()`; chamar `poki.commercialBreak()` direto pula a carência.
  O `sdkcheck` joga a fase 1 com perfil novo, e depois ergue o `unlocked` para ver o
  intervalo acontecer — sem esse segundo trecho ele não veria intervalo nenhum e as
  regras de ordem acima passariam sem conferir nada.

No cartão de derrota há dois vídeos, **voltar uma jogada** e **pular fase**, lado a lado
e **abaixo** de "tentar de novo", que ocupa a fileira de cima sozinho, maior e gratuito
(*"standard button equal or larger size than reward button"*, *"positioned next to or
above"*). Voltar uma jogada é o `Session.rewind()` das fases de ensino, pago: o "revive"
que a Poki põe no topo das ajudas, e o único vídeo que cabe no momento em que o jogador
mais quer ajuda — com o fluxo contínuo, dobrar prêmio só existe na fase 100. Ele só
aparece quando há `checkpoint` (sem jogada, voltar seria o "tentar de novo" gratuito),
devolve a fase em estado `ready` — o `gameplayStart` sai no primeiro toque, não ao fechar
o vídeo — e manda um `start` novo, porque o `fail` daquela tentativa já saiu e a Poki não
aceita `complete` e `fail` na mesma. Pular não dá estrela, então o portão do mundo
seguinte continua cobrando o que cobrava: o vídeo adianta o caminho, nunca o progresso.

**Não há mais corações** (1.0.5). Eles eram "suaves" — acabando, o prêmio caía pela
metade —, mas o efeito era invisível, porque o jogo já não avisava que tinham acabado, e
o contador era um segundo recurso ao lado das moedas no HUD. A Poki pede economia com uma
moeda só. Quem tinha comprado o "coração extra" recebe as moedas de volta ao carregar o
save (`Progress`), e os campos velhos somem dele.

Na versão lisa `.btn.ad` some por CSS, então lá o pular vira botão comum liberado
depois de três derrotas, voltar uma jogada sai de graça e o bônus diário sai sem vídeo.
Quem decide a classe é o JS (`skip.classList.toggle('ad', COM_ANUNCIOS)`), e não o HTML: com a classe cravada no
markup, o botão de bônus diário apagava o rodapé inteiro do mapa na versão lisa.

Vídeo recompensado só por escolha explícita do jogador, sempre ao lado de um botão
padrão de tamanho igual ou maior, e a recompensa só vale quando o retorno é
estritamente `true`. Nada de vídeo como condição para progredir.

**O SDK só está pronto quando o `init` responde** (`poki.ready`), resolvendo ou
rejeitando — rejeitar é o próprio SDK avisando de bloqueador, e ele se vira. O
carregador da Poki enfileira toda chamada até o núcleo chegar e não tem `onerror`: com
um bloqueador que deixa passar o carregador e barra só o núcleo, a fila nunca anda. Até
a 1.0.4 o jogo se dava por pronto assim mesmo (`ok !== null || !!sdk()`), e cada
intervalo depois da carência esperava os 45 s de `BREAK_TIMEOUT` com a tela parada.
Agora `commercialBreak` e `rewardedBreak` saem na hora sem `ready`; se o `init` responder
depois dos 4 s de `INIT_TIMEOUT`, o `then` liga o SDK dali em diante. Medido com o núcleo
bloqueado: a passagem de fase caiu para 200 ms.

### Telemetria: progresso e interação

Da 1.0.16: `regra / <id> / visible` ao começar fase com regra e `regra / <motivo> / perdeu`
na derrota pela regra; `entrada / mouse / visible|interact`; `perfeitas / marco-N / ganho`.
**Nada novo na categoria `level/N`**: o `sdkcheck` cobra a lista branca (`start`,
`complete`, `fail`, `rewind`, `tap1`).

`measure(categoria, oque, acao)` alimenta as três abas de Game Events da Poki. A ação é
que decide qual delas: `start`/`complete`/`fail` caem em **Progress**,
`visible`/`interact` em **Interaction**, e qualquer outra em **Other**. Nem `/` nem `^`
podem chegar ao SDK — a Poki usa os dois para separar os campos no painel —, e
`poki.measure` já limpa e já barra evento durante intervalo.

Até a versão 1.0.1 a aba de interação estava **literalmente vazia**: fora de "fase N
começou" e "fase N terminou" não havia dado nenhum sobre dica, pausa, loja, vídeo ou
mapa, e toda pergunta sobre *por que* o jogador saiu era palpite. Hoje `EVENTOS_UI`
(`main.js`) mapeia id de botão para nome de evento e um único ouvinte delegado em
`bindTelemetriaUi()` emite o `interact` — botão novo entra no mapa, não no ouvinte. Os
botões que nascem em tempo de execução e por isso não têm id — os da loja, um por skin,
melhoria e impulso — declaram `data-ev`, que o mesmo ouvinte lê. O par `visible` sai
de `ofertaVisivel()`, que conta uma vez por abertura de tela (`show()` zera o
conjunto): sem ele o painel diz quantos clicaram e nunca quantos tiveram a chance.
**O painel só lista evento que tem `visible`**: `reiniciar` e `sair-da-fase` saíam como
`interact` desde a 1.0.2 e nunca apareceram na aba, até `startLevel` emitir o par. Os
dois importam porque sair e reiniciar no meio da fase deixam a tentativa sem `complete`
nem `fail`, e a Poki conta as duas como "Left". `dica-auto` é só `visible`: conta
quantas vezes a dica automática acendeu, ou seja, quanta gente travou. `voltar-jogada`
é o par do vídeo de voltar uma jogada, e o `rewind` das fases de ensino (ação própria,
aba Other) conta quantas vezes o hexágono caiu onde perder não existe.

**O ouvinte de `bindTelemetriaUi()` é de captura**, e isso importa: ele roda antes do
`onclick` do botão. Na fase de bolha ele rodava depois, e nos botões de vídeo e no
"repetir" o handler já tinha chamado `commercialBreak`/`rewardedBreak`, que ligam
`inBreak` na hora — e `poki.measure` descarta evento dentro de intervalo. A 1.0.7
inteira mostrou 0% de interação nesses botões por isso. Os botões de compra da loja
(`comprar-skin`, `equipar-skin`, `comprar-melhoria`, `comprar-impulso`) ganharam o par
`visible` (`ofertasDaLoja`), sem o qual o painel nem os listava.

O prêmio de mundo sai como `premio / mundo-N / visible` na revelação e
`premio / skin-<id>` (ou `melhoria-<id>`, `moedas-<motivo>`) com a ação `ganho`, que cai
na aba Other. Os dois saem síncronos, antes da troca: o intervalo comercial vem logo
depois da revelação. O `interact` de quem adiantava o prêmio com um toque saiu na 1.0.15
com o tempo fixo. O hexágono
comprado pelas moedas sai como `premio / desbloqueio / visible` e
`premio / desbloqueio-<id> / ganho`, e a chuva como `chuva / mundo-N / visible` ao
abrir. Os marcos de tempo de sessão (`MARCOS_MIN` em `main.js`)
saem como `tempo / min-N / visible` aos 1, 2, 3, 5, 7, 10 e 15 minutos de aba visível
desde o fim do carregamento, uma vez cada; o marco que cair num intervalo comercial
espera o fim dele. O primeiro toque das fases 1 a 3 sai como `level / N / tap1`.

Os **nomes** do mapa mudam com mais cuidado que os ids: um nome trocado quebra a série
histórica do relatório. O mesmo nome em telas diferentes é de propósito onde a ação é a
mesma — sair da fase pelo HUD, pela pausa ou pelo cartão é a mesma decisão do jogador, e
separar em três linhas só diluiria o número.

### O que `tools/verify-build.mjs` reprova

Reflete a QA da Poki e roda sobre `dist/`:

- qualquer URL externa que não seja `game-cdn.poki.com` (nada de fontes do Google, CDN
  de biblioteca, nenhuma nova dependência de rede);
- `console.log` sobrando em qualquer JS do build;
- source map publicado, `setDebug(true)`, link de saída, `viewport-fit=cover` ausente;
- não carregar com bloqueador de anúncios ativo ou com `localStorage` lançando exceção
  — `core/storage.js` é o único módulo que toca `localStorage` e já cai para memória;
- canvas não cobrir a janela em 640x360, 836x470 e 1031x580;
- build acima de 5 MB comprimido.

No build do app (`DIST_DIR=dist-app`, reconhecido pelo plugin da AdMob registrado no
bundle) ele cobra também: nada da Poki, nenhuma URL nem script externo, e com
`EXIGE_PRODUCAO=1` nenhuma unidade de anúncio de teste e as reais preenchidas. No build
da Poki, que nada do app nem da CrazyGames entrou. No da CrazyGames (`DIST_DIR=dist-crazy`,
reconhecido pelo SDK v3 no HTML), que o único script externo é o deles, sem nada da Poki
nem do app, e no máximo 1.500 arquivos. No da Wavedash (`DIST_DIR=dist-wavedash`), também nome de
outro portal em qualquer arquivo, import ou arquivo referenciado que falte, caminho absoluto, `index.html`
fora da raiz e a falta de `Wavedash.init(` e de `updateLoadProgressZeroToOne` no JS. No da itch.io
(`DIST_DIR=dist-itch`), a mesma guarda de marcas (com a Wavedash na lista), nada da Wavedash (SDK, pacotes de
moedas, nuvem), a regra que esconde os botões de vídeo e nenhum `localStorage.clear()`. `CDP_PORT` troca a porta
de depuração (padrão 9555).

`window.__game` e `window.__audio` são expostos no fim de `main.js` só para essa
automação, e **só em `127.0.0.1`/`localhost`**: a Poki pede *"remove all development
tools, debug code, and testing artifacts before publication"*, e publicado o `__game`
deixava qualquer jogador abrir o console e chamar `startLevel(100)`. Toda ferramenta de
`tools/` serve o jogo em 127.0.0.1; `playsweep.mjs` depende deles.

### Desktop

A roda do mouse é barrada em `core/input.js` para a página não andar dentro do frame da
Poki — mas **passa quando há lista rolável sob o ponteiro** (`rolavelSob`). Sem essa
exceção o mapa e a loja ficavam presos no desktop: sem dedo para arrastar, a roda é a
única forma de rolar a fita de fases. `ctrl+roda` continua barrado sempre, que é o zoom
do navegador.

A barra de rolagem da fita é escondida no celular e **visível onde o ponteiro é fino**
(`@media (pointer: fine)`): no desktop ela é a única pista de que há mais mundos abaixo.

**A câmera mira célula de 30 px com mouse e de 56 px com dedo** (`CELULA_MOUSE_PX` e
`CELULA_DEDO_PX` em `game/scene.js`, lidos por `Camera.fit`; o teto de linhas visíveis
sobe de 13 para 24 junto). Quem decide é `hasFinePointer()` (`core/viewport.js`): o
ponteiro **principal**, e não `isTouchDevice()`, que marca como toque qualquer notebook
com tela sensível. Com 56 px em todo aparelho, a janela da Poki de 836x470 mostrava
6 m de uma cena de 12 na fase 1, e a de 1031x580 mostrava 8. A câmera abre no topo,
então o pedestal — o objetivo — começava fora da tela, e o texto da fase 1 só dizia
"toque nas peças". Na 1.0.3, 18% dos jogadores de desktop saíram no meio da fase 1,
contra 5,6% no celular. Com 30 px a mesma janela mostra 11 m, e a de 1031x580, 15. A
fase 1 também passou a dizer o objetivo antes do gesto (`showTutorial`).

**No desktop deitado o HUD vai para as laterais** (`hudLateral` em `core/viewport.js`:
ponteiro fino e janela pelo menos uma vez e meia mais larga que alta). A torre é de pé
e ocupa o meio da moldura da Poki; sobravam duas faixas vazias dos lados enquanto a
fileira do HUD e a sombra dela comiam o topo da cena, e a câmera reservava 72 px em
cima e 58 embaixo. Agora o nome da fase, a fita do mundo e as estrelas ficam no canto
esquerdo, moedas e pausa no direito, o cartão de tutorial na faixa da direita e o
reiniciar no canto de baixo, e a câmera reserva só 14 e 10 px (`HUD_LATERAL_TOP` e
`HUD_LATERAL_BOTTOM`). Quem aplica é `aplicaHud()` em `main.js`, em `startLevel`, ao
voltar para a tela de jogo e no `resize`: grava `data-hud="lateral"` no root, que a
folha lê, e passa `lateral` a `scene.setInsets()`, que pula o ajuste de paisagem baixa
— senão o piso de 58 px do rodapé, que existe para o cartão de tutorial, voltava. A fase
1 sai com célula de 37 px e a cena inteira na janela de 836x470 (antes 30 px e a base
cortada) e com 46 px na de 1031x580 (antes 37,5); torre alta continua em 30 px, com
umas três linhas e meia a mais na tela. É experimento: no Web Fit Test da 1.0.7 o
desktop era 32% dos jogadores novos, com o funil ~35% pior que o do celular, e 24% não
concluíam a fase 1. Celular e tablet, em pé ou deitados, ficam como estavam.

**A 1.0.10 não mexeu no desktop** (dois Player Fit Tests: a fase 1 ainda perdia 26%
contra 10% no celular, e a média aparada empatou com a 1.0.9 em ~220 s): o problema não
era a área de jogo. A 1.0.11 ataca quem nunca chega a clicar. Nas fases do roteiro a
dica com a mão vem em 0,6 s no desktop (`DICA_ROTEIRO_DESKTOP_S`), e não depois de
2,5 s parado. O cartão do objetivo fica em cima da torre (`.tut.perto`), e não na faixa
da direita. O cursor vira mãozinha sobre peça clicável (`GameScene.handleMove`). O
primeiro toque das fases 1 a 3 sai como `measure('level', N, 'tap1')`, na aba Other,
para o funil separar "começou e não tocou" de "tocou e saiu".

**A 1.0.16 cuida do primeiro clique.** O áudio só destravava no pointerup, então o clique
e a quebra do primeiro toque do desktop saíam **mudos**: agora o pointerdown do mouse já é
gesto (`core/input.js`), o `ready` do áudio aceita agendar enquanto o `resume()` responde
e o destravamento tenta a cada gesto até o contexto rodar (o `audiocheck` confere num
Chrome sem a flag de autoplay). Na fase 1 do desktop o cartão diz "Clique numa peça" e
**fica até o primeiro toque**, em vez de sumir aos 6,8 s; com 4 s parado antes do primeiro
toque a mão cresce de 40 para ~64 px e o realce da peça engrossa e acelera
(`GameScene.chamariz`). O hover, a mãozinha e a folga do dedo vão pelo `pointerType` do
evento, e não por `isTouchDevice()`, que marcava notebook com tela sensível como dedo.
`entrada / mouse / visible` sai no primeiro movimento do mouse sobre a cena e `interact` no
primeiro toque depois dele: dentro dos que nunca clicam, separa quem nem mexeu de quem
olhou e não entendeu.

**A dica acende sozinha quando o jogador para** (`Session.autoHintAfter`, desligada por
padrão para o validador): 2,5 s na fase 1 — com a mão tocando a peça até a fase 3 —, 6 s até a
fase 15 e 1,2 s no recomeço de uma derrota. Ela espera a torre parar, menos sobre
pedestal que balança, onde as peças nunca repousam e ela vem três segundos depois. A
única dica da 1.0.3 era um vídeo depois de duas derrotas: zero cliques em 135 partidas
que a viram, e de novo zero em 79 na 1.0.4, já com a dica automática ao lado. O vídeo
saiu na 1.0.6; depois de duas derrotas sobra só "reiniciar" no rodapé.

**A dica simula em silêncio.** `requestHint()` roda o solucionador sobre o mundo
**real**: `planAhead` destrói até nove candidatas, simula e volta com `restore()`. Com
`onDestroy` e `onImpact` ligados, cada candidata soltava estilhaço, som de quebra e
tremor de câmera — uma explosão sem peça quebrada a cada ~8,5 s com o jogador parado —,
e o `Session._onDestroy` ainda contava essas peças no combo. Por isso `choosePiece`
(`game/solver.js`) desliga os dois callbacks durante a escolha e os devolve num
`finally`. Eles não mexem em física, então a peça escolhida é a mesma e as seeds
assadas continuam valendo. Custo que ficou: uma dica leva de 46 a 85 ms síncronos
(medido em Node), mas cai com a torre parada.

**No celular, o HUD da fase só recebe toque pelo que está na exceção de `.screen.pass`**
(`ui/game.css`). A tela de jogo desliga `pointer-events` dos filhos para o toque chegar
ao canvas, e o `none` é herdado: quando voltar e pausar viraram `.iconbtn` sem entrar
na lista, o toque passou a atravessar os dois e o jogador de celular ficou sem saída da
fase — no desktop Esc e Espaço escondiam o defeito. Controle novo no `#s-game` entra na
lista. O `.iconbtn` desenha 34 px e pega toque em 44 (um `::before` com `inset: -5px`).

**Os menus andam pelo teclado** (`onKey` em `main.js`). A Poki pede *"WASD or arrows
through menus, space or return for the primary button"*: setas e WASD levam o foco ao
botão mais próximo naquela direção — o desvio lateral medido entre as **caixas**, não
entre os centros, senão a seta pulava a fileira dos dois vídeos do cartão de derrota —,
Enter e Espaço acionam o botão focado ou, sem foco, o principal da tela
(`TECLA_PRINCIPAL`; no mapa, o nó atual), e Esc volta (`TECLA_VOLTA`). Na fase, Esc e
Espaço continuam pausando. Tecla segurada só repete para andar: Espaço segurado na fase
alternava pausa e volta sem parar. O `input.js` barra o Enter padrão, senão um botão
focado disparava duas vezes. O anel de foco é `:focus-visible`, então toque e clique
continuam sem ele.

**Tablet é celular, mesmo com trackpad** (`isTablet()` em `core/viewport.js`, que faz
`hasFinePointer()` responder falso). A Poki pede *"automatically force mobile control
schemes on tablet devices"*; um iPad com teclado informa ponteiro principal fino e caía
na câmera do desktop, de peças pequenas para o dedo. O iPadOS se apresenta como Mac, e a
pista que sobra é o toque múltiplo num "Macintosh".

Em tela larga (`min-width: 760px` e paisagem) a faixa de cima da home vale a **tela
inteira**, não os 430px da coluna: moedas e engrenagem vão para os cantos, que
é onde se procura por eles. O resto da home continua na coluna, e a logo continua
seguindo a regra de paisagem baixa — em 16:9 ela sozinha cobre a torre.
