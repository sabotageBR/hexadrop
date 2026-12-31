/**
 * California Games (californiagames.io), PlataformaSDK 1.1.0 - a documentacao
 * publica do portal (/developers/sdk) e o protocolo dela.
 *
 * A SDK vem de `/sdk/v1/plataforma-sdk.js`, relativo: o jogo roda num iframe
 * da origem de jogos do portal, que serve a SDK nesse caminho, e ela nunca vai
 * no zip (tools/portais-sdk.mjs). Fora do portal o arquivo nao existe,
 * `PlataformaSDK` fica indefinido e o jogo segue sem SDK, como em qualquer
 * portal sem resposta (base.js).
 *
 * O que a documentacao pede e mora aqui:
 * - **`init()` o quanto antes** (na avaliacao de src/portais/inicio.js, antes
 *   de main.js), e logo atras dele `gameLoadingStart()`; o progresso
 *   (`gameLoadingProgress`) nas etapas do carregamento (`CARGA`), e
 *   `gameLoadingFinished()` uma vez, do `gameLoadingFinished` de main.js;
 * - **gameplay** pelos pontos que main.js ja marca para a Poki: `gameplayStart`
 *   no primeiro toque de cada fase, `gameplayStop` em pausa, menu, fim de fase
 *   e antes de todo intervalo (base.js para o gameplay antes de pedir);
 * - **intervalo comercial em todo ponto natural de pausa** (`pontos`): entre
 *   fases (`troca`, `proxima`) e depois da derrota (`recomeco`, `repetir`), e
 *   nunca ao `retomar` a pausa, que e o meio de uma fase. O portal limita a
 *   frequencia, entao a carencia das primeiras fases de main.js fica de fora
 *   neste build (`SEM_CARENCIA` em core/platform.js). O `onStart` so roda se o
 *   anuncio entrar de fato: e ali que o jogo cala (`comecou`, `onAdPlay`);
 * - **recompensado sempre com objeto**, `rewardedBreak({ size, onStart })`, e o
 *   premio so com `true`. Com bloqueador de anuncios (`isAdBlocked()`) os
 *   botoes de video somem, e o caminho gratuito que sempre existiu ao lado de
 *   cada um continua;
 * - **sinais do portal**: `pause`/`resume` sao a pausa do portal (abre a tela
 *   de pausa e volta sozinha, sem desfazer a pausa que o jogador abriu) e
 *   `mute`/`unmute` o mudo da plataforma, que fica por cima dos botoes de som
 *   do jogo sem mexer neles (`_pausaDoPortal`, `_audioDoPortal` de base.js,
 *   idempotentes);
 * - **idioma**: `getLanguage()` (`pt-BR`, `en` ou `es`) no lugar do navegador.
 *   O jogo tem sete idiomas, e aqui ficam so os tres que o portal manda; a
 *   escolha feita nos ajustes continua valendo;
 * - **metricas e erros**: os `measure` que o jogo ja manda (fases, botoes,
 *   premios) vao para `measure`, e o erro que main.js trata no boot para
 *   `captureError`.
 *
 * Nada de pilula, link de saida, "mais jogos" nem nome de outro portal neste
 * build (`semMarcas`); o save continua so no localStorage com o prefixo
 * `hexadrop.` (core/storage.js), porque todos os jogos do portal dividem a
 * mesma origem.
 */

import { Portal } from './base.js';
import { LANGS, getLang, idiomaDaPlataforma } from '../core/i18n.js';

/** Os idiomas que o portal manda (`getLanguage`): pt-BR, en e es. */
const IDIOMAS_DO_PORTAL = ['en', 'pt', 'es'];

/**
 * As etapas do carregamento na barra do portal: a SDK iniciada, o idioma
 * pronto (dai vem o main.js, o pedaco grande) e o jogo montado (main.js chama
 * `init`). O fim e o `gameLoadingFinished`.
 */
export const CARGA = { sdk: 0.1, preparado: 0.35, montado: 0.75 };

/**
 * A SDK que a origem do portal serve, ou null fora dele.
 * @returns {*}
 */
function sdk() {
  try {
    const s = /** @type {*} */ (window).PlataformaSDK;
    return s && typeof s.init === 'function' ? s : null;
  } catch {
    return null;
  }
}

export class PortalCaliforniaGames extends Portal {
  constructor() {
    super();
    /** @type {*} */
    this._sdk = null;
    /** O tamanho do proximo recompensado (o valor do premio para o portal). */
    this._tamanho = 'medium';
    /** O ultimo progresso mandado a barra do portal. */
    this._carga = 0;
    // Todo ponto natural de pausa, menos a volta da pausa (o meio da fase).
    this.pontos = new Set(['troca', 'proxima', 'recomeco', 'repetir']);
    this._soIdiomasDoPortal();
  }

  /**
   * O seletor dos ajustes e a deteccao ficam so com os idiomas do portal. O
   * i18n ja foi avaliado (com os sete), entao o idioma e refeito em `_preparar`.
   */
  _soIdiomasDoPortal() {
    const ficam = LANGS.filter((l) => IDIOMAS_DO_PORTAL.includes(l));
    LANGS.splice(0, LANGS.length, ...ficam);
  }

  /**
   * A barra do portal, de 0 a 1: so sobe, e so antes do fim do carregamento.
   * @param {number} p
   */
  _progresso01(p) {
    if (!this._sdk || this.loadingFinished || p <= this._carga) return;
    this._carga = p;
    this._chama(() => this._sdk.gameLoadingProgress(p));
  }

  async _iniciar() {
    const s = sdk();
    if (!s) return false;
    this._sdk = s;
    const pronto = s.init();
    this._chama(() => s.gameLoadingStart());
    this._chama(() => {
      s.on('pause', () => this._pausaDoPortal(true));
      s.on('resume', () => this._pausaDoPortal(false));
      s.on('mute', () => this._audioDoPortal(false));
      s.on('unmute', () => this._audioDoPortal(true));
    });
    await pronto;
    this._progresso01(CARGA.sdk);
    // O bloqueador e lido no handshake e nao muda na partida: sem anuncio para
    // ver, botao que promete premio por video nao aparece.
    if (this._chama(() => s.isAdBlocked()) === true) this._botoesDeVideo();
    return true;
  }

  async _preparar() {
    const s = this._sdk;
    const lang = s ? this._chama(() => s.getLanguage()) : null;
    // Sem SDK (fora do portal) fica o idioma ja detectado, agora so entre os tres.
    idiomaDaPlataforma(typeof lang === 'string' && lang ? lang : getLang());
    this._progresso01(CARGA.preparado);
  }

  /** main.js chama depois de avaliado, com o jogo montando. */
  init() {
    this._progresso01(CARGA.montado);
    return super.init();
  }

  _carregou() {
    this._sdk.gameLoadingFinished();
  }

  /** @param {boolean} jogando */
  _gameplay(jogando) {
    if (jogando) this._sdk.gameplayStart();
    else this._sdk.gameplayStop();
  }

  /**
   * @param {string} categoria
   * @param {string} oque
   * @param {string} acao
   */
  _evento(categoria, oque, acao) {
    this._sdk.measure(categoria, oque, acao);
  }

  /**
   * @param {'small'|'medium'|'large'} [size]
   * @returns {Promise<boolean>}
   */
  rewardedBreak(size) {
    this._tamanho = size === 'small' || size === 'large' ? size : 'medium';
    return super.rewardedBreak(size);
  }

  /**
   * A promessa do intervalo comercial resolve quando o jogo pode continuar,
   * com ou sem anuncio; a do recompensado, com `true` so se o jogador viu ate o
   * fim. `comecou` so roda com o anuncio na tela (o `onStart` da SDK).
   * @param {'midgame'|'rewarded'} tipo
   * @param {()=>void} comecou
   * @returns {Promise<boolean>}
   */
  _anuncio(tipo, comecou) {
    const s = this._sdk;
    if (tipo === 'midgame') return Promise.resolve(s.commercialBreak(comecou)).then(() => true);
    return Promise.resolve(s.rewardedBreak({ size: this._tamanho, onStart: comecou })).then((r) => r === true);
  }

  /** @param {Error|string} err */
  captureError(err) {
    if (this._sdk) this._chama(() => this._sdk.captureError(err));
  }

  /**
   * Os botoes de video somem, como na versao lisa. A regra mora aqui, e nao em
   * game.css, para a folha dos outros builds continuar byte a byte a mesma.
   */
  _botoesDeVideo() {
    if (typeof document === 'undefined' || !document.head) return;
    this._chama(() => {
      const st = document.createElement('style');
      st.textContent = '.btn.ad { display: none !important; }';
      document.head.appendChild(st);
    });
  }
}

export const plataforma = new PortalCaliforniaGames();
