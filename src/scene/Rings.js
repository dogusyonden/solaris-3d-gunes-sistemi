import * as THREE from 'three';

/** Uranüs'ün ince, koyu halkaları için prosedürel alfa dokusu (radyal şerit). */
export function createUranusRingTexture() {
  const width = 1024;
  const height = 16;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, width, height);
  const bands = [
    [0.18, 0.012, 0.22],
    [0.33, 0.018, 0.3],
    [0.48, 0.016, 0.34],
    [0.64, 0.03, 0.55],
    [0.79, 0.016, 0.42],
    [0.92, 0.024, 0.62],
  ];
  for (const [u, w, a] of bands) {
    const x = u * width;
    const bw = Math.max(1.5, w * width);
    ctx.fillStyle = `rgba(255,255,255,${a})`;
    ctx.fillRect(x - bw / 2, 0, bw, height);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  return tex;
}

/**
 * Gezegen halkası: UV'leri merkezden dışa doğru radyal olarak yeniden eşler,
 * böylece yatay halka dokusu (içten dışa) doğru sarılır.
 */
export function createRings({
  inner,
  outer,
  texture = null,
  color = '#ffffff',
  opacity = 1,
  segments = 160,
  emissive = '#3a2c1a',
  emissiveIntensity = 0.12,
}) {
  const geometry = new THREE.RingGeometry(inner, outer, segments, 4);
  const pos = geometry.attributes.position;
  const uv = geometry.attributes.uv;
  const span = outer - inner;
  for (let i = 0; i < pos.count; i++) {
    const r = Math.hypot(pos.getX(i), pos.getY(i));
    const u = THREE.MathUtils.clamp((r - inner) / span, 0, 1);
    uv.setXY(i, u, 0.5);
  }
  uv.needsUpdate = true;

  const material = new THREE.MeshStandardMaterial({
    map: texture,
    color: new THREE.Color(color),
    transparent: true,
    opacity,
    side: THREE.DoubleSide,
    roughness: 1.0,
    metalness: 0.0,
    depthWrite: false,
    emissive: new THREE.Color(emissive),
    emissiveIntensity,
  });

  const mesh = new THREE.Mesh(geometry, material);
  mesh.rotation.x = -Math.PI / 2;
  mesh.renderOrder = 1;
  mesh.name = 'rings';
  return mesh;
}
