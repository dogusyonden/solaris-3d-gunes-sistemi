import * as THREE from 'three';

const VERT = /* glsl */ `
varying vec3 vNormalW;
varying vec3 vWorldPos;
void main() {
  vNormalW = normalize(mat3(modelMatrix) * normal);
  vec4 wp = modelMatrix * vec4(position, 1.0);
  vWorldPos = wp.xyz;
  gl_Position = projectionMatrix * viewMatrix * wp;
}
`;

const FRAG = /* glsl */ `
uniform vec3 uColor;
uniform float uIntensity;
uniform float uPower;
uniform vec3 uSunDir;
varying vec3 vNormalW;
varying vec3 vWorldPos;

void main() {
  vec3 n = normalize(vNormalW);
  vec3 viewDir = normalize(cameraPosition - vWorldPos);

  // BackSide kabuk: dışa bakan normal, bakış yönüne zıt taraftadır. ndv kabuğun
  // merkezine yakın yerde 1, siluetinde 0 olur. Böylece parlama gezegenin
  // kenarından dışa doğru yumuşakça söner; kabuk sınırında sert halka oluşmaz.
  float ndv = clamp(-dot(n, viewDir), 0.0, 1.0);
  float glow = pow(ndv, uPower);
  float lit = smoothstep(-0.45, 0.5, dot(n, uSunDir));
  float intensity = glow * uIntensity * (0.14 + 0.86 * lit);
  gl_FragColor = vec4(uColor * intensity, 1.0);
}
`;

/**
 * Gezegenlerin çevresinde ince, fresnel tabanlı atmosfer halesi oluşturur.
 * Küre, gezegenin biraz dışına taşar; arka yüzler katkısal (additive) karışımla çizilir.
 */
export function createAtmosphere({ color, intensity = 1, power = 2.2, scale = 1.06 }) {
  const uniforms = {
    uColor: { value: new THREE.Color(color) },
    uIntensity: { value: intensity },
    uPower: { value: power },
    uSunDir: { value: new THREE.Vector3(0, 0, 1) },
  };
  const material = new THREE.ShaderMaterial({
    uniforms,
    vertexShader: VERT,
    fragmentShader: FRAG,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.BackSide,
  });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 32), material);
  mesh.scale.setScalar(scale);
  mesh.renderOrder = 3;
  mesh.name = 'atmosphere';
  return { mesh, uniforms };
}
