import * as THREE from 'three';

export interface ProceduralTextureSet {
  plinthColorLight: THREE.CanvasTexture;
  plinthColorDark: THREE.CanvasTexture;
  brushedRoughness: THREE.DataTexture;
  dialFace: THREE.CanvasTexture;
  contactShadow: THREE.CanvasTexture;
  dispose: () => void;
}

export function createProceduralTextures(maxAnisotropy: number): ProceduralTextureSet {
  const plinthColorLight = buildPlinthGridTexture(maxAnisotropy, false);
  const plinthColorDark = buildPlinthGridTexture(maxAnisotropy, true);
  const brushedRoughness = buildBrushedRoughnessTexture(maxAnisotropy);
  const dialFace = buildDialFaceTexture(maxAnisotropy);
  const contactShadow = buildContactShadowTexture();

  return {
    plinthColorLight,
    plinthColorDark,
    brushedRoughness,
    dialFace,
    contactShadow,
    dispose: () => {
      plinthColorLight.dispose();
      plinthColorDark.dispose();
      brushedRoughness.dispose();
      dialFace.dispose();
      contactShadow.dispose();
    },
  };
}

function buildPlinthGridTexture(maxAnisotropy: number, isDark: boolean): THREE.CanvasTexture {
  const size = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = isDark ? '#141a24' : '#e8ecf1';
  ctx.fillRect(0, 0, size, size);

  // Subtle architectural stone noise
  for (let i = 0; i < 3600; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const alpha = Math.random() * 0.035;
    ctx.fillStyle = isDark
      ? `rgba(255,255,255,${alpha})`
      : `rgba(15,23,42,${alpha})`;
    ctx.fillRect(x, y, 2, 2);
  }

  // Minor grid lines (16 cells per tile)
  const cells = 16;
  const step = size / cells;
  ctx.strokeStyle = isDark ? 'rgba(148,163,184,0.11)' : 'rgba(51,65,85,0.12)';
  ctx.lineWidth = 1.5;

  for (let i = 0; i <= cells; i++) {
    const p = i * step;
    ctx.beginPath();
    ctx.moveTo(p, 0);
    ctx.lineTo(p, size);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(0, p);
    ctx.lineTo(size, p);
    ctx.stroke();
  }

  // Major crosshair ticks every 4 cells
  ctx.strokeStyle = isDark ? 'rgba(56,189,248,0.22)' : 'rgba(15,118,110,0.24)';
  ctx.lineWidth = 2;
  for (let gx = 0; gx <= cells; gx += 4) {
    for (let gy = 0; gy <= cells; gy += 4) {
      const cx = gx * step;
      const cy = gy * step;
      ctx.beginPath();
      ctx.moveTo(cx - 8, cy);
      ctx.lineTo(cx + 8, cy);
      ctx.moveTo(cx, cy - 8);
      ctx.lineTo(cx, cy + 8);
      ctx.stroke();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}

function buildBrushedRoughnessTexture(maxAnisotropy: number): THREE.DataTexture {
  const width = 256;
  const height = 256;
  const data = new Uint8Array(width * height * 4);
  for (let y = 0; y < height; y++) {
    const rowStreak = 115 + Math.sin(y * 0.7) * 18 + (Math.random() - 0.5) * 28;
    for (let x = 0; x < width; x++) {
      const idx = (y * width + x) * 4;
      const v = Math.max(40, Math.min(220, rowStreak + (Math.random() - 0.5) * 18));
      data[idx] = v;
      data[idx + 1] = v;
      data[idx + 2] = v;
      data[idx + 3] = 255;
    }
  }
  const tex = new THREE.DataTexture(data, width, height);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}

function buildDialFaceTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const c = size / 2;

  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 0, size, size);

  // Outer brass calibration ring
  ctx.strokeStyle = '#d97706';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(c, c, c - 24, 0, Math.PI * 2);
  ctx.stroke();

  // Inner concentric circles
  ctx.strokeStyle = 'rgba(148,163,184,0.35)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(c, c, c - 68, 0, Math.PI * 2);
  ctx.stroke();

  // Radial degree ticks
  for (let i = 0; i < 60; i++) {
    const angle = (i / 60) * Math.PI * 2;
    const isMajor = i % 5 === 0;
    const r1 = c - 34;
    const r2 = isMajor ? c - 62 : c - 46;
    ctx.strokeStyle = isMajor ? '#f8fafc' : 'rgba(203,213,225,0.5)';
    ctx.lineWidth = isMajor ? 3 : 1.5;
    ctx.beginPath();
    ctx.moveTo(c + Math.cos(angle) * r1, c + Math.sin(angle) * r1);
    ctx.lineTo(c + Math.cos(angle) * r2, c + Math.sin(angle) * r2);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}

function buildContactShadowTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const c = size / 2;

  const grad = ctx.createRadialGradient(c, c, 8, c, c, c);
  grad.addColorStop(0, 'rgba(8, 12, 20, 0.52)');
  grad.addColorStop(0.55, 'rgba(8, 12, 20, 0.22)');
  grad.addColorStop(1, 'rgba(8, 12, 20, 0.0)');

  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}
