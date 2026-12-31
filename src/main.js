/**
 * Hexa Drop - controlador do jogo.
 *
 * Este arquivo e o unico lugar que decide telas, progressao e quando falar com
 * o Poki SDK. A fisica, o desenho e as regras de fase vivem em modulos proprios
 * e sao os mesmos usados pelos prototipos.
 */

import { GameScene } from './game/scene.js';
import { createSession } from './game/session.js';
import {
  levelConfig, LEVEL_COUNT, WORLD_COUNT, worldOf, worldStart, worldSize,
} from './game/levelgen.js';
import { LEVELS } from './game/levels.gen.js';
import { faseDeOrigem } from './game/alem.js';
import { variantesPermitidas, PRIMEIRA_FASE, mundoDeEstreia } from './game/regras.js';
import { regraIcon } from './render/regras.js';
import { Progress } from './game/progress.js';
import {
  UPGRADES, BOOSTS, gateStars, xpForRank, skin as getSkin, BONUS_COINS_PER_PIECE,
  CHUVA_COINS_PER_PIECE, WORLD_PRIZES, worldPrize, notaDaJogada, BONUS_PERFEITA,
} from './game/content.js';
import { THEMES } from './render/themes.js';
import { applyUiTheme } from './render/uitheme.js';
import {
  desenhar as desenharTransicao, desenharBranco, tempos as temposDaTransicao, temposDoMundo, soco, entrada,
  pontoDasMoedas, PREMIO_INI, PREMIO_DUR,
} from './render/transicoes.js';
import { brilhoDaSkin } from './render/sprites.js';
import { roundRect } from './render/draw2d.js';
import { paintHexModel, hexPath } from './render/hexmodels.js';
import { material as getMaterial } from './physics/materials.js';
import { audio } from './core/audio.js';
import { plataforma } from '@plataforma';
import { PLATAFORMA, COM_ANUNCIOS, NO_APP, COM_PACOTES, VIDEO_NA_HORA, SEM_CARENCIA } from './core/platform.js';
import { t, getLang, setLang, LANGS, LANG_NAMES, onLangChange, textosDosPacotes } from './core/i18n.js';
import { PACOTES, pacote, creditaCompra, estornaCompra, zeraGuardandoCompras } from './game/pacotes.js';
import { load, save, isPersistent } from './core/storage.js';
import { Rng } from './core/rng.js';
import { hudLateral, hasFinePointer } from './core/viewport.js';

/** Nome e dica, no i18n, das mecanicas que estreiam sem ser material. */
const HAZARD_TEXT = {
  swing: ['hazardSwing', 'hintSwing'],
  wind: ['hazardWind', 'hintWind'],
};

/** Nome e dica das regras de fase (game/regras.js), e o motivo da derrota. */
const REGRA_TEXT = {
  joia: ['regraJoia', 'dicaJoia', 'motivoJoia'],
  cadeado: ['regraCadeado', 'dicaCadeado', ''],
  dourado: ['regraDourado', 'dicaDourado', 'motivoDourado'],
};

/**
 * Icone de estreia das mecanicas que nao sao peca: o pedestal que balanca
 * (barra com setas para os dois lados) e o vento (tres rajadas).
 * @param {string} id
 * @returns {HTMLCanvasElement}
 */
function hazardIcon(id) {
  const lado = 40;
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const cv = document.createElement('canvas');
  cv.width = Math.round(lado * dpr);
  cv.height = Math.round(lado * dpr);
  cv.className = 'tut-ico';
  const ctx = cv.getContext('2d');
  if (!ctx) return cv;
  // O desenho abaixo e feito numa grade de 36.
  ctx.scale((dpr * lado) / 36, (dpr * lado) / 36);
  ctx.strokeStyle = '#ffffff';
  ctx.fillStyle = '#ffffff';
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.lineWidth = 3;
  if (id === 'swing') {
    roundRect(ctx, 9, 20, 18, 7, 2);
    ctx.fill();
    for (const s of [-1, 1]) {
      const x = 18 + s * 14;
      ctx.beginPath();
      ctx.moveTo(18 + s * 4, 12);
      ctx.lineTo(x, 12);
      ctx.moveTo(x - s * 4, 8);
      ctx.lineTo(x, 12);
      ctx.lineTo(x - s * 4, 16);
      ctx.stroke();
    }
  } else {
    for (const [y, a, b] of [[10, 5, 27], [18, 9, 31], [26, 5, 23]]) {
      ctx.beginPath();
      ctx.moveTo(a, y);
      ctx.bezierCurveTo(a + (b - a) * 0.35, y - 4, a + (b - a) * 0.65, y + 4, b, y);
      ctx.stroke();
    }
  }
  return cv;
}

/**
 * Nome de uma skin no idioma do jogador. A edicao de ouro e "<nome> de ouro"
 * montado pelo i18n (`skinOuro`), e nao uma chave por skin: em cada lingua a
 * forma muda ("Altin {0}" no turco, "{0} (Gold)" no alemao).
 * @param {*} s Skin
 * @returns {string}
 */
function nomeDaSkin(s) {
  if (s && s.ouroDe) return t('skinOuro', t(getSkin(s.ouroDe).nameKey));
  return t(s.nameKey);
}

/** Margens que a HUD de jogo reserva no enquadramento da cena. */
const GAME_INSET_TOP = 108;
const GAME_INSET_BOTTOM = 40;

/**
 * As mesmas margens com o HUD nas laterais (`hudLateral` em core/viewport.js):
 * so o respiro da borda. Na moldura de 836x470 da Poki a fase 1 sai com celula
 * de 37 px e a cena inteira na tela, contra 30 px e a base cortada com a
 * fileira em cima; na de 1031x580, 46 px contra 37,5.
 */
const HUD_LATERAL_TOP = 14;
const HUD_LATERAL_BOTTOM = 10;

/**
 * Fases vencidas antes do primeiro intervalo comercial.
 *
 * A frequencia dos intervalos e da Poki, mas o comeco do jogo e nosso. Com o
 * intervalo liberado desde a fase 1, o anuncio chegava justo quando o jogador
 * ainda decidia se o jogo valia a pena - e era ali que ele saia. Conta o
 * progresso salvo, nao a sessao: quem volta ja passou dessa decisao.
 *
 * No California Games ela nao existe (`SEM_CARENCIA`): a documentacao da
 * PlataformaSDK pede o intervalo em todo ponto natural, e o portal ja segura os
 * primeiros 30 s de gameplay e a frequencia.
 */
const FASES_SEM_INTERVALO = SEM_CARENCIA ? 0 : 5;

/**
 * Nome do mundo no idioma do jogador. O `label` de themes.js e so o nome
 * interno, em portugues: era ele que aparecia no HUD, na pausa e no mapa para
 * qualquer idioma.
 * @param {string} id
 * @returns {string}
 */
const themeLabel = (id) => t('theme' + id[0].toUpperCase() + id.slice(1));

/** Botao que Enter/Espaco aciona sem foco, por tela. O mapa usa o no atual. */
const TECLA_PRINCIPAL = {
  home: 'btnPlay',
  win: 'winNext',
  lose: 'loseRetry',
  pause: 'pauseResume',
  settings: 'setClose',
};

/** Botao que Esc aciona, por tela. Nos cartoes de fim de fase Esc nao faz nada. */
const TECLA_VOLTA = {
  map: 'mapBack',
  shop: 'shopBack',
  settings: 'setClose',
  pause: 'pauseResume',
};

/** Setas e WASD, como vetor de tela (y cresce para baixo). */
const DIRECOES = {
  ArrowUp: [0, -1],
  KeyW: [0, -1],
  ArrowDown: [0, 1],
  KeyS: [0, 1],
  ArrowLeft: [-1, 0],
  KeyA: [-1, 0],
  ArrowRight: [1, 0],
  KeyD: [1, 0],
};

/**
 * Botao que existe na tela agora: visivel, com tamanho e habilitado.
 * @param {HTMLElement} el
 * @returns {boolean}
 */
function acionavel(el) {
  if (/** @type {HTMLButtonElement} */ (el).disabled || el.hidden || el.offsetParent === null) return false;
  const r = el.getBoundingClientRect();
  return r.width > 0 && r.height > 0;
}

/**
 * Botoes que viram Interaction Event na Poki, por id do elemento.
 *
 * Os nomes sao os do painel, entao mudam com mais cuidado do que os ids: um
 * nome trocado quebra a serie historica do relatorio. Nada de `/` nem `^`,
 * que a Poki reserva para separar os campos - `plataforma.measure` ja limpa, mas o
 * nome tambem nao deve precisar.
 *
 * O mesmo nome em telas diferentes e de proposito onde a acao e a mesma: sair
 * da fase pelo HUD, pela pausa ou pelo cartao e a mesma decisao do jogador, e
 * separar em tres linhas so diluiria o numero.
 *
 * @type {Record<string, string>}
 */
const EVENTOS_UI = {
  // tela inicial
  btnPlay: 'jogar',
  btnMap: 'mapa',
  btnShop: 'loja',
  btnSettings: 'ajustes',
  // durante a fase
  gameBack: 'sair-da-fase',
  gamePause: 'pausa',
  gameRestart: 'reiniciar',
  pauseResume: 'continuar',
  pauseRestart: 'reiniciar',
  pauseHome: 'sair-da-fase',
  // fim de fase
  winNext: 'proxima',
  winRetry: 'repetir',
  winHome: 'sair-da-fase',
  winDouble: 'dobrar-premio',
  loseRetry: 'repetir',
  loseShuffle: 'embaralhar',
  loseSkip: 'pular-fase',
  loseRevive: 'voltar-jogada',
  loseHome: 'sair-da-fase',
  // mapa e loja
  mapHere: 'onde-estou',
  btnDaily: 'bonus-diario',
  tabSkins: 'aba-skins',
  tabUpgrades: 'aba-melhorias',
  tabBoosts: 'aba-impulsos',
  // so no app
  setNoAds: 'remover-anuncios',
  setRestore: 'restaurar-compras',
  setPrivacy: 'privacidade',
};

/**
 * O fim de fase e a transicao do stringcut (render/transicoes.js): o grito, as
 * estrelas, a rajada da sobra da torre e o corte para a fase seguinte aos 2,3
 * s, com tempo fixo - o toque nao adianta nada, como la. No fim de mundo a
 * revelacao do premio ocupa PREMIO_DUR (2,2 s) no meio dela, tambem fixa.
 *
 * A revelacao ocupa o centro da tela, mas nao e cartao: nao tem botao. A licao
 * medida e que o fluxo continuo nao perde jogador e a parada perde - o cartao
 * de fim de mundo custou 15% na passagem da fase 20 para a 21.
 */


/**
 * Marcos de tempo de sessao, em minutos de aba visivel desde o fim do
 * carregamento: cada um sai uma vez como `tempo / min-N / visible`.
 *
 * A lista de duracoes do Player Fit Test nao diz o aparelho, e a mistura muda
 * de um teste para outro - a 1.0.10 teve 28% de desktop e a 1.0.11, 43% -,
 * entao a media de duas versoes nao se comparava. Com os marcos, o painel conta
 * quantas partidas chegam a cada minuto com o filtro de aparelho e de usuario
 * novo: a curva de sobrevivencia por aparelho, que e o que se compara.
 */
const MARCOS_MIN = [1, 2, 3, 5, 7, 10, 15];
/** Quando o hexagono troca de skin na cena, depois de a revelacao entrar. */
const PRIZE_SWAP_MS = 120;
/** No maximo uma moeda voando por peca estourada, e estas no total por fase. */
const MOEDAS_DA_RAJADA = 12;

/**
 * Derrota sem parada: quanto tempo o selo "Quase!" fica sobre a cena antes do
 * corte, e quantas derrotas seguidas na mesma fase recomecam sozinhas antes de
 * o cartao de derrota voltar.
 *
 * Na 1.0.3 o cartao de derrota era a unica parada em tela cheia que sobrava no
 * jogo, e 61% das partidas passaram por ele. Cerca de 36% de quem perde uma
 * fase desistia dela - metade de toda a perda das dez primeiras fases veio logo
 * depois de uma derrota. E a mesma conta que tirou o cartao de vitoria: a
 * parada perde jogador, o fluxo nao.
 *
 * As duas primeiras derrotas seguidas repetem o layout
 * (`RETRIES_MESMO_LAYOUT`); a terceira e a quarta trocam de variante sozinhas;
 * so a quinta abre o cartao, onde moram pular fase e voltar uma jogada. Na
 * 1.0.4 o cartao abria ja na terceira, e mais da metade de quem o viu saiu sem
 * tocar em nada - e quem tocou escolheu mais "embaralhar" (22%) que "repetir"
 * (19%). Tres derrotas no mesmo layout pedem outro layout, nao uma parada.
 */
const FLOW_RETRY_MS = 900;
const RETRIES_SEM_CARTAO = 4;
const RETRIES_MESMO_LAYOUT = 2;

/**
 * Dica automatica (`Session.autoHintAfter`): segundos parado ate a peca segura
 * acender sozinha.
 *
 * Na fase 1 ela faz o papel da mao que o tutorial nunca teve. Da 2 a
 * `DICA_AUTO_ATE_FASE` ela espera o jogador travar de verdade. E no recomeco
 * de uma derrota ela vem logo: quem acabou de perder e quem mais precisa dela.
 */
const DICA_AUTO_FASE1_S = 2.5;
/**
 * No desktop a dica das fases do roteiro (com a mao) vem logo. Ali a fase 1
 * perdia 26% dos jogadores contra 10% no celular, quase todos antes do primeiro
 * clique: esperar 2,5 s parado era esperar demais por quem so estava olhando.
 */
const DICA_ROTEIRO_DESKTOP_S = 0.6;
const DICA_AUTO_S = 6;
const DICA_AUTO_ATE_FASE = 15;
const DICA_NO_RECOMECO_S = 1.2;

/**
 * Quedas que voltam uma jogada (Session.rewind) em vez de encerrar a fase.
 *
 * No trecho de ensino inteiro, ate a ultima estreia de material
 * (`worldStart(2)`, a fase 10), perder nao existe: toda queda volta.
 *
 * A Poki: "A safe beginner environment. [...] In Subway Surfers, players can't
 * die during onboarding; they just try again until it clicks." Na 1.0.3 a
 * derrota ficou entre 18% e 28% em cada uma das sete primeiras fases, e cerca
 * de 36% de quem perdia desistia ali mesmo. O recomeco automatico da 1.0.4 ja
 * tirava a tela, mas ainda jogava fora a fase inteira; voltar uma jogada
 * guarda o que o jogador ja tinha feito.
 *
 * Na 1.0.5 eram so as tres do roteiro. Na 1.0.4 as fases 4 a 10 ainda perdiam
 * de 20% a 36% das tentativas, e a 7 (bomba e espuma) e a 9 (TNT) levaram 19% e
 * 26% dos jogadores: cada uma estreia uma peca, e e justo na estreia que o
 * jogador ainda nao sabe o que ela faz.
 *
 * Depois do ensino a derrota nao chega de uma vez: e uma rampa. Ate a 1.0.9 a
 * fase 11 juntava quatro mudancas - a primeira derrota possivel, a estreia do
 * pedestal que balanca, o pedestal caindo de 1,45 para 1,1 e menos barras -, e
 * foi a fase que mais perdeu jogador depois da primeira: 18% no publico real
 * do Web Fit Test da 1.0.7 e 23% no Player Fit Test da 1.0.9, contra ~10% nas
 * fases 2 a 10; de 43% a 57% perdiam a fase ao menos uma vez. E a "sudden
 * wall" que a Poki manda evitar. Agora o mundo 3 ainda volta uma jogada nas
 * duas primeiras quedas de cada tentativa, o mundo 4 na primeira, e so do
 * mundo 5 em diante toda queda perde.
 *
 * Cada linha e [ultima fase do trecho, voltas por tentativa].
 * @type {[number, number][]}
 */
const VOLTAS_POR_FASE = [
  [worldStart(2), Infinity],
  [worldStart(3), 2],
  [worldStart(4), 1],
];

/**
 * Quantas quedas de uma tentativa voltam uma jogada antes de a seguinte perder.
 * @param {number} level base 1
 * @returns {number}
 */
function voltasNaFase(level) {
  for (const [ate, voltas] of VOLTAS_POR_FASE) if (level <= ate) return voltas;
  return 0;
}

/**
 * Fases em que a dica automatica vem com a mao tocando a peca: as tres do
 * roteiro de ensino (`PRIMEIRAS_FASES` em levelgen.js). Dali em diante o gesto
 * ja foi aprendido.
 */
const FASES_COM_MAO = 3;

/**
 * Nos portais, a volta da aba deixa a tela de pausa este tempo na tela antes
 * de retomar sozinha: a pausa se ve, e o jogador se situa.
 */
const VOLTA_DA_ABA_MS = 800;

/** Trilha sonora por tema. */
const MUSIC = {
  puzzle: { scale: [0, 2, 4, 7, 9], root: 2, bpm: 112, type: 'triangle', bass: 'sine', pad: 'triangle', motif: [0, 2, 4, 1] },
  neon: { scale: [0, 3, 5, 7, 10], root: -5, bpm: 104, type: 'sawtooth', bass: 'square', pad: 'sawtooth', motif: [0, 3, 1, 4] },
  futuristic: { scale: [0, 2, 3, 7, 9], root: -7, bpm: 96, type: 'square', bass: 'triangle', pad: 'triangle', motif: [0, 4, 2, 1] },
  rustic: { scale: [0, 2, 4, 7, 9], root: -9, bpm: 84, type: 'triangle', bass: 'sine', pad: 'sine', motif: [0, 1, 3, 2], hat: false },
  classic: { scale: [0, 2, 4, 7, 11], root: -4, bpm: 92, type: 'sine', bass: 'sine', pad: 'sine', motif: [0, 2, 4, 3] },
  candy: { scale: [0, 2, 4, 7, 9], root: 0, bpm: 118, type: 'triangle', bass: 'sine', pad: 'triangle', motif: [0, 2, 5, 3] },
  ice: { scale: [0, 2, 3, 7, 10], root: -2, bpm: 76, type: 'sine', bass: 'triangle', pad: 'sine', motif: [0, 4, 1, 5], hat: false },
  lava: { scale: [0, 1, 5, 7, 8], root: -12, bpm: 88, type: 'sawtooth', bass: 'square', pad: 'square', motif: [0, 1, 4, 2] },
  paper: { scale: [0, 2, 5, 7, 9], root: -7, bpm: 100, type: 'triangle', bass: 'triangle', pad: 'sine', motif: [0, 3, 2, 4], hat: false },
};

/**
 * Trilha da tela inicial.
 *
 * Nao e a de nenhum mundo. Antes a home herdava a musica do mundo em cartaz, e
 * deslizar o carrossel trocava a trilha: a identidade sonora do jogo dependia
 * de onde o jogador tinha parado. Com tema proprio, a home soa sempre igual e
 * entrar numa fase passa a ter uma troca que se percebe.
 */
const MAIN_THEME = {
  scale: [0, 2, 4, 7, 9],
  root: -3,
  bpm: 88,
  type: 'triangle',
  bass: 'sine',
  pad: 'triangle',
  motif: [0, 2, 4, 1],
};

const $ = (/** @type {string} */ id) => /** @type {HTMLElement} */ (document.getElementById(id));

class Game {
  constructor() {
    this.progress = new Progress();
    /**
     * Fluxo continuo entre fases. A automacao desliga: com o cartao de volta,
     * o playsweep mede uma fase por vez em vez de correr atras do avanco.
     */
    this.flowLevels = true;
    /**
     * Como o portal pausou o jogo (pausaDoPortal): 'tela' (a de pausa), 'laco'
     * (congelado fora de fase) ou '' (nao pausou).
     */
    this.pausaPortal = '';
    /** A aba escondida pausou a fase (pausaDaAba): ela retoma sozinha na volta. */
    this.pausaAba = false;
    /**
     * Regras de fase (game/regras.js). A automacao que precisa da fase como o
     * gerador a validou - thumbnail, sondagens - desliga.
     */
    this.regrasLigadas = true;
    /** @type {number[]} variantes que a fase em cartaz pode sortear */
    this.variantesPermitidas = [];
    /** O cartao "Clique numa peca" fica ate o primeiro toque. */
    this.tutAteTocar = false;
    /** O mouse ja andou sobre a cena antes do primeiro toque, neste carregamento. */
    this.mouseVisto = false;
    this.mouseContado = false;
    /**
     * Ofertas ja contadas como vistas na tela em cartaz. Zerado a cada
     * `show()`, para que um botao de video valha uma impressao por abertura de
     * tela e nao uma por vez que alguem olhe para ele.
     * @type {Set<string>}
     */
    this._ofertasVistas = new Set();
    /** Temporizador do selo de recompensa; zero quando nao ha transicao. */
    this.flowTimer = 0;
    /** Temporizador que esconde o selo "Quase!" da volta de jogada. */
    this.rewindTimer = 0;
    /** @type {(()=>void)|null} passo agendado do fluxo, que o toque pode adiantar */
    this.flowNext = null;
    /** Quando o selo entrou, em performance.now(). */
    this.flowShownAt = 0;
    /** true entre a troca da transicao (ou o fim do selo) e a fase seguinte estar no ar. */
    this.advancing = false;
    /**
     * Transicao de fim de fase em curso (render/transicoes.js); null fora dela.
     * Continua de pe depois da troca, enquanto o confete cai e a varredura do
     * fim de mundo sai de cima da fase nova.
     * @type {*}
     */
    this.trans = null;
    /** Segundos desde que a fase entrou pela transicao (zoom e lavado); -1 sem entrada. */
    this.entradaT = -1;
    /** O ultimo grito mostrado, para o sorteio nao repetir. */
    this.ultimoGrito = '';
    /** Quando tocou o ultimo estouro da rajada, em performance.now(). */
    this.ultimoPop = 0;
    /** Temporizador do cartao de derrota; zero quando nao ha cartao a caminho. */
    this.loseTimer = 0;
    /** A proxima fase a carregar e o recomeco de uma derrota: a dica vem logo. */
    this.hintOnStart = false;
    this.rng = new Rng(Date.now() & 0x7fffffff);
    this.canvas = /** @type {HTMLCanvasElement} */ ($('game'));
    this.scene = new GameScene(this.canvas, { topInset: GAME_INSET_TOP, bottomInset: GAME_INSET_BOTTOM });
    /** @type {string} */
    this.screen = '';
    // Quem ja venceu a 100 volta para o depois dela, e nao para a 100.
    this.level = this.progress.data.alem > LEVEL_COUNT ? this.progress.data.alem : Math.min(LEVEL_COUNT, this.progress.data.unlocked);
    /** De onde vem a fase em cartaz: mundo exibido, tema e layout de origem. */
    this.origem = faseDeOrigem(this.level);
    this.lossStreak = 0;
    this.lastResult = null;
    /** Vitoria esperando o fim da celebracao para ser gravada. */
    /** @type {{stars:number, won:boolean}|null} */
    this.pendingWin = null;
    this.quality = load('quality', 'auto');
    this.shopTab = 'skins';
    this.toastTimer = 0;
    this.tutTimer = 0;
    this.homeWorld = this.homeSlotOf(this.level);
    this.homeSwiped = false;
    /** @type {IntersectionObserver|null} Vigia qual mundo esta na tela no mapa. */
    this._mapObs = null;
  }

  // ---------------------------------------------------------------- boot

  async boot() {
    this.bindUi();
    this.applyLang();
    this.applyQuality();
    // O grito da vitoria e desenhado no canvas com a Fredoka (ui/fontes): sem
    // pedir antes, o primeiro grito sairia na fonte do sistema, porque o canvas
    // nao espera fonte nenhuma carregar.
    if (document.fonts && document.fonts.load) document.fonts.load('700 80px Fredoka').catch(() => {});
    // A folha de estilo esconde os botoes de video pela raiz: na versao lisa
    // nao existe video, e um botao que promete recompensa e nao entrega e pior
    // do que nao ter botao.
    document.documentElement.dataset.plataforma = PLATAFORMA;
    // A logo muda a altura da faixa de cima quando chega: sem reenquadrar, a
    // torre da home fica desalinhada ate o primeiro resize.
    const logo = /** @type {HTMLImageElement|null} */ (document.getElementById('homeLogo'));
    if (logo && !logo.complete) logo.addEventListener('load', () => this.fitHomeScene());

    plataforma.onAdStart = () => {
      // Na Poki e no app o silencio vem junto com a pausa. A CrazyGames pede o
      // silencio so quando o video comeca de fato (`onAdPlay`): pedido sem
      // anuncio para mostrar nao cala o jogo.
      if (!plataforma.silencioNoVideo) audio.muteForAd();
      this.scene.input.disable();
      this.scene.loop.pause();
    };
    plataforma.onAdPlay = () => audio.muteForAd();
    plataforma.onAdEnd = () => {
      audio.unmuteAfterAd();
      this.scene.input.enable();
      this.scene.loop.start();
      if (NO_APP) this.rearmaSom();
    };
    // So o app dispara estes (src/app/nativo.js); na Poki eles nunca chamam.
    plataforma.onAdLoading = (on) => this.veuDoVideo(on);
    plataforma.onSemVideo = () => this.toast(t('videoIndisponivel'));
    plataforma.onVoltar = () => this.voltar();
    plataforma.onSegundoPlano = () => this.segundoPlano();
    plataforma.onPrimeiroPlano = () => this.rearmaSom();
    // So a CrazyGames e os portais disparam: o mudo do site vence os botoes de som do jogo.
    plataforma.onSilencio = (mudo) => audio.setPlatformMute(mudo);
    // So os portais disparam (src/portais/): o site pausou ou devolveu o jogo, e
    // a aba sumiu ou voltou.
    plataforma.onPausaPortal = (pausado) => this.pausaDoPortal(pausado);
    plataforma.onAba = (escondida) => this.pausaDaAba(escondida);
    // So a Wavedash: o credito das compras de moedas fica pronto antes do fim
    // do carregamento, porque e dentro do init dela que chegam as pendentes.
    if (COM_PACOTES) ligaPacotes(this);

    $('loaderBar').style.width = '35%';
    await plataforma.init();
    $('loaderBar').style.width = '75%';
    if (plataforma.loja) {
      plataforma.loja.onMudou = () => {
        if (this.screen === 'settings') this.buildSettings();
        if (this.screen === 'shop') this.buildShop();
      };
    }
    if (NO_APP) this.vigiaSafeArea();

    // Cena de fundo da tela inicial: uma fase real rodando atras do menu. Quem
    // entra jogando nao passa por ela, e montar as duas seria montar a cena
    // duas vezes no carregamento, que e onde cada milissegundo e visivel.
    const entraJogando = this.progress.isNewcomer();
    if (!entraJogando) this.showAmbient();
    $('loaderBar').style.width = '100%';

    this.scene.start();
    // Quem chega pela primeira vez entra jogando, e a home so existe a partir
    // do momento em que ela tem para onde voltar.
    //
    // Medido no funil da Poki: de 719 partidas carregadas, 571 chegaram a
    // comecar a fase 1 - 21% viram o menu e foram embora sem tocar em nada,
    // quase tres vezes a perda de qualquer fase. Das quarenta gravacoes de
    // playtest, doze duram menos de trinta segundos, que e o tempo de ler a
    // tela e desistir. A home pedia que o jogador entendesse um carrossel de
    // quinze mundos, dois botoes secundarios, coracoes, moedas e patente antes
    // do primeiro toque de jogo.
    //
    // `gameLoadingFinished` vem ANTES de entrar na fase: `startLevel` dispara
    // `measure('level', 1, 'start')`, e um evento de progresso antes do fim do
    // carregamento inverte a ordem que o sdkcheck cobra.
    plataforma.gameLoadingFinished();
    this.informaProgresso();
    this.ligaMarcosDeTempo();
    if (entraJogando) this.startLevel(1);
    else this.show('home');
    // Quem ja jogava antes dos premios de mundo recebe, uma vez, os dos mundos
    // que ja concluiu. O toast diz quantos; o resto esta na loja.
    if (!entraJogando && this.progress.retroativos.length) {
      window.setTimeout(() => this.toast(t('prizesRetro', this.progress.retroativos.length)), 600);
      plataforma.measure('premio', 'retroativo', 'visible');
    }
    window.setTimeout(() => $('loader').classList.add('gone'), 260);

    onLangChange(() => {
      this.applyLang();
      this.refreshScreen();
    });
    this.scene.input.onKey((code) => this.onKey(code));
    this.scene.onTapAfterEnd = () => this.skipWait();
    // Toque recusado pela regra (joia, cadeado): o chip da regra
    // sacode, que e onde o jogador le por que.
    this.scene.onDenied = () => {
      const chip = $('gameRegra');
      chip.classList.remove('nao');
      void chip.offsetWidth;
      chip.classList.add('nao');
    };
    this.scene.onMouseAntes = () => {
      if (this.mouseVisto || this.screen !== 'game') return;
      this.mouseVisto = true;
      plataforma.measure('entrada', 'mouse', 'visible');
    };
    // A transicao de fim de fase anda no passo fixo da cena: o laco para no
    // intervalo comercial, e ela para junto, como no stringcut.
    this.scene.onUpdate = (dt) => this.passoTransicao(dt);
    this.scene.onOverlay = (ctx) => this.desenhaTransicao(ctx);
    this.scene.zoomFx = () => this.zoomTransicao();
    // O reenquadramento da home vem depois do refit da cena, senao mede o
    // layout antigo.
    window.addEventListener('resize', () => {
      window.requestAnimationFrame(() => {
        this.fitHomeScene();
        // Virar a janela ou arrastar a borda dela troca o HUD de lugar no meio
        // da fase.
        if (this.screen === 'game') this.aplicaHud();
      });
    });
  }

  /**
   * Conta o tempo de aba visivel e solta os marcos de `MARCOS_MIN`. O tempo de
   * um intervalo comercial conta - a Poki mede tempo na pagina -, mas o marco
   * que cair dentro dele espera o fim: `plataforma.measure` descarta evento ali.
   */
  ligaMarcosDeTempo() {
    /** Segundos de aba visivel. Publico para a automacao poder adiantar. */
    this.tempoVisivelS = 0;
    let proximo = 0;
    const timer = window.setInterval(() => {
      if (document.visibilityState === 'hidden') return;
      this.tempoVisivelS += 1;
      if (plataforma.inBreak) return;
      while (proximo < MARCOS_MIN.length && this.tempoVisivelS >= MARCOS_MIN[proximo] * 60) {
        plataforma.measure('tempo', `min-${MARCOS_MIN[proximo]}`, 'visible');
        proximo++;
      }
      if (proximo >= MARCOS_MIN.length) window.clearInterval(timer);
    }, 1000);
  }

  bindHomeSwipe() {
    const el = $('s-home');
    let x0 = 0;
    let y0 = 0;
    let armado = false;
    el.addEventListener('pointerdown', (e) => {
      // Sem a bandeira, apertar um botao guardava a origem do gesto anterior:
      // o pointerup do botao virava um deslize e trocava de mundo sozinho.
      armado = !(/** @type {HTMLElement} */ (e.target).closest('button'));
      x0 = e.clientX;
      y0 = e.clientY;
    });
    el.addEventListener('pointerup', (e) => {
      const valia = armado;
      armado = false;
      if (!valia || this.screen !== 'home') return;
      const dx = e.clientX - x0;
      const dy = e.clientY - y0;
      if (Math.abs(dx) < 56 || Math.abs(dx) < Math.abs(dy)) return;
      const dir = dx < 0 ? 1 : -1;
      let w = this.homeWorld + dir;
      const total = this.homeSlotCount();
      while (w >= 0 && w < total && !this.homeSlotOpen(w)) w += dir;
      if (w >= 0 && w < total) this.previewWorld(w);
    });
  }

  // -------------------------------------------------------------- telas

  /** @param {string} name */
  show(name) {
    // Sair da tela de jogo por qualquer caminho fecha o selo do fluxo, que
    // vive sobre a cena e nao sobre o menu, e devolve os botoes do HUD.
    if (name !== 'game') {
      this.liberaHud();
      this.hideFlowSeal();
    }
    // A folha de estilo precisa saber qual tela esta no ar: em paisagem baixa
    // a cena de fundo da home cede lugar para a logo.
    document.documentElement.dataset.tela = name;
    for (const el of document.querySelectorAll('.screen')) el.classList.remove('on');
    const el = document.getElementById('s-' + name);
    if (el) el.classList.add('on');
    this.screen = name;
    this._ofertasVistas.clear();
    // O ponto no botao da loja some quando ela e aberta.
    if (name === 'shop') this.progress.clearShopNews();
    if (name !== 'game') {
      // A fila de estreias reabriria o cartao por cima da tela seguinte.
      window.clearTimeout(this.tutTimer);
      const tut = $('tut');
      if (tut) tut.classList.add('hide');
    }
    this.refreshScreen();
    // O enquadramento da home depende da altura real do titulo e da pilha de
    // botoes, que so existe depois que a tela entra no layout.
    if (name === 'home') {
      window.requestAnimationFrame(() => this.fitHomeScene());
    }
    // A janela pode ter mudado de forma enquanto a pausa ou o cartao estavam
    // na frente; startLevel ja aplicou, e ai isto nao reenquadra nada.
    if (name === 'game') this.aplicaHud();
    // No mobile, afasta o botao flutuante da Poki da HUD do topo.
    plataforma.movePill(name === 'game' ? 0 : 0, name === 'game' ? 64 : 24);
  }

  /**
   * Enquadra a cena de fundo da home na faixa livre entre o titulo e os botoes.
   *
   * A home reserva faixas diferentes das do jogo: em cima o nome do jogo, em
   * baixo o mundo em cartaz, os botoes e o rodape de patente. Medir os blocos
   * de verdade, em vez de cravar numeros, e o que impede a torre de voltar a
   * ficar atras deles quando a tela muda de tamanho ou o idioma muda o texto.
   */
  fitHomeScene() {
    if (this.screen !== 'home') return;
    const topo = document.getElementById('homeTop');
    const base = document.getElementById('homeBase');
    if (!topo || !base) return;
    const rt = topo.getBoundingClientRect();
    const rb = base.getBoundingClientRect();
    if (rt.height <= 0 || rb.height <= 0) return;
    const alto = Math.round(rt.bottom + 14);
    const baixo = Math.round(window.innerHeight - rb.top + 18);
    this.scene.setInsets(Math.max(60, alto), Math.max(30, baixo), true);
  }

  refreshScreen() {
    const p = this.progress;
    const coins = String(p.data.coins);
    for (const id of ['homeCoins', 'mapCoins', 'shopCoins', 'gameCoins']) {
      const el = document.getElementById(id);
      if (el) el.textContent = coins;
    }
    $('homeRank').textContent = String(p.rank);
    $('homeStars').textContent = String(p.totalStars);
    // O teto sai da contagem de fases: cravado no HTML, ele mentia assim que o
    // jogo ganhou fases novas.
    $('homeStarsMax').textContent = '/' + LEVEL_COUNT * 3;
    // Premio novo esperando na loja (a migracao de quem ja jogava antes dos
    // premios de mundo): um ponto no botao, que some ao abrir.
    const loja = document.getElementById('btnShop');
    if (loja) loja.classList.toggle('news', !!p.data.shopNews);
    // Barra de patente: quanto falta de XP para a proxima.
    const bar = document.getElementById('homeRankBar');
    if (bar) {
      const base = xpForRank(p.rank);
      const alvo = xpForRank(p.rank + 1);
      const frac = alvo > base ? (p.data.xp - base) / (alvo - base) : 0;
      bar.style.width = `${Math.max(0, Math.min(1, frac)) * 100}%`;
    }
    if (this.screen === 'map') {
      this.buildMap();
      // A unica animacao do mapa e o jogador andando da fase anterior ate a
      // atual. Ja houve tambem a encenacao de "mundo aberto", e com o fluxo
      // continuo ela ficava para tras: ao abrir "Fases" na fase 51 o mapa
      // rolava ate o portao do mundo 5, animava la embaixo e so depois subia.
      if (this.progress.mapStepPending(this.level)) this.playMapStep(this.level);
      else this.scrollMapToCurrent();
    }
    if (this.screen === 'shop') this.buildShop();
    if (this.screen === 'home') this.buildHomeWorlds();
    // A loja do app responde depois do boot (preco, compra ja feita): os
    // ajustes montados no applyLang ainda nao sabiam dela.
    if (this.screen === 'settings') this.buildAppSettings();
    const daily = $('btnDaily');
    if (daily) {
      daily.textContent = p.dailyReady ? t('dailyBonus') : t('comeBackTomorrow');
      /** @type {HTMLButtonElement} */ (daily).disabled = !p.dailyReady;
      // Na versao lisa o bonus diario continua existindo, sem video: como
      // `.btn.ad` some por CSS ali, manter a classe apagava o rodape do mapa.
      // Na GamePush (VIDEO_NA_HORA) o video so existe com anuncio disponivel.
      daily.classList.toggle('ad', VIDEO_NA_HORA ? p.dailyReady && videoAgora() : COM_ANUNCIOS);
      if (VIDEO_NA_HORA) rotuloDeVideo(daily);
      if (this.screen === 'map' && p.dailyReady) this.ofertaVisivel('bonus-diario');
    }
    if (this.screen === 'home') {
      this.ofertaVisivel('jogar');
      this.ofertaVisivel('mapa');
      this.ofertaVisivel('loja');
    }
  }

  // -------------------------------------------------------------- idioma

  applyLang() {
    document.documentElement.lang = getLang();
    const set = (/** @type {string} */ id, /** @type {string} */ text) => {
      const el = document.getElementById(id);
      if (el) el.textContent = text;
    };
    set('tagline', t('credits'));
    set('btnMap', t('levels'));
    set('btnShop', t('shop'));
    const gear = document.getElementById('btnSettings');
    if (gear) gear.setAttribute('aria-label', t('settings'));
    set('rankLabel', t('playerLevel'));
    set('mapTitle', t('levels'));
    set('shopTitle', t('shop'));
    set('tabSkins', t('skins'));
    set('tabUpgrades', t('upgrades'));
    set('tabBoosts', t('boosts'));
    set('winNext', t('next'));
    set('winPurseLbl', t('coins'));
    set('winRetry', t('retry'));
    set('winHome', t('home'));
    set('winDouble', t('doubleReward'));
    set('winCoinsLbl', t('rewardCoins'));
    set('winXpLbl', t('rewardXp'));
    set('loseTitle', t('gameOver'));
    set('loseRetry', t('retry'));
    set('loseShuffle', t('shuffle'));
    set('loseHome', t('home'));
    set('loseSkip', t('skipLevel'));
    set('loseRevive', t('revive'));
    set('pauseTitle', t('paused'));
    set('pauseResume', t('resume'));
    set('pauseSoundLbl', t('sound'));
    set('pauseMusicLbl', t('music'));
    set('pauseRestart', t('restart'));
    set('pauseHome', t('home'));
    set('setTitle', t('settings'));
    set('lblSound', t('sound'));
    set('lblMusic', t('music'));
    set('lblQuality', t('quality'));
    set('lblLang', t('language'));
    set('setReset', t('reset'));
    set('setClose', t('close'));
    set('setStorage', isPersistent() ? '' : t('progressNotSaved'));
    this.buildSettings();
  }

  // ------------------------------------------------------------- ligacoes

  /**
   * Interaction events da Poki, por delegacao.
   *
   * Um unico ouvinte no documento em vez de uma linha em cada um dos vinte e
   * poucos `onclick`: quem decide se o botao conta e o mapa `EVENTOS_UI`, e um
   * botao novo entra la, nao aqui.
   *
   * O ouvinte e de CAPTURA, e isso importa: ele roda antes do `onclick` do
   * proprio botao. Na fase de bolha ele rodava depois, e nos botoes de video e
   * no "repetir" o handler ja tinha chamado `commercialBreak`/`rewardedBreak`,
   * que ligam `inBreak` na hora - e `plataforma.measure` descarta evento dentro de
   * intervalo. A 1.0.7 inteira mostrou 0% de interacao nesses botoes por isso.
   *
   * Antes disto a aba de interacao do painel da Poki estava literalmente
   * vazia: fora de "fase N comecou" e "fase N terminou" nao havia dado nenhum
   * sobre dica, pausa, loja, video ou mapa, e toda pergunta sobre POR QUE o
   * jogador saiu era palpite.
   */
  bindTelemetriaUi() {
    document.addEventListener('click', (ev) => {
      const alvo = /** @type {HTMLElement|null} */ (ev.target);
      const btn = /** @type {HTMLElement|null} */ (alvo && alvo.closest('button'));
      if (!btn) return;
      // `data-ev` serve aos botoes que nascem em tempo de execucao e por isso
      // nao tem id: os da loja, um por skin, melhoria e impulso.
      const nome = btn.dataset.ev || EVENTOS_UI[btn.id];
      if (!nome) return;
      plataforma.measure('botao', nome, 'interact');
    }, true);
  }

  /**
   * Marca uma oferta como vista. Par obrigatorio do 'interact': sem ele o
   * painel mostra quantos clicaram, nunca quantos tiveram a chance.
   *
   * O mesmo par so conta uma vez por fase ou por abertura de tela - um botao
   * de video que fica em cartaz nao vale uma impressao por quadro.
   * @param {string} nome
   */
  ofertaVisivel(nome) {
    if (this._ofertasVistas.has(nome)) return;
    this._ofertasVistas.add(nome);
    plataforma.measure('botao', nome, 'visible');
  }

  bindUi() {
    this.bindTelemetriaUi();
    const go = (/** @type {string} */ name) => () => {
      audio.unlock();
      audio.button();
      this.show(name);
    };

    $('btnPlay').onclick = () => {
      audio.unlock();
      audio.button();
      this.startLevel(this.homeTarget());
    };
    $('homeWorldDots').onclick = (ev) => {
      const btn = ev.target && /** @type {HTMLElement} */ (ev.target).closest('button[data-world]');
      if (!btn) return;
      audio.unlock();
      this.previewWorld(Number(btn.dataset.world));
    };
    this.bindHomeSwipe();
    $('btnMap').onclick = go('map');
    $('btnShop').onclick = go('shop');
    $('btnSettings').onclick = go('settings');
    $('mapBack').onclick = () => {
      audio.buttonBack();
      this.show('home');
    };
    // Numa fita de vinte mundos a fase atual sai da tela em dois gestos; o
    // atalho so aparece quando ela sumiu, para nao virar enfeite fixo.
    $('mapHere').onclick = () => {
      audio.button();
      this.scrollMapToCurrent();
    };
    $('mapScroll').addEventListener('scroll', () => this.updateMapHere(), { passive: true });
    $('shopBack').onclick = () => {
      audio.buttonBack();
      this.show('home');
    };
    $('setClose').onclick = () => {
      audio.buttonBack();
      this.show(this.scene.session && this.screen === 'settings' && this.paused ? 'pause' : 'home');
    };
    // So aparecem no app (buildAppSettings).
    $('setNoAds').onclick = () => this.comprarSemAnuncios(/** @type {HTMLButtonElement} */ ($('setNoAds')));
    $('setRestore').onclick = () => this.restaurarCompras();
    $('setPrivacy').onclick = () => {
      audio.button();
      if (plataforma.privacidade) plataforma.privacidade.abrir();
    };
    $('gameBack').onclick = () => this.quitLevel();
    $('gameRestart').onclick = () => {
      audio.button();
      this.retry(true);
    };
    $('gamePause').onclick = () => this.pauseLevel();
    $('pauseResume').onclick = () => this.resumeLevel();
    $('pauseSound').onclick = () => {
      audio.setSfx(!audio.sfxOn);
      audio.button();
      this.buildPause();
      this.buildSettings();
    };
    $('pauseMusic').onclick = () => {
      audio.setMusic(!audio.musicOn);
      audio.button();
      this.buildPause();
      this.buildSettings();
    };
    $('pauseRestart').onclick = () => {
      audio.button();
      this.retry(true);
    };
    $('pauseHome').onclick = () => this.quitLevel();

    $('winNext').onclick = () => this.nextLevel();
    $('winRetry').onclick = () => this.retry(false);
    $('winHome').onclick = () => {
      audio.buttonBack();
      this.showAmbient();
      this.show('home');
    };
    $('winDouble').onclick = () => this.doubleReward();
    $('loseRetry').onclick = () => this.retry(false);
    $('loseShuffle').onclick = () => this.shuffleLevel();
    $('loseHome').onclick = () => {
      audio.buttonBack();
      this.showAmbient();
      this.show('home');
    };
    $('loseSkip').onclick = () => this.skipByAd();
    $('loseRevive').onclick = () => this.reviveByAd();
    $('btnDaily').onclick = () => this.dailyByAd();
    $('tabSkins').onclick = () => {
      this.shopTab = 'skins';
      audio.button();
      this.buildShop();
    };
    $('tabUpgrades').onclick = () => {
      this.shopTab = 'upgrades';
      audio.button();
      this.buildShop();
    };
    $('tabBoosts').onclick = () => {
      this.shopTab = 'boosts';
      audio.button();
      this.buildShop();
    };
    $('setReset').onclick = () => {
      if (!this._confirmReset) {
        this._confirmReset = true;
        $('setReset').textContent = t('resetConfirm');
        window.setTimeout(() => {
          this._confirmReset = false;
          $('setReset').textContent = t('reset');
        }, 4000);
        return;
      }
      // Na Wavedash a lista das compras ja creditadas sobrevive (game/pacotes.js).
      if (COM_PACOTES) zeraGuardandoCompras(this.progress);
      else this.progress.reset();
      this.informaProgresso();
      this.level = 1;
      this.homeWorld = 0;
      this._confirmReset = false;
      $('setReset').textContent = t('reset');
      this.toast(t('reset'));
      this.show('home');
    };
  }

  /** @param {string} code */
  /**
   * Teclado. Na fase, Esc e Espaco pausam. Nas outras telas a Poki pede
   * "WASD or arrows through menus, space or return for the primary button": setas
   * e WASD andam o foco ate o botao mais proximo naquela direcao, Enter e Espaco
   * acionam o botao focado - ou, sem foco, o principal da tela - e Esc volta.
   * Antes so a pausa respondia ao teclado; o resto pedia mouse.
   *
   * P tambem pausa e continua: na CrazyGames o Esc sai da tela cheia, e o
   * navegador nem entrega a tecla ao jogo.
   * @param {string} code
   */
  onKey(code) {
    if (code === 'KeyP' && (this.screen === 'game' || this.screen === 'pause')) code = 'Escape';
    if (this.screen === 'game') {
      if (code === 'Escape' || code === 'Space') this.pauseLevel();
      return;
    }
    const tela = document.getElementById('s-' + this.screen);
    if (!tela) return;
    if (code === 'Escape') {
      const volta = TECLA_VOLTA[this.screen];
      const botao = volta ? document.getElementById(volta) : null;
      if (botao && acionavel(botao)) botao.click();
      return;
    }
    if (code === 'Enter' || code === 'NumpadEnter' || code === 'Space') {
      const focado = document.activeElement;
      const alvo =
        focado instanceof HTMLButtonElement && tela.contains(focado) && acionavel(focado)
          ? focado
          : this.primaryButton(tela);
      if (alvo) alvo.click();
      return;
    }
    const dir = DIRECOES[code];
    if (dir) this.moveFocus(tela, dir);
  }

  /**
   * O botao que Enter aciona quando nada esta focado.
   * @param {HTMLElement} tela
   * @returns {HTMLButtonElement|null}
   */
  primaryButton(tela) {
    const id = TECLA_PRINCIPAL[this.screen];
    const el = id ? document.getElementById(id) : tela.querySelector('.node.current');
    return el instanceof HTMLButtonElement && acionavel(el) ? el : null;
  }

  /**
   * Leva o foco ao botao visivel mais proximo na direcao pedida. O que conta e
   * a distancia ao longo da direcao, com o desvio lateral pesando o dobro: na
   * fita de fases, seta para cima vai ao no de cima, e nao ao vizinho do lado.
   * O desvio e medido entre as CAIXAS, nao entre os centros: saindo de um botao
   * largo, os dois de meia largura logo abaixo estao alinhados com ele - medido
   * de centro a centro, a seta pulava a fileira dos videos do cartao de derrota
   * e caia no "embaralhar".
   * @param {HTMLElement} tela
   * @param {number[]} dir
   */
  moveFocus(tela, dir) {
    const botoes = /** @type {HTMLButtonElement[]} */ ([...tela.querySelectorAll('button')]).filter(acionavel);
    if (!botoes.length) return;
    const atual = document.activeElement;
    if (!(atual instanceof HTMLButtonElement) || !botoes.includes(atual)) {
      const inicio = this.primaryButton(tela) || botoes[0];
      inicio.focus();
      return;
    }
    const a = atual.getBoundingClientRect();
    const ax = a.left + a.width / 2;
    const ay = a.top + a.height / 2;
    const vertical = dir[1] !== 0;
    let melhor = null;
    let melhorNota = Infinity;
    for (const b of botoes) {
      if (b === atual) continue;
      const r = b.getBoundingClientRect();
      const vx = r.left + r.width / 2 - ax;
      const vy = r.top + r.height / 2 - ay;
      const ao_longo = vx * dir[0] + vy * dir[1];
      if (ao_longo <= 1) continue;
      // Folga lateral entre as caixas; zero quando elas se sobrepoem.
      const lateral = vertical
        ? Math.max(0, Math.max(a.left, r.left) - Math.min(a.right, r.right))
        : Math.max(0, Math.max(a.top, r.top) - Math.min(a.bottom, r.bottom));
      const nota = ao_longo + lateral * 2;
      if (nota < melhorNota) {
        melhorNota = nota;
        melhor = b;
      }
    }
    if (melhor) {
      melhor.focus();
      melhor.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    }
  }

  // --------------------------------------------------------------- fases

  /**
   * @param {number} level base 1
   * @returns {{session:*, theme:string}}
   */
  makeSession(level, variantIndex) {
    // Depois da 100 a fase reusa uma fase ja validada da segunda metade
    // (game/alem.js); ate a 100 a origem e a propria fase.
    const origem = faseDeOrigem(level);
    const index = origem.index;
    const record = LEVELS[index] || LEVELS[0];
    // A variante fica gravada. Sem isso, "tentar de novo" sorteava outro layout
    // e ficava indistinguivel de "embaralhar" - que e justamente o que deve
    // custar um consumivel. Depois da 100 ela nao e sorteada: cada volta pelo
    // mesmo tema traz a variante seguinte, para o jogador nao reencontrar o
    // layout que acabou de jogar na mesma origem.
    //
    // Fase com regra (game/regras.js) so sorteia entre as variantes que a
    // validacao aprovou com a regra: um layout sem ela no meio da fase trocaria
    // o objetivo no "tentar de novo". O indice continua o de levels.gen.js.
    const permitidas = this.regrasLigadas
      ? variantesPermitidas(index, record.v)
      : record.v.map((_, i) => i);
    const n = permitidas.length;
    const padrao = origem.alem ? permitidas[origem.visita % n] : permitidas[Math.floor(this.rng.next() * n)];
    const pedida = variantIndex === undefined ? padrao : variantIndex;
    let vi = ((pedida % record.v.length) + record.v.length) % record.v.length;
    if (!permitidas.includes(vi)) vi = permitidas[vi % n];
    this.variantIndex = vi;
    this.variantesPermitidas = permitidas;
    this.variantCount = n;
    const variant = record.v[vi];
    const config = levelConfig(index, record.s);
    const session = createSession({
      levelIndex: index,
      soften: record.s,
      seed: variant[0],
      variantIndex: vi,
      semRegra: !this.regrasLigadas,
      upgrades: this.progress.data.upgrades,
      hooks: {
        onStar: (n) => this.onStar(n),
        onEnd: (state) => this.onLevelEnd(state),
        onFirstTap: () => {
          plataforma.gameplayStart();
          // Nas fases do roteiro, separa quem comecou e nunca tocou de quem
          // tocou e saiu: o funil da Poki so via os dois juntos, e no desktop a
          // fase 1 perdia 26% contra 10% no celular (1.0.10).
          if (this.level <= FASES_COM_MAO) plataforma.measure('level', String(this.level), 'tap1');
          // Quem mexeu o mouse e depois clicou: o par visible/interact separa,
          // dentro dos que nunca clicam no desktop, quem nem interagiu de quem
          // olhou e nao entendeu. Uma vez por carregamento.
          if (this.mouseVisto && !this.mouseContado) {
            this.mouseContado = true;
            plataforma.measure('entrada', 'mouse', 'interact');
          }
          if (this.tutAteTocar) {
            this.tutAteTocar = false;
            $('tut').classList.add('hide');
          }
        },
        onCombo: (n, x, y) => this.onCombo(n, x, y),
        onBonusPiece: (done, total, x, y) => this.onBonusPiece(done, total, x, y),
        onBonusDone: () => this.finishWin(),
      },
    });
    session.par = variant[1];
    return { session, theme: config.theme };
  }

  /** Cena de fundo do menu: uma fase real do mundo em preview. */
  showAmbient() {
    const w = this.homeSlotClamp(this.homeWorld);
    // Meio do mundo: a torre ja esta cheia o bastante para virar cenario. No
    // depois da 100 e a propria fase em que o jogador esta.
    const level =
      w === WORLD_COUNT
        ? this.progress.data.alem
        : Math.min(LEVEL_COUNT, worldStart(w) + Math.ceil(worldSize(w) / 2) + 1);
    const { session, theme } = this.makeSession(level);
    session.onEnd = null;
    session.onStar = null;
    session.onFirstTap = null;
    session.onCombo = null;
    session.onBonusPiece = null;
    session.onBonusDone = null;
    this.scene.tapHand = false;
    this.scene.load(session, theme, getSkin(this.progress.data.skin));
    applyUiTheme(this.scene.theme);
    // A trilha da home e sempre a mesma; so o cenario muda com o carrossel.
    audio.setMusic_(MAIN_THEME);
    audio.releaseMusic();
    this.buildHomeWorlds();
    this.fitHomeScene();
  }

  /**
   * Fase que o botao de jogar abre: a atual, ou a primeira do mundo que o
   * jogador esta olhando no carrossel. O rotulo le daqui tambem - senao o
   * botao dizia "Jogar 100" e comecava a fase 61.
   * @returns {number}
   */
  homeTarget() {
    const w = this.homeSlotClamp(this.homeWorld);
    if (w === this.homeSlotOf(this.level)) return this.level;
    if (w === WORLD_COUNT) return this.progress.data.alem;
    const first = worldStart(w) + 1;
    return this.progress.isUnlocked(first) ? first : this.level;
  }

  /**
   * Posicao do carrossel da home para uma fase. As vinte primeiras sao os
   * mundos da campanha; a de indice WORLD_COUNT e o "depois da 100", que so
   * existe para quem ja venceu a 100.
   * @param {number} level
   * @returns {number}
   */
  homeSlotOf(level) {
    return level > LEVEL_COUNT ? WORLD_COUNT : worldOf(level - 1);
  }

  /** Quantas posicoes o carrossel tem. @returns {number} */
  homeSlotCount() {
    return WORLD_COUNT + (this.progress.data.alem > LEVEL_COUNT ? 1 : 0);
  }

  /** @param {number} w @returns {number} */
  homeSlotClamp(w) {
    return Math.max(0, Math.min(this.homeSlotCount() - 1, w | 0));
  }

  /**
   * A posicao esta aberta? O depois da 100 nao tem portao de estrelas: ele
   * abre ao vencer a 100. Sem a regra propria ele cairia em `gateStars(20)`,
   * que e o ultimo portao, de 275 estrelas.
   * @param {number} w
   * @returns {boolean}
   */
  homeSlotOpen(w) {
    if (w === WORLD_COUNT) return this.progress.data.alem > LEVEL_COUNT;
    return w >= 0 && w < WORLD_COUNT && this.progress.worldOpen(w);
  }

  /** Bolinhas do carrossel de mundos na tela inicial. */
  buildHomeWorlds() {
    const host = $('homeWorldDots');
    const label = $('homeWorld');
    const play = $('btnPlay');
    // O rotulo do botao sai daqui, e nao de refreshScreen: deslizar o
    // carrossel nao passa por la, e o botao ficava dizendo a fase do mundo
    // anterior enquanto abria a primeira fase do mundo em cartaz.
    if (play) play.textContent = `${t('play')}  ${this.homeTarget()}`;
    if (!host) return;
    const w = this.homeSlotClamp(this.homeWorld);
    const vitrine = w === WORLD_COUNT ? faseDeOrigem(this.progress.data.alem) : null;
    const themeId = vitrine ? vitrine.tema : levelConfig(worldStart(w)).theme;
    const numero = vitrine ? vitrine.mundo + 1 : w + 1;
    if (label) label.textContent = `${t('world')} ${numero} · ${themeLabel(themeId)}`;
    const total = this.homeSlotCount();
    if (host.childElementCount !== total) {
      host.innerHTML = '';
      for (let i = 0; i < total; i++) {
        const b = document.createElement('button');
        b.type = 'button';
        b.dataset.world = String(i);
        host.appendChild(b);
      }
    }
    let abertos = 0;
    for (let i = 0; i < host.children.length; i++) {
      const b = /** @type {HTMLButtonElement} */ (host.children[i]);
      const aberto = this.homeSlotOpen(i);
      if (aberto) abertos++;
      b.classList.toggle('on', i === w);
      b.classList.toggle('locked', !aberto);
      b.setAttribute('aria-label', `${t('world')} ${i + 1}`);
    }
    // A dica some assim que o gesto e descoberto: repetir vira ruido.
    const dica = $('homeSwipeHint');
    if (dica) dica.textContent = abertos > 1 && !this.homeSwiped ? t('swipeWorlds') : '';
  }

  /** @param {number} world */
  previewWorld(world) {
    const w = this.homeSlotClamp(world);
    if (!this.homeSlotOpen(w)) {
      this.toast(t('gateLocked'));
      return;
    }
    if (w === this.homeWorld) return;
    this.homeWorld = w;
    this.homeSwiped = true;
    audio.button();
    this.showAmbient();
  }

  /**
   * Poe o HUD da fase em cima ou nas laterais e reenquadra a cena para ele.
   *
   * Quem decide e `hudLateral`, pelo tamanho da cena; quem desenha e a folha de
   * estilo, por `data-hud` no root. As duas coisas andam juntas: o HUD que sai
   * de cima sem a margem encolher deixa uma faixa vazia, e a margem que encolhe
   * com o HUD ainda em cima poe a fileira sobre a torre.
   */
  aplicaHud() {
    const vp = this.scene.viewport;
    const lateral = hudLateral(vp.width, vp.height);
    if (lateral) document.documentElement.dataset.hud = 'lateral';
    else delete document.documentElement.dataset.hud;
    // No app a cena vai por baixo do notch e da barra de gestos, e o HUD desce
    // com o safe-area (`.screen` em game.css); a camera tem que descer junto,
    // senao o topo da torre fica sob o HUD e a base sob a barra de gestos. So
    // no app: no navegador o safe-area so aparece no iOS em tela cheia, e a
    // Poki fica exatamente como era.
    const sa = NO_APP ? this.safeArea() : { top: 0, bottom: 0 };
    if (lateral) this.scene.setInsets(HUD_LATERAL_TOP + sa.top, HUD_LATERAL_BOTTOM + sa.bottom, false, true);
    else this.scene.setInsets(GAME_INSET_TOP + sa.top, GAME_INSET_BOTTOM + sa.bottom, false);
  }

  /**
   * O safe-area em px, medido numa sonda com o padding das variaveis de
   * game.css. O valor do Capacitor (`--safe-area-inset-*`) e injetado depois
   * do carregamento e nao dispara `resize`, entao a sonda tem o proprio
   * ResizeObserver (vigiaSafeArea).
   * @returns {{top:number, bottom:number}}
   */
  safeArea() {
    let sonda = document.getElementById('safeProbe');
    if (!sonda) {
      sonda = document.createElement('div');
      sonda.id = 'safeProbe';
      sonda.setAttribute('aria-hidden', 'true');
      document.body.appendChild(sonda);
    }
    const cs = window.getComputedStyle(sonda);
    return { top: parseFloat(cs.paddingTop) || 0, bottom: parseFloat(cs.paddingBottom) || 0 };
  }

  /** Reenquadra a fase quando o safe-area muda (chegada do valor, rotacao). */
  vigiaSafeArea() {
    this.safeArea();
    const sonda = document.getElementById('safeProbe');
    if (!sonda || typeof ResizeObserver === 'undefined') return;
    new ResizeObserver(() => {
      if (this.screen === 'game') this.aplicaHud();
    }).observe(sonda, { box: 'border-box' });
  }

  /** @param {number} level */
  /**
   * @param {number} level
   * @param {number} [variantIndex]
   * @param {boolean} [entrar] a fase entra pela transicao: zoom recuando e
   *   lavado de branco, e a transicao de fim de fase continua de pe por cima
   *   dela (o confete caindo, a varredura do fim de mundo saindo)
   */
  startLevel(level, variantIndex, entrar = false) {
    // Fecha o gameplay anterior antes de abrir o proximo: a Poki reprova
    // gameplayStart repetido sem um gameplayStop entre eles.
    plataforma.gameplayStop();
    const trans = entrar ? this.trans : null;
    this.cancelFlow();
    this.trans = trans;
    this.entradaT = entrar ? 0 : -1;
    // Sem teto: depois da 100 o jogo continua (game/alem.js). Quem barra fase
    // nao alcancada e o mapa e a home, como sempre foi.
    const mudouDeFase = this.level !== Math.max(1, level | 0);
    this.level = Math.max(1, level | 0);
    this.origem = faseDeOrigem(this.level);
    if (mudouDeFase) this.lossStreak = 0;
    this.paused = false;
    this.pendingWin = null;
    this.liberaHud();
    this.hideChuva();
    const { session, theme } = this.makeSession(this.level, variantIndex);
    session.autoHintAfter = this.autoHintFor(this.level, this.hintOnStart);
    session.onAutoHint = () => this.ofertaVisivel('dica-auto');
    let voltas = voltasNaFase(this.level);
    // No mundo em que a regra estreia, duas voltas por tentativa: a regra e o
    // desafio novo, e nao pode chegar como a parede da fase 11 da 1.0.9. No
    // economia.mjs o jogador mediano desistia das estreias da joia tres vezes
    // mais que sem regra.
    if (session.regra && !this.origem.alem && mundoDeEstreia(this.origem.index, session.regra.tipo)) {
      voltas = Math.max(voltas, 2);
    }
    session.rewindOnLoss = voltas > 0;
    session.rewindLimit = voltas;
    session.onRewind = () => this.onRewind();
    // Nas fases de ensino a dica vem com a mao tocando a peca: o gesto que o
    // texto "toque nas pecas" so descrevia.
    this.scene.tapHand = this.level <= FASES_COM_MAO;
    this.hintOnStart = false;
    this.aplicaHud();
    this.scene.load(session, theme, getSkin(this.progress.data.skin));
    applyUiTheme(this.scene.theme);
    audio.setMusic_(MUSIC[theme] || MUSIC.neon);
    audio.releaseMusic();
    this.setStars('gameStars', 0);
    $('gameLevelName').textContent = `${themeLabel(this.origem.tema)} · ${this.level}`;
    this.buildWorldPips();
    this.atualizaMeta();
    this.homeWorld = this.homeSlotOf(this.level);
    // Reiniciar aparece depois de tropecar duas vezes na mesma fase. Ao lado
    // dele morava o video de dica, que saiu na 1.0.6: zero cliques em 135
    // partidas que o viram na 1.0.3 e em 79 na 1.0.4, porque a dica
    // automatica ja entrega a mesma peca de graca.
    const showHelp = this.lossStreak >= 2;
    const restartBtn = /** @type {HTMLButtonElement} */ ($('gameRestart'));
    restartBtn.hidden = !showHelp;
    restartBtn.textContent = t('restart');
    this.show('game');
    // Depois do show, que e quem zera as ofertas contadas na tela.
    this.ofertaVisivel('pausa');
    // Sair e reiniciar no meio da fase deixam a tentativa sem `complete` nem
    // `fail`, e a Poki conta as duas como abandono. Sem o `visible` elas nem
    // aparecem na aba de interacao - o `interact` saia, mas o painel so lista
    // o que tem o par -, e o "saiu no meio" ficava impossivel de separar.
    this.ofertaVisivel('sair-da-fase');
    if (showHelp) this.ofertaVisivel('reiniciar');
    this.atualizaRegra();
    this.showTutorial();
    plataforma.measure('level', String(this.level), 'start');
    // Depois do `start`, e fora da categoria `level`: o sdkcheck le as
    // sequencias de `level/N`, e a aba Interaction so lista evento com visible.
    if (session.regra) plataforma.measure('regra', session.regra.tipo, 'visible');
  }

  /**
   * Por que a regra derrubou a fase, numa frase curta; vazio quando foi queda.
   * @param {string|null} motivo
   * @returns {string}
   */
  motivoTexto(motivo) {
    const chave = motivo && REGRA_TEXT[motivo] ? REGRA_TEXT[motivo][2] : '';
    return chave ? t(chave) : '';
  }

  /**
   * O chip da regra no HUD: o icone dela. So exibicao - fica fora da excecao
   * de `.screen.pass`.
   */
  atualizaRegra() {
    const chip = $('gameRegra');
    const session = this.scene.session;
    const regra = session ? session.regra : null;
    chip.hidden = !regra;
    if (!regra || !session) return;
    const tinta = getComputedStyle(document.documentElement).getPropertyValue('--ink').trim() || '#ffffff';
    const chave = `${regra.tipo}|${tinta}`;
    if (chip.dataset.chave !== chave) {
      chip.dataset.chave = chave;
      chip.dataset.regra = regra.tipo;
      chip.replaceChildren(regraIcon(regra.tipo, 22, tinta, 'regra-ico'));
    }
    chip.title = t(REGRA_TEXT[regra.tipo][0]);
  }

  showTutorial() {
    const tut = $('tut');
    // No roteiro o cartao do objetivo fica junto da torre mesmo com o HUD nas
    // laterais: la na faixa da direita ele passava sem ser lido.
    tut.classList.toggle('perto', this.level <= FASES_COM_MAO);
    const config = levelConfig(this.origem.index);
    /** @type {{texto:string, titulo?:string, icone?:HTMLCanvasElement, ateTocar?:boolean}[]} */
    const msgs = [];
    this.tutAteTocar = false;
    // A fase 1 diz o objetivo antes do gesto. So "toque nas pecas" deixava o
    // jogador quebrando a torre sem saber para que - e no desktop, onde o
    // pedestal nem aparecia na tela, 18% sairam no meio da fase 1 da 1.0.3.
    //
    // No desktop o gesto se diz "clique", e o cartao fica ate o primeiro
    // clique: com ele sumindo aos 6,8 s, 15,8% abriam a fase 1 e nunca
    // clicavam, e quem clicava clicava em ate 8 s (1.0.11).
    if (this.level === 1) {
      msgs.push({ texto: t('tutorialGoal') });
      if (hasFinePointer()) msgs.push({ texto: t('tutorialClick'), ateTocar: true });
      else msgs.push({ texto: t('tutorialTap') });
    } else if (this.level === 2) {
      msgs.push({ texto: t('tutorialGoal') });
      // O primeiro premio a vista antes de ele chegar: a meta longa so funciona
      // se o jogador souber que ela existe, e na fase 5 ele ja e dele.
      if (!this.progress.prizeClaimed(0)) {
        const premio = this.progress.resolvePrize(0);
        const icone = document.createElement('canvas');
        this.paintPrizeIcon(icone, premio, 40);
        msgs.push({ titulo: t('prizeTeaser'), texto: this.prizeTexts(premio).nome, icone });
      }
    }
    else if (this.level === 3) msgs.push({ texto: t('tutorialStars') });
    else {
      // Da fase 4 a 10 cada fase estreia uma ou duas coisas, e o cartao mostra
      // todas em fila. Mostrando so a primeira, a segunda estreia de uma fase
      // dupla - o gelo ao lado da pedra, o metal ao lado do vidro - entrava na
      // torre sem nunca ser apresentada.
      //
      // Cada estreia mostra a PECA, pintada no tema da fase, com o nome e uma
      // dica curta: a Poki pede imagem no lugar de texto, e o nome sozinho nao
      // dizia qual das pecas da torre era a nova.
      for (const id of config.newMaterials) {
        const m = getMaterial(id);
        msgs.push({ titulo: t(m.nameKey), texto: t(m.hintKey), icone: this.debutIcon(id) });
      }
      for (const id of config.newHazards) {
        const [nome, dica] = HAZARD_TEXT[id] || [];
        if (nome) msgs.push({ titulo: t(nome), texto: t(dica), icone: hazardIcon(id) });
      }
      // A regra estreia na primeira fase em que ela aparece de fato depois da
      // validacao (PRIMEIRA_FASE), e nunca de novo: depois da 100 as fases
      // reusam as de 51 a 100, e uma estreia ali reapareceria a cada volta.
      const regra = this.scene.session ? this.scene.session.regra : null;
      if (regra && !this.origem.alem && PRIMEIRA_FASE[regra.tipo] === this.origem.index) {
        const [nome, dica] = REGRA_TEXT[regra.tipo];
        const tinta = getComputedStyle(document.documentElement).getPropertyValue('--ink').trim() || '#ffffff';
        msgs.push({ titulo: t(nome), texto: t(dica), icone: regraIcon(regra.tipo, 40, tinta) });
      }
    }
    window.clearTimeout(this.tutTimer);
    if (!msgs.length) {
      tut.classList.add('hide');
      return;
    }
    const porMsg = msgs.length > 1 ? 3400 : 5200;
    /** @param {number} k */
    const mostra = (k) => {
      if (k >= msgs.length) {
        tut.classList.add('hide');
        return;
      }
      const msg = msgs[k];
      // Quem ja clicou durante o objetivo nao precisa ouvir "clique".
      const session = this.scene.session;
      if (msg.ateTocar && session && session.state !== 'ready') {
        tut.classList.add('hide');
        return;
      }
      tut.replaceChildren();
      if (msg.icone) tut.append(msg.icone);
      const corpo = document.createElement('span');
      if (msg.titulo) {
        const nome = document.createElement('b');
        nome.textContent = msg.titulo;
        corpo.append(nome, ' ');
      }
      corpo.append(msg.texto);
      tut.append(corpo);
      tut.classList.toggle('com-icone', !!msg.icone);
      tut.classList.remove('hide');
      if (msg.ateTocar) {
        // Sem temporizador: quem esconde e o onFirstTap.
        this.tutAteTocar = true;
        return;
      }
      this.tutTimer = window.setTimeout(() => mostra(k + 1), porMsg);
    };
    mostra(0);
  }

  /**
   * A peca que estreia, uma celula, pintada pelo mesmo SpriteCache da fase.
   * @param {string} materialId
   * @returns {HTMLCanvasElement}
   */
  debutIcon(materialId) {
    const lado = 40;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const cv = document.createElement('canvas');
    cv.width = Math.round(lado * dpr);
    cv.height = Math.round(lado * dpr);
    cv.className = 'tut-ico';
    const sprites = this.scene.sprites;
    const ctx = cv.getContext('2d');
    if (!sprites || !ctx) return cv;
    const sp = sprites.piece([[0, 0]], materialId, 0, 0);
    // O sprite traz margem para brilho e contorno: a celula e o miolo dele, e
    // e ela que tem que ocupar o icone.
    const celula = Math.max(1, sp.w - sp.pad * 2);
    const k = (cv.width * 0.84) / celula;
    const w = sp.w * k;
    const h = sp.h * k;
    ctx.drawImage(sp.canvas, (cv.width - w) / 2, (cv.height - h) / 2, w, h);
    return cv;
  }

  /** @param {number} n */
  onStar(n) {
    audio.star(n - 1);
    this.setStars('gameStars', n);
    this.scene.camera.addTrauma(0.1);
  }

  /**
   * @param {string} id
   * @param {number} n
   */
  setStars(id, n) {
    const row = document.getElementById(id);
    if (!row) return;
    const kids = row.children;
    for (let i = 0; i < kids.length; i++) kids[i].classList.toggle('on', i < n);
  }

  /** @param {string} state */
  onLevelEnd(state) {
    // Uma vitoria so termina uma vez. Durante a celebracao a torre se desfaz e
    // o hexagono desce - se o veredito for lido de novo no meio disso, a
    // segunda chamada recomeca a contagem com a torre ja vazia e apaga o
    // premio que o jogador tinha acabado de fazer.
    if (this.pendingWin || this.screen !== 'game') return;
    plataforma.gameplayStop();
    const session = this.scene.session;
    if (!session) return;
    // A fila de estreias sai quando a fase termina: quem vence rapido via o
    // cartao da peca nova por cima do selo - e no fim de mundo, por cima do
    // premio.
    window.clearTimeout(this.tutTimer);
    $('tut').classList.add('hide');
    const stars = session.stars;
    const completed = state === 'won' || (state === 'stuck' && stars >= 1);

    if (completed) {
      this.lossStreak = 0;
      plataforma.measure('level', String(this.level), 'complete');
      // O resultado so e gravado depois da celebracao: as pecas que sobraram
      // fazem parte do premio, e a contagem delas acontece no canvas, antes do
      // cartao entrar.
      this.pendingWin = { stars, won: state === 'won' };
      // No jogo corrido a vitoria e a transicao do stringcut. A automacao
      // (`flowLevels` falso: playsweep, thumbnail) fica sem ela - sem texto
      // na thumbnail, e uma fase por vez no playsweep, com o cartao.
      if (this.flowLevels) this.iniciaTransicao(session, stars, state);
      this.startCelebration(session);
    } else {
      this.lossStreak++;
      plataforma.measure('level', String(this.level), 'fail');
      // Perdeu pela regra, e nao pela queda: aba Other, fora de `level/N`.
      if (session.motivo) plataforma.measure('regra', session.motivo, 'perdeu');
      window.clearTimeout(this.loseTimer);
      if (this.flowLevels && this.lossStreak <= RETRIES_SEM_CARTAO) {
        this.flowRetry();
        return;
      }
      // Com guarda: sem ela, um toque em voltar ou reiniciar nesses 650 ms
      // abria o cartao de derrota por cima da tela seguinte.
      this.loseTimer = window.setTimeout(() => {
        this.loseTimer = 0;
        if (this.screen === 'game') this.showLose();
      }, 650);
    }
  }

  /**
   * A rajada da celebracao: as pecas que sobraram estouram debaixo do grito e
   * o resultado e gravado no fim dela (finishWin).
   *
   * Na ultima fase de cada mundo ela e a chuva de moedas: a mesma rajada,
   * dourada, com cada peca valendo o dobro (`CHUVA_COINS_PER_PIECE`) e o brilho
   * nas bordas da cena. A 1.0.10 mostrou o jogador saindo num ritmo constante
   * de ~0,3 por minuto do minuto 1 ao 7, e da fase 11 em diante so trocavam o
   * ceu e a dificuldade: a chuva e um momento diferente a cada cinco fases,
   * antes do premio do mundo. Fora do jogo corrido (playsweep) nao ha chuva,
   * para a fase continuar medida sozinha.
   * @param {*} session
   */
  startCelebration(session) {
    const sobraram = session.startBonus();
    this.chuvaAtiva = sobraram > 0 && this.flowLevels && this.atWorldEnd();
    if (this.trans) this.trans.dobro = this.chuvaAtiva;
    // Durante a celebracao o jogador nao sai nem pausa: a fase ja acabou, e o
    // premio so e gravado quando a rajada termina.
    this.travaHud();
    if (this.chuvaAtiva) this.showChuva();
    if (sobraram === 0) window.setTimeout(() => this.finishWin(), 700);
  }

  /** Abre a chuva de moedas: a cena ganha o brilho nas bordas. */
  showChuva() {
    $('s-game').classList.add('chuva');
    plataforma.measure('chuva', `mundo-${this.origem.mundo + 1}`, 'visible');
  }

  hideChuva() {
    this.chuvaAtiva = false;
    const tela = document.getElementById('s-game');
    if (tela) tela.classList.remove('chuva');
  }

  /**
   * A fase de ensino voltou uma jogada: o hexagono caiu e a torre reapareceu
   * como estava antes do ultimo toque.
   *
   * Nada de `fail` nem de `gameplayStop`: para a Poki a tentativa continua, e
   * e isso mesmo - o jogador nao perdeu nada. O selo "Quase!" passa sobre a
   * cena sem texto de explicacao, e a dica acende logo, como no recomeco.
   */
  onRewind() {
    const session = this.scene.session;
    if (!session) return;
    audio.lose();
    this.scene.particles.clear();
    this.scene.camera.addTrauma(0.12);
    this.setStars('gameStars', session.stars);
    session.idle = Math.max(0, session.autoHintAfter - DICA_NO_RECOMECO_S);
    const box = $('flowSeal');
    this.resetSeal();
    box.classList.add('miss');
    $('flowCoins').textContent = this.motivoTexto(session.motivo) || t('retryAutoTitle');
    $('flowWhat').textContent = '';
    box.hidden = false;
    this.atualizaRegra();
    window.clearTimeout(this.rewindTimer);
    this.rewindTimer = window.setTimeout(() => {
      if (!this.flowTimer) this.hideFlowSeal();
    }, 900);
    plataforma.measure('level', String(this.level), 'rewind');
  }

  /**
   * Video recompensado do cartao de derrota: volta uma jogada e a fase segue.
   *
   * E o "revive" que a Poki poe no topo das ajudas ("revives, level skips,
   * hints..."), e o unico video que cabe no momento em que o jogador mais quer
   * ajuda - com o fluxo continuo, dobrar premio so existe na fase 100. Fica
   * abaixo de "tentar de novo", que e maior e gratuito.
   *
   * O `fail` desta tentativa ja saiu, entao a volta abre outra com `start`:
   * a Poki nao aceita `complete` e `fail` na mesma tentativa. Na versao lisa
   * nao ha video, e a volta e de graca.
   */
  async reviveByAd() {
    const session = this.scene.session;
    const btn = /** @type {HTMLButtonElement} */ ($('loseRevive'));
    if (!session || !session.checkpoint) return;
    btn.disabled = true;
    // Na GamePush vale o que o botao mostrou: video ou o caminho gratuito.
    const ok = (VIDEO_NA_HORA ? btn.classList.contains('ad') : COM_ANUNCIOS) ? await plataforma.rewardedBreak('medium') : true;
    if (!ok || this.screen !== 'lose' || this.scene.session !== session) {
      btn.disabled = false;
      return;
    }
    window.clearTimeout(this.loseTimer);
    this.loseTimer = 0;
    session.rewind();
    // De volta a "pronta": o gameplayStart sai no primeiro toque de verdade,
    // pelo mesmo onFirstTap de qualquer fase, e nao ao fechar o video.
    session.state = 'ready';
    this.liberaHud();
    this.setStars('gameStars', session.stars);
    this.show('game');
    this.ofertaVisivel('pausa');
    this.ofertaVisivel('sair-da-fase');
    plataforma.measure('level', String(this.level), 'start');
  }

  /**
   * Dica automatica desta fase, em segundos parado; 0 desliga.
   * @param {number} level
   * @param {boolean} recomeco a fase recomeca depois de uma derrota
   * @returns {number}
   */
  autoHintFor(level, recomeco) {
    if (recomeco) return DICA_NO_RECOMECO_S;
    if (level <= FASES_COM_MAO && hasFinePointer()) return DICA_ROTEIRO_DESKTOP_S;
    if (level === 1) return DICA_AUTO_FASE1_S;
    return level <= DICA_AUTO_ATE_FASE ? DICA_AUTO_S : 0;
  }

  /**
   * Derrota sem parada: um selo curto sobre a cena e a mesma fase de novo.
   *
   * O `fail` ja saiu em onLevelEnd; o recomeco dispara o `start` da mesma fase
   * em startLevel, e o `gameplayStart` volta no primeiro toque, como em
   * qualquer fase. As duas primeiras repetem a variante porque e o que o
   * jogador escolhe quando pode: no cartao da 1.0.3, 63% tocaram em "tentar de
   * novo" e 13% em "embaralhar". O HUD fica fora do ar ate a fase recomecar,
   * como na celebracao - quem o devolve e o liberaHud() de startLevel.
   */
  flowRetry() {
    audio.lose();
    // Da terceira derrota seguida em diante o recomeco troca o layout: repetir
    // a mesma torre pela terceira vez e o que o cartao da 1.0.4 mostrou que o
    // jogador nao quer. Sai de graca - o embaralhar pago continua no cartao.
    const trocar = this.lossStreak > RETRIES_MESMO_LAYOUT && (this.variantCount || 1) >= 2;
    const variante = trocar ? this.outraVariante() : this.variantIndex;
    const box = $('flowSeal');
    this.resetSeal();
    box.classList.add('miss');
    const session = this.scene.session;
    $('flowCoins').textContent = this.motivoTexto(session ? session.motivo : null) || t('retryAutoTitle');
    $('flowWhat').textContent = t(trocar ? 'shuffleUsed' : 'retryAuto');
    box.hidden = false;
    /** @type {HTMLButtonElement} */ ($('gameBack')).disabled = true;
    /** @type {HTMLButtonElement} */ ($('gamePause')).disabled = true;
    this.hintOnStart = true;
    this.scheduleFlow(() => this.retryLevel(variante), FLOW_RETRY_MS);
  }

  /**
   * O recomeco. Mesma ordem da troca de fase: o intervalo comercial termina
   * antes de startLevel, e passa pela carencia da classe. A fase entra como
   * depois de uma vitoria, com o zoom recuando e o lavado de branco.
   * @param {number} [variante] a mesma, se omitida
   */
  async retryLevel(variante = this.variantIndex) {
    this.flowTimer = 0;
    this.advancing = true;
    await this.commercialBreak('recomeco');
    this.startLevel(this.level, variante, true);
  }

  /**
   * @param {number} stars
   * @param {*} result
   */
  /** Fecha a fase depois que a celebracao terminou. */
  finishWin() {
    const session = this.scene.session;
    const pend = this.pendingWin;
    if (!session || !pend) return;
    this.pendingWin = null;
    const result = this.progress.finishLevel({
      level: this.level,
      stars: pend.stars,
      won: pend.won,
      taps: session.taps,
      par: session.par || 0,
      bonusPieces: this.chuvaAtiva ? 0 : session.bonusTotal,
      comboScore: session.comboScore,
      comboPieces: session.comboPieces,
      chuvaPieces: this.chuvaAtiva ? session.bonusTotal : 0,
    });
    this.hideChuva();
    this.informaProgresso();
    // No fim dos mundos pares 2 a 8, `finishLevel` ja comprou o hexagono da
    // barra (`result.unlock`), na mesma gravacao do premio do mundo.
    this.lastResult = result;
    // No jogo corrido o resto e da transicao, que segue no relogio dela; quem
    // reabilita os botoes do HUD e o liberaHud() de startLevel, na troca.
    if (this.trans) {
      this.fechaTransicao(result, session, pend.stars);
      return;
    }
    this.liberaHud();
    this.showWin(pend.stars, result, session);
  }

  /**
   * Fase que fecha um mundo: e onde sai o premio de mundo e o titulo de
   * "mundo concluido". Vem de `this.origem`, que vale tambem depois da 100 -
   * pelo indice da fase, toda fase acima da 100 cairia no ultimo mundo.
   */
  atWorldEnd() {
    return this.origem.fimDeMundo;
  }

  /**
   * A fase seguinte entra sozinha?
   *
   * Sempre, inclusive no fim de cada mundo e depois da 100. O cartao de
   * vitoria so volta na fase 100 - o fim da campanha, celebrado uma vez por
   * vitoria, e o unico lugar do video de dobrar premio - e quando a automacao
   * desliga o fluxo. Dali "proxima" leva a 101.
   *
   * O fim de mundo ja foi parada, e depois parada so a partir da fase 30. Medido
   * no funil da Poki, a passagem da fase 20 para a 21 - a unica fronteira de
   * mundo com amostra - foi o UNICO ponto do jogo em que a perda nao se
   * explicava por quem deixou de concluir a fase: pela taxa de conclusao da 20
   * deviam seguir 91 jogadores, seguiram 77. Os 15% que faltam eram o preco do
   * primeiro cartao em tela cheia, do intervalo comercial e da troca de tema,
   * todos juntos. Nas outras dezenove transicoes o desvio ficou abaixo de 2%: o
   * fluxo continuo nao perde jogador, a parada perde.
   *
   * Com mundos de cinco fases o cartao pararia o jogo o dobro de vezes, e a
   * decisao foi nao parar nunca. O custo e que o video de dobrar premio, que
   * mora no cartao, sai do jogo corrido. A troca de
   * tema e de musica continua a cada cinco fases, so que sem tela no meio.
   * @returns {boolean}
   */
  flowContinues() {
    if (!this.flowLevels) return false;
    return this.level !== LEVEL_COUNT;
  }

  /**
   * Abre a transicao de fim de fase, no mesmo passo em que a vitoria sai.
   *
   * O tipo decide o que vem depois do grito: 'fase' corta para a seguinte aos
   * 2,3 s; 'mundo' faz os pips voarem, abre a revelacao do premio e cobre a
   * troca com a varredura na cor do mundo seguinte; 'final' (a fase 100, onde o
   * fluxo para) abre o cartao de vitoria no lugar do corte.
   * @param {*} session
   * @param {number} stars
   * @param {string} estado 'won' | 'stuck'
   */
  iniciaTransicao(session, stars, estado) {
    const final = !this.flowContinues();
    const mundo = !final && this.atWorldEnd();
    const tipo = final ? 'final' : mundo ? 'mundo' : 'fase';
    const hex = session.world.hexTransform();
    const [fx, fy] = this.scene.camera.toScreen(hex.x, hex.y);
    const nota = notaDaJogada({ estado, taps: session.taps, par: session.par || 0, bestCombo: session.bestCombo });
    let textoMundo = '';
    let corMundo = '';
    if (mundo) {
      // O mundo seguinte vem de `faseDeOrigem`, que vale tambem depois da 100:
      // pelo indice, a 105 cairia no mundo 20.
      const prox = faseDeOrigem(this.level + 1);
      textoMundo = `${t('world')} ${prox.mundo + 1}`.toLocaleUpperCase(getLang());
      const tema = THEMES[prox.tema] || this.scene.theme;
      corMundo = tema.sky[Math.floor(tema.sky.length / 2)];
    }
    const reduzido = this.movimentoReduzido();
    this.trans = {
      tipo,
      t: 0,
      fx,
      fy,
      nota,
      grito: this.escolheGrito(nota),
      estrelas: stars,
      corEstrela: this.scene.theme.star,
      moedas: 0,
      pulo: 0,
      dobro: false,
      moedasVoando: 0,
      pips: mundo && !reduzido ? this.posicoesDosPips() : [],
      textoMundo,
      corMundo,
      semente: (this.level * 31 + 7) | 0,
      /** @type {*} {premio, moedas, extra}, quando finishWin achar um */
      premio: null,
      premioAberto: false,
      premioFechado: false,
      /** @type {*} o que o cartao da fase 100 precisa, guardado por finishWin */
      cartao: null,
      trocou: false,
      anuncio: false,
      reduzido,
      baixa: this.scene.quality === 'low',
    };
    this.fillWorldPip();
    audio.yes(mundo || final);
  }

  /**
   * O grito, na lingua do jogador e no nivel da jogada (`notaDaJogada`):
   * sorteado na lista, sem repetir o anterior.
   * @param {'boa'|'otima'|'perfeita'} nota
   * @returns {string}
   */
  escolheGrito(nota) {
    const chave = nota === 'perfeita' ? 'gritoPerfeita' : nota === 'otima' ? 'gritoOtima' : 'gritoBoa';
    const lista = /** @type {*} */ (t(chave));
    const opcoes = Array.isArray(lista) && lista.length ? lista : [String(lista)];
    const livres = opcoes.length > 1 ? opcoes.filter((g) => g !== this.ultimoGrito) : opcoes;
    const grito = livres[Math.floor(this.rng.next() * livres.length) % livres.length];
    this.ultimoGrito = grito;
    return grito;
  }

  /**
   * Onde estao os pips da fita do mundo, em px CSS do canvas: e de la que eles
   * voam para o centro no fim de mundo.
   * @returns {{x:number, y:number}[]}
   */
  posicoesDosPips() {
    const host = document.getElementById('gameWorldPips');
    if (!host) return [];
    const base = this.canvas.getBoundingClientRect();
    return Array.from(host.querySelectorAll('i')).map((el) => {
      const r = el.getBoundingClientRect();
      return { x: r.left + r.width / 2 - base.left, y: r.top + r.height / 2 - base.top };
    });
  }

  /** @returns {boolean} */
  movimentoReduzido() {
    return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  }

  /**
   * A vitoria acabou de ser gravada (finishWin) com a transicao no ar: o
   * contador salta para o total da fase, as moedas voam para o HUD e o premio
   * fica guardado para a revelacao abrir no tempo dela.
   *
   * Tudo que o selo dizia continua sendo dito: as estrelas sob o grito, as
   * moedas no contador e no HUD, e o resto (recorde e patente) nos toasts que
   * o jogo ja usa em qualquer outra tela.
   * @param {*} result
   * @param {*} session
   * @param {number} stars
   */
  fechaTransicao(result, session, stars) {
    const tr = this.trans;
    const moedas = result.coins + (result.bonusCoins || 0);
    tr.moedas = moedas;
    tr.pulo = 1;
    // A coroa da perfeita leva o bonus ao lado (render/transicoes.js).
    tr.bonusPerfeita = result.perfeita ? BONUS_PERFEITA : 0;
    // Marco da colecao de perfeitas: o bau entra no contador junto e o recado
    // vai num toast, sem parar nada.
    const bau = result.bauPerfeitas ? result.bauPerfeitas.coins : 0;
    if (result.bauPerfeitas) {
      const n = result.bauPerfeitas.n;
      window.setTimeout(() => this.toast(`${t('perfeitasMarco', n)} · +${bau}`), 1100);
      plataforma.measure('perfeitas', `marco-${n}`, 'ganho');
    }
    if (tr.tipo === 'final') {
      // A fase 100 fecha a campanha no cartao, que abre na troca e conta as
      // moedas ele mesmo.
      tr.cartao = { stars, result, session };
      return;
    }
    // No fim de um mundo par vem os dois: o hexagono da barra e a manchete, e a
    // melhoria do mundo entra numa linha embaixo dele, na mesma revelacao.
    const premio = result.unlock || result.prize || null;
    const extra = result.unlock && result.prize ? result.prize : null;
    const gasto = result.unlock ? result.unlock.coins || 0 : 0;
    if (premio) tr.premio = { premio, moedas, extra };

    // As moedas pousam no contador do HUD: o premio fica onde o jogador vai
    // continuar olhando.
    const moedasDoPremio = result.prize && result.prize.kind === 'coins' ? result.prize.coins || 0 : 0;
    // O desbloqueio ja gastou o preco: o contador sobe com as moedas da fase,
    // a barra enche, e so depois a compra desconta.
    const bolsaAntes = this.progress.data.coins + gasto - moedas - moedasDoPremio - bau;
    const vp = this.scene.viewport;
    const p = pontoDasMoedas(tr.t, vp.width, vp.height);
    const base = this.canvas.getBoundingClientRect();
    const de = { x: p.x + base.left, y: p.y + base.top };
    this.flyCoins(de, Math.min(12, Math.max(4, Math.round(moedas / 3))), 0, $('gameCoins'));
    this.countUp($('gameCoins'), this.progress.data.coins + gasto, 260, false, bolsaAntes);
    // Com compra, a barra do hexagono seguinte so aparece depois da revelacao:
    // antes dela ainda e a do que acabou de ser comprado.
    if (!gasto) this.atualizaMeta(260);
    else if (result.unlock) {
      // Durante a revelacao a barra fica cheia: e ela que acabou de pagar - se
      // ela nao tinha enchido sozinha, o saldo completou.
      $('gameMetaFill').style.width = '100%';
      $('gameMetaTxt').textContent = `${gasto}/${gasto}`;
    }
    // Quanto falta para a revelacao sair, contado de agora.
    const fimDoPremio = Math.max(0, PREMIO_INI + PREMIO_DUR - tr.t) * 1000;
    if (gasto) {
      window.setTimeout(() => {
        if (this.screen !== 'game') return;
        $('gameCoins').textContent = String(this.progress.data.coins);
        this.atualizaMeta();
      }, fimDoPremio - 300);
    }

    // No fim de mundo o recado e o premio: um "novo recorde" ao mesmo tempo
    // seria o terceiro texto sobre a cena.
    if (result.best && !premio) this.toast(t('newRecord'));
    // Com premio, a patente espera a revelacao sair: os dois juntos disputavam
    // o centro da tela, e em paisagem baixa o toast caia em cima do nome.
    if (result.rankUp) {
      window.setTimeout(() => this.toast(`${t('playerLevel')} ${this.progress.rank}`), premio ? fimDoPremio + 300 : 900);
    }
  }

  /**
   * Um passo fixo da cena: anda o relogio da transicao e dispara o que tem
   * hora marcada - a revelacao do premio, a troca de fase, o fim da camada.
   *
   * O relogio para sozinho no intervalo comercial (o laco pausa), e para na
   * troca enquanto o intervalo nao volta. Tambem espera a gravacao: se a
   * rajada ainda nao terminou (torre enorme), a transicao segura na revelacao
   * e na troca em vez de trocar de fase com a vitoria pendente.
   * @param {number} dt
   */
  passoTransicao(dt) {
    if (this.entradaT >= 0) {
      this.entradaT += dt;
      if (this.entradaT > 0.7) this.entradaT = -1;
    }
    const tr = this.trans;
    if (!tr) return;
    if (tr.pulo > 0) tr.pulo = Math.max(0, tr.pulo - dt * 5);
    const espera = !!this.pendingWin;
    const { troca, fim } = temposDaTransicao(tr.tipo, !!tr.premio);
    let tempo = tr.t + dt;
    if (tr.tipo === 'mundo' && espera) tempo = Math.min(tempo, PREMIO_INI);
    if (!tr.trocou && (espera || tr.anuncio)) tempo = Math.min(tempo, troca);
    tr.t = tempo;
    if (tr.premio && !tr.premioAberto && tempo >= PREMIO_INI) {
      tr.premioAberto = true;
      if (this.screen === 'game') this.showPrize(tr.premio.premio, tr.premio.moedas, tr.premio.extra);
    }
    if (tr.premioAberto && !tr.premioFechado && tempo >= temposDoMundo(true).varIni) {
      tr.premioFechado = true;
      const box = document.getElementById('prizeReveal');
      if (box) box.hidden = true;
    }
    if (!tr.trocou && !tr.anuncio && !espera && tempo >= troca) this.trocaDeFase(tr);
    if (tr.trocou && tempo >= fim && this.trans === tr) this.trans = null;
  }

  /**
   * A troca de fase, no meio da transicao: o intervalo comercial (com a
   * transicao parada) e a fase seguinte entrando por baixo dela.
   *
   * A ordem e obrigatoria: o intervalo termina ANTES de startLevel, porque
   * startLevel dispara measure('level', N, 'start') e a Poki nao aceita evento
   * nenhum dentro de um intervalo. E passa pelo commercialBreak() da classe,
   * nao pelo da plataforma, senao pula a carencia.
   * @param {*} tr
   */
  async trocaDeFase(tr) {
    if (tr.tipo === 'final') {
      tr.trocou = true;
      const c = tr.cartao;
      if (c && this.screen === 'game') {
        this.liberaHud();
        this.showWin(c.stars, c.result, c.session, true);
      }
      return;
    }
    tr.anuncio = true;
    this.advancing = true;
    const alvo = this.level + 1;
    this.level = alvo;
    await this.commercialBreak('troca');
    // Saiu da fase durante o intervalo: quem limpou a transicao foi o cancelFlow.
    if (this.trans !== tr) return;
    tr.anuncio = false;
    tr.trocou = true;
    this.startLevel(alvo, undefined, true);
  }

  /**
   * A camada da transicao por cima da cena, e o lavado de branco da entrada.
   * @param {CanvasRenderingContext2D} ctx
   */
  desenhaTransicao(ctx) {
    const vp = this.scene.viewport;
    if (this.entradaT >= 0) desenharBranco(ctx, entrada(this.entradaT).branco, vp.width, vp.height);
    const tr = this.trans;
    if (!tr) return;
    desenharTransicao(ctx, tr.tipo, tr.t, { ...tr, W: vp.width, H: vp.height });
  }

  /**
   * Zoom de efeito da cena: o soco da vitoria, em volta do hexagono, e a
   * entrada da fase nova, em volta do centro. `trava` segura o toque enquanto a
   * varredura do fim de mundo ainda cobre a fase nova.
   * @returns {{z:number, fx:number, fy:number, trava:boolean}|null}
   */
  zoomTransicao() {
    const vp = this.scene.viewport;
    const tr = this.trans;
    const parado = this.movimentoReduzido();
    let z = 1;
    let fx = vp.width / 2;
    let fy = vp.height / 2;
    if (tr && !tr.trocou && !parado) {
      z = soco(tr.t);
      fx = tr.fx;
      fy = tr.fy;
    }
    if (this.entradaT >= 0 && !parado) z *= entrada(this.entradaT).zoom;
    const trava = !!(tr && tr.trocou && tr.tipo === 'mundo' && tr.t < temposDoMundo(!!tr.premio).varFim);
    if (z === 1 && !trava) return null;
    return { z, fx, fy, trava };
  }

  /**
   * Revelacao do premio de fim de mundo, no centro da tela: o titulo do mundo
   * concluido, o premio entrando grande e girando, o nome, as moedas da fase,
   * o hexagono trocando na cena atras do veu e o confete.
   *
   * Nos mundos pares 2 a 8 a manchete e o hexagono da barra, e a melhoria do
   * mundo vem em `extra`, numa linha menor embaixo do nome: as duas chegam na
   * mesma vitoria, e duas revelacoes seguidas seriam o dobro da espera.
   * @param {*} premio PrizeResult, ou a compra da barra
   * @param {number} moedas moedas da fase (sem as do premio)
   * @param {*} [extra] premio do mundo que chega junto da compra da barra
   */
  showPrize(premio, moedas, extra = null) {
    const box = $('prizeReveal');
    const porMoedas = premio.via === 'moedas';
    const doMundo = porMoedas ? extra : premio;
    // A barra so compra no fim do mundo: o titulo e sempre o do mundo concluido.
    $('revealTitle').textContent = t('worldClear');
    const { titulo, nome } = this.prizeTexts(premio);
    $('revealKind').textContent = titulo;
    $('revealName').textContent = nome;
    const linhaExtra = $('revealExtra');
    linhaExtra.hidden = !extra;
    if (extra) {
      const textos = this.prizeTexts(extra);
      $('revealExtraTxt').textContent = `${textos.titulo} ${textos.nome}`;
      this.paintPrizeIcon(/** @type {HTMLCanvasElement} */ ($('revealExtraIcon')), extra, 22);
    }
    $('revealCoins').textContent = moedas > 0 ? `+${moedas}` : '';
    const icone = /** @type {HTMLCanvasElement} */ ($('revealIcon'));
    this.paintPrizeIcon(icone, premio, 160);
    // O tamanho na tela e do CSS (uma fracao do palco, que encolhe em paisagem
    // baixa); o pintor grava 160 px no estilo, e o estilo venceria a regra.
    icone.style.width = '';
    icone.style.height = '';
    // Reinicia as animacoes de entrada: sem isso, a segunda revelacao da mesma
    // pagina entraria ja parada no ultimo quadro.
    box.hidden = true;
    void box.offsetWidth;
    box.hidden = false;
    // O icone do fim da fita no HUD "entra" na revelacao: o premio que estava
    // sendo prometido e o que acabou de chegar.
    const hud = document.getElementById('gamePrize');
    if (hud && doMundo) hud.classList.add('claimed');
    this.medirPremio(premio);
    if (extra) this.medirPremio(extra);
    if (premio.kind === 'skin' && premio.id) {
      const id = premio.id;
      window.setTimeout(() => this.swapHexSkin(id), PRIZE_SWAP_MS);
    }
    if (premio.kind === 'coins') this.flyCoins($('revealIcon'), 10, 700, $('gameCoins'));
    audio.prize();
    window.setTimeout(() => this.confetti($('revealIcon')), 380);
  }

  /**
   * Os dois eventos de um premio entregue. Saem na hora, sincronos: o
   * `advanceLevel` que vem depois do selo passa pelo intervalo comercial, e
   * `plataforma.measure` descarta evento dentro de intervalo.
   * @param {*} premio
   */
  medirPremio(premio) {
    if (premio.via === 'moedas') {
      plataforma.measure('premio', 'desbloqueio', 'visible');
      plataforma.measure('premio', `desbloqueio-${premio.id}`, 'ganho');
      return;
    }
    plataforma.measure('premio', `mundo-${premio.world + 1}`, 'visible');
    const oque =
      premio.kind === 'skin' ? `skin-${premio.id}` : premio.kind === 'upgrade' ? `melhoria-${premio.id}` : `moedas-${premio.why || 'bau'}`;
    plataforma.measure('premio', oque, 'ganho');
  }

  /**
   * Titulo e nome de um premio, como o selo e a loja dizem.
   * @param {*} premio PrizeResult
   * @returns {{titulo:string, nome:string}}
   */
  prizeTexts(premio) {
    if (premio.kind === 'skin') return { titulo: t('prizeSkin'), nome: nomeDaSkin(getSkin(premio.id)) };
    if (premio.kind === 'upgrade') {
      const def = UPGRADES.find((u) => u.id === premio.id);
      return { titulo: t('prizeUpgrade'), nome: `${def ? t(def.nameKey) : ''} \u00b7 ${t('upgLevelN', premio.level)}` };
    }
    if (premio.why === 'owned') return { titulo: t('prizeOwned', premio.coins), nome: nomeDaSkin(getSkin(premio.id)) };
    return { titulo: t('prizeCoins'), nome: `+${premio.coins}` };
  }

  /**
   * O hexagono troca de skin na cena, com faiscas da cor nova. Nao passa por
   * `useSkin`: limpar o cache de sprites travaria um quadro, e a chave do
   * sprite do hexagono ja leva o id da skin.
   * @param {string} id
   */
  swapHexSkin(id) {
    const scene = this.scene;
    if (this.screen !== 'game' || !scene.session) return;
    const nova = getSkin(id);
    scene.skin = nova;
    const mundo = scene.session.world;
    if (mundo && mundo.hexBody && scene.particles) {
      const pos = mundo.hexTransform();
      const cor = nova.stroke || '#ffd84a';
      scene.particles.spark(pos.x, pos.y, cor, 28, (/** @type {number} */ n) => this.rng.next() * n);
    }
    if (scene.camera) scene.camera.addTrauma(0.15);
  }

  /**
   * Confete em DOM saindo de um elemento. "Confetti, a happy sound, a few words
   * of praise at every milestone" e o que a Poki pede; o fim de mundo e o
   * marco. Nada com movimento reduzido, e metade em qualidade baixa.
   * @param {HTMLElement|null} de
   */
  confetti(de) {
    if (!de || this.screen !== 'game') return;
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const r = de.getBoundingClientRect();
    const cores = ['#ffd84a', '#ff5fa2', '#4fd1ff', '#7dff6a', '#b57cff', '#ff9a3c'];
    const n = this.scene.quality === 'low' ? 12 : 22;
    for (let i = 0; i < n; i++) {
      const el = document.createElement('i');
      el.className = 'confete';
      el.style.left = `${r.left + r.width / 2}px`;
      el.style.top = `${r.top + r.height / 2}px`;
      el.style.background = cores[i % cores.length];
      document.body.appendChild(el);
      const ang = (i / n) * Math.PI * 2 + this.rng.next() * 0.5;
      const dist = 70 + this.rng.next() * 110;
      const dx = Math.cos(ang) * dist;
      const dy = Math.sin(ang) * dist * 0.75 + 60;
      const giro = (this.rng.next() - 0.5) * 720;
      el.animate(
        [
          { transform: 'translate(-50%, -50%) rotate(0deg)', opacity: 1 },
          { transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px)) rotate(${giro}deg)`, opacity: 0 },
        ],
        { duration: 1000 + this.rng.next() * 300, easing: 'cubic-bezier(0.2, 0.7, 0.3, 1)', fill: 'forwards' },
      ).onfinish = () => el.remove();
    }
  }

  /** Devolve o selo ao estado comum: sem revelacao, sem "Quase!". */
  resetSeal() {
    const box = document.getElementById('flowSeal');
    if (box) box.classList.remove('miss');
    const revelacao = document.getElementById('prizeReveal');
    if (revelacao) revelacao.hidden = true;
  }

  /**
   * A barra do proximo hexagono, embaixo das moedas no HUD: o icone dele, a
   * barra e "moedas/preco". So existe nos mundos pares 2 a 8, conta so as
   * moedas ganhas nas fases deste mundo - comeca do zero na primeira - e o fim
   * do mundo compra o hexagono (`Progress.compraDaBarra`). Nos outros mundos
   * ela some: o proximo hexagono e o premio do fim da fita.
   * @param {number} [atraso] ms ate aplicar, para andar junto com o contador
   */
  atualizaMeta(atraso = 0) {
    const box = document.getElementById('gameMeta');
    if (!box) return;
    const mundo = this.origem.mundo;
    const alvo = this.progress.barraAlvo(mundo);
    if (!alvo) {
      box.hidden = true;
      return;
    }
    box.hidden = false;
    const cv = /** @type {HTMLCanvasElement} */ ($('gameMetaIcon'));
    if (cv.dataset.skin !== alvo.id) {
      this.paintPrizeIcon(cv, { kind: 'skin', id: alvo.id }, 20);
      cv.dataset.skin = alvo.id;
    }
    const moedas = this.progress.barraMoedasDe(mundo);
    const frac = Math.max(0, Math.min(1, moedas / alvo.cost));
    const aplica = () => {
      $('gameMetaFill').style.width = `${Math.round(frac * 100)}%`;
      $('gameMetaTxt').textContent = `${Math.min(moedas, alvo.cost)}/${alvo.cost}`;
      box.classList.toggle('cheia', frac >= 1);
    };
    if (atraso) window.setTimeout(aplica, atraso);
    else aplica();
  }

  /**
   * A fita do mundo no HUD: um pip por fase e, no fim, o premio que o mundo da.
   * O numero de pips sai de `worldSize`, como tudo que fala de fronteira de
   * mundo - cinco cravado no HTML seria o mesmo erro do dez de antes.
   */
  buildWorldPips() {
    const host = document.getElementById('gameWorldPips');
    if (!host) return;
    const o = this.origem;
    const p = this.progress;
    host.innerHTML = '';
    for (let i = 0; i < o.tamanho; i++) {
      const lvl = o.primeira + i;
      const pip = document.createElement('i');
      const feita = lvl <= LEVEL_COUNT ? p.starsOf(lvl) > 0 || p.wasSkipped(lvl) : lvl < (p.data.alem || 0);
      if (i === o.posNoMundo) pip.className = 'now';
      else if (feita) pip.className = 'on';
      host.appendChild(pip);
    }
    const cv = document.createElement('canvas');
    cv.id = 'gamePrize';
    const ja = p.prizeClaimed(o.mundo);
    this.paintPrizeIcon(cv, ja ? this.nominalPrize(o.mundo) : p.resolvePrize(o.mundo), 18);
    if (ja) cv.classList.add('claimed');
    cv.setAttribute('aria-label', t('prizeNext'));
    host.appendChild(cv);
  }

  /** O pip da fase vencida acende. */
  fillWorldPip() {
    const host = document.getElementById('gameWorldPips');
    const pip = host && host.querySelector('i.now');
    if (pip) pip.className = 'on pop';
  }

  /**
   * O premio do mundo como foi anunciado, para desenhar um que ja foi entregue.
   * @param {number} w
   * @returns {*}
   */
  nominalPrize(w) {
    const p = worldPrize(w, WORLD_COUNT);
    if ('skin' in p) return { world: w, kind: 'skin', id: p.skin };
    if ('upgrade' in p) return { world: w, kind: 'upgrade', id: p.upgrade, level: 1 };
    return { world: w, kind: 'coins', coins: p.coins, why: 'chest' };
  }

  /**
   * Icone de um premio: o hexagono da skin, o glifo da melhoria ou a moeda do
   * bau. Chapado, como a joia: sem halo e sem mancha radial.
   * @param {HTMLCanvasElement} cv
   * @param {*} premio PrizeResult
   * @param {number} lado em pixels CSS
   */
  paintPrizeIcon(cv, premio, lado) {
    if (premio.kind === 'skin' && premio.id) {
      this.paintSkinSwatch(cv, getSkin(premio.id), lado, 0.42);
      return;
    }
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    cv.width = Math.round(lado * dpr);
    cv.height = Math.round(lado * dpr);
    cv.style.width = `${lado}px`;
    cv.style.height = `${lado}px`;
    const ctx = /** @type {CanvasRenderingContext2D} */ (cv.getContext('2d'));
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, lado, lado);
    const c = lado / 2;
    if (premio.kind === 'upgrade') {
      // Melhoria: um hexagono dourado vazado com uma seta dupla para cima.
      const r = lado * 0.42;
      hexPath(ctx, c, c, r);
      ctx.fillStyle = '#5a3d08';
      ctx.fill();
      hexPath(ctx, c, c, r - lado * 0.04);
      ctx.strokeStyle = '#ffd84a';
      ctx.lineWidth = Math.max(1.2, lado * 0.08);
      ctx.lineJoin = 'round';
      ctx.stroke();
      ctx.strokeStyle = '#fff3c4';
      ctx.lineWidth = Math.max(1.2, lado * 0.085);
      ctx.lineCap = 'round';
      for (const dy of [-0.1, 0.12]) {
        ctx.beginPath();
        ctx.moveTo(c - lado * 0.17, c + lado * (dy + 0.08));
        ctx.lineTo(c, c + lado * (dy - 0.08));
        ctx.lineTo(c + lado * 0.17, c + lado * (dy + 0.08));
        ctx.stroke();
      }
      return;
    }
    // Moedas: um disco dourado chapado com o aro mais escuro e a mesma bolinha
    // que o contador do HUD usa.
    ctx.beginPath();
    ctx.arc(c, c, lado * 0.4, 0, Math.PI * 2);
    ctx.fillStyle = '#d99a00';
    ctx.fill();
    ctx.beginPath();
    ctx.arc(c, c, lado * 0.31, 0, Math.PI * 2);
    ctx.fillStyle = '#ffd84a';
    ctx.fill();
    ctx.beginPath();
    ctx.arc(c, c, lado * 0.12, 0, Math.PI * 2);
    ctx.fillStyle = '#fff3c4';
    ctx.fill();
  }

  /**
   * Agenda o proximo passo do fluxo continuo e guarda qual e, para o toque do
   * jogador poder adianta-lo (skipWait).
   * @param {()=>void} passo
   * @param {number} ms
   */
  scheduleFlow(passo, ms, piso = 300) {
    window.clearTimeout(this.flowTimer);
    this.flowNext = passo;
    this.flowShownAt = performance.now();
    this.flowFloor = piso;
    this.flowTimer = window.setTimeout(() => {
      this.flowNext = null;
      passo();
    }, ms);
  }

  /**
   * Toque depois do fim da fase: com o selo "Quase!" na tela, vai direto para
   * o recomeco da derrota sem parada. Os 300 ms de piso impedem que o mesmo
   * toque que derrubou o hexagono engula o selo.
   *
   * A vitoria nao passa por aqui: a transicao do stringcut tem tempo fixo, e
   * o Evandro escolheu manter assim - o toque nao adianta o grito, a revelacao
   * nem a troca. Ela nao agenda `flowTimer`, entao este metodo nao acha passo.
   */
  skipWait() {
    if (this.screen !== 'game' || !this.flowTimer || this.advancing || !this.flowNext) return;
    if (performance.now() - this.flowShownAt < (this.flowFloor || 300)) return;
    const passo = this.flowNext;
    window.clearTimeout(this.flowTimer);
    this.flowTimer = 0;
    this.flowNext = null;
    passo();
  }

  /** Esconde o selo do fluxo. */
  hideFlowSeal() {
    const box = document.getElementById('flowSeal');
    if (box) box.hidden = true;
    this.resetSeal();
  }

  /** Cancela uma transicao em curso e devolve a tela ao estado normal. */
  cancelFlow() {
    window.clearTimeout(this.flowTimer);
    this.flowTimer = 0;
    this.flowNext = null;
    window.clearTimeout(this.loseTimer);
    this.loseTimer = 0;
    this.advancing = false;
    this.trans = null;
    this.entradaT = -1;
    this.hideFlowSeal();
  }

  /**
   * Do cartao de vitoria para a fase seguinte (a 100, e toda fase quando a
   * automacao desliga o fluxo). No jogo corrido quem troca e trocaDeFase().
   *
   * A ordem aqui e obrigatoria: o intervalo comercial tem que terminar ANTES
   * de startLevel, porque startLevel dispara measure('level', N, 'start') e a
   * Poki nao aceita evento nenhum dentro de um intervalo. E passa pelo
   * commercialBreak() da classe, nao pelo da plataforma, senao pula a carencia.
   */
  async advanceLevel() {
    this.flowTimer = 0;
    this.advancing = true;
    const target = this.level + 1;
    this.level = target;
    await this.commercialBreak('proxima');
    this.startLevel(target, undefined, true);
  }

  /**
   * Tira voltar e pausar do ar: a fase ja acabou (celebracao, transicao,
   * derrota a caminho) e o premio so e gravado no fim da rajada.
   */
  travaHud() {
    /** @type {HTMLButtonElement} */ ($('gameBack')).disabled = true;
    /** @type {HTMLButtonElement} */ ($('gamePause')).disabled = true;
  }

  /** Devolve voltar e pausar ao jogador. */
  liberaHud() {
    /** @type {HTMLButtonElement} */ ($('gameBack')).disabled = false;
    /** @type {HTMLButtonElement} */ ($('gamePause')).disabled = false;
  }

  /**
   * Uma peca da rajada estourou: o contador sob o grito sobe, e a peca vira
   * uma moeda voando para o HUD.
   * @param {number} done
   * @param {number} total
   * @param {number} [x] em metros
   * @param {number} [y]
   */
  onBonusPiece(done, total, x, y) {
    // A rajada estoura uma peca a cada um ou dois quadros: tocando todas, a
    // escala do bonusPop vira chiado.
    const agora = performance.now();
    if (agora - this.ultimoPop >= 40) {
      this.ultimoPop = agora;
      audio.bonusPop(done, total);
      if (this.chuvaAtiva) audio.coin(done);
    }
    const tr = this.trans;
    if (!tr) return;
    tr.moedas = done * (this.chuvaAtiva ? CHUVA_COINS_PER_PIECE : BONUS_COINS_PER_PIECE);
    tr.pulo = 1;
    if (x === undefined || y === undefined || tr.moedasVoando >= MOEDAS_DA_RAJADA) return;
    tr.moedasVoando++;
    const [sx, sy] = this.scene.camera.toScreen(x, y);
    const base = this.canvas.getBoundingClientRect();
    this.flyCoins({ x: sx + base.left, y: sy + base.top }, 1, 0, $('gameCoins'));
  }

  /**
   * Combo fechado: mais de uma peca caiu pelo mesmo toque.
   * @param {number} n
   * @param {number} x em metros
   * @param {number} y
   */
  onCombo(n, x, y) {
    audio.combo(n);
    this.scene.camera.addTrauma(Math.min(0.42, 0.1 + n * 0.05));
    this.floatText(`${t('combo')} x${n}`, x, y, 'combo');
  }

  /**
   * Texto que sobe e some, ancorado num ponto do mundo.
   * @param {string} text
   * @param {number} wx em metros
   * @param {number} wy
   * @param {string} kind
   */
  floatText(text, wx, wy, kind) {
    const [sx, sy] = this.scene.camera.toScreen(wx, wy);
    if (!isFinite(sx) || !isFinite(sy)) return;
    const el = document.createElement('div');
    el.className = `floater ${kind}`;
    el.textContent = text;
    el.style.left = `${sx}px`;
    el.style.top = `${sy}px`;
    document.body.appendChild(el);
    el.animate(
      [
        { transform: 'translate(-50%, -50%) scale(0.6)', opacity: 0 },
        { transform: 'translate(-50%, -110%) scale(1.1)', opacity: 1, offset: 0.25 },
        { transform: 'translate(-50%, -220%) scale(1)', opacity: 0 },
      ],
      { duration: 700, easing: 'cubic-bezier(0.2,0.7,0.3,1)', fill: 'forwards' },
    ).onfinish = () => el.remove();
  }

  /**
   * @param {number} stars
   * @param {*} result
   * @param {*} session
   * @param {boolean} [calado] a transicao ja tocou o grito: sem o segundo arpejo
   */
  showWin(stars, result, session, calado = false) {
    if (!calado) audio.win();
    // No fim de um mundo o cartao fecha um capitulo, e nao uma fase; na 100 ele
    // fecha a campanha, e a 101 vem logo depois.
    $('winTitle').textContent =
      this.level === LEVEL_COUNT ? t('levelsCleared', LEVEL_COUNT) : this.atWorldEnd() ? t('worldClear') : t('victory');
    this.setStars('winStars', 0);
    $('winCoins').textContent = '0';
    $('winXp').textContent = '0';
    $('winNote').textContent = result.best && !result.prize ? t('newRecord') : '';
    // O premio de mundo tambem aparece no cartao: e o caminho da fase 100 e de
    // toda vitoria quando a automacao desliga o fluxo.
    // No fim de um mundo par a manchete e o hexagono da barra, como na revelacao.
    const linhaPremio = document.getElementById('winPrize');
    const destaque = result.unlock || result.prize;
    if (linhaPremio) {
      linhaPremio.hidden = !destaque;
      if (destaque) {
        const { titulo, nome } = this.prizeTexts(destaque);
        $('winPrizeTitle').textContent = titulo;
        $('winPrizeName').textContent = nome;
        this.paintPrizeIcon(/** @type {HTMLCanvasElement} */ ($('winPrizeIcon')), destaque, 40);
        this.medirPremio(destaque);
        if (result.unlock && result.prize) this.medirPremio(result.prize);
      }
    }
    // Linha de bonus: so aparece quando houve merito a mostrar, e diz de onde
    // veio - senao o jogador ve uma moeda a mais e nao sabe por que.
    const bonusEl = $('winBonus');
    const sobraram = session && session.bonusTotal ? session.bonusTotal : result.bonusPieces || 0;
    const ganho = (result.bonusCoins || 0) + (result.bonusXp || 0);
    if (bonusEl) {
      if (ganho > 0) {
        const partes = [];
        // Na fase 100 a cascata e a chuva de moedas: as mesmas pecas, em dobro.
        if (result.chuvaPieces > 0) partes.push(`${t('chuvaSeal')} x${result.chuvaPieces}`);
        else if (sobraram > 0) partes.push(`${t('bonusIntact')} x${sobraram}`);
        if (session && session.bestCombo > 1) partes.push(`${t('combo')} x${session.bestCombo}`);
        $('winBonusLbl').textContent = t('bonusTitle');
        $('winBonusWhat').textContent = partes.join('  \u00b7  ');
        $('winBonusValue').textContent = `+${result.bonusCoins}`;
        bonusEl.hidden = false;
      } else {
        bonusEl.hidden = true;
      }
    }
    $('winNext').textContent = t('next');
    $('winRetry').textContent = t('retry');
    // Tentar de novo so vale enquanto ha o que melhorar: com as tres estrelas
    // o botao nao leva a lugar nenhum e ainda divide a fileira com "proxima",
    // que e para onde o jogador quer ir. Sem ele, "proxima" cresce sozinha e
    // ocupa a fileira inteira - a regra `.card .row .btn` ja e `flex: 1 1`.
    $('winRetry').hidden = stars >= 3;
    /** @type {HTMLButtonElement} */ ($('winDouble')).disabled = false;
    $('winDouble').textContent = `${t('doubleReward')}`;
    if (VIDEO_NA_HORA) dobrarNaHora($('winDouble'));
    this.show('win');
    // Depois do show, que e quem zera as ofertas contadas.
    this.ofertaVisivel('proxima');
    if (VIDEO_NA_HORA ? !$('winDouble').hidden : COM_ANUNCIOS) this.ofertaVisivel('dobrar-premio');
    if (stars < 3) this.ofertaVisivel('repetir');

    // Estrelas e contadores animam depois que a tela aparece.
    for (let i = 1; i <= stars; i++) {
      window.setTimeout(() => {
        this.setStars('winStars', i);
        audio.star(i - 1);
      }, 180 * i);
    }
    const moedas = result.coins + (result.bonusCoins || 0);
    const bolsaAntes = this.progress.data.coins - moedas;
    $('winPurse').textContent = String(bolsaAntes);
    this.countUp($('winCoins'), result.coins, 180 * stars + 120, true);
    this.flyCoins($('winCoins'), Math.min(12, Math.max(4, Math.round(moedas / 3))), 180 * stars + 160);
    this.countUp($('winXp'), result.xp, 180 * stars + 260, false);
    this.countUp($('winPurse'), this.progress.data.coins, 180 * stars + 700, false, bolsaAntes);
    if (result.rankUp) {
      window.setTimeout(() => this.toast(`${t('playerLevel')} ${this.progress.rank}`), 900);
    }
  }

  /**
   * Lanca moedas do bloco de recompensa ate um contador.
   * @param {HTMLElement|{x:number, y:number}} from elemento, ou ponto em px CSS
   *   da janela (o contador sob o grito e as pecas da rajada moram no canvas)
   * @param {number} count
   * @param {number} delay
   * @param {HTMLElement} [target] contador de destino; a bolsa do cartao por padrao
   */
  flyCoins(from, count, delay, target = $('winPurse')) {
    if (!target || !from) return;
    window.setTimeout(() => {
      const a = 'getBoundingClientRect' in from ? from.getBoundingClientRect() : { left: from.x, top: from.y, width: 0, height: 0 };
      const b = target.getBoundingClientRect();
      for (let i = 0; i < count; i++) {
        const dot = document.createElement('div');
        dot.className = 'coinfly';
        const sx = a.left + a.width / 2 + (this.rng.next() - 0.5) * 46;
        const sy = a.top + a.height / 2 + (this.rng.next() - 0.5) * 22;
        dot.style.left = `${sx}px`;
        dot.style.top = `${sy}px`;
        document.body.appendChild(dot);
        const dx = b.left + b.width / 2 - sx;
        const dy = b.top + b.height / 2 - sy;
        const lift = -60 - this.rng.next() * 70;
        dot.animate(
          [
            { transform: 'translate(0,0) scale(1)', opacity: 1 },
            { transform: `translate(${dx * 0.45}px, ${lift}px) scale(1.25)`, opacity: 1, offset: 0.45 },
            { transform: `translate(${dx}px, ${dy}px) scale(0.5)`, opacity: 0 },
          ],
          { duration: 700 + this.rng.next() * 260, delay: i * 55, easing: 'cubic-bezier(0.3,0,0.4,1)', fill: 'forwards' },
        ).onfinish = () => dot.remove();
      }
    }, delay);
  }

  /**
   * @param {HTMLElement} el
   * @param {number} target
   * @param {number} delay
   * @param {boolean} sound
   */
  countUp(el, target, delay, sound, from = 0) {
    window.setTimeout(() => {
      const span = target - from;
      const steps = Math.min(18, Math.max(1, Math.abs(span)));
      let i = 0;
      const timer = window.setInterval(() => {
        i++;
        el.textContent = String(Math.round(from + (span * i) / steps));
        if (sound) audio.coin(i);
        if (i >= steps) window.clearInterval(timer);
      }, 42);
    }, delay);
  }

  showLose() {
    audio.lose();
    $('loseTitle').textContent = t('gameOver');
    const p = this.progress;
    const perdida = this.scene.session;
    $('loseNote').textContent = this.motivoTexto(perdida ? perdida.motivo : null);
    // Embaralhar: so faz sentido quando a fase tem mais de um layout aprovado.
    // Cinco das cem tem um so; ali o botao nao aparece em vez de gastar um
    // consumivel para devolver a mesma coisa.
    const shuffle = /** @type {HTMLButtonElement} */ ($('loseShuffle'));
    const restam = p.boostCount('shuffle');
    shuffle.hidden = (this.variantCount || 1) < 2;
    shuffle.disabled = restam <= 0;
    shuffle.textContent = restam > 0 ? `${t('shuffle')}  x${restam}` : t('shuffleNone');

    // Pular fase fica sempre a mao, ao lado de "tentar de novo". Ficou
    // escondido atras de tres derrotas seguidas NA MESMA FASE durante um
    // merge, o que na pratica significava nunca: tocar em "inicio" e voltar
    // zerava a contagem.
    const skip = /** @type {HTMLButtonElement} */ ($('loseSkip'));
    // Sem plataforma nao ha video, e a regra da Poki nao se aplica: ali o
    // pular vira botao comum, aberto depois de tres derrotas, para o jogador
    // nao ficar preso numa fase dura sem nenhuma saida.
    // Na GamePush (VIDEO_NA_HORA) o video e conferido agora: sem anuncio, o
    // caminho gratuito da itch.
    skip.classList.toggle('ad', VIDEO_NA_HORA ? videoAgora() : COM_ANUNCIOS);
    // A 100 fecha a campanha e se vence; depois dela pular volta a existir.
    skip.hidden =
      this.level === LEVEL_COUNT ||
      (VIDEO_NA_HORA ? !skip.classList.contains('ad') && this.lossStreak < 3 : !COM_ANUNCIOS && this.lossStreak < 3);
    skip.disabled = false;
    skip.textContent = t('skipLevel');
    if (VIDEO_NA_HORA) rotuloDeVideo(skip);
    $('loseSkipNote').textContent = skip.hidden ? '' : t('skipNoStars');
    // Voltar uma jogada so existe quando houve jogada: sem ponto de volta ele
    // devolveria a fase do inicio, que e o "tentar de novo" gratuito ao lado.
    const revive = /** @type {HTMLButtonElement} */ ($('loseRevive'));
    const session = this.scene.session;
    revive.classList.toggle('ad', VIDEO_NA_HORA ? videoAgora() : COM_ANUNCIOS);
    revive.hidden = !session || !session.checkpoint;
    revive.disabled = false;
    revive.textContent = t('revive');
    if (VIDEO_NA_HORA) rotuloDeVideo(revive);
    this.show('lose');
    this.ofertaVisivel('repetir');
    if (!revive.hidden) this.ofertaVisivel('voltar-jogada');
    if (!skip.hidden) this.ofertaVisivel('pular-fase');
    if (!shuffle.hidden) this.ofertaVisivel('embaralhar');
  }

  pauseLevel() {
    if (this.screen !== 'game' || !this.scene.session) return;
    // Celebracao e transicao nao se pausam: a fase ja acabou e os botoes do
    // HUD estao fora do ar. Sem esta guarda, Escape entrava por tras deles.
    if (this.pendingWin || this.flowTimer || this.advancing || (this.trans && !this.trans.trocou)) return;
    // Nem com a derrota ja decidida: a pausa escondia o cartao que estava a
    // caminho, e ao continuar sobrava uma fase terminada sem saida nenhuma.
    if (this.loseTimer || this.scene.session.finished) return;
    this.paused = true;
    this.scene.session.paused = true;
    plataforma.gameplayStop();
    audio.button();
    // A trilha tocava na tela de pausa: quem pulsa o sequenciador e o passo da
    // cena, que segue rodando, e ele nao sabia de pausa nenhuma.
    audio.holdMusic();
    this.buildPause();
    this.show('pause');
  }

  /** Conteudo da tela de pausa: onde o jogador esta e como esta indo. */
  buildPause() {
    const session = this.scene.session;
    $('pauseWhere').textContent = `${themeLabel(this.origem.tema)} \u00b7 ${t('level')} ${this.level}`;
    this.setStars('pauseStars', session ? session.stars : 0);
    const par = session && session.par ? ` \u00b7 ${t('par')} ${session.par}` : '';
    $('pauseTaps').textContent = session ? `${t('taps')} ${session.taps}${par}` : '';
    $('pauseTaps').classList.toggle('perfeita', this.progress.perfeitaEm(this.level));
    const toggle = (/** @type {string} */ id, /** @type {boolean} */ on) => {
      const el = document.getElementById(id);
      if (!el) return;
      el.classList.toggle('off', !on);
      el.setAttribute('aria-pressed', on ? 'true' : 'false');
    };
    toggle('pauseSound', audio.sfxOn);
    toggle('pauseMusic', audio.musicOn);
  }

  /** @param {boolean} [clique] o jogador tocou em continuar (a volta do portal nao toca o som) */
  async resumeLevel(clique = true) {
    if (clique) audio.button();
    this.paused = false;
    audio.releaseMusic();
    this.show('game');
    // Voltar de uma parada para o jogo e o momento certo do intervalo, mas so
    // quando havia jogo de fato. Pausar antes do primeiro toque nao e uma
    // interrupcao de gameplay, e um anuncio ali seria injustificado.
    const wasPlaying = !!this.scene.session && this.scene.session.state === 'playing';
    // So o toque em continuar abre o intervalo: a volta sozinha (portal, aba) nao.
    if (wasPlaying && clique) await this.commercialBreak('retomar');
    if (this.scene.session) {
      this.scene.session.paused = false;
      if (wasPlaying && this.scene.session.state === 'playing') plataforma.gameplayStart();
    }
  }

  /**
   * Intervalo comercial, depois da carencia do comeco do jogo. Todo intervalo
   * passa por aqui: chamar `plataforma.commercialBreak()` direto pularia a carencia.
   *
   * O `ponto` diz de onde o intervalo vem: `troca` (fluxo continuo), `proxima`
   * (cartao de vitoria), `recomeco` (derrota sem parada), `repetir` (cartao) e
   * `retomar` (saindo da pausa). A Poki ignora; o app tem frequencia propria e
   * nunca mostra ao retomar (src/app/nativo.js).
   * @param {'troca'|'proxima'|'recomeco'|'repetir'|'retomar'} ponto
   */
  async commercialBreak(ponto) {
    if (this.progress.data.unlocked - 1 < FASES_SEM_INTERVALO) return;
    await plataforma.commercialBreak(ponto);
  }

  quitLevel() {
    audio.buttonBack();
    plataforma.gameplayStop();
    this.cancelFlow();
    this.paused = false;
    audio.releaseMusic();
    if (this.scene.session) this.scene.session.paused = false;
    // Sair no meio da celebracao nao pode custar a fase vencida, e tem que ser
    // ANTES de showAmbient(): ele troca a sessao da cena, e a gravacao le os
    // toques e as pecas intactas dela. Fechando aqui, o finishWin que ainda
    // esta agendado nao acha vitoria pendente e nao faz nada.
    let premio = null;
    if (this.pendingWin) {
      this.commitPendingWin();
      premio = this.lastResult ? this.lastResult.prize : null;
    }
    this.showAmbient();
    this.show('home');
    // O premio foi gravado, mas o selo nao chegou a entrar: o recado vai no
    // toast, e a home ja mostra o hexagono novo.
    if (premio) {
      const { titulo, nome } = this.prizeTexts(premio);
      this.toast(`${titulo} ${nome}`);
      this.medirPremio(premio);
    }
  }

  /**
   * Grava uma vitoria pendente sem abrir cartao nem disparar o fluxo.
   *
   * Conta as pecas que a celebracao ja estourou (`bonusDone`), e nao as que
   * sobraram (`bonusTotal`): o jogador saiu no meio da contagem, e o premio e
   * o que ele viu somar.
   */
  commitPendingWin() {
    const session = this.scene.session;
    const pend = this.pendingWin;
    if (!session || !pend) return;
    this.pendingWin = null;
    this.lastResult = this.progress.finishLevel({
      level: this.level,
      stars: pend.stars,
      won: pend.won,
      taps: session.taps,
      par: session.par || 0,
      bonusPieces: this.chuvaAtiva ? 0 : session.bonusDone,
      comboScore: session.comboScore,
      comboPieces: session.comboPieces,
      chuvaPieces: this.chuvaAtiva ? session.bonusDone : 0,
    });
    this.hideChuva();
    this.informaProgresso();
  }

  /**
   * Quantas fases da campanha ja foram concluidas, para a plataforma (a
   * CrazyGames mostra a porcentagem; as outras ignoram). Conta fase com
   * estrela, e nao `unlocked`: fase pulada com video nao foi concluida.
   */
  informaProgresso() {
    let fases = 0;
    for (let lvl = 1; lvl <= LEVEL_COUNT; lvl++) if (this.progress.starsOf(lvl) >= 1) fases++;
    plataforma.progresso(fases);
  }

  async nextLevel() {
    audio.button();
    await this.advanceLevel();
  }

  /**
   * Remonta a fase com outra variante aprovada, gastando um consumivel.
   * Nunca e condicao para progredir: "tentar de novo" continua gratuito.
   */
  shuffleLevel() {
    if ((this.variantCount || 1) < 2) {
      this.toast(t('shuffleOnly'));
      return;
    }
    if (!this.progress.spendBoost('shuffle')) {
      this.toast(t('shuffleNone'));
      return;
    }
    audio.button();
    this.toast(t('shuffleUsed'));
    this.startLevel(this.level, this.outraVariante());
    this.refreshScreen();
  }

  /**
   * Um indice de variante diferente do atual, sempre: embaralhar tem que mudar
   * algo. So faz sentido com duas ou mais.
   * @returns {number}
   */
  outraVariante() {
    const lista = this.variantesPermitidas || [this.variantIndex];
    if (lista.length < 2) return this.variantIndex;
    const pos = Math.max(0, lista.indexOf(this.variantIndex));
    return lista[(pos + 1 + Math.floor(this.rng.next() * (lista.length - 1))) % lista.length];
  }

  /** @param {boolean} fromPause */
  async retry(fromPause) {
    audio.button();
    this.paused = false;
    if (this.scene.session) this.scene.session.paused = false;
    if (!fromPause) await this.commercialBreak('repetir');
    // Mesma fase, mesmo layout: repetir tem que ser repetir.
    this.startLevel(this.level, this.variantIndex);
  }

  // ------------------------------------------------------- videos opcionais

  async doubleReward() {
    const btn = /** @type {HTMLButtonElement} */ ($('winDouble'));
    btn.disabled = true;
    const ok = await plataforma.rewardedBreak('small');
    if (ok && this.lastResult) {
      this.progress.addCoins(this.lastResult.coins);
      this.progress.data.xp += this.lastResult.xp;
      this.progress.flush();
      $('winCoins').textContent = String(this.lastResult.coins * 2);
      $('winXp').textContent = String(this.lastResult.xp * 2);
      audio.win();
      this.toast(`+${this.lastResult.coins}`);
      this.lastResult = null;
      this.refreshScreen();
    } else {
      btn.disabled = false;
    }
  }

  async skipByAd() {
    const btn = /** @type {HTMLButtonElement} */ ($('loseSkip'));
    btn.disabled = true;
    const ok = (VIDEO_NA_HORA ? btn.classList.contains('ad') : COM_ANUNCIOS) ? await plataforma.rewardedBreak('medium') : true;
    if (!ok) {
      btn.disabled = false;
      return;
    }
    this.lossStreak = 0;
    const p = this.progress;
    // Pular nao da estrela nem premio de mundo: o video adianta o caminho,
    // nunca o progresso. O premio de um fim de mundo pulado fica pendente ate
    // o jogador vencer aquela fase. Depois da 100 nao ha estrela a faltar, e a
    // lista de puladas cresceria sem fim - so o `alem` anda.
    if (this.level > LEVEL_COUNT) {
      p.data.alem = Math.max(p.data.alem || 0, this.level + 1);
    } else {
      p.markSkipped(this.level);
      if (this.level >= p.data.unlocked) p.data.unlocked = Math.min(LEVEL_COUNT, this.level + 1);
    }
    p.flush();
    this.level += 1;
    this.startLevel(this.level);
  }

  async dailyByAd() {
    const btn = /** @type {HTMLButtonElement} */ ($('btnDaily'));
    btn.disabled = true;
    const ok = (VIDEO_NA_HORA ? btn.classList.contains('ad') : COM_ANUNCIOS) ? await plataforma.rewardedBreak('medium') : true;
    if (ok) {
      const amount = 60 + this.progress.rank * 12;
      this.progress.addCoins(amount);
      this.progress.claimDaily();
      audio.coin(2);
      this.toast(`+${amount}`);
    }
    this.refreshScreen();
  }

  /**
   * Equipa uma skin e deixa a cena coerente com ela.
   * @param {string} skinId
   */
  useSkin(skinId) {
    this.progress.equipSkin(skinId);
    this.scene.skin = getSkin(skinId);
    if (this.scene.sprites) this.scene.sprites.clear();
  }

  /**
   * @param {string} skinId
   * @returns {Promise<void>}
   */
  async unlockSkinByAd(skinId) {
    const ok = await plataforma.rewardedBreak('large');
    if (!ok) return;
    this.progress.grantSkin(skinId);
    this.useSkin(skinId);
    audio.win();
    this.buildShop();
    this.refreshScreen();
  }

  // ---------------------------------------------------------- so no app

  /**
   * Veu do video recompensado enquanto ele carrega (src/app/nativo.js). Sobe no
   * clique e segura a tela inteira: sem ele os botoes continuavam vivos por ate
   * 8 s, e o video podia abrir por cima de outra tela - ou pular a fase errada.
   * @param {boolean} on
   */
  veuDoVideo(on) {
    const veu = $('adVeil');
    if (on) $('adVeilTxt').textContent = t('carregandoVideo');
    veu.hidden = !on;
  }

  /**
   * Botao voltar do Android. So o app chama: o Esc continua em onKey, e na
   * Poki ele nao faz nada nos cartoes de fim de fase. Na fase o voltar pausa (e
   * as guardas de pauseLevel recusam durante celebracao e transicao); na home
   * o app vai para tras em vez de fechar.
   */
  voltar() {
    const clica = (/** @type {string} */ id) => {
      const botao = document.getElementById(id);
      if (botao && acionavel(botao)) botao.click();
    };
    if (this.screen === 'game') this.pauseLevel();
    else if (this.screen === 'home') plataforma.minimizar();
    else if (this.screen === 'win') clica('winHome');
    else if (this.screen === 'lose') clica('loseHome');
    else {
      const volta = TECLA_VOLTA[/** @type {keyof typeof TECLA_VOLTA} */ (this.screen)];
      if (volta) clica(volta);
    }
  }

  /**
   * O app saiu da frente com a fase em jogo: abre a pausa, para a volta ser
   * uma escolha do jogador. Com a fase ainda sem toque nao ha o que pausar, e
   * celebracao, transicao e derrota a caminho sao recusadas por pauseLevel.
   */
  /**
   * O portal (src/portais/) pausou ou devolveu o jogo fora de um anuncio: o
   * botao de pausa do site, o menu dele por cima. Numa fase, a tela de pausa do
   * jogo - a pausa tem que se ver: congelada sem tela nenhuma, a fase parada
   * parecia rodando no Testing Toolkit da GamePix. Fora de fase (inicio, mapa),
   * o laco e o toque param. Na volta o jogo segue sozinho, como os portais
   * esperam; a pausa que ja era do jogador continua. O som e do mudo da
   * plataforma (`onSilencio`).
   * @param {boolean} pausado
   */
  pausaDoPortal(pausado) {
    if (pausado) {
      if (this.screen === 'game' && !this.paused) {
        this.pauseLevel();
        this.pausaPortal = this.paused ? 'tela' : '';
      }
      if (!this.pausaPortal) {
        this.scene.input.disable();
        this.scene.loop.pause();
        this.pausaPortal = 'laco';
      }
      return;
    }
    const como = this.pausaPortal;
    this.pausaPortal = '';
    if (como === 'tela' && this.screen === 'pause') this.resumeLevel(false);
    if (como === 'laco') {
      this.scene.input.enable();
      this.scene.loop.start();
    }
    this.rearmaSom();
  }

  /**
   * A aba sumiu ou voltou, nos portais (src/portais/base.js). Sumiu no meio da
   * fase: a tela de pausa. Voltou: a pausa fica um instante na tela e o jogo
   * retoma sozinho - o "Open Tab" do Testing Toolkit da GamePix pergunta se o
   * jogo pausou e voltou. A pausa que ja era do jogador continua.
   * @param {boolean} escondida
   */
  pausaDaAba(escondida) {
    if (escondida) {
      if (this.paused) return;
      this.segundoPlano();
      this.pausaAba = this.paused;
      return;
    }
    if (!this.pausaAba) return;
    this.pausaAba = false;
    window.setTimeout(() => {
      if (!document.hidden && this.screen === 'pause') this.resumeLevel(false);
    }, VOLTA_DA_ABA_MS);
  }

  segundoPlano() {
    const session = this.scene.session;
    if (this.screen === 'game' && session && session.state === 'playing') this.pauseLevel();
  }

  /**
   * Depois de um anuncio ou do segundo plano o AudioContext pode voltar
   * suspenso - no iOS, "interrupted" -, e o resume sem gesto falha. O gesto
   * que destrava o som dispara uma vez so (input.js), entao se o som nao
   * voltou ele e armado de novo, e o proximo toque traz o som.
   */
  rearmaSom() {
    window.setTimeout(() => {
      const ctx = audio.ctx;
      if (ctx && ctx.state !== 'running' && !audio.adMuted) {
        this.scene.input.onFirstGesture(() => audio.unlock());
      }
    }, 300);
  }

  /** @param {HTMLButtonElement} btn */
  async comprarSemAnuncios(btn) {
    const loja = plataforma.loja;
    if (!loja || loja.comprado) return;
    audio.button();
    btn.disabled = true;
    const r = await loja.comprar();
    if (r === 'ok') {
      audio.win();
      this.toast(t('noAdsDone'));
      plataforma.measure('compra', 'remover-anuncios', 'ganho');
    } else if (r === 'pendente') this.toast(t('purchasePending'));
    else if (r === 'erro') this.toast(t('purchaseError'));
    btn.disabled = false;
    if (this.screen === 'settings') this.buildSettings();
    if (this.screen === 'shop') this.buildShop();
  }

  async restaurarCompras() {
    const loja = plataforma.loja;
    if (!loja) return;
    audio.button();
    const btn = /** @type {HTMLButtonElement} */ ($('setRestore'));
    btn.disabled = true;
    const ok = await loja.restaurar();
    btn.disabled = false;
    this.toast(ok ? t('noAdsDone') : t('restoreNone'));
    this.buildSettings();
  }

  /**
   * O que so o app tem nos ajustes: a compra que tira os anuncios, restaurar
   * (a Apple exige o botao para compra nao consumivel) e as opcoes de
   * privacidade, que o GDPR exige quando o UMP diz que sao obrigatorias.
   */
  buildAppSettings() {
    const loja = plataforma.loja;
    const priv = plataforma.privacidade;
    const comLoja = !!loja && (loja.disponivel || loja.comprado);
    const comPriv = !!priv && priv.obrigatoria;
    $('setApp').hidden = !comLoja && !comPriv;
    const noAds = /** @type {HTMLButtonElement} */ ($('setNoAds'));
    const restore = $('setRestore');
    noAds.hidden = !comLoja;
    restore.hidden = !comLoja || !!(loja && loja.comprado);
    if (loja && loja.comprado) {
      noAds.textContent = t('noAdsDone');
      noAds.disabled = true;
    } else if (loja) {
      noAds.textContent = `${t('removeAds')} \u00b7 ${loja.preco || ''}`;
      noAds.disabled = false;
      if (comLoja) this.ofertaVisivel('remover-anuncios');
    }
    restore.textContent = t('restorePurchases');
    $('setPrivacy').hidden = !comPriv;
    $('setPrivacy').textContent = t('privacyOptions');
  }

  /**
   * Destaque da compra que tira os anuncios, no topo dos impulsos. So no app,
   * com a loja respondendo e a compra ainda por fazer.
   * @param {HTMLElement} host
   */
  itemSemAnuncios(host) {
    const loja = plataforma.loja;
    if (!loja || !loja.disponivel || loja.comprado) return;
    const item = document.createElement('div');
    item.className = 'item item-noads';
    const swatch = document.createElement('div');
    swatch.className = 'swatch';
    swatch.innerHTML = '<span>AD</span>';
    item.appendChild(swatch);
    const info = document.createElement('div');
    info.className = 'info';
    const name = document.createElement('b');
    name.textContent = t('removeAds');
    const sub = document.createElement('span');
    sub.textContent = t('removeAdsDesc');
    info.appendChild(name);
    info.appendChild(sub);
    item.appendChild(info);
    const btn = document.createElement('button');
    btn.className = 'btn primary';
    btn.textContent = loja.preco || '';
    btn.dataset.ev = 'remover-anuncios';
    btn.onclick = () => this.comprarSemAnuncios(btn);
    item.appendChild(btn);
    host.appendChild(item);
  }

  // ----------------------------------------------------------------- mapa

  /**
   * Posicao de um no dentro do mundo, em porcentagem da caixa.
   *
   * A trilha serpenteia: o x descreve ondas ao longo do mundo e o y sobe do
   * fundo para o topo - por isso o indice entra invertido. E a mesma funcao
   * que alimenta as posicoes dos botoes e o tracado do SVG, para que o caminho
   * passe exatamente pelo meio de cada no e nao ao lado.
   *
   * O numero de ondas acompanha o tamanho do mundo em vez de ser fixo: com o
   * mundo 1 em vinte fases, tres ondas cravadas dobrariam o periodo e a
   * serpentina viraria uma cobra esticada. Com cinco fases o piso de tres ondas
   * fazia o contrario - cinco nos em zigue-zague de uma borda a outra -, e o
   * minimo passou a ser onda e meia, um S suave.
   *
   * A margem de cima e de baixo tambem acompanha `n`: a trilha tem `--nos`
   * vezes 70 px, e com cinco nos os 4% de antes deixavam metade do ultimo
   * hexagono para fora da faixa do mundo.
   *
   * @param {number} i 0 a n-1, de baixo para cima
   * @param {number} n quantas fases o mundo tem
   * @returns {{x:number, y:number}} em porcentagem
   */
  nodeSpot(i, n) {
    const t = n > 1 ? i / (n - 1) : 0;
    const ondas = Math.max(1.5, n / 3.4);
    const margem = Math.max(4, 50 / Math.max(1, n));
    return {
      x: 50 + 27 * Math.sin(t * Math.PI * ondas),
      y: 100 - margem - t * (100 - 2 * margem),
    };
  }

  /**
   * Leva a paleta de um tema para dentro de um elemento do mapa.
   *
   * O mapa inteiro herdava as variaveis de `applyUiTheme`, que so roda ao
   * carregar uma cena - ou seja, a tela de fases era pintada com a paleta da
   * ULTIMA fase jogada. Vindo do mundo puzzle, que e claro, saia branco sobre
   * branco: no branco, borda azul clara, veu a 95%. Aqui cada mundo carrega a
   * propria cor, e o fundo da tela e fixo.
   *
   * @param {HTMLElement} el
   * @param {string} themeId
   */
  paintWorld(el, themeId) {
    const th = THEMES[themeId] || THEMES.neon;
    const ceu = th.sky;
    const cor = (/** @type {number} */ i) => ceu[Math.min(i, ceu.length - 1)];
    el.style.setProperty('--w-sky', `linear-gradient(170deg, ${cor(2)}, ${cor(1)} 46%, ${cor(0)})`);
    el.style.setProperty('--w-accent', th.accent);
    el.style.setProperty('--w-accent2', th.accent2);
    el.style.setProperty('--w-ink', th.ink);
    el.style.setProperty('--w-soft', th.inkSoft);
    el.style.setProperty('--w-node', th.panelSolid);
    el.style.setProperty('--w-edge', th.panelEdge);
    el.style.setProperty('--w-star', th.star);
    el.style.setProperty('--w-staroff', th.starOff);
    el.style.setProperty('--w-hex', th.hexagon.stroke);
  }

  /**
   * Estrelas ganhas e possiveis num mundo.
   * @param {number} w
   * @returns {{tem:number, total:number}}
   */
  worldStars(w) {
    const ini = worldStart(w);
    const n = worldSize(w);
    let tem = 0;
    for (let i = 0; i < n; i++) tem += this.progress.starsOf(ini + i + 1);
    return { tem, total: n * 3 };
  }

  buildMap() {
    const p = this.progress;
    const chave = [
      p.data.unlocked, getLang(), p.totalStars, this.level, (p.data.skipped || []).length,
      p.data.alem || 0, (p.data.prizes || []).length, p.totalPerfeitas,
    ].join('|');
    const host = $('mapScroll');
    if (host.dataset.built === chave) return;
    host.dataset.built = chave;
    host.innerHTML = '';
    if (this._mapObs) this._mapObs.disconnect();

    // Depois da 100 o mapa ganha uma faixa acima do mundo 20: o mundo em que o
    // jogador esta agora. So ele - a fita nao cresce sem fim -, sem portao e
    // sem estrelas, porque as fases depois da 100 nao gravam estrela.
    if (p.data.alem > LEVEL_COUNT) host.appendChild(this.buildMapAlem());

    // Os mundos sao empilhados do ultimo para o primeiro, entao progredir e
    // subir na pagina - que e o que o passo animado de `playMapStep` mostra.
    for (let w = WORLD_COUNT - 1; w >= 0; w--) {
      const aberto = p.worldOpen(w);
      const themeId = levelConfig(worldStart(w)).theme;
      const sec = document.createElement('section');
      sec.className = 'world' + (aberto ? '' : ' locked');
      sec.dataset.world = String(w);
      sec.dataset.nome = `${t('world')} ${w + 1} · ${themeLabel(themeId)}`;
      sec.dataset.tema = themeId;
      this.paintWorld(sec, themeId);

      const head = document.createElement('div');
      head.className = 'world-head';
      const num = document.createElement('b');
      num.className = 'world-num';
      num.textContent = String(w + 1);
      const nome = document.createElement('span');
      nome.className = 'world-name';
      nome.textContent = themeLabel(themeId);
      const conta = document.createElement('span');
      conta.className = 'world-count';
      const st = this.worldStars(w);
      conta.innerHTML = `<i class="st on"></i>${st.tem} / ${st.total}`;
      head.append(num, nome, conta, this.worldPrizeIcon(w, 20));
      sec.appendChild(head);

      if (!aberto) {
        // Mundo fechado e cartaz, nao parede cinza: antes os quinze mundos
        // montavam sempre ~150 botoes e os travados so ganhavam opacidade,
        // o que deixava o futuro parecendo um muro morto.
        // Cartaz: a arte do tema e o selo. A exigencia em estrelas ja esta
        // no portao logo abaixo, e dizer duas vezes vira ruido.
        const cartaz = document.createElement('div');
        cartaz.className = 'world-teaser';
        const selo = document.createElement('div');
        selo.className = 'teaser-seal';
        selo.innerHTML = '&#128274;';
        cartaz.appendChild(selo);
        // O premio ao lado do cadeado: o mundo fechado diz o que espera la.
        cartaz.appendChild(this.worldPrizeIcon(w, 34));
        sec.appendChild(cartaz);
        host.appendChild(sec);
        if (w > 0) host.appendChild(this.buildGate(w));
        continue;
      }

      sec.appendChild(this.buildTrail(worldStart(w) + 1, worldSize(w), true));
      host.appendChild(sec);
      // O portao entra DEPOIS do mundo que protege. Como a pilha desce do
      // ultimo mundo para o primeiro, isso o coloca exatamente entre a ultima
      // fase do mundo anterior e a primeira deste - que e por onde o hexagono
      // sobe.
      if (w > 0) host.appendChild(this.buildGate(w));
    }

    this.watchMapWorlds();
  }

  /**
   * Trilha de um mundo no mapa: o tracado e um no por fase.
   * @param {number} first primeira fase, 1-based
   * @param {number} n fases no mundo
   * @param {boolean} comEstrelas pips de estrela embaixo do numero
   * @returns {HTMLElement}
   */
  buildTrail(first, n, comEstrelas) {
    const p = this.progress;
    const trilha = document.createElement('div');
    trilha.className = 'trail';
    trilha.style.setProperty('--nos', String(n));

    // Tracado: uma polilinha suave pelos mesmos pontos dos nos.
    const pontos = [];
    for (let i = 0; i < n; i++) pontos.push(this.nodeSpot(i, n));
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '0 0 100 100');
    svg.setAttribute('preserveAspectRatio', 'none');
    svg.setAttribute('class', 'trail-line');
    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    let d = `M ${pontos[0].x} ${pontos[0].y}`;
    for (let i = 1; i < pontos.length; i++) {
      const a2 = pontos[i - 1];
      const b2 = pontos[i];
      const my = (a2.y + b2.y) / 2;
      d += ` C ${a2.x} ${my}, ${b2.x} ${my}, ${b2.x} ${b2.y}`;
    }
    path.setAttribute('d', d);
    svg.appendChild(path);
    trilha.appendChild(svg);

    for (let i = 0; i < n; i++) {
      const level = first + i;
      const spot = pontos[i];
      const unlocked = p.isUnlocked(level);
      const stars = p.starsOf(level);
      const node = document.createElement('button');
      // Pulada por video: aberta, porem sem estrela nenhuma.
      const pulada = p.wasSkipped(level) && stars === 0;
      node.className =
        'node' +
        (unlocked ? '' : ' locked') +
        (pulada ? ' skipped' : '') +
        (stars >= 3 ? ' perfect' : '') +
        (level === this.level ? ' current' : '');
      node.style.left = `${spot.x}%`;
      node.style.top = `${spot.y}%`;
      node.dataset.level = String(level);
      const rotulo = document.createElement('span');
      rotulo.className = 'node-num';
      // Fase ainda nao alcancada mostra o PROPRIO numero, apagado: dez
      // cadeados iguais em fila nao dizem para onde se esta indo.
      rotulo.textContent = String(level);
      node.appendChild(rotulo);
      // Vencida dentro da meta: a coroa da colecao de perfeitas. E o que diz,
      // de longe, para qual fase antiga vale a pena voltar.
      if (p.perfeitaEm(level)) {
        const coroa = document.createElement('i');
        coroa.className = 'coroa';
        node.appendChild(coroa);
      }
      if (comEstrelas) {
        const pips = document.createElement('div');
        pips.className = 'pips';
        for (let k = 0; k < 3; k++) {
          const pip = document.createElement('i');
          if (k < stars) pip.classList.add('on');
          pips.appendChild(pip);
        }
        node.appendChild(pips);
      }
      if (unlocked) {
        node.onclick = () => {
          audio.button();
          this.startLevel(level);
        };
      } else {
        node.setAttribute('aria-disabled', 'true');
      }
      trilha.appendChild(node);
    }
    return trilha;
  }

  /**
   * Icone do premio de um mundo para o mapa, com o visto quando ja foi
   * entregue.
   * @param {number} w
   * @param {number} lado
   * @returns {HTMLCanvasElement}
   */
  worldPrizeIcon(w, lado) {
    const p = this.progress;
    const cv = document.createElement('canvas');
    cv.className = 'world-prize';
    const ja = p.prizeClaimed(w);
    this.paintPrizeIcon(cv, ja ? this.nominalPrize(w) : p.resolvePrize(w), lado);
    if (ja) cv.classList.add('claimed');
    return cv;
  }

  /**
   * Faixa do mapa para o mundo depois da 100 em que o jogador esta.
   * @returns {HTMLElement}
   */
  buildMapAlem() {
    const o = faseDeOrigem(this.progress.data.alem);
    const sec = document.createElement('section');
    sec.className = 'world alem';
    sec.dataset.world = String(o.mundo);
    sec.dataset.nome = `${t('world')} ${o.mundo + 1} · ${themeLabel(o.tema)}`;
    sec.dataset.tema = o.tema;
    this.paintWorld(sec, o.tema);
    const head = document.createElement('div');
    head.className = 'world-head';
    const num = document.createElement('b');
    num.className = 'world-num';
    num.textContent = String(o.mundo + 1);
    const nome = document.createElement('span');
    nome.className = 'world-name';
    nome.textContent = themeLabel(o.tema);
    head.append(num, nome, this.worldPrizeIcon(o.mundo, 20));
    sec.appendChild(head);
    sec.appendChild(this.buildTrail(o.primeira, o.tamanho, false));
    return sec;
  }

  /**
   * Mantem o cabecalho fixo dizendo em que mundo a rolagem esta.
   *
   * Numa fita de vinte mundos o jogador perde a referencia em tres segundos
   * de rolagem; o titulo "Fases" nao dizia nada.
   */
  watchMapWorlds() {
    const host = $('mapScroll');
    const titulo = $('mapTitle');
    if (!titulo || typeof IntersectionObserver !== 'function') return;
    this._mapObs = new IntersectionObserver(
      (entradas) => {
        let melhor = null;
        for (const e of entradas) {
          if (!e.isIntersecting) continue;
          if (!melhor || e.intersectionRatio > melhor.intersectionRatio) melhor = e;
        }
        if (melhor) {
          const alvo = /** @type {HTMLElement} */ (melhor.target);
          titulo.textContent = alvo.dataset.nome || t('levels');
          // O tema vem do dataset, e nao de levelConfig(): o observador dispara
          // a cada rolagem, e regerar a configuracao da fase ali seria trabalho
          // repetido dezenas de vezes por segundo.
          this.paintWorld(titulo, alvo.dataset.tema || 'neon');
        }
      },
      { root: host, threshold: [0.15, 0.4, 0.75] },
    );
    for (const sec of host.querySelectorAll('.world')) this._mapObs.observe(sec);
  }

  /** Mostra o atalho de volta a fase atual so quando ela saiu da tela. */
  updateMapHere() {
    const botao = $('mapHere');
    if (!botao) return;
    const host = $('mapScroll');
    const node = host.querySelector('.node.current');
    if (!node) {
      botao.classList.remove('on');
      return;
    }
    const rn = node.getBoundingClientRect();
    const rh = host.getBoundingClientRect();
    const fora = rn.bottom < rh.top + 12 || rn.top > rh.bottom - 12;
    botao.classList.toggle('on', fora);
  }

  /**
   * Anda com o hexagono da fase anterior ate a atual.
   *
   * O mapa centra na fase atual primeiro: as duas fases sao vizinhas na
   * trilha, entao o passo inteiro acontece na tela, sem rolagem no meio. Roda
   * uma vez por fase alcancada - o save guarda ate onde ja andou.
   * @param {number} level fase atual, 1-based
   */
  playMapStep(level) {
    this.progress.markMapStep(level);
    this.scrollMapToCurrent();
    const host = $('mapScroll');
    const de = host.querySelector(`.node[data-level="${level - 1}"]`);
    const para = host.querySelector(`.node[data-level="${level}"]`);
    if (!de || !para) return;

    const skinAtual = getSkin(this.progress.data.skin);
    const climber = document.createElement('div');
    climber.className = 'climber';
    climber.style.background = skinAtual.fill || 'rgba(190,240,255,0.3)';
    climber.style.boxShadow = `inset 0 0 0 3px ${skinAtual.stroke || '#4fc8ff'}`;
    host.appendChild(climber);

    // Posicoes medidas na tela e convertidas para o sistema do container
    // rolavel, que e quem hospeda o hexagono.
    const rh = host.getBoundingClientRect();
    const ponto = (/** @type {Element} */ el) => {
      const r = el.getBoundingClientRect();
      return {
        x: r.left - rh.left + host.scrollLeft + r.width / 2,
        y: r.top - rh.top + host.scrollTop + r.height / 2,
      };
    };
    const a0 = ponto(de);
    const a1 = ponto(para);
    climber.style.left = `${a0.x}px`;
    climber.style.top = `${a0.y}px`;

    const dx = a1.x - a0.x;
    const dy = a1.y - a0.y;
    const anim = climber.animate(
      [
        { transform: 'translate(0,0) scale(1)' },
        { transform: `translate(${dx / 2}px, ${dy / 2}px) scale(1.15)`, offset: 0.5 },
        { transform: `translate(${dx}px, ${dy}px) scale(1)` },
      ],
      { duration: 900, easing: 'cubic-bezier(0.4, 0, 0.2, 1)', fill: 'forwards' },
    );
    anim.onfinish = () => window.setTimeout(() => climber.remove(), 250);
  }

  /** Centraliza o mapa na fase atual, sem animar se ja estiver perto. */
  scrollMapToCurrent() {
    const host = $('mapScroll');
    const node = host.querySelector('.node.current');
    if (!node) return;
    // offsetTop seria relativo a trilha, que e posicionada; o retangulo na tela
    // e o unico jeito confiavel de achar a posicao dentro do container rolavel.
    const rn = node.getBoundingClientRect();
    const rh = host.getBoundingClientRect();
    const alvo = host.scrollTop + (rn.top - rh.top) - host.clientHeight / 2 + rn.height / 2;
    const destino = Math.max(0, Math.min(host.scrollHeight - host.clientHeight, alvo));
    if (Math.abs(host.scrollTop - destino) >= 4) host.scrollTop = destino;
    this.updateMapHere();
  }

  /**
   * O portao entre dois mundos.
   *
   * E uma faixa larga, e nao um cartao solto no meio do caminho: o portao e a
   * fronteira da fita, entao ele atravessa a coluna inteira e traz a barra de
   * estrelas que falta preencher.
   *
   * @param {number} w mundo que o portao protege
   * @returns {HTMLElement}
   */
  buildGate(w) {
    const p = this.progress;
    const faltam = p.starsToOpen(w);
    const meta = gateStars(w);
    const themeId = levelConfig(worldStart(w)).theme;
    const gate = document.createElement('div');
    gate.className = 'gate' + (faltam > 0 ? '' : ' open');
    gate.dataset.world = String(w);
    this.paintWorld(gate, themeId);

    const selo = document.createElement('div');
    selo.className = 'gate-seal';
    selo.innerHTML = faltam > 0 ? '&#128274;' : '&#10004;';
    gate.appendChild(selo);

    const txt = document.createElement('div');
    txt.className = 'gate-text';
    const forte = document.createElement('b');
    forte.textContent = `${t('world')} ${w + 1} · ${themeLabel(themeId)}`;
    txt.appendChild(forte);

    const barra = document.createElement('div');
    barra.className = 'gate-bar';
    const cheio = document.createElement('i');
    cheio.style.width = `${Math.max(0, Math.min(1, meta ? p.totalStars / meta : 1)) * 100}%`;
    barra.appendChild(cheio);
    txt.appendChild(barra);

    const sub = document.createElement('span');
    // Depois de aberto, "62 / 24" nao informa nada - so a palavra importa.
    sub.innerHTML = faltam > 0
      ? `<i class="st on"></i>${p.totalStars} / ${meta} · ${t('gateNeed', faltam)}`
      : t('gateOpen');
    txt.appendChild(sub);
    gate.appendChild(txt);

    // Quando falta estrela, o portao aponta onde busca-la: as fases ja jogadas
    // com estrela sobrando, da mais facil de melhorar para a mais dificil.
    if (faltam > 0) {
      const alvos = p.refillCandidates(3);
      if (alvos.length) {
        const lista = document.createElement('div');
        lista.className = 'gate-hint';
        for (const alvo of alvos) {
          const b = document.createElement('button');
          b.className = 'gate-jump';
          b.innerHTML = `${alvo.level} <i class="st${alvo.stars ? ' on' : ''}"></i>${'+' + (3 - alvo.stars)}`;
          b.onclick = () => {
            audio.button();
            this.startLevel(alvo.level);
          };
          lista.appendChild(b);
        }
        gate.appendChild(lista);
      }
    }
    return gate;
  }

  // ----------------------------------------------------------------- loja

  /**
   * Miniatura de uma skin, com as cores efetivas no tema corrente.
   * @param {HTMLCanvasElement} cv
   * @param {import('./game/content.js').Skin} s
   */
  paintSkinSwatch(cv, s, lado = 44, escala = 0.37) {
    const th = this.scene.theme || THEMES.neon;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    cv.width = Math.round(lado * dpr);
    cv.height = Math.round(lado * dpr);
    if (lado !== 44) {
      cv.style.width = `${lado}px`;
      cv.style.height = `${lado}px`;
    }
    const ctx = /** @type {CanvasRenderingContext2D} */ (cv.getContext('2d'));
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, lado, lado);
    const r = lado * escala;
    paintHexModel(
      ctx,
      lado / 2,
      lado / 2,
      r,
      s.model || 'joia',
      {
        fill: s.fill || th.hexagon.fill,
        stroke: s.stroke || th.hexagon.stroke,
        core: s.core || th.hexagon.core,
      },
      brilhoDaSkin(s, th.glow),
    );
    // A marca vai por cima, como no sprite do jogo (Sprites.hexagon): sem ela
    // o Circuito e a Aurora apareciam na vitrine diferentes do que se joga.
    if (s.mark) s.mark(ctx, lado / 2, lado / 2, r, th);
  }

  buildShop() {
    $('tabSkins').classList.toggle('on', this.shopTab === 'skins');
    $('tabUpgrades').classList.toggle('on', this.shopTab === 'upgrades');
    $('tabBoosts').classList.toggle('on', this.shopTab === 'boosts');
    const host = $('shopList');
    host.innerHTML = '';
    const p = this.progress;
    // Os pacotes de moedas pagos, no topo de cada aba: so na Wavedash, e so
    // com o SDK que tem o checkout.
    if (COM_PACOTES) secaoDePacotes(this, host);

    if (this.shopTab === 'skins') {
      for (const entry of p.skinCatalog()) {
        const s = entry.skin;
        const item = document.createElement('div');
        item.className = 'item';

        // A vitrine desenha o hexagono de verdade, no tema em que se esta
        // jogando. Era um quadrado arredondado com o azul do tema neon
        // cravado: a skin "Original" aparecia azul mesmo no mundo puzzle,
        // onde o hexagono e amarelo, e nenhuma delas tinha forma de hexagono.
        const swatch = document.createElement('canvas');
        swatch.className = 'swatch';
        this.paintSkinSwatch(swatch, s);
        item.appendChild(swatch);

        const info = document.createElement('div');
        info.className = 'info';
        const name = document.createElement('b');
        name.textContent = nomeDaSkin(s);
        const sub = document.createElement('span');
        // Skin da trilha diz em que mundo ela sai de graca. Comprar antes e
        // adiantar, nunca perder: quando o mundo chegar, as moedas voltam.
        const daTrilha = entry.prizeWorld >= 0 && !entry.prizeClaimed;
        if (entry.equipped) sub.textContent = daTrilha ? t('prizeRefundAt', entry.prizeWorld + 1) : t('equipped');
        else if (entry.owned) sub.textContent = daTrilha ? t('prizeRefundAt', entry.prizeWorld + 1) : t('owned');
        else if (daTrilha) sub.textContent = t('prizeWorld', entry.prizeWorld + 1);
        else if (entry.rankLocked) sub.textContent = t('unlockAt', s.rank);
        // Sem plataforma a rota do video nao existe: o subtitulo tem que dizer
        // o preco em moedas, que e o unico caminho que sobrou.
        else if (s.rewarded && (VIDEO_NA_HORA ? videoAgora() : COM_ANUNCIOS)) sub.textContent = VIDEO_NA_HORA ? t('verVideo') : t('watchAd');
        else sub.textContent = `${s.cost} ${t('coins')}`;
        info.appendChild(name);
        info.appendChild(sub);
        item.appendChild(info);

        const btn = document.createElement('button');
        if (entry.equipped) {
          btn.className = 'btn';
          btn.textContent = t('equipped');
          btn.disabled = true;
        } else if (entry.owned) {
          btn.className = 'btn primary';
          btn.textContent = t('equip');
          btn.dataset.ev = 'equipar-skin';
          btn.onclick = () => {
            audio.button();
            this.useSkin(s.id);
            this.buildShop();
          };
        } else if (entry.rankLocked) {
          btn.className = 'btn';
          btn.textContent = t('locked');
          btn.disabled = true;
        } else if (s.rewarded) {
          // Duas rotas para a mesma recompensa: moedas ou video. A Poki pede
          // que o video nunca seja o unico caminho.
          const pair = document.createElement('div');
          pair.style.display = 'flex';
          pair.style.gap = '6px';
          const buy = document.createElement('button');
          buy.className = 'btn primary';
          buy.innerHTML = `<span style="color:var(--gold)">&#9679;</span> ${s.cost}`;
          buy.dataset.ev = 'comprar-skin';
          buy.disabled = !entry.affordable;
          buy.onclick = () => {
            if (!p.spendCoins(s.cost)) {
              audio.denied();
              this.toast(t('notEnoughCoins'));
              return;
            }
            audio.coin(1);
            p.grantSkin(s.id);
            this.useSkin(s.id);
            this.buildShop();
            this.refreshScreen();
          };
          pair.appendChild(buy);
          // Sem plataforma sobra so a rota das moedas - que ja existia, porque
          // a Poki nunca deixou o video ser o unico caminho.
          if (VIDEO_NA_HORA ? videoAgora() : COM_ANUNCIOS) {
            const watch = document.createElement('button');
            watch.className = 'btn ad';
            watch.textContent = VIDEO_NA_HORA ? t('verVideo') : t('watchAd');
            watch.dataset.ev = 'skin-por-video';
            watch.onclick = () => this.unlockSkinByAd(s.id);
            this.ofertaVisivel('skin-por-video');
            pair.appendChild(watch);
          }
          item.appendChild(pair);
          host.appendChild(item);
          continue;
        } else {
          btn.className = 'btn primary';
          btn.innerHTML = `<span style="color:var(--gold)">&#9679;</span> ${s.cost}`;
          btn.dataset.ev = 'comprar-skin';
          btn.disabled = !entry.affordable;
          btn.onclick = () => {
            if (!p.spendCoins(s.cost)) {
              audio.denied();
              this.toast(t('notEnoughCoins'));
              return;
            }
            audio.coin(1);
            p.grantSkin(s.id);
            this.useSkin(s.id);
            this.buildShop();
            this.refreshScreen();
          };
        }
        item.appendChild(btn);
        host.appendChild(item);
      }
      this.ofertasDaLoja(host);
      return;
    }

    if (this.shopTab === 'boosts') {
      this.itemSemAnuncios(host);
      for (const b of BOOSTS) {
        const restam = p.boostCount(b.id);
        const item = document.createElement('div');
        item.className = 'item';

        const swatch = document.createElement('div');
        swatch.className = 'swatch';
        swatch.style.background = 'var(--wash)';
        swatch.style.border = '2px solid var(--accent)';
        swatch.innerHTML = '<span style="font-size:18px">&#8646;</span>';
        item.appendChild(swatch);

        const info = document.createElement('div');
        info.className = 'info';
        const name = document.createElement('b');
        name.textContent = `${t(b.nameKey)}  x${restam}`;
        const sub = document.createElement('span');
        sub.textContent = t(b.descKey);
        info.appendChild(name);
        info.appendChild(sub);
        item.appendChild(info);

        const btn = document.createElement('button');
        btn.className = 'btn primary';
        btn.innerHTML = `<span style="color:var(--gold)">&#9679;</span> ${b.custo}`;
        btn.dataset.ev = 'comprar-impulso';
        btn.disabled = p.data.coins < b.custo;
        btn.onclick = () => {
          const r = p.buyBoost(b.id);
          if (!r.ok) {
            audio.denied();
            this.toast(t('notEnoughCoins'));
            return;
          }
          audio.coin(1);
          this.toast(`+${b.pacote} ${t(b.nameKey)}`);
          this.buildShop();
          this.refreshScreen();
        };
        item.appendChild(btn);
        host.appendChild(item);
      }
      this.ofertasDaLoja(host);
      return;
    }

    for (const u of UPGRADES) {
      const lvl = p.upgradeLevel(u.id);
      const maxed = lvl >= u.max;
      const cost = maxed ? 0 : u.costs[lvl];
      const item = document.createElement('div');
      item.className = 'item';

      const swatch = document.createElement('div');
      swatch.className = 'swatch';
      swatch.style.background = 'rgba(51,225,255,0.14)';
      swatch.style.border = '2px solid rgba(51,225,255,0.5)';
      swatch.textContent = `${lvl}/${u.max}`;
      swatch.style.font = '700 13px/1 var(--font)';
      item.appendChild(swatch);

      const info = document.createElement('div');
      info.className = 'info';
      const name = document.createElement('b');
      name.textContent = t(u.nameKey);
      const sub = document.createElement('span');
      sub.textContent = t(u.descKey);
      // O proximo nivel gratis, se a trilha ainda tem um: e o que diz ao
      // jogador que esperar tambem e um caminho.
      let gratis = -1;
      for (let w = 0; w < WORLD_PRIZES.length && !maxed; w++) {
        const pr = WORLD_PRIZES[w];
        if ('upgrade' in pr && pr.upgrade === u.id && !p.prizeClaimed(w)) {
          gratis = w;
          break;
        }
      }
      if (gratis >= 0) sub.textContent = `${t(u.descKey)} ${t('prizeUpgradeNext', gratis + 1)}`;
      const bars = document.createElement('div');
      bars.className = 'bars';
      for (let i = 0; i < u.max; i++) {
        const b = document.createElement('i');
        if (i < lvl) b.classList.add('on');
        bars.appendChild(b);
      }
      info.appendChild(name);
      info.appendChild(sub);
      info.appendChild(bars);
      item.appendChild(info);

      const btn = document.createElement('button');
      btn.className = maxed ? 'btn' : 'btn primary';
      btn.innerHTML = maxed ? t('maxLevel') : `<span style="color:var(--gold)">&#9679;</span> ${cost}`;
      btn.dataset.ev = 'comprar-melhoria';
      btn.disabled = maxed || p.data.coins < cost;
      btn.onclick = () => {
        const res = p.buyUpgrade(u.id);
        if (!res.ok) {
          audio.denied();
          this.toast(t('notEnoughCoins'));
          return;
        }
        audio.coin(3);
        this.buildShop();
        this.refreshScreen();
      };
      item.appendChild(btn);
      host.appendChild(item);
    }
    this.ofertasDaLoja(host);
  }

  /**
   * O par 'visible' dos botoes de compra da loja. Sem ele o painel da Poki nem
   * lista o 'interact' que eles mandam (o painel so mostra evento que tem
   * 'visible'), e as compras nunca apareceram na aba de interacao.
   * @param {HTMLElement} host
   */
  ofertasDaLoja(host) {
    for (const b of host.querySelectorAll('button[data-ev]')) {
      const nome = /** @type {HTMLElement} */ (b).dataset.ev;
      if (nome) this.ofertaVisivel(nome);
    }
  }

  // -------------------------------------------------------------- ajustes

  buildSettings() {
    /**
     * @param {string} id
     * @param {{label:string, value:string}[]} options
     * @param {string} current
     * @param {(v:string)=>void} onPick
     */
    const seg = (id, options, current, onPick) => {
      const host = document.getElementById(id);
      if (!host) return;
      host.innerHTML = '';
      for (const o of options) {
        const b = document.createElement('button');
        b.textContent = o.label;
        if (o.value === current) b.classList.add('on');
        b.onclick = () => {
          audio.unlock();
          audio.button();
          onPick(o.value);
          this.buildSettings();
        };
        host.appendChild(b);
      }
    };
    const onOff = [
      { label: t('yes'), value: 'on' },
      { label: t('no'), value: 'off' },
    ];
    seg('segSound', onOff, audio.sfxOn ? 'on' : 'off', (v) => audio.setSfx(v === 'on'));
    seg('segMusic', onOff, audio.musicOn ? 'on' : 'off', (v) => audio.setMusic(v === 'on'));
    seg(
      'segQuality',
      [
        { label: t('qualityAuto'), value: 'auto' },
        { label: t('qualityHigh'), value: 'high' },
        { label: t('qualityLow'), value: 'low' },
      ],
      this.quality,
      (v) => {
        this.quality = v;
        save('quality', v);
        this.applyQuality();
      },
    );
    seg(
      'segLang',
      LANGS.map((l) => ({ label: LANG_NAMES[l], value: l })),
      getLang(),
      (v) => setLang(v),
    );
    this.buildAppSettings();
  }

  applyQuality() {
    let mode = this.quality;
    if (mode === 'auto') {
      const small = Math.min(window.innerWidth, window.innerHeight) < 420;
      mode = small || (navigator.hardwareConcurrency || 4) <= 4 ? 'low' : 'high';
    }
    this.scene.quality = mode;
    this.scene.refit();
  }

  /** @param {string} text */
  toast(text) {
    const el = $('toast');
    el.textContent = text;
    el.classList.add('show');
    window.clearTimeout(this.toastTimer);
    this.toastTimer = window.setTimeout(() => el.classList.remove('show'), 1900);
  }
}

// ------------------------------------------------- pacotes de moedas pagos
//
// So o build da Wavedash (COM_PACOTES em core/platform.js) chama o que vem
// abaixo. Sao funcoes de modulo, e nao metodos de Game, de proposito: o Rollup
// tira do bundle funcao que ninguem chama, mas nunca metodo de classe, e os
// outros builds tem que sair byte a byte iguais. O protocolo da compra mora em
// src/portais/wavedash-pacotes.js; o credito no save, em game/pacotes.js.

/** O contador de moedas de cada tela, para onde voam as moedas compradas. */
const CONTADOR_DA_TELA = { home: 'homeCoins', map: 'mapCoins', shop: 'shopCoins', game: 'gameCoins' };

/** @param {number} n */
function moedasNoIdioma(n) {
  try {
    return n.toLocaleString(getLang());
  } catch {
    return String(n);
  }
}

/**
 * Liga o credito das compras ao save. Ate aqui a plataforma guardou na fila o
 * que chegou.
 * @param {Game} game
 */
function ligaPacotes(game) {
  const pac = /** @type {*} */ (plataforma).pacotes;
  if (!pac) return;
  textosDosPacotes();
  pac.liga(
    (/** @type {{purchaseId:string, id:string}} */ c) => {
      const antes = game.progress.data.coins;
      const r = creditaCompra(game.progress, c.purchaseId, c.id);
      const p = pacote(c.id);
      if (r === 'novo' && p) {
        plataforma.measure('compra', p.id, 'ganho');
        avisaCredito(game, p, antes);
      }
      return r;
    },
    (/** @type {{purchaseId:string, id:string}} */ c) => {
      if (estornaCompra(game.progress, c.purchaseId, c.id)) game.refreshScreen();
    },
  );
}

/**
 * As moedas chegaram: o toast e a chuva no contador da tela, como as moedas de
 * fim de fase. A compra pendente entregue no carregamento chega antes de haver
 * tela, e espera ela entrar.
 * @param {Game} game
 * @param {import('./game/pacotes.js').Pacote} p
 * @param {number} antes o saldo antes do credito
 */
function avisaCredito(game, p, antes) {
  const mostra = () => {
    game.refreshScreen();
    game.toast(t('pacoteRecebido', moedasNoIdioma(p.moedas)));
    const alvo = document.getElementById(/** @type {*} */ (CONTADOR_DA_TELA)[game.screen] || '');
    if (alvo && alvo.getBoundingClientRect().width > 0) {
      game.flyCoins({ x: window.innerWidth / 2, y: window.innerHeight * 0.62 }, 12, 0, alvo);
      game.countUp(alvo, game.progress.data.coins, 380, true, antes);
    } else {
      audio.coin(3);
    }
  };
  if (game.screen) mostra();
  else window.setTimeout(mostra, 900);
}

/**
 * A secao de moedas da loja: os dois pacotes, com a quantidade e sem preco (o
 * preco e o checkout da Wavedash que mostra). "Comprar" abre o checkout; o
 * credito vem do PURCHASE_COMPLETED, nunca da resposta do checkout. Sem o SDK
 * que tem o checkout (fora da Wavedash) a secao nao aparece.
 * @param {Game} game
 * @param {HTMLElement} host
 */
function secaoDePacotes(game, host) {
  const pac = /** @type {*} */ (plataforma).pacotes;
  if (!pac || !pac.disponivel) return;
  const secao = document.createElement('div');
  secao.className = 'pacotes';
  secao.style.cssText = 'display:grid;gap:8px;padding-bottom:12px;margin-bottom:2px;border-bottom:1px solid var(--edge)';
  const titulo = document.createElement('div');
  titulo.textContent = t('pacotesTitulo');
  titulo.style.cssText = 'font:700 13px/1 var(--font);color:var(--ink-soft);padding:2px 4px 0';
  secao.appendChild(titulo);
  for (const p of PACOTES) {
    const item = document.createElement('div');
    item.className = 'item';
    if (p.melhor) item.style.borderColor = 'var(--gold)';

    // A pilha de moedas no lugar da vitrine: uma moeda no pacote pequeno, tres
    // no grande. A moeda e o mesmo circulo dourado do contador.
    const swatch = document.createElement('div');
    swatch.className = 'swatch';
    swatch.style.cssText = 'display:flex;flex-direction:column;align-items:center;justify-content:center;'
      + 'border-radius:12px;border:2px solid var(--gold);background:rgba(255,210,60,0.12);color:var(--gold);line-height:0.8';
    swatch.innerHTML = p.melhor
      ? '<span style="font-size:21px">&#9679;</span><span style="font-size:21px;letter-spacing:-0.12em">&#9679;&#9679;</span>'
      : '<span style="font-size:32px">&#9679;</span>';
    item.appendChild(swatch);

    const info = document.createElement('div');
    info.className = 'info';
    const name = document.createElement('b');
    name.textContent = t('pacoteNome', moedasNoIdioma(p.moedas));
    const sub = document.createElement('span');
    sub.textContent = p.melhor ? t('pacoteMelhor') : t('pacoteDesc');
    if (p.melhor) {
      sub.style.color = 'var(--gold)';
      sub.style.fontWeight = '700';
    }
    info.appendChild(name);
    info.appendChild(sub);
    item.appendChild(info);

    const btn = document.createElement('button');
    btn.className = 'btn primary';
    btn.textContent = t('buy');
    btn.dataset.ev = `comprar-${p.id}`;
    btn.dataset.pacote = p.id;
    btn.disabled = !!pac.abrindo;
    btn.onclick = () => {
      audio.unlock();
      audio.button();
      for (const b of secao.querySelectorAll('button')) /** @type {HTMLButtonElement} */ (b).disabled = true;
      pac.comprar(p.id).then((/** @type {string} */ r) => {
        if (r === 'erro') game.toast(t('purchaseError'));
        if (game.screen === 'shop') game.buildShop();
      });
    };
    item.appendChild(btn);
    secao.appendChild(item);
  }
  host.appendChild(secao);
}

// ------------------------------------------------ video premiado na hora
//
// So o build da GamePush (VIDEO_NA_HORA em core/platform.js) chama o que vem
// abaixo, e pelo mesmo motivo dos pacotes sao funcoes de modulo: nos outros
// builds o Rollup as tira, e eles saem byte a byte iguais. Quem decide e o
// adaptador (src/portais/gamepush.js, `haVideo`): o SDK pronto e anuncio
// premiado disponivel, perguntado cada vez que um botao de video e mostrado.

/** Ha video premiado agora? */
function videoAgora() {
  const p = /** @type {*} */ (plataforma);
  return typeof p.haVideo === 'function' && p.haVideo() === true;
}

/**
 * O botao de video diz que e video, e nao so pelo icone (o checklist da
 * GamePush pede que o jogador saiba que vai ver um anuncio). O caminho
 * gratuito fica com o texto de sempre.
 * @param {HTMLElement} btn
 */
function rotuloDeVideo(btn) {
  if (btn.classList.contains('ad')) btn.textContent = t('comVideo', btn.textContent || '');
}

/**
 * Dobrar o premio so existe como video: sem anuncio o botao some.
 * @param {HTMLElement} btn
 */
function dobrarNaHora(btn) {
  btn.hidden = !videoAgora();
  rotuloDeVideo(btn);
}

const game = new Game();
game.boot().catch((err) => {
  plataforma.captureError(err instanceof Error ? err : new Error(String(err)));
  $('loader').classList.add('gone');
});

// Ganchos usados pela automacao de teste em tools/ - so na maquina local.
// A Poki pede "remove all development tools, debug code, and testing artifacts
// before publication": publicado, `__game` deixava qualquer jogador abrir o
// console e chamar startLevel(100). Toda ferramenta de tools/ serve o jogo em
// 127.0.0.1, entao a trava pelo endereco nao custa nada a elas.
// O app do Capacitor tambem roda em `localhost` (https://localhost no Android,
// capacitor://localhost no iOS): sem a segunda condicao, o app publicado
// entregaria os dois ganchos a quem abrisse o WebView pelo chrome://inspect.
const capacitor = NO_APP ? /** @type {*} */ (window).Capacitor : null;
const noAparelho = !!(capacitor && capacitor.isNativePlatform && capacitor.isNativePlatform());
if (/^(127\.0\.0\.1|localhost|\[::1\])$/.test(window.location.hostname) && !noAparelho) {
  /** @type {*} */ (window).__game = game;
  /** @type {*} */ (window).__audio = audio;
}
