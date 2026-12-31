/**
 * Desenho da cena.
 *
 * Tudo em Canvas 2D. As pecas sao sprites em cache desenhados com
 * transformacao; cenario, vinheta e pedestal sao canvas pintados uma vez por
 * tamanho de janela ou por fase. A vinheta e o acerto de cor ficam POR BAIXO da
 * torre: a peca aparece sempre na cor cheia.
 */

import { paintBackground } from './backgrounds.js';
import { roundRect } from './draw2d.js';
import { paintPedestal } from './pedestal.js';
import { novaTela, tinta, acertarCor, fazerVinheta, sombraNoTampo, sombraOval } from './luz.js';
import { tracePiece, TUBO, usaTubo, pieceHighlight } from './sprites.js';
import { outlineLoops } from '../physics/shapes.js';
import { material as getMaterial } from '../physics/materials.js';
import { PEDESTAL_HALF_H } from '../physics/world.js';
import { celulaCentral, paintJoia, paintCadeado, paintFaixaDourada } from './regras.js';

export class Renderer {
  /**
   * @param {import('../core/viewport.js').Viewport} viewport
   * @param {import('./camera.js').Camera} camera
   */
  constructor(viewport, camera) {
    this.viewport = viewport;
    this.camera = camera;
    /** @type {HTMLCanvasElement|null} */
    this.bgCanvas = null;
    this.bgThemeId = '';
    this.bgW = 0;
    this.bgH = 0;
    /** @type {HTMLCanvasElement|null} */
    this.vinheta = null;
    this.vinhetaChave = '';
    /** @type {{tela:HTMLCanvasElement, chave:string, x:number, y:number, w:number, h:number}|null} */
    this.pedestal = null;
    /** Trechos do tampo com peca em cima, x0 e x1 em metros (reaproveitado). */
    this.apoios = [];
  }

  /**
   * @param {import('./themes.js').Theme} theme
   */
  ensureBackground(theme) {
    const vp = this.viewport;
    const w = Math.ceil(vp.width);
    const h = Math.ceil(vp.height * 1.35);
    if (this.bgCanvas && this.bgThemeId === theme.id && this.bgW === w && this.bgH === h) return;
    const canvas = document.createElement('canvas');
    const dpr = Math.min(1.5, vp.dpr);
    canvas.width = Math.ceil(w * dpr);
    canvas.height = Math.ceil(h * dpr);
    const ctx = /** @type {CanvasRenderingContext2D} */ (canvas.getContext('2d'));
    ctx.scale(dpr, dpr);
    paintBackground(ctx, theme, w, h);
    acertarCor(ctx, theme, w, h);
    this.bgCanvas = canvas;
    this.bgThemeId = theme.id;
    this.bgW = w;
    this.bgH = h;
  }

  /**
   * @param {CanvasRenderingContext2D} ctx
   * @param {object} scene
   * @param {import('../game/session.js').Session} scene.session
   * @param {import('./themes.js').Theme} scene.theme
   * @param {import('./sprites.js').SpriteCache} scene.sprites
   * @param {import('./particles.js').Particles} scene.particles
   * @param {*} scene.skin
   * @param {number} scene.time
   * @param {*} [scene.hovered]
   */
  draw(ctx, scene) {
    const { session, theme, sprites, particles, skin } = scene;
    const cam = this.camera;
    const vp = this.viewport;
    const world = session.world;

    this.ensureBackground(theme);
    ctx.fillStyle = theme.sky[theme.sky.length - 1];
    ctx.fillRect(0, 0, vp.width, vp.height);
    if (this.bgCanvas) {
      // Parallax vertical suave: o fundo anda a um terco da camera.
      const range = this.bgH - vp.height;
      const t = cam.maxY > cam.minY ? (cam.y - cam.minY) / (cam.maxY - cam.minY) : 0;
      const offset = -range * (1 - Math.max(0, Math.min(1, t)));
      ctx.drawImage(this.bgCanvas, cam.shakeX * 0.3, offset + cam.shakeY * 0.3, this.bgW, this.bgH);
    }

    this.drawVignette(ctx, theme);

    const px = cam.pxPerMeter;
    /** @param {number} x @param {number} y */
    const toScreen = (x, y) => cam.toScreen(x, y);

    this.drawPedestal(ctx, world, theme, toScreen, px);
    this.drawStarLines(ctx, session, theme, toScreen, px);

    // --- pecas -----------------------------------------------------------
    for (const piece of world.pieces) {
      if (!piece.alive) continue;
      const pos = piece.body.getPosition();
      const angle = piece.body.getAngle();
      const sprite = sprites.piece(piece.cells, piece.material, piece.spawnX, piece.spawnY);
      const [sx, sy] = toScreen(pos.x, pos.y);
      if (sx < -sprite.w || sx > vp.width + sprite.w || sy < -sprite.h || sy > vp.height + sprite.h) {
        continue;
      }
      ctx.save();
      ctx.translate(sx, sy);
      if (angle !== 0) ctx.rotate(-angle);
      ctx.drawImage(sprite.canvas, -sprite.w / 2, -sprite.h / 2, sprite.w, sprite.h);
      ctx.restore();
    }

    const tubo = usaTubo(theme);

    // --- aviso dos perigos -------------------------------------------------
    // O sprite e cacheado por forma+material, entao nao pode mudar com o tempo:
    // o aviso vem por cima, reaproveitando o mesmo tracado de silhueta do
    // realce. A TNT pulsa devagar e sempre; o cristal so comeca a piscar depois
    // de um terco do prazo, e acelera ate ceder.
    for (const piece of world.pieces) {
      if (!piece.alive) continue;
      const mat = getMaterial(piece.material);
      const estilo = theme.materials[piece.material];
      const cor = estilo ? estilo.stroke : mat.color;
      if (mat.explodeRadius > 0 && mat.breakSpeed > 0) {
        this.outlinePiece(ctx, piece, toScreen, px, cor, 0.25 + 0.25 * Math.sin(scene.time * 4), theme.corner, tubo);
      } else if (mat.holdTime > 0 && piece.holdTimer > 0) {
        const k = piece.holdTimer / mat.holdTime;
        if (k > 0.3) {
          const alpha = ((k - 0.3) / 0.7) * (0.55 + 0.45 * Math.sin(scene.time * (6 + k * 14)));
          this.outlinePiece(ctx, piece, toScreen, px, cor, Math.max(0, alpha), theme.corner, tubo);
        }
      }
    }

    // --- regra de fase: joia e cadeado por cima da peca --------------------
    if (world.regra) this.drawRegraMarks(ctx, world, toScreen, px, scene.time);

    // --- realce de dica e de peca sob o ponteiro --------------------------
    if (session.hintPiece && session.hintPiece.alive) {
      // O chamariz do primeiro toque (GameScene.chamariz) acelera e engrossa o
      // pulso: a peca que se clica tem que saltar aos olhos de quem esta parado.
      const ch = scene.chamariz || 0;
      const pulso = 0.5 + 0.5 * Math.sin(scene.time * (6 + ch * 4));
      this.outlinePiece(ctx, session.hintPiece, toScreen, px, theme.accent2, pulso, theme.corner, tubo, 1 + ch);
    }
    if (scene.hovered && scene.hovered.alive && scene.hovered !== session.hintPiece) {
      const cor =
        !world.tocavel(scene.hovered)
          ? '#ff5050'
          : tubo
            ? pieceHighlight(theme, scene.hovered.material, scene.hovered.spawnX, scene.hovered.spawnY)
            : theme.accent;
      this.outlinePiece(ctx, scene.hovered, toScreen, px, cor, 0.85, theme.corner, tubo);
    }

    // --- hexagono ---------------------------------------------------------
    if (world.hexBody) {
      const t = world.hexTransform();
      const sprite = sprites.hexagon(world.hexRadius, skin);
      this.drawSombraDoHexagono(ctx, world, t, toScreen, px);
      const [sx, sy] = toScreen(t.x, t.y);
      ctx.save();
      ctx.translate(sx, sy);
      ctx.rotate(-t.angle);
      ctx.drawImage(sprite.canvas, -sprite.w / 2, -sprite.h / 2, sprite.w, sprite.h);
      ctx.restore();
    }

    particles.draw(ctx, toScreen, px);
  }

  /**
   * @param {CanvasRenderingContext2D} ctx
   * @param {*} piece
   * @param {(x:number,y:number)=>number[]} toScreen
   * @param {number} px
   * @param {string} color
   * @param {number} alpha
   * @param {number} corner raio dos cantos do tema, em fracao da celula
   * @param {boolean} [tubo] tema que desenha a peca como tubo de neon
   * @param {number} [grossura] multiplica a largura do traco
   */
  outlinePiece(ctx, piece, toScreen, px, color, alpha, corner, tubo = false, grossura = 1) {
    const pos = piece.body.getPosition();
    const angle = piece.body.getAngle();
    const [sx, sy] = toScreen(pos.x, pos.y);
    const ox = -(piece.cw / 2) * px;
    const oy = (piece.ch / 2) * px;
    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(-angle);
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = color;

    // No tubo de neon o realce entra POR DENTRO da silhueta, na mesma
    // geometria do sprite: o fio da peca acende na cor do realce. Desenhado por
    // fora, com a quina do tema (bem mais redonda que a do tubo) e com sombra,
    // ele virava uma moldura solta e borrada em volta da peca.
    if (tubo) {
      ctx.lineJoin = 'miter';
      tracePiece(ctx, outlineLoops(piece.cells), px, px * TUBO.raio, ox, oy);
      ctx.clip('evenodd');
      tracePiece(ctx, outlineLoops(piece.cells), px, px * TUBO.raio, ox, oy);
      ctx.lineWidth = 2 * px * (TUBO.vao + TUBO.fio) * grossura;
      ctx.stroke();
      ctx.restore();
      return;
    }

    ctx.lineWidth = Math.max(2, px * 0.06) * grossura;
    ctx.shadowColor = color;
    ctx.shadowBlur = px * 0.3;
    ctx.lineJoin = 'round';
    // A mesma fonte geometrica do sprite: um caminho unico pela silhueta, e nao
    // um retangulo por bloco de toRects(). Com um retangulo por bloco, as
    // costuras internas da peca eram tracadas junto e brilhavam tanto quanto a
    // borda de verdade - duas em cada tres formas tem mais de um bloco. O
    // caminho unico tambem contorna o buraco das pecas vazadas.
    // Sao os numeros do sprite menos o dpr e menos o pad: a folga aqui vem toda
    // da espessura do traco.
    tracePiece(
      ctx,
      outlineLoops(piece.cells),
      px,
      Math.max(1.5, px * corner),
      -(piece.cw / 2) * px,
      (piece.ch / 2) * px,
    );
    ctx.stroke();
    ctx.restore();
  }

  /**
   * @param {CanvasRenderingContext2D} ctx
   * @param {*} world
   * @param {import('./themes.js').Theme} theme
   * @param {(x:number,y:number)=>number[]} toScreen
   * @param {number} px
   */
  drawPedestal(ctx, world, theme, toScreen, px) {
    const [sx, sy] = toScreen(world.pedestalX(), 0);
    const vh = this.viewport.height;
    // O pe do pedestal desce ate o fim da tela na camera mais baixa, que e quando
    // ele aparece mais; dai para cima a borda da tela corta a imagem.
    const cam = this.camera;
    const queda = Math.max(px, Math.ceil(vh - (sy - (cam.y - Math.min(cam.y, cam.minY)) * px)));
    if (sy < vh + px && sy > -vh * 2) {
      const w = world.pedestalHalfWidth * 2 * px;
      const h = PEDESTAL_HALF_H * 2 * px;
      const im = this.imagemDoPedestal(theme, w, h, px, queda);
      const dpr = this.viewport.dpr;
      // Preso ao pixel da tela quando esta parado, senao a borda sai borrada; o
      // pedestal que balanca anda em fracoes, junto com a torre.
      const x = world.pedestalOscillate ? sx : Math.round(sx * dpr) / dpr;
      const y = Math.round(sy * dpr) / dpr;
      ctx.drawImage(im.tela, x - im.x, y - im.y, im.w, im.h);
      this.drawSombraDaTorre(ctx, world, x, y, px, h, theme);
    }
    if (world.regra && world.regra.tipo === 'dourado') {
      const meia = (world.regra.meia + world.hexHalfWidth() * 0.5) * px;
      paintFaixaDourada(ctx, sx, sy, meia, px, world.time);
    }
  }

  /**
   * O pedestal do tema pintado uma vez, com o brilho ja embutido.
   * @param {import('./themes.js').Theme} theme
   * @param {number} w
   * @param {number} h
   * @param {number} px
   * @param {number} queda do tampo ate o pe da tela, px
   */
  imagemDoPedestal(theme, w, h, px, queda) {
    const dpr = this.viewport.dpr;
    const chave = [theme.id, w.toFixed(1), h.toFixed(1), Math.ceil(queda / 40), dpr].join('|');
    if (this.pedestal && this.pedestal.chave === chave) return this.pedestal;
    const alto = Math.ceil(queda / 40) * 40;
    // Folga do brilho em volta e do que alarga para baixo (degraus, facho).
    const folga = Math.ceil(px * 1.3);
    const lado = Math.ceil(w * 0.66) + folga;
    const largura = lado * 2;
    const altura = folga + alto;
    const tela = novaTela(largura * dpr, altura * dpr);
    const g = tinta(tela);
    g.scale(dpr, dpr);
    paintPedestal({ ctx: g, sx: lado, sy: folga, w, h, px, vh: altura, theme });
    this.pedestal = { tela, chave, x: lado, y: folga, w: tela.width / dpr, h: tela.height / dpr };
    return this.pedestal;
  }

  /**
   * Sombra no tampo do pedestal, so debaixo das casas que estao pousadas nele:
   * some quando a torre sai dali.
   * @param {CanvasRenderingContext2D} ctx
   * @param {*} world
   * @param {number} sx centro do pedestal na tela
   * @param {number} sy tampo
   * @param {number} px
   * @param {number} h altura do pedestal, px
   * @param {import('./themes.js').Theme} theme
   */
  drawSombraDaTorre(ctx, world, sx, sy, px, h, theme) {
    const lista = this.apoios;
    let n = 0;
    const pedX = world.pedestalX();
    const beira = world.pedestalHalfWidth - 0.04;
    for (const piece of world.pieces) {
      if (!piece.alive) continue;
      const pos = piece.body.getPosition();
      if (pos.y > (piece.cw + piece.ch) / 2 + 0.3) continue;
      const a = piece.body.getAngle();
      const cos = Math.cos(a);
      const sen = Math.sin(a);
      const meia = (Math.abs(cos) + Math.abs(sen)) / 2;
      for (const c of piece.cells) {
        const lx = c[0] + 0.5 - piece.cw / 2;
        const ly = c[1] + 0.5 - piece.ch / 2;
        const vao = pos.y + lx * sen + ly * cos - meia;
        if (vao > 0.12 || vao < -0.3) continue;
        const cx = pos.x + lx * cos - ly * sen - pedX;
        const x0 = Math.max(-beira, cx - meia);
        const x1 = Math.min(beira, cx + meia);
        if (x1 - x0 < 0.1) continue;
        // Insere em ordem e emenda com o trecho vizinho: as sombras nao se somam.
        let i = n;
        while (i > 0 && lista[(i - 1) * 2] > x0) {
          lista[i * 2] = lista[(i - 1) * 2];
          lista[i * 2 + 1] = lista[(i - 1) * 2 + 1];
          i--;
        }
        lista[i * 2] = x0;
        lista[i * 2 + 1] = x1;
        n++;
      }
    }
    const alfa = theme.style === 'neon' ? 0.38 : 0.55;
    for (let i = 0; i < n; ) {
      const x0 = lista[i * 2];
      let x1 = lista[i * 2 + 1];
      for (i++; i < n && lista[i * 2] < x1 + 0.25; i++) x1 = Math.max(x1, lista[i * 2 + 1]);
      sombraNoTampo(ctx, sx + x0 * px, sx + x1 * px, sy, Math.min(h * 0.62, px * 0.3), alfa);
    }
  }

  /**
   * Oval macia na peca em que o hexagono esta apoiado. So existe com apoio
   * embaixo, e encolhe onde a peca acaba para nao pintar o ar.
   * @param {CanvasRenderingContext2D} ctx
   * @param {*} world
   * @param {{x:number, y:number, angle:number}} t
   * @param {(x:number,y:number)=>number[]} toScreen
   * @param {number} px
   */
  drawSombraDoHexagono(ctx, world, t, toScreen, px) {
    const r = world.hexRadius;
    let fundo = 0;
    for (let i = 0; i < 6; i++) fundo = Math.min(fundo, Math.sin(t.angle + (i * Math.PI) / 3) * r);
    const y = t.y + fundo;
    const dentro = y - 0.07;
    if (!world.pickAt(t.x, dentro, 0)) return;
    const meia = r * 0.86;
    const esq = world.pickAt(t.x - meia, dentro, 0) ? meia : r * 0.4;
    const dir = world.pickAt(t.x + meia, dentro, 0) ? meia : r * 0.4;
    const [x0, sy] = toScreen(t.x - esq, y);
    const [x1] = toScreen(t.x + dir, y);
    sombraOval(ctx, x0, x1, sy, px * 0.26, 0.55);
  }

  /**
   * Joia e cadeado desenhados por cima da peca, na celula do meio dela.
   * @param {CanvasRenderingContext2D} ctx
   * @param {*} world
   * @param {(x:number,y:number)=>number[]} toScreen
   * @param {number} px
   * @param {number} time
   */
  drawRegraMarks(ctx, world, toScreen, px, time) {
    const s = px * 0.82;
    for (const piece of world.pieces) {
      if (!piece.alive || (!piece.joia && !piece.presa)) continue;
      const [wx, wy] = celulaCentral(piece);
      const [sx, sy] = toScreen(wx, wy);
      if (piece.joia) {
        // Sem halo borrado (o Evandro recusa): o que chama o olho e a centelha.
        paintJoia(ctx, sx, sy, s, Math.max(0, Math.sin(time * 2.6)));
      } else {
        paintCadeado(ctx, sx, sy, s);
      }
    }
  }

  /**
   * @param {CanvasRenderingContext2D} ctx
   * @param {import('../game/session.js').Session} session
   * @param {import('./themes.js').Theme} theme
   * @param {(x:number,y:number)=>number[]} toScreen
   * @param {number} px
   */
  drawStarLines(ctx, session, theme, toScreen, px) {
    const vp = this.viewport;
    const lines = session.world.starLines;
    ctx.save();
    ctx.lineWidth = Math.max(1.5, px * 0.035);
    const dash = Math.max(6, px * 0.2);
    ctx.setLineDash([dash, dash * 0.75]);
    for (let i = 0; i < lines.length; i++) {
      const done = session.world.starsCrossed > i;
      const [, sy] = toScreen(0, lines[i]);
      if (sy < -40 || sy > vp.height + 40) continue;
      ctx.globalAlpha = done ? 0.32 : 0.85;
      ctx.strokeStyle = done ? theme.inkSoft : theme.guide;
      ctx.beginPath();
      ctx.moveTo(0, sy);
      ctx.lineTo(vp.width, sy);
      ctx.stroke();

      ctx.setLineDash([]);
      const sSize = Math.max(11, px * 0.3);
      drawStar(ctx, sSize * 1.35, sy, sSize, done ? theme.star : theme.starOff, done);
      ctx.globalAlpha = 1;
      ctx.fillStyle = done ? theme.star : theme.inkSoft;
      ctx.font = `700 ${Math.max(13, px * 0.34)}px ${theme.font}`;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(i + 1), sSize * 2.4, sy - sSize * 1.15);
      ctx.setLineDash([dash, dash * 0.75]);
    }
    ctx.restore();
  }

  /**
   * @param {CanvasRenderingContext2D} ctx
   * @param {import('./themes.js').Theme} theme
   */
  drawVignette(ctx, theme) {
    const vp = this.viewport;
    const chave = `${theme.id}|${vp.width}|${vp.height}`;
    if (!this.vinheta || this.vinhetaChave !== chave) {
      this.vinheta = fazerVinheta(theme, vp.width, vp.height);
      this.vinhetaChave = chave;
    }
    ctx.drawImage(this.vinheta, 0, 0, vp.width, vp.height);
  }
}

/**
 * @param {CanvasRenderingContext2D} ctx
 * @param {number} cx
 * @param {number} cy
 * @param {number} r
 * @param {string} color
 * @param {boolean} glow
 */
export function drawStar(ctx, cx, cy, r, color, glow) {
  ctx.save();
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = (Math.PI / 5) * i - Math.PI / 2;
    const rad = i % 2 === 0 ? r : r * 0.46;
    const x = cx + Math.cos(a) * rad;
    const y = cy + Math.sin(a) * rad;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  if (glow) {
    ctx.shadowColor = color;
    ctx.shadowBlur = r * 0.9;
  }
  ctx.fillStyle = color;
  ctx.fill();
  ctx.restore();
}
