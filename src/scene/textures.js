import * as THREE from 'three';
import { BALL_SPECS } from '../physics/constants.js';

/**
 * Photorealistic Procedural Textures for Real-World Tournament Pool Table & Pro Cue
 */

export function createFeltTexture() {
  const w = 2048;
  const h = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');

  // Authentic Simonis 860 Tournament Emerald-Teal base with warm overhead lamp falloff
  const grad = ctx.createRadialGradient(w * 0.5, h * 0.5, 60, w * 0.5, h * 0.5, w * 0.64);
  grad.addColorStop(0, '#137c5c');
  grad.addColorStop(0.52, '#0e664b');
  grad.addColorStop(0.85, '#0a503b');
  grad.addColorStop(1, '#073c2c');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Fine directional worsted wool twill weave (authentic Simonis nap)
  const imgData = ctx.getImageData(0, 0, w, h);
  const data = imgData.data;
  for (let y = 0; y < h; y++) {
    const rowTwill = (y & 3) * 0.6;
    for (let x = 0; x < w; x++) {
      const idx = (y * w + x) * 4;
      const diag = (((x + y) & 3) === 0 ? 2.2 : -1.1);
      const fineNoise = ((Math.sin(x * 12.9898 + y * 78.233) * 43758.5453) % 1) * 5.2 - 2.6;
      const d = diag + fineNoise + rowTwill * 0.3;
      data[idx] = Math.max(0, Math.min(255, data[idx] + d));
      data[idx + 1] = Math.max(0, Math.min(255, data[idx + 1] + d));
      data[idx + 2] = Math.max(0, Math.min(255, data[idx + 2] + d));
    }
  }
  ctx.putImageData(imgData, 0, 0);

  // Subtle real-world chalk dust & break-line patina near break zone & foot spot
  const chalkPatches = [
    { x: w * 0.25, y: h * 0.5, r: 95, a: 0.035 },
    { x: w * 0.75, y: h * 0.5, r: 120, a: 0.045 },
    { x: w * 0.5, y: h * 0.5, r: 160, a: 0.02 },
  ];
  for (const cp of chalkPatches) {
    const cg = ctx.createRadialGradient(cp.x, cp.y, 4, cp.x, cp.y, cp.r);
    cg.addColorStop(0, `rgba(190, 235, 245, ${cp.a})`);
    cg.addColorStop(1, 'rgba(190, 235, 245, 0)');
    ctx.fillStyle = cg;
    ctx.fillRect(cp.x - cp.r, cp.y - cp.r, cp.r * 2, cp.r * 2);
  }

  // Deep realistic ambient occlusion right under cushion overhang
  const aoDepth = 52;
  const aoTop = ctx.createLinearGradient(0, 0, 0, aoDepth);
  aoTop.addColorStop(0, 'rgba(0, 8, 5, 0.58)');
  aoTop.addColorStop(0.5, 'rgba(0, 8, 5, 0.18)');
  aoTop.addColorStop(1, 'rgba(0, 8, 5, 0)');
  ctx.fillStyle = aoTop;
  ctx.fillRect(0, 0, w, aoDepth);

  const aoBot = ctx.createLinearGradient(0, h, 0, h - aoDepth);
  aoBot.addColorStop(0, 'rgba(0, 8, 5, 0.58)');
  aoBot.addColorStop(0.5, 'rgba(0, 8, 5, 0.18)');
  aoBot.addColorStop(1, 'rgba(0, 8, 5, 0)');
  ctx.fillStyle = aoBot;
  ctx.fillRect(0, h - aoDepth, w, aoDepth);

  const aoLeft = ctx.createLinearGradient(0, 0, aoDepth, 0);
  aoLeft.addColorStop(0, 'rgba(0, 8, 5, 0.58)');
  aoLeft.addColorStop(0.5, 'rgba(0, 8, 5, 0.18)');
  aoLeft.addColorStop(1, 'rgba(0, 8, 5, 0)');
  ctx.fillStyle = aoLeft;
  ctx.fillRect(0, 0, aoDepth, h);

  const aoRight = ctx.createLinearGradient(w, 0, w - aoDepth, 0);
  aoRight.addColorStop(0, 'rgba(0, 8, 5, 0.58)');
  aoRight.addColorStop(0.5, 'rgba(0, 8, 5, 0.18)');
  aoRight.addColorStop(1, 'rgba(0, 8, 5, 0)');
  ctx.fillStyle = aoRight;
  ctx.fillRect(w - aoDepth, 0, aoDepth, h);

  // Crisp Tailor's Chalk Head String (Baulk / Break Line)
  ctx.strokeStyle = 'rgba(232, 248, 242, 0.25)';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(w * 0.25, 24);
  ctx.lineTo(w * 0.25, h - 24);
  ctx.stroke();

  // Head Spot
  ctx.fillStyle = 'rgba(235, 248, 242, 0.36)';
  ctx.beginPath();
  ctx.arc(w * 0.25, h * 0.5, 6, 0, Math.PI * 2);
  ctx.fill();

  // Authentic Woven Black Foot-Spot Sticker (with white center dot)
  ctx.fillStyle = 'rgba(15, 16, 18, 0.82)';
  ctx.beginPath();
  ctx.arc(w * 0.75, h * 0.5, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(244, 248, 246, 0.88)';
  ctx.beginPath();
  ctx.arc(w * 0.75, h * 0.5, 4.5, 0, Math.PI * 2);
  ctx.fill();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 12;
  return tex;
}

export function createWoodTexture() {
  const w = 1024;
  const h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');

  // Rich hand-rubbed American Walnut / Mahogany base
  ctx.fillStyle = '#3d1f13';
  ctx.fillRect(0, 0, w, h);

  // Flowing longitudinal wood grain fibers along X
  for (let y = 0; y < h; y++) {
    const wave =
      Math.sin(y * 0.06) * 9 +
      Math.sin(y * 0.019) * 22 +
      Math.cos(y * 0.14) * 3;
    const tone = Math.sin((y + wave) * 0.11) * 16 + Math.sin(y * 0.03) * 8;
    const r = Math.max(24, Math.min(120, 68 + tone));
    const g = Math.max(12, Math.min(64, 33 + tone * 0.52));
    const b = Math.max(7, Math.min(40, 19 + tone * 0.30));
    ctx.fillStyle = `rgb(${r | 0}, ${g | 0}, ${b | 0})`;
    ctx.fillRect(0, y, w, 1);
  }

  // Natural dark cathedral grain veins & wood pores
  for (let i = 0; i < 95; i++) {
    const y0 = (i / 95) * h;
    ctx.strokeStyle = i % 3 === 0 ? 'rgba(18, 7, 4, 0.32)' : 'rgba(110, 58, 30, 0.16)';
    ctx.lineWidth = i % 4 === 0 ? 2.2 : 1.1;
    ctx.beginPath();
    ctx.moveTo(0, y0);
    for (let x = 0; x <= w; x += 32) {
      ctx.lineTo(x, y0 + Math.sin(x * 0.012 + i * 0.7) * 7 + Math.cos(x * 0.03 - i) * 2.5);
    }
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = 8;
  return tex;
}

/**
 * Handcrafted Pro Cue Stick Texture (mapped along LatheGeometry V from tip=0 to butt=1)
 * Includes:
 *  - Blue-chalked Kamui layered leather tip
 *  - Black pad + White Juma ferrule
 *  - Hard Canadian maple shaft with realistic grain & faint blue chalk patina near tip
 *  - Stainless joint collar with silver/ebony ringwork
 *  - Curly maple forearm with 4 razor-sharp ebony & turquoise-veneer spliced points!
 *  - Black/white-speckled Irish Linen textured grip wrap
 *  - Ebony butt sleeve with ivory diamond inlays & silver ringwork
 *  - Ivory Delrin butt cap & black rubber bumper
 */
export function createProCueTexture() {
  const w = 512;  // Circumference (U)
  const h = 2048; // Length from tip (y=0) to butt bumper (y=h)
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');

  // Helper: physical position along 1.47m cue -> canvas Y pixel
  const L = 1.47;
  const toY = (meters) => Math.round((meters / L) * h);

  // 1. Tip (0 .. 0.0085m): Layered dark brown Kamui leather + Master blue chalk on crown
  const yTipEnd = toY(0.0085);
  ctx.fillStyle = '#3b2416';
  ctx.fillRect(0, 0, w, yTipEnd);
  // Subtle leather layers
  ctx.fillStyle = '#523421';
  ctx.fillRect(0, Math.round(yTipEnd * 0.45), w, 2);
  ctx.fillRect(0, Math.round(yTipEnd * 0.72), w, 2);
  // Chalked blue leather crown
  const tipChalk = ctx.createLinearGradient(0, 0, 0, yTipEnd * 0.65);
  tipChalk.addColorStop(0, '#2a6bb5');
  tipChalk.addColorStop(0.65, '#3b7dc7');
  tipChalk.addColorStop(1, 'rgba(59, 125, 199, 0)');
  ctx.fillStyle = tipChalk;
  ctx.fillRect(0, 0, w, yTipEnd);

  // 2. Black fiber pad + White Juma Ferrule (0.0085 .. 0.027m)
  const yPadEnd = toY(0.0105);
  const yFerruleEnd = toY(0.027);
  ctx.fillStyle = '#151517';
  ctx.fillRect(0, yTipEnd, w, yPadEnd - yTipEnd);
  ctx.fillStyle = '#f3efe6';
  ctx.fillRect(0, yPadEnd, w, yFerruleEnd - yPadEnd);

  // 3. Hard Canadian Maple Shaft (0.027 .. 0.735m)
  const yJointStart = toY(0.735);
  const shaftGrad = ctx.createLinearGradient(0, yFerruleEnd, 0, yJointStart);
  shaftGrad.addColorStop(0, '#e9d4ad');
  shaftGrad.addColorStop(0.5, '#e2c593');
  shaftGrad.addColorStop(1, '#d8b47c');
  ctx.fillStyle = shaftGrad;
  ctx.fillRect(0, yFerruleEnd, w, yJointStart - yFerruleEnd);

  // Fine straight maple wood grain lines along shaft
  for (let x = 0; x < w; x += 4) {
    const shade = Math.sin(x * 0.17) * 10 + Math.cos(x * 0.43) * 6;
    ctx.fillStyle = shade > 0 ? `rgba(145, 98, 48, 0.09)` : `rgba(255, 244, 218, 0.08)`;
    ctx.fillRect(x, yFerruleEnd, 2, yJointStart - yFerruleEnd);
  }

  // Subtle realistic pale blue chalk patina on first 11cm of shaft behind ferrule
  const yPatinaEnd = toY(0.14);
  const patinaGrad = ctx.createLinearGradient(0, yFerruleEnd, 0, yPatinaEnd);
  patinaGrad.addColorStop(0, 'rgba(72, 130, 185, 0.24)');
  patinaGrad.addColorStop(0.45, 'rgba(72, 130, 185, 0.08)');
  patinaGrad.addColorStop(1, 'rgba(72, 130, 185, 0)');
  ctx.fillStyle = patinaGrad;
  ctx.fillRect(0, yFerruleEnd, w, yPatinaEnd - yFerruleEnd);

  // 4. Joint Collar + Beauty Ringwork (0.735 .. 0.772m)
  const yJointEnd = toY(0.772);
  ctx.fillStyle = '#141518';
  ctx.fillRect(0, yJointStart, w, yJointEnd - yJointStart);
  // Brushed stainless steel center sleeve
  ctx.fillStyle = '#cdd3db';
  ctx.fillRect(0, toY(0.744), w, toY(0.763) - toY(0.744));
  // Silver beauty rings flanking joint
  ctx.fillStyle = '#e8ecf0';
  ctx.fillRect(0, toY(0.737), w, 3);
  ctx.fillRect(0, toY(0.768), w, 3);
  // Checkered dashed ring detail
  ctx.fillStyle = '#d4af5a';
  for (let x = 0; x < w; x += 24) {
    ctx.fillRect(x, toY(0.740), 12, 4);
    ctx.fillRect(x, toY(0.765), 12, 4);
  }

  // 5. Forearm: Golden Curly Maple + 4 Classic Spliced Ebony/Turquoise/Ivory Points (0.772 .. 1.005m)
  const yWrapStart = toY(1.005);
  const forearmGrad = ctx.createLinearGradient(0, yJointEnd, 0, yWrapStart);
  forearmGrad.addColorStop(0, '#c89250');
  forearmGrad.addColorStop(0.5, '#b87d3d');
  forearmGrad.addColorStop(1, '#9f662e');
  ctx.fillStyle = forearmGrad;
  ctx.fillRect(0, yJointEnd, w, yWrapStart - yJointEnd);

  // Subtle tiger-stripe curly maple figure across forearm
  for (let y = yJointEnd; y < yWrapStart; y += 5) {
    const alpha = 0.05 + 0.05 * Math.sin(y * 0.28);
    ctx.fillStyle = `rgba(60, 28, 8, ${alpha.toFixed(3)})`;
    ctx.fillRect(0, y, w, 3);
  }

  // 4 razor-sharp handcrafted spliced points rising from wrap toward joint!
  const numPoints = 4;
  const ptBaseY = yWrapStart + 4;
  const ptTipY = toY(0.805);
  const slotW = w / numPoints;

  for (let i = 0; i < numPoints; i++) {
    const cx = (i + 0.5) * slotW;
    // Outer black veneer
    ctx.fillStyle = '#111214';
    ctx.beginPath();
    ctx.moveTo(cx - slotW * 0.44, ptBaseY);
    ctx.lineTo(cx, ptTipY - 10);
    ctx.lineTo(cx + slotW * 0.44, ptBaseY);
    ctx.closePath();
    ctx.fill();

    // Bright turquoise accent veneer
    ctx.fillStyle = '#22b8a0';
    ctx.beginPath();
    ctx.moveTo(cx - slotW * 0.37, ptBaseY);
    ctx.lineTo(cx, ptTipY + 6);
    ctx.lineTo(cx + slotW * 0.37, ptBaseY);
    ctx.closePath();
    ctx.fill();

    // Crisp ivory inner veneer
    ctx.fillStyle = '#f2ead8';
    ctx.beginPath();
    ctx.moveTo(cx - slotW * 0.31, ptBaseY);
    ctx.lineTo(cx, ptTipY + 20);
    ctx.lineTo(cx + slotW * 0.31, ptBaseY);
    ctx.closePath();
    ctx.fill();

    // Deep jet ebony core point
    ctx.fillStyle = '#161414';
    ctx.beginPath();
    ctx.moveTo(cx - slotW * 0.25, ptBaseY);
    ctx.lineTo(cx, ptTipY + 34);
    ctx.lineTo(cx + slotW * 0.25, ptBaseY);
    ctx.closePath();
    ctx.fill();

    // Inlaid ivory diamond inside each point
    const dy = (ptBaseY + ptTipY + 60) * 0.52;
    ctx.fillStyle = '#f5efe0';
    ctx.beginPath();
    ctx.moveTo(cx, dy - 18);
    ctx.lineTo(cx + 8, dy);
    ctx.lineTo(cx, dy + 18);
    ctx.lineTo(cx - 8, dy);
    ctx.closePath();
    ctx.fill();
  }

  // 6. Black-with-White-Speck Irish Linen Grip Wrap (1.005 .. 1.325m)
  const yWrapEnd = toY(1.325);
  ctx.fillStyle = '#17171a';
  ctx.fillRect(0, yWrapStart, w, yWrapEnd - yWrapStart);
  // Tight horizontal linen thread coils with subtle silver-white Irish linen flecks
  for (let y = yWrapStart; y < yWrapEnd; y += 2) {
    ctx.fillStyle = y % 4 === 0 ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.35)';
    ctx.fillRect(0, y, w, 1);
    for (let x = ((y * 37) % 29); x < w; x += 29) {
      if (((x * 13 + y * 7) % 5) === 0) {
        ctx.fillStyle = 'rgba(218, 222, 228, 0.36)';
        ctx.fillRect(x, y, 5, 1.5);
      }
    }
  }

  // 7. Ebony Butt Sleeve with Silver Ringwork & Ivory Diamond Inlays (1.325 .. 1.430m)
  const yButtCapStart = toY(1.430);
  ctx.fillStyle = '#141213';
  ctx.fillRect(0, yWrapEnd, w, yButtCapStart - yWrapEnd);
  // Decorative rings at top & bottom of butt sleeve
  ctx.fillStyle = '#e6ebf0';
  ctx.fillRect(0, yWrapEnd + 2, w, 4);
  ctx.fillRect(0, yButtCapStart - 6, w, 4);
  ctx.fillStyle = '#d4af5a';
  for (let x = 0; x < w; x += 24) {
    ctx.fillRect(x, yWrapEnd + 8, 12, 4);
    ctx.fillRect(x, yButtCapStart - 12, 12, 4);
  }
  // 4 Ivory & Turquoise Diamond Inlays around butt sleeve
  const bMidY = (yWrapEnd + yButtCapStart) * 0.5;
  for (let i = 0; i < 4; i++) {
    const cx = (i + 0.5) * (w / 4);
    ctx.fillStyle = '#f4eee0';
    ctx.beginPath();
    ctx.moveTo(cx, bMidY - 26);
    ctx.lineTo(cx + 14, bMidY);
    ctx.lineTo(cx, bMidY + 26);
    ctx.lineTo(cx - 14, bMidY);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#22b8a0';
    ctx.beginPath();
    ctx.moveTo(cx, bMidY - 12);
    ctx.lineTo(cx + 6, bMidY);
    ctx.lineTo(cx, bMidY + 12);
    ctx.lineTo(cx - 6, bMidY);
    ctx.closePath();
    ctx.fill();
  }

  // 8. Ivory Delrin Butt Cap (1.430 .. 1.454m) & Black Rubber Bumper (1.454 .. 1.47m)
  const yBumperStart = toY(1.454);
  ctx.fillStyle = '#f2ede0';
  ctx.fillRect(0, yButtCapStart, w, yBumperStart - yButtCapStart);
  ctx.fillStyle = '#141517';
  ctx.fillRect(0, yBumperStart, w, h - yBumperStart);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

/**
 * Brushed Metallic Nameplate Texture for Head Rail
 */
export function createNameplateTexture() {
  const w = 512;
  const h = 128;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');

  const g = ctx.createLinearGradient(0, 0, w, h);
  g.addColorStop(0, '#c7ccd4');
  g.addColorStop(0.5, '#eef1f5');
  g.addColorStop(1, '#9ea5b0');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = '#3c424c';
  ctx.lineWidth = 6;
  ctx.strokeRect(8, 8, w - 16, h - 16);

  ctx.fillStyle = '#1d222b';
  ctx.font = 'bold 34px "Georgia", serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('REALPOOL  ·  PRO IX', w * 0.5, h * 0.52);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

export function createBallTexture(ballId) {
  const spec = BALL_SPECS[ballId];
  const w = 512;
  const h = 256;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');

  if (ballId === 0) {
    // Aramith Pro-Cup Cue Ball with 6 iconic red measles spots so 3D spin is clearly visible!
    ctx.fillStyle = '#f7f4ea';
    ctx.fillRect(0, 0, w, h);

    const spots = [
      { u: 0.125, v: 0.5, rx: 13, ry: 13 },
      { u: 0.375, v: 0.5, rx: 13, ry: 13 },
      { u: 0.625, v: 0.5, rx: 13, ry: 13 },
      { u: 0.875, v: 0.5, rx: 13, ry: 13 },
    ];
    ctx.fillStyle = '#cc2020';
    for (const s of spots) {
      ctx.beginPath();
      ctx.ellipse(s.u * w, s.v * h, s.rx, s.ry, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillRect(0, 0, w, 14);
    ctx.fillRect(0, h - 14, w, 14);

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    return tex;
  }

  if (spec.stripe) {
    ctx.fillStyle = '#f6f2e5';
    ctx.fillRect(0, 0, w, h);

    ctx.fillStyle = spec.color;
    ctx.fillRect(0, h * 0.23, w, h * 0.54);

    ctx.fillStyle = 'rgba(0,0,0,0.12)';
    ctx.fillRect(0, h * 0.23, w, 2);
    ctx.fillRect(0, h * 0.77 - 2, w, 2);
  } else {
    ctx.fillStyle = spec.color;
    ctx.fillRect(0, 0, w, h);
  }

  const centers = [w * 0.25, w * 0.75];
  for (const cx of centers) {
    const cy = h * 0.5;
    ctx.fillStyle = '#f8f5ec';
    ctx.beginPath();
    ctx.arc(cx, cy, 36, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = 'rgba(0,0,0,0.18)';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = '#111318';
    ctx.font = 'bold 42px "Segoe UI", system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(ballId), cx, cy + 2);

    if (ballId === 6 || ballId === 9) {
      ctx.fillRect(cx - 11, cy + 20, 22, 3.5);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/**
 * Procedural Pool Hall Studio Environment Map for crisp phenolic ball & chrome reflections
 */
export function createPoolHallEnvMap(renderer) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color('#0c1117');

  // Overhead 3-panel tournament linear billiard light fixture
  const lightMat = new THREE.MeshBasicMaterial({ color: '#fff7e6', side: THREE.DoubleSide });
  for (const x of [-1.45, 0, 1.45]) {
    const panel = new THREE.Mesh(new THREE.PlaneGeometry(1.15, 0.9), lightMat);
    panel.position.set(x, 4.0, 0);
    panel.rotation.x = Math.PI / 2;
    envScene.add(panel);
  }

  // Warm pool-hall wall sconces
  const wallLightMat = new THREE.MeshBasicMaterial({ color: '#61452a', side: THREE.DoubleSide });
  for (const angle of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) {
    const wall = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 1.4), wallLightMat);
    wall.position.set(Math.cos(angle) * 6, 1.4, Math.sin(angle) * 6);
    wall.lookAt(0, 0, 0);
    envScene.add(wall);
  }

  // Emerald felt bounce from below
  const feltBounce = new THREE.Mesh(
    new THREE.PlaneGeometry(6, 3),
    new THREE.MeshBasicMaterial({ color: '#0f6148', side: THREE.DoubleSide })
  );
  feltBounce.position.set(0, -2, 0);
  feltBounce.rotation.x = -Math.PI / 2;
  envScene.add(feltBounce);

  const envRT = pmrem.fromScene(envScene, 0.03);
  pmrem.dispose();
  return envRT.texture;
}
