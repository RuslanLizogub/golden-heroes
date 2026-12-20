import Phaser from 'phaser';

function createCanvasTexture(
  scene: Phaser.Scene,
  key: string,
  width: number,
  height: number,
  draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void,
): void {
  if (scene.textures.exists(key)) return;
  const tex = scene.textures.createCanvas(key, width, height);
  if (!tex) return;
  const ctx = tex.getContext();
  ctx.clearRect(0, 0, width, height);
  draw(ctx, width, height);
  tex.refresh();
}

function drawStarPath(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  spikes: number,
  outerR: number,
  innerR: number,
): void {
  let rot = (Math.PI / 2) * 3;
  const step = Math.PI / spikes;
  ctx.beginPath();
  ctx.moveTo(cx, cy - outerR);
  for (let i = 0; i < spikes; i++) {
    ctx.lineTo(cx + Math.cos(rot) * outerR, cy + Math.sin(rot) * outerR);
    rot += step;
    ctx.lineTo(cx + Math.cos(rot) * innerR, cy + Math.sin(rot) * innerR);
    rot += step;
  }
  ctx.closePath();
}

export function generateProceduralTextures(scene: Phaser.Scene): void {
  // Golden collectible star
  createCanvasTexture(scene, 'tex_star', 64, 64, (ctx, w, h) => {
    const grad = ctx.createRadialGradient(w * 0.45, h * 0.4, 4, w * 0.5, h * 0.5, 28);
    grad.addColorStop(0, '#fffce0');
    grad.addColorStop(0.55, '#ffd23f');
    grad.addColorStop(1, '#ff9900');
    drawStarPath(ctx, w / 2, h / 2, 5, 26, 12);
    ctx.fillStyle = grad;
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#ffffff';
    ctx.lineJoin = 'round';
    ctx.stroke();
  });

  // Soft glow sparkle
  createCanvasTexture(scene, 'tex_sparkle', 48, 48, (ctx, w, h) => {
    const cx = w / 2;
    const cy = h / 2;
    const glow = ctx.createRadialGradient(cx, cy, 1, cx, cy, 22);
    glow.addColorStop(0, 'rgba(255,255,255,1)');
    glow.addColorStop(0.4, 'rgba(255,244,170,0.8)');
    glow.addColorStop(1, 'rgba(255,244,170,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, w, h);

    drawStarPath(ctx, cx, cy, 4, 18, 4);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
  });

  // Soft circle particle
  createCanvasTexture(scene, 'tex_dot', 32, 32, (ctx, w, h) => {
    const g = ctx.createRadialGradient(w / 2, h / 2, 1, w / 2, h / 2, 15);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.6, 'rgba(255,255,255,0.65)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(w / 2, h / 2, 15, 0, Math.PI * 2);
    ctx.fill();
  });

  // Heart collectible / particle
  createCanvasTexture(scene, 'tex_heart', 64, 64, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 10, 0, 56);
    g.addColorStop(0, '#ff9ad5');
    g.addColorStop(0.5, '#ff4d94');
    g.addColorStop(1, '#e6226d');
    ctx.beginPath();
    ctx.moveTo(w / 2, h * 0.82);
    ctx.bezierCurveTo(w * 0.12, h * 0.58, w * 0.1, h * 0.2, w * 0.34, h * 0.2);
    ctx.bezierCurveTo(w * 0.44, h * 0.2, w * 0.5, h * 0.3, w * 0.5, h * 0.34);
    ctx.bezierCurveTo(w * 0.5, h * 0.3, w * 0.56, h * 0.2, w * 0.66, h * 0.2);
    ctx.bezierCurveTo(w * 0.9, h * 0.2, w * 0.88, h * 0.58, w / 2, h * 0.82);
    ctx.closePath();
    ctx.fillStyle = g;
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#ffffff';
    ctx.stroke();
  });

  // Rainbow crystal collectible
  createCanvasTexture(scene, 'tex_crystal', 64, 64, (ctx, w, h) => {
    const g = ctx.createLinearGradient(12, 8, 52, 56);
    g.addColorStop(0, '#72efdd');
    g.addColorStop(0.45, '#b892ff');
    g.addColorStop(1, '#ff70a6');
    ctx.beginPath();
    ctx.moveTo(w / 2, 6);
    ctx.lineTo(w - 12, h * 0.44);
    ctx.lineTo(w / 2, h - 6);
    ctx.lineTo(12, h * 0.44);
    ctx.closePath();
    ctx.fillStyle = g;
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#ffffff';
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(w / 2, 12);
    ctx.lineTo(w * 0.64, h * 0.42);
    ctx.lineTo(w / 2, h * 0.52);
    ctx.lineTo(w * 0.36, h * 0.42);
    ctx.closePath();
    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    ctx.fill();
  });

  // Musical note
  createCanvasTexture(scene, 'tex_note', 64, 64, (ctx) => {
    ctx.fillStyle = '#ffe566';
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 3;

    ctx.beginPath();
    ctx.ellipse(22, 46, 10, 8, -0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.ellipse(46, 41, 10, 8, -0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = '#ffe566';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(30, 44);
    ctx.lineTo(30, 16);
    ctx.lineTo(54, 11);
    ctx.lineTo(54, 39);
    ctx.stroke();
  });

  // Flower petal / blossom
  createCanvasTexture(scene, 'tex_flower', 64, 64, (ctx, w, h) => {
    const cx = w / 2;
    const cy = h / 2;
    for (let i = 0; i < 5; i++) {
      const a = (i * Math.PI * 2) / 5 - Math.PI / 2;
      ctx.fillStyle = i % 2 === 0 ? '#ff85c0' : '#ffb3d9';
      ctx.beginPath();
      ctx.arc(cx + Math.cos(a) * 14, cy + Math.sin(a) * 14, 11, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#ffe066';
    ctx.beginPath();
    ctx.arc(cx, cy, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2.5;
    ctx.stroke();
  });

  // Bubble
  createCanvasTexture(scene, 'tex_bubble', 64, 64, (ctx, w, h) => {
    const g = ctx.createRadialGradient(w * 0.36, h * 0.34, 4, w / 2, h / 2, 26);
    g.addColorStop(0, 'rgba(255,255,255,0.85)');
    g.addColorStop(0.5, 'rgba(130,235,255,0.35)');
    g.addColorStop(1, 'rgba(180,150,255,0.55)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(w / 2, h / 2, 25, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.85)';
    ctx.lineWidth = 2.5;
    ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.ellipse(w * 0.36, h * 0.34, 6, 3.5, -0.5, 0, Math.PI * 2);
    ctx.fill();
  });

  // Butterfly
  createCanvasTexture(scene, 'tex_butterfly', 64, 64, (ctx, w, h) => {
    const cx = w / 2;
    const cy = h / 2;
    ctx.fillStyle = '#ff70a6';
    ctx.beginPath();
    ctx.ellipse(cx - 14, cy - 7, 13, 10, -0.4, 0, Math.PI * 2);
    ctx.ellipse(cx + 14, cy - 7, 13, 10, 0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffd166';
    ctx.beginPath();
    ctx.ellipse(cx - 11, cy + 9, 9, 8, 0.3, 0, Math.PI * 2);
    ctx.ellipse(cx + 11, cy + 9, 9, 8, -0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#4a235a';
    ctx.beginPath();
    ctx.ellipse(cx, cy, 4, 14, 0, 0, Math.PI * 2);
    ctx.fill();
  });

  // Projectile: Rumi golden crescent energy wave
  createCanvasTexture(scene, 'proj_rumi', 72, 72, (ctx, w, h) => {
    const g = ctx.createLinearGradient(8, 8, w - 8, h - 8);
    g.addColorStop(0, '#fff7b2');
    g.addColorStop(0.5, '#ffd23f');
    g.addColorStop(1, '#b97aff');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(w * 0.46, h * 0.5, 26, -Math.PI * 0.45, Math.PI * 0.45, false);
    ctx.arc(w * 0.34, h * 0.5, 20, Math.PI * 0.4, -Math.PI * 0.4, true);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 3;
    ctx.stroke();
  });

  // Projectile: Mira pink-gold energy arc
  createCanvasTexture(scene, 'proj_mira', 80, 80, (ctx, w, h) => {
    const g = ctx.createRadialGradient(w * 0.5, h * 0.5, 4, w * 0.5, h * 0.5, 34);
    g.addColorStop(0, '#fff0f7');
    g.addColorStop(0.45, '#ff5fa8');
    g.addColorStop(1, '#ff9a2e');
    ctx.strokeStyle = g;
    ctx.lineWidth = 12;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(w * 0.42, h * 0.5, 24, -Math.PI * 0.48, Math.PI * 0.48);
    ctx.stroke();

    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(w * 0.42, h * 0.5, 24, -Math.PI * 0.42, Math.PI * 0.42);
    ctx.stroke();
  });

  // Projectile: Zoey turquoise star blade
  createCanvasTexture(scene, 'proj_zoey', 64, 64, (ctx, w, h) => {
    const g = ctx.createRadialGradient(w / 2, h / 2, 2, w / 2, h / 2, 26);
    g.addColorStop(0, '#ffffff');
    g.addColorStop(0.45, '#59f2ff');
    g.addColorStop(1, '#7b61ff');
    drawStarPath(ctx, w / 2, h / 2, 4, 26, 9);
    ctx.fillStyle = g;
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = '#ffffff';
    ctx.stroke();
  });
}
