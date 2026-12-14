import * as THREE from 'three';

function createCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

// Deterministic hash noise for procedural textures
function hash2(x, y) {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
  return n - Math.floor(n);
}

function smoothNoise(x, y) {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const ux = fx * fx * (3 - 2 * fx);
  const uy = fy * fy * (3 - 2 * fy);
  const a = hash2(ix, iy);
  const b = hash2(ix + 1, iy);
  const c = hash2(ix, iy + 1);
  const d = hash2(ix + 1, iy + 1);
  return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
}

export function createSandTextures() {
  const size = 512;
  const diffCanvas = createCanvas(size, size);
  const bumpCanvas = createCanvas(size, size);
  const roughCanvas = createCanvas(size, size);

  const dCtx = diffCanvas.getContext('2d');
  const bCtx = bumpCanvas.getContext('2d');
  const rCtx = roughCanvas.getContext('2d');

  const dImg = dCtx.createImageData(size, size);
  const bImg = bCtx.createImageData(size, size);
  const rImg = rCtx.createImageData(size, size);

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const v = y / size;

      // Wind-blown coastal dune ripples (tileable)
      const warp = Math.sin(u * Math.PI * 2 * 2) * 0.35 + Math.cos(v * Math.PI * 2 * 3) * 0.25;
      const ripple = Math.sin((v * 18 + u * 4 + warp) * Math.PI * 2) * 0.5 + 0.5;
      const microRipple = Math.sin((v * 36 - u * 6) * Math.PI * 2) * 0.25 + 0.5;

      // Fine sand grain
      const grain = hash2(x * 1.37, y * 1.73);
      const patch = smoothNoise(u * 12, v * 12);

      // Damp Cape Cod quartz/shell sand palette (warm pale tan-grey, slightly darkened by rain)
      const baseR = 166 + ripple * 22 + (grain - 0.5) * 26 - patch * 18;
      const baseG = 152 + ripple * 20 + (grain - 0.5) * 22 - patch * 16;
      const baseB = 128 + ripple * 16 + (grain - 0.5) * 20 - patch * 12;

      const idx = (y * size + x) * 4;
      dImg.data[idx] = Math.max(0, Math.min(255, baseR));
      dImg.data[idx + 1] = Math.max(0, Math.min(255, baseG));
      dImg.data[idx + 2] = Math.max(0, Math.min(255, baseB));
      dImg.data[idx + 3] = 255;

      // Height/bump for wind ripples + micro grain
      const bumpVal = Math.max(
        0,
        Math.min(255, ripple * 145 + microRipple * 40 + grain * 55)
      );
      bImg.data[idx] = bumpVal;
      bImg.data[idx + 1] = bumpVal;
      bImg.data[idx + 2] = bumpVal;
      bImg.data[idx + 3] = 255;

      // Wet rain-slicked specular variation (damp troughs are shinier)
      const roughVal = Math.max(
        75,
        Math.min(240, 140 + (1 - ripple) * 55 + patch * 40 + (grain - 0.5) * 20)
      );
      rImg.data[idx] = roughVal;
      rImg.data[idx + 1] = roughVal;
      rImg.data[idx + 2] = roughVal;
      rImg.data[idx + 3] = 255;
    }
  }

  dCtx.putImageData(dImg, 0, 0);
  bCtx.putImageData(bImg, 0, 0);
  rCtx.putImageData(rImg, 0, 0);

  const map = new THREE.CanvasTexture(diffCanvas);
  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  const roughnessMap = new THREE.CanvasTexture(roughCanvas);

  [map, bumpMap, roughnessMap].forEach((t) => {
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(22, 26);
    t.anisotropy = 8;
  });
  map.colorSpace = THREE.SRGBColorSpace;

  return { map, bumpMap, roughnessMap };
}

export function createCanvasTentTextures() {
  const size = 512;
  const diffCanvas = createCanvas(size, size);
  const bumpCanvas = createCanvas(size, size);
  const dCtx = diffCanvas.getContext('2d');
  const bCtx = bumpCanvas.getContext('2d');

  // Heavy vintage beige cotton canvas tent base
  dCtx.fillStyle = '#d8c5a3';
  dCtx.fillRect(0, 0, size, size);

  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);

  // Subtle woven canvas threads
  for (let i = 0; i < size; i += 2) {
    const alpha = 0.04 + hash2(i, 1) * 0.05;
    dCtx.fillStyle = `rgba(92, 74, 48, ${alpha})`;
    dCtx.fillRect(0, i, size, 1);
    dCtx.fillRect(i, 0, 1, size);

    const bShade = 110 + (i % 4 === 0 ? 28 : -16);
    bCtx.fillStyle = `rgb(${bShade},${bShade},${bShade})`;
    bCtx.fillRect(0, i, size, 1);
    bCtx.fillRect(i, 0, 1, size);
  }

  // Subtle rain dampness mottling & stitched panel seams
  for (let i = 0; i < 65; i++) {
    const cx = hash2(i * 3, 7) * size;
    const cy = hash2(i * 5, 11) * size;
    const rad = 28 + hash2(i, 19) * 70;
    const grad = dCtx.createRadialGradient(cx, cy, 2, cx, cy, rad);
    grad.addColorStop(0, 'rgba(105, 86, 60, 0.14)');
    grad.addColorStop(1, 'rgba(105, 86, 60, 0)');
    dCtx.fillStyle = grad;
    dCtx.beginPath();
    dCtx.arc(cx, cy, rad, 0, Math.PI * 2);
    dCtx.fill();
  }

  // Vertical stitched seams
  dCtx.strokeStyle = 'rgba(110, 88, 58, 0.45)';
  dCtx.lineWidth = 3;
  for (let sx = 128; sx < size; sx += 128) {
    dCtx.beginPath();
    dCtx.moveTo(sx, 0);
    dCtx.lineTo(sx, size);
    dCtx.stroke();

    bCtx.fillStyle = '#c8c8c8';
    bCtx.fillRect(sx - 2, 0, 4, size);
  }

  const map = new THREE.CanvasTexture(diffCanvas);
  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
  map.repeat.set(2, 2);
  bumpMap.repeat.set(2, 2);
  map.colorSpace = THREE.SRGBColorSpace;

  return { map, bumpMap };
}

export function createWeatheredWoodTexture() {
  const size = 256;
  const c = createCanvas(size, size);
  const ctx = c.getContext('2d');

  // Silver-brown weathered Cape Cod cedar
  ctx.fillStyle = '#6f6457';
  ctx.fillRect(0, 0, size, size);

  for (let y = 0; y < size; y++) {
    const n = smoothNoise(y * 0.08, 3.1);
    const tone = Math.floor(85 + n * 42);
    ctx.fillStyle = `rgba(${tone + 10}, ${tone + 2}, ${tone - 8}, 0.55)`;
    ctx.fillRect(0, y, size, 1);
  }
  // Vertical grain streaks
  for (let i = 0; i < 120; i++) {
    const x = hash2(i, 4) * size;
    const w = 1 + hash2(i, 9) * 3;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(35,30,24,0.22)' : 'rgba(165,155,140,0.16)';
    ctx.fillRect(x, 0, w, size);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createPlaidBlanketTexture(primary = '#8c2f2f', accent = '#d9b97e', base = '#2b3e52') {
  const size = 256;
  const c = createCanvas(size, size);
  const ctx = c.getContext('2d');

  ctx.fillStyle = base;
  ctx.fillRect(0, 0, size, size);

  ctx.globalAlpha = 0.65;
  ctx.fillStyle = primary;
  for (let i = 0; i < size; i += 64) {
    ctx.fillRect(i, 0, 26, size);
    ctx.fillRect(0, i, size, 26);
  }

  ctx.globalAlpha = 0.85;
  ctx.fillStyle = accent;
  for (let i = 10; i < size; i += 64) {
    ctx.fillRect(i, 0, 4, size);
    ctx.fillRect(0, i, size, 4);
  }

  // Soft fabric weave
  ctx.globalAlpha = 0.08;
  ctx.fillStyle = '#ffffff';
  for (let i = 0; i < size; i += 3) {
    ctx.fillRect(i, 0, 1, size);
    ctx.fillRect(0, i, size, 1);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createStripedPajamaTexture() {
  const size = 128;
  const c = createCanvas(size, size);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#dbe7f3';
  ctx.fillRect(0, 0, size, size);
  ctx.fillStyle = '#4e77a8';
  for (let x = 0; x < size; x += 16) {
    ctx.fillRect(x, 0, 7, size);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createGlowSpriteTexture(innerColor = 'rgba(255,235,190,1)', outerColor = 'rgba(255,180,90,0)') {
  const size = 128;
  const c = createCanvas(size, size);
  const ctx = c.getContext('2d');
  const grad = ctx.createRadialGradient(size / 2, size / 2, 2, size / 2, size / 2, size / 2);
  grad.addColorStop(0, innerColor);
  grad.addColorStop(0.35, innerColor.replace(',1)', ',0.45)'));
  grad.addColorStop(1, outerColor);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createRaindropCarTexture() {
  // Subtle raindrop normal/roughness variation on car glass & paint
  const size = 256;
  const c = createCanvas(size, size);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#888888';
  ctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 240; i++) {
    const x = hash2(i * 2.1, 5.7) * size;
    const y = hash2(i * 3.7, 9.2) * size;
    const r = 1.2 + hash2(i, 13.1) * 3.2;
    const g = ctx.createRadialGradient(x, y, 0.2, x, y, r);
    g.addColorStop(0, '#1e1e1e');
    g.addColorStop(1, '#888888');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 4);
  return tex;
}
