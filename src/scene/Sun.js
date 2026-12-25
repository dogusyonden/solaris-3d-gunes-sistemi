import * as THREE from 'three';
import { NOISE_GLSL } from '../shaders/noise.js';

function makeGlowTexture(size = 256) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d');
  const c = size / 2;
  const g = ctx.createRadialGradient(c, c, 0, c, c, c);
  g.addColorStop(0.0, 'rgba(255, 252, 240, 1)');
  g.addColorStop(0.14, 'rgba(255, 236, 190, 0.92)');
  g.addColorStop(0.3, 'rgba(255, 186, 96, 0.55)');
  g.addColorStop(0.55, 'rgba(255, 122, 40, 0.2)');
  g.addColorStop(0.8, 'rgba(255, 90, 20, 0.05)');
  g.addColorStop(1.0, 'rgba(255, 80, 10, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeFlareTexture(size = 128) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d');
  const c = size / 2;
  const g = ctx.createRadialGradient(c, c, 0, c, c, c);
  g.addColorStop(0.0, 'rgba(255, 248, 224, 1)');
  g.addColorStop(0.2, 'rgba(255, 214, 140, 0.85)');
  g.addColorStop(0.5, 'rgba(255, 150, 60, 0.35)');
  g.addColorStop(1.0, 'rgba(255, 110, 30, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  // ince ışın çizgileri
  ctx.globalCompositeOperation = 'lighter';
  ctx.strokeStyle = 'rgba(255, 220, 160, 0.35)';
  ctx.lineWidth = 1.2;
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI + 0.3;
    ctx.beginPath();
    ctx.moveTo(c - Math.cos(a) * c * 0.9, c - Math.sin(a) * c * 0.9);
    ctx.lineTo(c + Math.cos(a) * c * 0.9, c + Math.sin(a) * c * 0.9);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

const SURFACE_VERT = /* glsl */ `
varying vec3 vObjPos;
varying vec3 vNormal;
varying vec2 vUv;
void main() {
  vObjPos = position;
  vUv = uv;
  vNormal = normalize(normalMatrix * normal);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

const SURFACE_FRAG = /* glsl */ `
uniform float uTime;
uniform sampler2D uMap;
uniform float uBrightness;
varying vec3 vObjPos;
varying vec3 vNormal;
varying vec2 vUv;
${NOISE_GLSL}

void main() {
  vec3 p = normalize(vObjPos);
  float t = uTime * 0.055;

  // Alan çarpıtmalı (domain warped) akan plazma
  vec3 warp = vec3(
    fbm(p * 2.2 + vec3(0.0, t, 0.0)),
    fbm(p * 2.2 + vec3(5.2, -t * 0.8, 1.3)),
    fbm(p * 2.2 + vec3(1.7, 2.1, t * 0.6))
  );
  float base = fbm(p * 3.1 + warp * 1.35 + vec3(0.0, -t * 0.65, 0.0));
  float fine = snoise(p * 13.0 + warp * 2.2 + vec3(t * 2.4, -t * 1.5, 0.0));
  float gran = snoise(p * 32.0 + vec3(t * 3.2, 0.0, -t * 2.1));

  float plasma = 0.5 + 0.46 * base + 0.15 * fine + 0.07 * gran;

  vec3 tex = texture2D(uMap, vUv).rgb;
  float texLum = dot(tex, vec3(0.299, 0.587, 0.114));

  vec3 cDeep = vec3(0.42, 0.055, 0.006);
  vec3 cMid = vec3(1.16, 0.42, 0.055);
  vec3 cHot = vec3(2.0, 1.28, 0.52);

  vec3 col = mix(cDeep, cMid, smoothstep(0.26, 0.62, plasma));
  col = mix(col, cHot, smoothstep(0.64, 1.0, plasma) * 0.88);

  // İnce parlak plazma lifleri
  float filament = smoothstep(0.56, 0.92, plasma) * (0.55 + 0.45 * fine);
  col += vec3(0.55, 0.3, 0.08) * filament;

  // Güneş lekeleri: dokunun koyu ve gürültünün sakin olduğu bölgeler
  float spot = (1.0 - smoothstep(0.26, 0.5, texLum)) * smoothstep(0.28, 0.64, fbm(p * 5.0 + warp));
  col *= 1.0 - spot * 0.58;
  col *= 0.66 + 0.58 * texLum;

  // Kenar parlaması ve aktif bölgelerden yükselen alevler
  float nz = clamp(dot(normalize(vNormal), vec3(0.0, 0.0, 1.0)), 0.0, 1.0);
  float rim = pow(1.0 - nz, 1.9) * 0.72;
  float flare = pow(max(snoise(p * 4.0 + vec3(0.0, t * 2.6, 0.0)), 0.0), 4.0);
  col += vec3(1.5, 0.5, 0.12) * rim * (0.45 + 0.75 * flare);
  col += vec3(1.65, 0.82, 0.3) * flare * rim * 1.35;

  gl_FragColor = vec4(col * uBrightness, 1.0);
}
`;

const CORONA_VERT = /* glsl */ `
varying vec3 vNormalW;
varying vec3 vWorldPos;
varying vec3 vObjPos;
void main() {
  vObjPos = normalize(position);
  vNormalW = normalize(mat3(modelMatrix) * normal);
  vec4 wp = modelMatrix * vec4(position, 1.0);
  vWorldPos = wp.xyz;
  gl_Position = projectionMatrix * viewMatrix * wp;
}
`;

const CORONA_FRAG = /* glsl */ `
uniform float uTime;
uniform vec3 uColor;
uniform float uIntensity;
varying vec3 vNormalW;
varying vec3 vWorldPos;
varying vec3 vObjPos;
${NOISE_GLSL}

void main() {
  vec3 viewDir = normalize(cameraPosition - vWorldPos);
  float x = abs(dot(normalize(vNormalW), viewDir));
  // Kabuk siluetine doğru geniş ve yumuşak sönümleme: sert dış kenar oluşmaz
  float edgeFade = smoothstep(0.0, 0.5, x);
  float rim = pow(x, 2.2) * edgeFade;
  float t = uTime * 0.1;
  float n = fbm(vObjPos * 3.2 + vec3(0.0, t, 0.0));
  float rays = 0.6 + 0.62 * smoothstep(-0.25, 0.55, n);
  vec3 col = uColor * rim * rays * uIntensity;
  gl_FragColor = vec4(col, 1.0);
}
`;

/**
 * Güneş: canlı plazma yüzeyi, korona kabuğu, yumuşak ışık halesi ve
 * yüzeyde titreşen aktif bölge parlamaları.
 */
export function createSun(textures, cfg) {
  const group = new THREE.Group();
  group.name = 'sun';

  const surfaceUniforms = {
    uTime: { value: 0 },
    uMap: { value: textures.sun },
    uBrightness: { value: 0.98 },
  };
  const surfaceMaterial = new THREE.ShaderMaterial({
    uniforms: surfaceUniforms,
    vertexShader: SURFACE_VERT,
    fragmentShader: SURFACE_FRAG,
  });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(cfg.radius, 96, 64), surfaceMaterial);
  mesh.name = 'sun-surface';
  mesh.userData.bodyId = 'sun';
  group.add(mesh);

  const coronaUniforms = {
    uTime: { value: 0 },
    uColor: { value: new THREE.Color('#ff8a2a') },
    uIntensity: { value: 1.2 },
  };
  const corona = new THREE.Mesh(
    new THREE.SphereGeometry(cfg.radius * 1.5, 64, 48),
    new THREE.ShaderMaterial({
      uniforms: coronaUniforms,
      vertexShader: CORONA_VERT,
      fragmentShader: CORONA_FRAG,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.BackSide,
    }),
  );
  corona.name = 'sun-corona';
  corona.renderOrder = 2;
  group.add(corona);

  // Yumuşak dış hale (billboard sprite'lar)
  const glowTex = makeGlowTexture(256);
  const halo = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: glowTex,
      color: new THREE.Color('#ff9a45'),
      transparent: true,
      opacity: 0.32,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  halo.scale.setScalar(cfg.radius * 3.8);
  halo.renderOrder = 1;
  group.add(halo);

  const outerHalo = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: glowTex,
      color: new THREE.Color('#ff9a45'),
      transparent: true,
      opacity: 0.075,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  outerHalo.scale.setScalar(cfg.radius * 5.6);
  outerHalo.renderOrder = 0;
  group.add(outerHalo);

  // Aktif bölgeler / güneş patlaması parlamaları
  const flareTex = makeFlareTexture(128);
  const flares = [];
  const flareCount = 7;
  for (let i = 0; i < flareCount; i++) {
    const dir = new THREE.Vector3().randomDirection();
    const sprite = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: flareTex,
        color: new THREE.Color(i % 2 === 0 ? '#ffc46b' : '#ffd89a'),
        transparent: true,
        opacity: 0.3,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    sprite.position.copy(dir).multiplyScalar(cfg.radius * 1.005);
    const baseScale = cfg.radius * (0.34 + Math.random() * 0.3);
    sprite.scale.setScalar(baseScale);
    sprite.renderOrder = 3;
    group.add(sprite);
    flares.push({
      sprite,
      baseScale,
      baseOpacity: 0.2 + Math.random() * 0.16,
      speed: 0.35 + Math.random() * 0.5,
      phase: Math.random() * Math.PI * 2,
    });
  }

  function update(elapsed) {
    surfaceUniforms.uTime.value = elapsed;
    coronaUniforms.uTime.value = elapsed;
    for (const f of flares) {
      const wave = 0.5 + 0.5 * Math.sin(elapsed * f.speed + f.phase);
      const wave2 = 0.5 + 0.5 * Math.sin(elapsed * f.speed * 1.7 + f.phase * 2.1);
      f.sprite.material.opacity = f.baseOpacity * (0.35 + 0.65 * wave) * (0.7 + 0.3 * wave2);
      f.sprite.scale.setScalar(f.baseScale * (0.82 + 0.3 * wave));
    }
    const breathe = 1 + 0.025 * Math.sin(elapsed * 0.6);
    halo.scale.setScalar(cfg.radius * 3.8 * breathe);
    outerHalo.scale.setScalar(cfg.radius * 5.6 * (1 + 0.015 * Math.sin(elapsed * 0.4 + 1.2)));
  }

  return { group, mesh, update };
}
