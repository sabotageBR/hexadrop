/**
 * Verificacao do build contra os requisitos da Poki.
 *
 * Roda sobre a pasta dist/ e sobre o jogo servido, e cobre os pontos que a QA
 * da Poki reprova: requisicao externa, dependencia de localStorage, travar com
 * bloqueador de anuncios, escala nas tres resolucoes obrigatorias e tamanho.
 *
 * Os outros builds (DIST_DIR) sao reconhecidos pelo que tem: o da CrazyGames
 * pelo SDK v3 deles no HTML, o app pelo plugin da AdMob, e a versao lisa por
 * nao ter script externo nenhum. Os dos portais de distribuicao pela pasta
 * (dist-<portal>, tools/portais-sdk.mjs).
 */

import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, extname, relative } from 'node:path';
import { spawn } from 'node:child_process';
import { gzipSync } from 'node:zlib';
import { setTimeout as sleep } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';
import { dirname, resolve, basename } from 'node:path';
import { PORTAIS } from './portais-sdk.mjs';
import { conferirBuildGamePush } from './gamepush-regras.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
// Tres saidas de build: dist/ e a da Poki, dist-lisa/ e a versao sem
// plataforma e dist-app/ e o app do Capacitor (Android/iOS). DIST_DIR escolhe
// qual conferir.
const DIST = resolve(HERE, '..', process.env.DIST_DIR || 'dist');
/**
 * Com EXIGE_PRODUCAO=1 o build do app tem que ser o de producao: nenhuma
 * unidade de anuncio de teste dentro e as reais preenchidas (src/app/config.js).
 */
const EXIGE_PRODUCAO = process.env.EXIGE_PRODUCAO === '1';
/** Prefixo das unidades de demonstracao da Google, que so servem anuncio de teste. */
const ADMOB_TESTE = 'ca-app-pub-3940256099942544';
const BASE = process.env.VERIFY_URL || 'http://127.0.0.1:5173';
const POKI_HOST = 'game-cdn.poki.com';
const CRAZY_HOST = 'sdk.crazygames.com';
const SDK_CRAZY = `https://${CRAZY_HOST}/crazygames-sdk-v3.js`;
/** Dominios do proprio SDK da Poki: o jogo nao os chama, o SDK chama. */
const POKI_HOSTS = /(^|\.)(poki\.com|poki-cdn\.com|poki\.io|poki\.dev)$/;
/** Os da CrazyGames, pelo mesmo motivo. */
const CRAZY_HOSTS = /(^|\.)(crazygames\.com|crazygames\.io)$/;
// O HTML decide de quem e o build, e com ele o unico script de fora aceito.
const NA_CRAZY = readFileSafe(join(DIST, 'index.html')).includes(SDK_CRAZY);
/** O portal de distribuicao do build, pela pasta: dist-yandex, dist-y8... */
const PORTAL_ID = basename(DIST).replace(/^dist-/, '');
const PORTAL = Object.hasOwn(PORTAIS, PORTAL_ID) ? PORTAIS[PORTAL_ID] : null;
const ALLOWED_HOSTS = PORTAL ? PORTAL.hosts : [NA_CRAZY ? CRAZY_HOST : POKI_HOST];
const SDK_HOSTS = PORTAL ? PORTAL.dominios : NA_CRAZY ? CRAZY_HOSTS : POKI_HOSTS;
const NOME_SDK = PORTAL ? PORTAL.nome : NA_CRAZY ? 'CrazyGames' : 'Poki';

/** @param {string} f @returns {string} */
function readFileSafe(f) {
  try {
    return readFileSync(f, 'utf8');
  } catch {
    return '';
  }
}

let failures = 0;
let warnings = 0;
/** @param {string} name @param {boolean} ok @param {string} [detail] */
function check(name, ok, detail = '') {
  const mark = ok ? '  ok  ' : ' FALHA';
  console.log(`${mark}  ${name}${detail ? '  -  ' + detail : ''}`);
  if (!ok) failures++;
}
/** @param {string} name @param {string} detail */
function warn(name, detail) {
  console.log(`  !   ${name}  -  ${detail}`);
  warnings++;
}

/**
 * O build que nao pode citar ninguem (`semMarcas`, a Wavedash e a itch.io):
 * nome de outro portal em arquivo nenhum, import que nao resolve e caminho
 * absoluto, que quebra quando o portal serve o jogo numa subpasta. Os portais
 * com `marca` (tools/portais-sdk.mjs) entram na lista dos outros: a Wavedash
 * no build da itch, e a itch.io no da Wavedash.
 */
function conferirSemMarcas() {
  const outras = Object.entries(PORTAIS)
    .filter(([id, p]) => id !== PORTAL_ID && p.marca)
    .map(([, p]) => `|${/** @type {RegExp} */ (p.marca).source}`)
    .join('');
  // No JS so o que nao pode ser nome curto de variavel minificada (o "y8" so
  // como propriedade, dominio ou texto).
  const MARCAS_TEXTO = new RegExp(`poki|crazy ?games|playgama|yandex|yagames|gamemonetize|gamedistribution|gamepix|\\by8\\b${outras}`, 'i');
  const MARCAS_JS = new RegExp(`poki|crazy ?games|playgama|yandex|yagames|gamemonetize|gamedistribution|gamepix|y8\\.com|y8sdk|\\.y8\\b|["'\`]y8["'\`]${outras}`, 'i');
  /** @type {string[]} */
  const marcas = [];
  /** @type {string[]} */
  const quebrados = [];
  /** @type {string[]} */
  const absolutos = [];
  const naoBinario = new Set(['.html', '.js', '.mjs', '.css', '.json', '.svg', '.txt', '.webmanifest']);
  /**
   * Os caminhos absolutos do proprio portal (`absolutos` em tools/portais-sdk.mjs):
   * so o SDK que a origem dele serve, como o /sdk/v1/plataforma-sdk.js do
   * California Games. Qualquer outro continua reprovado.
   */
  const absolutosAceitos = new Set(PORTAL?.absolutos || []);
  /** @param {string} f @param {string} ref */
  const confereRef = (f, ref) => {
    if (/^(data:|blob:|#|https?:|wss?:|mailto:)/i.test(ref)) return;
    const onde = `${relative(DIST, f)}: ${ref}`;
    if (absolutosAceitos.has(ref)) return;
    if (ref.startsWith('/')) {
      absolutos.push(onde);
      return;
    }
    if (!ref.startsWith('./') && !ref.startsWith('../')) {
      quebrados.push(`${onde} (sem caminho relativo)`);
      return;
    }
    const alvo = resolve(dirname(f), ref.split(/[?#]/)[0]);
    if (!files.includes(alvo)) quebrados.push(onde);
  };
  for (const f of files) {
    const ext = extname(f);
    if (!naoBinario.has(ext)) continue;
    const texto = readFileSync(f, 'utf8');
    const m = (ext === '.js' || ext === '.mjs' ? MARCAS_JS : MARCAS_TEXTO).exec(texto);
    if (m) marcas.push(`${relative(DIST, f)}: ...${texto.slice(Math.max(0, m.index - 30), m.index + 30)}...`);
    if (ext === '.js' || ext === '.mjs') {
      for (const r of texto.matchAll(/(?:\bfrom\s*|\bimport\s*\(?\s*)["']([^"']+)["']/g)) confereRef(f, r[1]);
      // As dependencias que o preload do Vite pede junto com o import dinamico.
      for (const r of texto.matchAll(/["'](\.{0,2}\/[^"'\s]+\.(?:js|css))["']/g)) confereRef(f, r[1]);
    } else if (ext === '.css') {
      for (const r of texto.matchAll(/url\(\s*["']?([^"')]+)["']?\s*\)/g)) confereRef(f, r[1]);
    } else if (ext === '.html') {
      for (const r of texto.matchAll(/\s(?:src|href)\s*=\s*["']([^"']+)["']/g)) confereRef(f, r[1]);
    }
  }
  check(`${PORTAL_ID}: nenhum nome de outro portal no build`, marcas.length === 0, marcas.slice(0, 3).join(' | '));
  check(`${PORTAL_ID}: nenhum import ou arquivo referenciado que falte`, quebrados.length === 0, quebrados.slice(0, 3).join(' | '));
  check(`${PORTAL_ID}: nenhum caminho absoluto`, absolutos.length === 0, absolutos.slice(0, 3).join(' | '));
}

/** @param {string} dir @returns {string[]} */
function walk(dir) {
  /** @type {string[]} */
  const out = [];
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) out.push(...walk(full));
    else out.push(full);
  }
  return out;
}

console.log('\n=== Arquivos do build ===');
let files = [];
try {
  files = walk(DIST);
} catch {
  check('pasta dist existe', false, 'rode "npm run build" antes');
  process.exit(1);
}

let total = 0;
let totalGz = 0;
for (const f of files) {
  const buf = readFileSync(f);
  total += buf.length;
  totalGz += gzipSync(buf).length;
}
const mb = (/** @type {number} */ n) => (n / 1024 / 1024).toFixed(2) + ' MB';
console.log(`  ${files.length} arquivos, ${mb(total)} bruto, ${mb(totalGz)} comprimido`);
check('download inicial <= 5 MB comprimido', totalGz <= 5 * 1024 * 1024, mb(totalGz));
check('total <= 8 MB comprimido', totalGz <= 8 * 1024 * 1024, mb(totalGz));
// A CrazyGames aceita ate 1.500 arquivos; a Poki nao tem limite, e o jogo tem
// uma dezena.
check('no maximo 1500 arquivos', files.length <= 1500, `${files.length}`);

console.log('\n=== Requisicoes externas ===');
const textExt = new Set(['.html', '.js', '.css', '.json', '.svg', '.mjs']);
/** @type {string[]} */
const external = [];
for (const f of files) {
  if (!textExt.has(extname(f))) continue;
  const text = readFileSync(f, 'utf8');
  const urls = text.match(/https?:\/\/[^\s"'`)]+/g) || [];
  for (const u of urls) {
    try {
      const host = new URL(u).host;
      // Namespaces de XML/SVG sao identificadores, nao enderecos que o
      // navegador chega a buscar.
      if (host === 'www.w3.org' || host === 'w3.org') continue;
      if (!ALLOWED_HOSTS.includes(host)) external.push(`${relative(DIST, f)}: ${u.slice(0, 90)}`);
    } catch {
      /* ignora */
    }
  }
  if (/fonts\.googleapis|fonts\.gstatic|cdn\.jsdelivr|unpkg\.com|cdnjs/.test(text)) {
    external.push(`${relative(DIST, f)}: referencia a CDN externa`);
  }
}
check(`nenhuma URL externa alem do SDK da ${NOME_SDK}`, external.length === 0, external.slice(0, 4).join(' | '));

check('index.html na raiz do build', files.includes(join(DIST, 'index.html')));
if (!files.includes(join(DIST, 'index.html'))) process.exit(1);
const indexHtml = readFileSync(join(DIST, 'index.html'), 'utf8');
const jsFiles = files.filter((f) => extname(f) === '.js');
const allJs = jsFiles.map((f) => readFileSync(f, 'utf8')).join('\n');
// A versao lisa e reconhecida pelo que ela nao tem: sem o carregador da Poki no
// HTML, a exigencia se inverte - nenhum script de fora, de dominio nenhum. O
// app e reconhecido pelo plugin da AdMob registrado no bundle.
const COM_PLATAFORMA = indexHtml.includes(`https://${POKI_HOST}/scripts/v2/poki-sdk.js`);
const NO_APP = !COM_PLATAFORMA && !NA_CRAZY && !PORTAL && /["']AdMob["']\s*,\s*\{\s*web\s*:/.test(allJs);
if (PORTAL) {
  const scripts = indexHtml.match(/<script[^>]*src="(https?:)?\/[^"]*"/gi) || [];
  const esperado = PORTAL.html.match(/src="([^"]+)"/);
  check(`${PORTAL_ID}: SDK do portal no HTML`, esperado ? indexHtml.includes(esperado[0]) : true,
    esperado ? esperado[1] : PORTAL.injetado ? 'injetado pelo portal' : PORTAL.semSdk ? 'sem SDK' : 'carregado pelo JS');
  check(`${PORTAL_ID}: nenhum outro script de fora no HTML`, scripts.length === (esperado ? 1 : 0), scripts.join(' | '));
  check(`${PORTAL_ID}: nada da Poki no build`, !indexHtml.includes(POKI_HOST) && !allJs.includes(POKI_HOST) && !/PokiSDK/.test(allJs));
  check(`${PORTAL_ID}: nada da CrazyGames no build`, !/crazygames|CrazyGames/.test(allJs + indexHtml));
  check(`${PORTAL_ID}: nada do app no build`, !/isNativePlatform|["']AdMob["']|Capacitor/.test(allJs));
  for (const [id, outro] of Object.entries(PORTAIS)) {
    if (id === PORTAL_ID) continue;
    const marca = outro.hosts[0] || (id === 'yandex' ? 'YaGames' : outro.nome);
    check(`${PORTAL_ID}: nada de ${outro.nome} no build`, !allJs.includes(marca) && !indexHtml.includes(marca));
  }
  for (const arq of Object.keys(PORTAL.arquivos || {})) {
    check(`${PORTAL_ID}: ${arq} na raiz`, files.some((f) => relative(DIST, f) === arq));
  }
  if (PORTAL.semMarcas) conferirSemMarcas();
  if (PORTAL_ID === 'wavedash') {
    // Sem o init o jogo fica para sempre atras da tela de carregamento da Wavedash.
    check('wavedash: chamada Wavedash.init() no build', /\bWavedash\.init\(/.test(allJs));
    check('wavedash: barra de carregamento (updateLoadProgressZeroToOne)', /\bWavedash\.updateLoadProgressZeroToOne\(/.test(allJs));
    // Os pacotes de moedas (Paid Content consumivel): os dois ids do painel, o
    // ouvinte da compra, o checkout, o fulfill e a lista de pendentes.
    const pago = ['"coins-1500"', '"coins-5000"', 'PurchaseCompleted', '.triggerPaywall(', '.fulfillPurchase(', '.getUnfulfilledPurchases('];
    const faltam = pago.filter((s) => !allJs.includes(s));
    check('wavedash: pacotes de moedas (coins-1500, coins-5000, checkout e fulfill)', faltam.length === 0, faltam.join(' '));
    // O save na nuvem (Remote Storage): cada build da Wavedash e outra origem,
    // e sem a nuvem o localStorage zera a cada atualizacao.
    const nuvem = ['"hexadrop-save.json"', '.downloadRemoteFile(', '.readLocalFile(', '.writeLocalFile(', '.uploadRemoteFile(', '.remoteFileExists('];
    const semNuvem = nuvem.filter((s) => !allJs.includes(s));
    check('wavedash: save na nuvem (download, leitura, escrita e upload)', semNuvem.length === 0, semNuvem.join(' '));
  }
  if (PORTAL_ID === 'itch') {
    // Jogo HTML na itch nao tem SDK, anuncio nem compra no jogo: nada da Wavedash
    // (init, pacotes de moedas, nuvem), e os botoes de video escondidos pelo adaptador.
    const daWavedash = ['Wavedash', 'coins-1500', 'coins-5000', 'hexadrop-save.json', 'triggerPaywall', 'uploadRemoteFile', 'PurchaseCompleted'];
    const achados = daWavedash.filter((x) => allJs.includes(x) || indexHtml.includes(x));
    check('itch: nada da Wavedash (SDK, pacotes de moedas, nuvem)', achados.length === 0, achados.join(' '));
    check('itch: botoes de video escondidos (.btn.ad)', allJs.includes('.btn.ad { display: none !important; }'));
    // A origem dos jogos HTML da itch e uma so: limpar o storage apagaria o save de todos.
    check('itch: nunca localStorage.clear()', !/localStorage\s*\.\s*clear\s*\(/.test(allJs));
  }
  if (PORTAL_ID === 'gamepush') {
    // As regras do empacotador (o carregador oficial com os ids, o onGPInit antes,
    // nada de fora, nenhum caminho absoluto, nenhum outro portal, o storage so com
    // o prefixo, nada de console.log): tools/gamepush-regras.mjs.
    const falhas = conferirBuildGamePush({ pasta: DIST });
    check('gamepush: regras do pacote (tools/gamepush-regras.mjs)', falhas.length === 0, falhas.slice(0, 3).join(' | '));
    check('gamepush: nada da Wavedash (pacotes de moedas, nuvem)', !/coins-1500|triggerPaywall|uploadRemoteFile|hexadrop-save\.json/.test(allJs));
  }
  if (PORTAL_ID === 'californiagames') {
    // A documentacao da PlataformaSDK: a tag no <head>, antes dos scripts do jogo, e
    // a SDK fora do zip; o recompensado sempre na forma de objeto ({ size, onStart }),
    // porque `rewardedBreak(funcao)` e ignorado em silencio e o onStart nunca roda.
    const cabeca = indexHtml.split(/<\/head>/i)[0];
    const tag = cabeca.indexOf('/sdk/v1/plataforma-sdk.js');
    const modulo = cabeca.search(/<script[^>]*type="module"/i);
    check('californiagames: a tag da SDK no <head>, antes dos scripts do jogo', tag >= 0 && (modulo < 0 || tag < modulo));
    check('californiagames: a SDK fora do build', !files.some((f) => /plataforma-sdk\.js$/.test(f) || /[\\/]sdk[\\/]v\d/.test(relative(DIST, f))));
    check('californiagames: init, loading e intervalos pela PlataformaSDK',
      ['PlataformaSDK', '.init(', '.gameLoadingStart(', '.gameLoadingFinished(', '.commercialBreak(', '.rewardedBreak({'].every((s) => allJs.includes(s)));
    // Todos os jogos do portal dividem a mesma origem: limpar o storage apagaria o save dos outros.
    check('californiagames: nunca localStorage.clear()', !/localStorage\s*\.\s*clear\s*\(/.test(allJs));
  }
} else if (COM_PLATAFORMA) {
  check('script do Poki SDK v2 presente', true);
  check('nada do app no build da Poki', !/isNativePlatform|["']AdMob["']|Capacitor/.test(allJs));
  check('nada da CrazyGames no build da Poki', !/crazygames|CrazyGames/.test(allJs));
} else if (NA_CRAZY) {
  check('crazy: script do SDK v3 da CrazyGames presente', true);
  const scripts = indexHtml.match(/<script[^>]*src="https?:[^"]*"/gi) || [];
  check('crazy: nenhum outro script externo no HTML', scripts.length === 1, scripts.join(' | '));
  check('crazy: nada da Poki no build', !indexHtml.includes(POKI_HOST) && !allJs.includes(POKI_HOST) && !/PokiSDK/.test(allJs));
  check('crazy: nada do app no build', !/isNativePlatform|["']AdMob["']|Capacitor/.test(allJs));
} else if (NO_APP) {
  check('app: nenhum script externo no HTML', !/<script[^>]*src="https?:/i.test(indexHtml));
  check('app: nenhuma URL externa no build', external.length === 0);
  check('app: nada da Poki no build', !allJs.includes(POKI_HOST) && !/PokiSDK/.test(allJs));
  const teste = allJs.includes(ADMOB_TESTE + '/');
  const reais = (allJs.match(/ca-app-pub-\d{16}\/\d{10}/g) || []).filter((u) => !u.startsWith(ADMOB_TESTE));
  if (EXIGE_PRODUCAO) {
    check('app de producao: nenhuma unidade de anuncio de teste', !teste);
    check('app de producao: unidades reais da AdMob preenchidas', reais.length >= 2, `${reais.length} encontradas`);
  } else if (teste) {
    warn('app', 'build com anuncios de TESTE (o de release e `npm run build:app:producao`)');
  }
} else {
  check(
    'versao lisa: nenhum script externo no HTML',
    !/<script[^>]*src="https?:/i.test(indexHtml),
  );
  check('versao lisa: nenhuma URL externa no build', external.length === 0);
}
check('sem links de saida', !/<a\s[^>]*href="https?:/i.test(indexHtml));
check('viewport com viewport-fit=cover', indexHtml.includes('viewport-fit=cover'));

check('sem setDebug ligado', !/setDebug\s*\(\s*true/.test(allJs));
check('sem console.log restante', !/console\s*\.\s*log\s*\(/.test(allJs));
check('sem source map publicado', !files.some((f) => f.endsWith('.map')));
check('localStorage sempre em try/catch', !/[^h]\s*localStorage\./.test(allJs) || allJs.includes('catch'));

/** O que um bloqueador de anuncios barra nos portais: o script de cada SDK. */
const BLOQUEIO_PORTAIS = Object.values(PORTAIS).flatMap((p) => p.hosts.map((h) => `*${h}*`));
/**
 * Na GamePush o jogo espera o SDK ate 8 s desde a abertura (src/portais/gamepush.js),
 * e o SDK de verdade nunca e chamado daqui (falaria com o projeto real): os CDNs
 * do carregador ficam barrados em toda rodada, e a foto espera o prazo passar.
 */
const NA_GAMEPUSH = PORTAL_ID === 'gamepush';
const ESPERA_CARGA_MS = NA_GAMEPUSH ? 9500 : 4200;
const BARRADOS_SEMPRE = NA_GAMEPUSH ? PORTAIS.gamepush.hosts.map((h) => `*${h}*`) : [];

// ------------------------------------------------------------------ browser
console.log('\n=== Comportamento no navegador ===');
// CDP_PORT troca a porta de depuracao, para rodar ao lado de outra ferramenta.
const PORT = Number(process.env.CDP_PORT) || 9555;
const chrome = spawn('google-chrome', ['--headless=new', `--remote-debugging-port=${PORT}`,
  '--no-sandbox', '--disable-gpu', '--hide-scrollbars', 'about:blank'], { stdio: 'ignore' });
process.on('exit', () => chrome.kill());
async function wsUrl() {
  for (let i = 0; i < 60; i++) {
    try { return (await (await fetch(`http://127.0.0.1:${PORT}/json/version`)).json()).webSocketDebuggerUrl; }
    catch { await sleep(250); }
  }
  throw new Error('chrome nao subiu');
}
const sock = new WebSocket(await wsUrl());
await new Promise((r, j) => { sock.onopen = r; sock.onerror = j; });
let id = 0; const pending = new Map();
/** @type {string[]} */
let logs = [];
/** @type {string[]} */
let requests = [];
sock.onmessage = (e) => {
  const m = JSON.parse(e.data);
  if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); }
  // Com a origem junto, e nao so o texto: um aviso que diz apenas
  // "Cannot read properties of undefined (reading 'j')" nao distingue um bug
  // nosso de uma falha dentro do proprio SDK da Poki, e os nomes minificados
  // de uma letra sao iguais nos dois casos. A URL do primeiro quadro resolve
  // isso em uma linha.
  if (m.method === 'Runtime.exceptionThrown') {
    const d = m.params.exceptionDetails;
    const f = (d.stackTrace && d.stackTrace.callFrames && d.stackTrace.callFrames[0]) || null;
    const onde = f ? ` @ ${f.url.replace(BASE, '')}:${f.lineNumber + 1}` : ' @ sem stack';
    logs.push(`${d.exception?.description?.split('\n')[0] || d.text}${onde}`);
  }
  if (m.method === 'Network.requestWillBeSent') requests.push(m.params.request.url);
};
const send = (method, params = {}, sessionId) => new Promise((res) => {
  const mid = ++id; pending.set(mid, res);
  sock.send(JSON.stringify({ id: mid, method, params, ...(sessionId ? { sessionId } : {}) }));
});

/**
 * @param {object} o
 * @param {number} o.w
 * @param {number} o.h
 * @param {string[]} [o.block] padroes de URL a bloquear
 * @param {boolean} [o.noStorage]
 * @returns {Promise<*>}
 */
async function run(o) {
  logs = []; requests = [];
  const { targetId } = (await send('Target.createTarget', { url: 'about:blank' })).result;
  const { sessionId } = (await send('Target.attachToTarget', { targetId, flatten: true })).result;
  await send('Page.enable', {}, sessionId);
  await send('Runtime.enable', {}, sessionId);
  await send('Network.enable', {}, sessionId);
  const barrados = [...(o.block || []), ...BARRADOS_SEMPRE];
  if (barrados.length) {
    await send('Network.setBlockedURLs', { urls: barrados }, sessionId);
  }
  await send('Emulation.setDeviceMetricsOverride', { width: o.w, height: o.h, deviceScaleFactor: 1, mobile: false }, sessionId);
  if (o.noStorage) {
    await send('Page.addScriptToEvaluateOnNewDocument', {
      source: `Object.defineProperty(window, 'localStorage', { get() { throw new DOMException('blocked'); } });`,
    }, sessionId);
  }
  await send('Page.navigate', { url: BASE + '/index.html' }, sessionId);
  await sleep(ESPERA_CARGA_MS);
  const state = (await send('Runtime.evaluate', {
    expression: `(() => { const g = window.__game;
      const c = document.getElementById('game');
      return JSON.stringify({
        booted: !!g, screen: g ? g.screen : null,
        loaderGone: document.getElementById('loader').classList.contains('gone'),
        canvasW: c.clientWidth, canvasH: c.clientHeight,
        winW: window.innerWidth, winH: window.innerHeight,
        pieces: g && g.scene.session ? g.scene.session.world.alivePieces().length : 0,
        adblockText: /ad ?block|bloqueador/i.test(document.body.innerText) });
    })()`, returnByValue: true,
  }, sessionId)).result?.result?.value;
  await send('Target.closeTarget', { targetId });
  return { state: JSON.parse(state || '{}'), logs: logs.slice(), requests: requests.slice() };
}

for (const [w, h] of [[640, 360], [836, 470], [1031, 580]]) {
  const r = await run({ w, h });
  const s = r.state;
  const covers = s.canvasW === s.winW && s.canvasH === s.winH;
  check(`escala ${w}x${h}: canvas cobre a janela`, covers, `${s.canvasW}x${s.canvasH} de ${s.winW}x${s.winH}`);
  check(`escala ${w}x${h}: fase montada`, s.pieces > 0, `${s.pieces} pecas`);
  if (r.logs.length) warn(`escala ${w}x${h}`, r.logs[0]);
}

{
  const r = await run({ w: 430, h: 880, block: ['*poki-sdk*', '*poki.com*', '*game-cdn*', '*crazygames*', ...BLOQUEIO_PORTAIS] });
  const s = r.state;
  check('com bloqueador de anuncios: o jogo carrega', s.booted === true && s.loaderGone === true);
  check('com bloqueador de anuncios: fase jogavel', s.pieces > 0, `${s.pieces} pecas`);
  check('com bloqueador de anuncios: sem aviso sobre adblock', s.adblockText === false);
  if (r.logs.length) warn('com bloqueador', r.logs[0]);
}

{
  const r = await run({ w: 430, h: 880, noStorage: true });
  const s = r.state;
  check('modo anonimo: o jogo carrega', s.booted === true && s.loaderGone === true);
  check('modo anonimo: fase jogavel', s.pieces > 0, `${s.pieces} pecas`);
  if (r.logs.length) warn('modo anonimo', r.logs[0]);
}

{
  // Com o SDK bloqueado, tudo que sair da rede foi o jogo que pediu. E assim
  // que se distingue uma requisicao propria da pilha de anuncios da Poki, que
  // e permitida e nao esta sob nosso controle.
  const r = await run({ w: 430, h: 880, block: ['*poki-sdk*', '*crazygames-sdk*', ...BLOQUEIO_PORTAIS] });
  const outside = r.requests.filter((u) => {
    try {
      const h = new URL(u).host;
      return !ALLOWED_HOSTS.includes(h) && !SDK_HOSTS.test(h) && !u.startsWith(BASE) &&
        !u.startsWith('data:') && !u.startsWith('blob:');
    } catch {
      return false;
    }
  });
  check('jogo nao faz nenhuma requisicao externa propria', outside.length === 0, outside.slice(0, 3).join(' | '));
}

sock.close();
chrome.kill();

console.log(`\n=== Resultado: ${failures} falhas, ${warnings} avisos ===\n`);
process.exit(failures ? 1 : 0);
