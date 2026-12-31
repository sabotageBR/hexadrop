/**
 * Luz, textura e sombra prontas.
 *
 * Tudo aqui e pintado UMA vez (por tema, por tamanho de janela ou por fase) e
 * depois so copiado: nenhum degrade, ruido ou `shadowBlur` nasce no meio do
 * quadro. Quem usa e o renderizador (vinheta, sombras de contato, pedestal) e
 * os cenarios (grao, nuvens, acerto de cor).
 */

/**
 * @param {number} w
 * @param {number} h
 * @returns {HTMLCanvasElement}
 */
export function novaTela(w, h) {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.ceil(w));
  c.height = Math.max(1, Math.ceil(h));
  return c;
}

/** @param {HTMLCanvasElement} c @returns {CanvasRenderingContext2D} */
export function tinta(c) {
  return /** @type {CanvasRenderingContext2D} */ (c.getContext('2d'));
}

/** Tema de fundo claro: pede metade da forca em tudo que mexe na cor. */
export function temaClaro(theme) {
  return theme.style === 'flat' || theme.style === 'paper' || theme.style === 'gloss';
}

// ------------------------------------------------------------------ ruido

/** @param {number} x @param {number} y @param {number} s */
function sorteio(x, y, s) {
  let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(s, 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

/** Ruido de valor suave, 0 a 1. */
function ruido(x, y, s) {
  const x0 = Math.floor(x);
  const y0 = Math.floor(y);
  const fx = x - x0;
  const fy = y - y0;
  const u = fx * fx * (3 - 2 * fx);
  const v = fy * fy * (3 - 2 * fy);
  const a = sorteio(x0, y0, s);
  const b = sorteio(x0 + 1, y0, s);
  const c = sorteio(x0, y0 + 1, s);
  const d = sorteio(x0 + 1, y0 + 1, s);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}

/** Quatro oitavas do mesmo ruido, 0 a 1. */
export function fumaca(x, y, s) {
  return (
    (ruido(x, y, s) * 8 + ruido(x * 2.03, y * 2.03, s + 7) * 4 + ruido(x * 4.1, y * 4.1, s + 13) * 2 + ruido(x * 8.3, y * 8.3, s + 19)) / 15
  );
}

/** @param {number} a @param {number} b @param {number} x */
const degrau = (a, b, x) => {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** @type {HTMLCanvasElement|null} */
let telaGrao = null;

/**
 * Grao de +-2 tons por cima do cenario inteiro: tira os degraus do degrade.
 * @param {CanvasRenderingContext2D} ctx
 * @param {number} w
 * @param {number} h
 */
export function grao(ctx, w, h) {
  if (!telaGrao) {
    telaGrao = novaTela(128, 128);
    const g = tinta(telaGrao);
    const im = g.createImageData(128, 128);
    for (let i = 0; i < 128 * 128; i++) {
      const r = sorteio(i & 127, i >> 7, 3);
      const claro = r > 0.5 ? 255 : 0;
      im.data[i * 4] = claro;
      im.data[i * 4 + 1] = claro;
      im.data[i * 4 + 2] = claro;
      im.data[i * 4 + 3] = Math.round(Math.abs(r - 0.5) * 2 * (claro ? 5 : 7));
    }
    g.putImageData(im, 0, 0);
  }
  const p = ctx.createPattern(telaGrao, 'repeat');
  if (!p) return;
  ctx.save();
  // Um pixel do grao por pixel da imagem, e nao por pixel CSS.
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = p;
  ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
  ctx.restore();
  void w;
  void h;
}

/**
 * Duas nuvens de ruido, azul e roxa, do ceu do mundo puzzle. Atras da torre a
 * forca cai para a metade: o miolo da tela tem que continuar calmo.
 * @param {CanvasRenderingContext2D} ctx
 * @param {number} w
 * @param {number} h
 */
export function nebulosa(ctx, w, h) {
  const lw = 160;
  const lh = Math.round((160 * h) / w);
  // Passo do ruido preso a largura da TELA em px: no celular em pe a nuvem nao
  // vira um borrao esticado.
  const passo = Math.max(1.6, w / 420) / lw;
  const tela = novaTela(lw, Math.min(480, lh));
  const g = tinta(tela);
  const im = g.createImageData(tela.width, tela.height);
  for (let y = 0, i = 0; y < tela.height; y++) {
    for (let x = 0; x < lw; x++, i += 4) {
      const nx = x * passo;
      const ny = y * passo;
      const dobra = fumaca(nx + 9, ny + 4, 5) * 1.6;
      const azul = degrau(0.46, 0.78, fumaca(nx + dobra, ny * 1.35, 21));
      const roxo = degrau(0.48, 0.8, fumaca(nx * 1.2 + 31, ny * 1.5 + dobra, 47));
      const lado = Math.abs(x / lw - 0.5) * 2;
      const calma = 0.5 + 0.5 * degrau(0.3, 0.85, lado);
      const soma = azul + roxo;
      if (soma <= 0) continue;
      im.data[i] = Math.round((70 * azul + 168 * roxo) / soma);
      im.data[i + 1] = Math.round((150 * azul + 84 * roxo) / soma);
      im.data[i + 2] = 255;
      im.data[i + 3] = Math.round(Math.min(1, soma) * calma * 0.165 * 255);
    }
  }
  g.putImageData(im, 0, 0);
  ctx.save();
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(tela, 0, 0, w, h);
  ctx.restore();
}

/**
 * Nuvem de algodao-doce: bolas somadas, borda comida pelo ruido, topo claro e
 * barriga na cor da sombra.
 * @param {CanvasRenderingContext2D} ctx
 * @param {number} cx centro
 * @param {number} cy
 * @param {number} r raio da bola maior, px
 * @param {number} semente
 * @param {number[]} claro rgb
 * @param {number[]} sombra rgb
 * @param {number} alfa
 */
export function nuvemDoce(ctx, cx, cy, r, semente, claro, sombra, alfa) {
  // Resolucao pelo tamanho na tela: com uma so, a nuvem grande mostrava os pontos.
  const lw = Math.round(Math.max(110, Math.min(340, r * 1.9)) / 10) * 10;
  const lh = Math.round(lw * 0.61);
  const bolas = [
    [0, 0.05, 1],
    [0.95, 0.22, 0.74],
    [-0.92, 0.26, 0.68],
    [1.62, 0.42, 0.44],
    [-1.58, 0.46, 0.4],
    [0.36, -0.42, 0.62],
  ];
  const tela = novaTela(lw, lh);
  const g = tinta(tela);
  const im = g.createImageData(lw, lh);
  for (let y = 0, i = 0; y < lh; y++) {
    const v = (y / lh) * 2.7 - 1.45;
    for (let x = 0; x < lw; x++, i += 4) {
      const u = (x / lw - 0.5) * 4.6;
      let campo = -1;
      for (const [bx, by, br] of bolas) {
        const dx = u - bx;
        const dy = v - by;
        const f = 1 - Math.sqrt(dx * dx + dy * dy) / br;
        if (f * br > campo) campo = f * br;
      }
      if (campo < -0.36 || v > 1.2) continue;
      const n = fumaca(u * 1.7 + 20, v * 1.7 + 20, semente);
      // A base da nuvem e quase reta: algodao pousado, nao bola de sabao.
      const base = degrau(0.98, 0.66, v + (n - 0.5) * 0.3);
      const a = degrau(0.02, 0.24, campo + (n - 0.5) * 0.62) * base;
      if (a <= 0) continue;
      const luz = Math.max(0, Math.min(1, 0.72 - v * 0.62 + (n - 0.5) * 0.9));
      im.data[i] = sombra[0] + (claro[0] - sombra[0]) * luz;
      im.data[i + 1] = sombra[1] + (claro[1] - sombra[1]) * luz;
      im.data[i + 2] = sombra[2] + (claro[2] - sombra[2]) * luz;
      im.data[i + 3] = Math.round(a * alfa * 255);
    }
  }
  g.putImageData(im, 0, 0);
  ctx.save();
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(tela, cx - r * 2.3, cy - r * 1.45, r * 4.6, r * 2.7);
  ctx.restore();
}

// ------------------------------------------------------------ cor do fundo

/**
 * Acerto de cor do cenario, por baixo da torre: 10% menos saturacao e um centro
 * neutro um pouco mais claro atras dela. Nos temas claros, a metade. A peca
 * nunca passa por aqui: a cor dela informa o material.
 * @param {CanvasRenderingContext2D} ctx
 * @param {import('./themes.js').Theme} theme
 * @param {number} w
 * @param {number} h
 */
export function acertarCor(ctx, theme, w, h) {
  const claro = temaClaro(theme);
  ctx.save();
  ctx.globalCompositeOperation = 'saturation';
  ctx.globalAlpha = claro ? 0.05 : 0.1;
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, w, h);
  ctx.restore();
  // No neon o miolo ja e coberto por uma bruma escura, de proposito: o tubo
  // e translucido e perderia contraste com um centro claro.
  if (theme.style === 'neon') return;
  const raio = Math.min(w * 0.62, h * 0.5);
  const g = ctx.createRadialGradient(w / 2, h * 0.52, 0, w / 2, h * 0.52, raio);
  const cor = claro ? '255,255,255' : '196,206,226';
  const forca = claro ? 0.2 : 0.1;
  g.addColorStop(0, `rgba(${cor},${forca})`);
  g.addColorStop(0.5, `rgba(${cor},${forca * 0.45})`);
  g.addColorStop(1, `rgba(${cor},0)`);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
}

/**
 * A vinheta numa imagem de 256 px de lado, esticada na tela. As bordas esfriam
 * de leve em vez de so escurecer.
 * @param {import('./themes.js').Theme} theme
 * @param {number} w
 * @param {number} h
 */
export function fazerVinheta(theme, w, h) {
  const k = 256 / Math.max(w, h);
  const tela = novaTela(w * k, h * k);
  const g = tinta(tela);
  const lw = tela.width;
  const lh = tela.height;
  const d = g.createRadialGradient(lw / 2, lh / 2, Math.min(lw, lh) * 0.35, lw / 2, lh / 2, Math.max(lw, lh) * 0.78);
  const cor = theme.style === 'gloss' ? '104,52,132' : temaClaro(theme) ? '44,46,70' : '3,7,24';
  const forca = theme.style === 'gloss' ? 0.3 : temaClaro(theme) ? 0.18 : 0.46;
  // Curva em varios pontos: com dois, a borda de dentro da vinheta aparecia.
  for (let i = 0; i <= 6; i++) {
    const t = i / 6;
    d.addColorStop(t, `rgba(${cor},${forca * Math.pow(t, 1.3)})`);
  }
  g.fillStyle = d;
  g.fillRect(0, 0, lw, lh);
  return tela;
}

// ------------------------------------------------------- sombras de contato

/** @type {HTMLCanvasElement|null} */
let telaFaixa = null;
/** @type {HTMLCanvasElement|null} */
let telaOval = null;

/** Faixa que escurece em cima e some para baixo, com as duas pontas macias. */
function faixa() {
  if (telaFaixa) return telaFaixa;
  telaFaixa = novaTela(96, 32);
  const g = tinta(telaFaixa);
  const im = g.createImageData(96, 32);
  for (let y = 0; y < 32; y++) {
    for (let x = 0; x < 96; x++) {
      const ponta = degrau(0, 30, Math.min(x + 0.5, 95.5 - x));
      const queda = Math.pow(1 - (y + 0.5) / 32, 1.8);
      im.data[(y * 96 + x) * 4 + 3] = Math.round(255 * ponta * queda);
    }
  }
  g.putImageData(im, 0, 0);
  return telaFaixa;
}

/** Meia oval macia: a sombra do hexagono na peca de baixo. */
function oval() {
  if (telaOval) return telaOval;
  telaOval = novaTela(64, 32);
  const g = tinta(telaOval);
  const im = g.createImageData(64, 32);
  for (let y = 0; y < 32; y++) {
    for (let x = 0; x < 64; x++) {
      const dx = (x - 31.5) / 32;
      const dy = (y + 0.5) / 32;
      const d = Math.sqrt(dx * dx + dy * dy);
      im.data[(y * 64 + x) * 4 + 3] = Math.round(255 * Math.pow(Math.max(0, 1 - d), 1.4));
    }
  }
  g.putImageData(im, 0, 0);
  return telaOval;
}

/**
 * Sombra da torre no tampo do pedestal.
 * @param {CanvasRenderingContext2D} ctx
 * @param {number} x0 borda esquerda do que esta apoiado, px
 * @param {number} x1
 * @param {number} y tampo
 * @param {number} altura
 * @param {number} alfa
 */
export function sombraNoTampo(ctx, x0, x1, y, altura, alfa) {
  const im = faixa();
  const w = x1 - x0;
  const ponta = Math.min(w / 2, altura * 1.1);
  ctx.globalAlpha = alfa;
  ctx.drawImage(im, 0, 0, 30, 32, x0 - ponta * 0.35, y, ponta, altura);
  ctx.drawImage(im, 66, 0, 30, 32, x1 - ponta * 0.65, y, ponta, altura);
  const meio = w - ponta * 1.3;
  if (meio > 0) ctx.drawImage(im, 40, 0, 16, 32, x0 + ponta * 0.65, y, meio, altura);
  ctx.globalAlpha = 1;
}

/**
 * @param {CanvasRenderingContext2D} ctx
 * @param {number} x0
 * @param {number} x1
 * @param {number} y linha de apoio
 * @param {number} altura
 * @param {number} alfa
 */
export function sombraOval(ctx, x0, x1, y, altura, alfa) {
  ctx.globalAlpha = alfa;
  ctx.drawImage(oval(), x0, y, x1 - x0, altura);
  ctx.globalAlpha = 1;
}
