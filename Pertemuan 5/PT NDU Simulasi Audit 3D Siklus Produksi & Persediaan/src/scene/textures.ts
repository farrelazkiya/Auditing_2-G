import * as THREE from 'three';

function createCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  if (!ctx) throw new Error('2D context unavailable');
  return [c, ctx];
}

export function createIndustrialFloorTexture(
  baseHex: string,
  stripeHex: string,
  label: string,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const [canvas, ctx] = createCanvas(512, 512);
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 512, 512);

  // Subtle concrete grid tiles
  ctx.strokeStyle = 'rgba(15, 23, 42, 0.14)';
  ctx.lineWidth = 2;
  for (let i = 0; i <= 512; i += 64) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 512);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(512, i);
    ctx.stroke();
  }

  // Border hazard/zone accent band
  ctx.strokeStyle = stripeHex;
  ctx.lineWidth = 22;
  ctx.strokeRect(14, 14, 484, 484);

  // Corner diagonal safety markings
  ctx.fillStyle = stripeHex;
  ctx.globalAlpha = 0.22;
  ctx.fillRect(28, 28, 456, 26);
  ctx.globalAlpha = 1;

  // Zone stencil label
  ctx.fillStyle = 'rgba(15, 23, 42, 0.72)';
  ctx.font = '700 28px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(label, 38, 474);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createWoodPlankTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const [canvas, ctx] = createCanvas(256, 256);
  ctx.fillStyle = '#a16207';
  ctx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 32) {
    ctx.fillStyle = y % 64 === 0 ? '#92400e' : '#b45309';
    ctx.fillRect(0, y, 256, 30);
    ctx.strokeStyle = 'rgba(69, 26, 3, 0.45)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, y + 10);
    ctx.bezierCurveTo(85, y + 6, 170, y + 16, 256, y + 10);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createFabricWeaveTexture(colorHex: string, maxAnisotropy: number): THREE.CanvasTexture {
  const [canvas, ctx] = createCanvas(128, 128);
  ctx.fillStyle = colorHex;
  ctx.fillRect(0, 0, 128, 128);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.12)';
  for (let y = 0; y < 128; y += 8) {
    ctx.fillRect(0, y, 128, 2);
  }
  ctx.fillStyle = 'rgba(0, 0, 0, 0.12)';
  for (let x = 0; x < 128; x += 8) {
    ctx.fillRect(x, 0, 2, 128);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createDocIconTexture(
  code: string,
  accentHex: string,
  isHotspot: boolean,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const [canvas, ctx] = createCanvas(256, 256);
  ctx.fillStyle = isHotspot ? '#1e1b4b' : '#ffffff';
  ctx.fillRect(0, 0, 256, 256);

  ctx.strokeStyle = accentHex;
  ctx.lineWidth = 14;
  ctx.strokeRect(10, 10, 236, 236);

  ctx.fillStyle = accentHex;
  ctx.fillRect(24, 24, 208, 56);

  ctx.fillStyle = '#ffffff';
  ctx.font = '700 28px "IBM Plex Mono", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(code, 128, 52);

  // Document lines
  ctx.fillStyle = isHotspot ? '#c7d2fe' : '#94a3b8';
  for (let y = 112; y <= 188; y += 26) {
    ctx.fillRect(36, y, y === 188 ? 120 : 184, 12);
  }

  ctx.fillStyle = accentHex;
  ctx.font = '700 22px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(isHotspot ? 'TITIK AUDIT' : 'BUKTI AUDIT', 128, 224);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createSignBannerTexture(
  title: string,
  subtitle: string,
  accentHex: string,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const [canvas, ctx] = createCanvas(512, 128);
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 0, 512, 128);

  ctx.fillStyle = accentHex;
  ctx.fillRect(0, 0, 18, 128);

  ctx.fillStyle = '#f8fafc';
  ctx.font = '700 32px "Plus Jakarta Sans", sans-serif';
  ctx.textBaseline = 'middle';
  ctx.fillText(title, 36, 46);

  ctx.fillStyle = '#cbd5e1';
  ctx.font = '500 20px "IBM Plex Mono", monospace';
  ctx.fillText(subtitle, 36, 90);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}
