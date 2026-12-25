import * as THREE from 'three';

/** Küçük, deterministik rastgele sayı üreteci (tekrarlanabilir yıldız/nebula deseni). */
function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function createNebulaTexture(seed) {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d');
  const rnd = mulberry32(seed);
  ctx.clearRect(0, 0, size, size);
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 34; i++) {
    const angle = rnd() * Math.PI * 2;
    const dist = Math.pow(rnd(), 0.7) * size * 0.3;
    const x = size / 2 + Math.cos(angle) * dist;
    const y = size / 2 + Math.sin(angle) * dist;
    const r = size * (0.08 + rnd() * 0.2);
    const alpha = 0.035 + rnd() * 0.075;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, `rgba(255,255,255,${alpha})`);
    g.addColorStop(0.55, `rgba(255,255,255,${alpha * 0.45})`);
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createGalaxyTexture(seed = 7) {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d');
  const rnd = mulberry32(seed);
  const c = size / 2;
  ctx.clearRect(0, 0, size, size);
  ctx.globalCompositeOperation = 'lighter';

  // Çekirdek parlaması
  let g = ctx.createRadialGradient(c, c, 0, c, c, size * 0.22);
  g.addColorStop(0, 'rgba(255, 244, 220, 0.95)');
  g.addColorStop(0.35, 'rgba(255, 220, 170, 0.5)');
  g.addColorStop(1, 'rgba(255, 200, 140, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);

  // Sarmal kollar (noktalardan)
  for (let arm = 0; arm < 2; arm++) {
    const offset = arm * Math.PI;
    for (let i = 0; i < 260; i++) {
      const t = i / 260;
      const angle = offset + t * 3.1 + (rnd() - 0.5) * 0.35;
      const radius = size * (0.07 + t * 0.36);
      const x = c + Math.cos(angle) * radius + (rnd() - 0.5) * 9;
      const y = c + Math.sin(angle) * radius * 0.62 + (rnd() - 0.5) * 9;
      const r = 1.2 + rnd() * 3.2;
      const alpha = (1 - t) * 0.34 + 0.05;
      const dot = ctx.createRadialGradient(x, y, 0, x, y, r);
      dot.addColorStop(0, `rgba(205, 225, 255, ${alpha})`);
      dot.addColorStop(1, 'rgba(140, 170, 255, 0)');
      ctx.fillStyle = dot;
      ctx.fillRect(x - r, y - r, r * 2, r * 2);
    }
  }
  // Yumuşak disk parlaması
  g = ctx.createRadialGradient(c, c, 0, c, c, size * 0.42);
  g.addColorStop(0, 'rgba(180, 205, 255, 0.16)');
  g.addColorStop(0.6, 'rgba(140, 170, 255, 0.07)');
  g.addColorStop(1, 'rgba(120, 150, 255, 0)');
  ctx.save();
  ctx.translate(c, c);
  ctx.scale(1, 0.6);
  ctx.translate(-c, -c);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

const STAR_VERT = /* glsl */ `
attribute float aSize;
attribute float aPhase;
attribute vec3 aColor;
uniform float uTime;
uniform float uPixelRatio;
varying vec3 vColor;
varying float vTwinkle;

void main() {
  vColor = aColor;
  vTwinkle = 0.72 + 0.28 * sin(uTime * (0.55 + fract(aPhase * 5.37) * 1.5) + aPhase * 6.2831);
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  gl_PointSize = aSize * uPixelRatio * (1.0 + 90.0 / max(-mv.z, 1.0));
  gl_Position = projectionMatrix * mv;
}
`;

const STAR_FRAG = /* glsl */ `
varying vec3 vColor;
varying float vTwinkle;

void main() {
  vec2 c = gl_PointCoord - 0.5;
  float d = length(c);
  if (d > 0.5) discard;
  float core = 1.0 - smoothstep(0.0, 0.5, d);
  float alpha = pow(core, 2.6) * vTwinkle;
  gl_FragColor = vec4(vColor * (0.85 + core * 1.5), alpha);
}
`;

/**
 * Uzay ortamı: Samanyolu gökküresi, binlerce yıldız, hafif nebula bulutları
 * ve uzak galaksiler. Tümü prosedürel olarak veya yerel dokuyla üretilir.
 */
export class Sky {
  constructor(scene, textures, { isMobile = false } = {}) {
    this.group = new THREE.Group();
    this.group.name = 'sky';
    scene.add(this.group);

    // 1) Samanyolu arka plan küresi
    const skyMat = new THREE.MeshBasicMaterial({
      map: textures.milkyway,
      side: THREE.BackSide,
      depthWrite: false,
      color: new THREE.Color('#ffffff'),
      fog: false,
    });
    const skySphere = new THREE.Mesh(new THREE.SphereGeometry(1100, 48, 32), skyMat);
    skySphere.rotation.set(0.46, 2.05, 0.32);
    skySphere.renderOrder = -10;
    skySphere.frustumCulled = false;
    this.group.add(skySphere);

    // 2) Prosedürel yıldız alanı
    const count = isMobile ? 6500 : 12000;
    const rnd = mulberry32(20261225);
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    const sizes = new Float32Array(count);
    const phases = new Float32Array(count);
    const palette = [
      [0.72, 0.84, 1.0],
      [0.86, 0.92, 1.0],
      [1.0, 1.0, 1.0],
      [1.0, 0.92, 0.8],
      [1.0, 0.8, 0.6],
      [1.0, 0.66, 0.42],
      [0.58, 0.72, 1.0],
    ];
    for (let i = 0; i < count; i++) {
      const u = rnd() * 2 - 1;
      const theta = rnd() * Math.PI * 2;
      const s = Math.sqrt(1 - u * u);
      const radius = 420 + rnd() * 520;
      positions[i * 3] = Math.cos(theta) * s * radius;
      positions[i * 3 + 1] = u * radius;
      positions[i * 3 + 2] = Math.sin(theta) * s * radius;

      const c = palette[Math.floor(rnd() * palette.length)];
      const brightness = 0.45 + Math.pow(rnd(), 1.6) * 0.75;
      colors[i * 3] = c[0] * brightness;
      colors[i * 3 + 1] = c[1] * brightness;
      colors[i * 3 + 2] = c[2] * brightness;

      // Çoğu yıldız küçük, çok azı belirgin parlak
      sizes[i] = (0.8 + Math.pow(rnd(), 3.4) * 3.8) * 1.12;
      phases[i] = rnd() * 100;
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    starGeo.setAttribute('aColor', new THREE.BufferAttribute(colors, 3));
    starGeo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
    starGeo.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));
    this.starUniforms = {
      uTime: { value: 0 },
      uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 2) },
    };
    const starMat = new THREE.ShaderMaterial({
      uniforms: this.starUniforms,
      vertexShader: STAR_VERT,
      fragmentShader: STAR_FRAG,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const stars = new THREE.Points(starGeo, starMat);
    stars.frustumCulled = false;
    stars.renderOrder = -4;
    this.group.add(stars);

    // 3) Hafif nebula bulutları
    const nebulaDefs = [
      { seed: 11, color: '#3d5fff', dir: [-0.72, 0.26, -0.64], dist: 760, scale: 520, opacity: 0.4 },
      { seed: 23, color: '#8b4dff', dir: [0.58, -0.18, -0.79], dist: 800, scale: 600, opacity: 0.34 },
      { seed: 37, color: '#2c8fb5', dir: [-0.18, 0.42, -0.88], dist: 780, scale: 470, opacity: 0.3 },
      { seed: 41, color: '#c24a86', dir: [0.84, 0.3, -0.45], dist: 820, scale: 420, opacity: 0.24 },
      { seed: 53, color: '#355dff', dir: [-0.78, -0.22, 0.58], dist: 800, scale: 540, opacity: 0.34 },
      { seed: 67, color: '#7b45e8', dir: [0.62, 0.24, 0.74], dist: 820, scale: 520, opacity: 0.3 },
      { seed: 79, color: '#1f8a8a', dir: [0.15, -0.5, 0.85], dist: 800, scale: 460, opacity: 0.24 },
    ];
    for (const d of nebulaDefs) {
      const mat = new THREE.SpriteMaterial({
        map: createNebulaTexture(d.seed),
        color: new THREE.Color(d.color),
        transparent: true,
        opacity: d.opacity,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        rotation: rnd() * Math.PI * 2,
      });
      const sprite = new THREE.Sprite(mat);
      sprite.position.set(...d.dir).normalize().multiplyScalar(d.dist);
      sprite.scale.set(d.scale, d.scale * (0.75 + rnd() * 0.4), 1);
      sprite.renderOrder = -6;
      this.group.add(sprite);
    }

    // 4) Uzak galaksiler
    const galaxyDefs = [
      { seed: 3, color: '#cfdcff', dir: [0.48, 0.34, -0.81], dist: 900, scale: 92, opacity: 0.72, rotation: -0.5 },
      { seed: 17, color: '#ffe6c4', dir: [-0.66, -0.3, -0.69], dist: 920, scale: 70, opacity: 0.62, rotation: 0.65 },
      { seed: 29, color: '#bfd0ff', dir: [-0.55, 0.42, 0.72], dist: 900, scale: 82, opacity: 0.6, rotation: 0.25 },
    ];
    for (const g of galaxyDefs) {
      const mat = new THREE.SpriteMaterial({
        map: createGalaxyTexture(g.seed),
        color: new THREE.Color(g.color),
        transparent: true,
        opacity: g.opacity,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        rotation: g.rotation,
      });
      const sprite = new THREE.Sprite(mat);
      sprite.position.set(...g.dir).normalize().multiplyScalar(g.dist);
      sprite.scale.set(g.scale, g.scale * 0.62, 1);
      sprite.renderOrder = -5;
      this.group.add(sprite);
    }
  }

  update(elapsed, pixelRatio) {
    this.starUniforms.uTime.value = elapsed;
    if (pixelRatio) this.starUniforms.uPixelRatio.value = pixelRatio;
  }
}
