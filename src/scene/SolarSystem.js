import * as THREE from 'three';
import { SUN, PLANETS, YEAR_SECONDS } from '../data/solarSystem.js';
import { createSun } from './Sun.js';
import { createAtmosphere } from './Atmosphere.js';
import { createRings, createUranusRingTexture } from './Rings.js';

const _sunDirWorld = new THREE.Vector3();
const _sunDirView = new THREE.Vector3();

/**
 * Yörünge konvansiyonu: açı arttıkça cisim +X'ten -Z'ye doğru ilerler; yani
 * yörünge açısal momentumu +Y yönündedir. Gezegenlerin kendi dönüşleri de
 * (eksen eğikliği < 90° ise) +Y yönündedir; böylece prograde gezegenler
 * yörüngeleriyle aynı yönde döner. Venüs ve Uranüs'ün eğikliği > 90° olduğu
 * için bu kural onları retrograd yapar.
 */
function circlePoints(radius, segments = 256) {
  const pts = [];
  for (let i = 0; i < segments; i++) {
    const a = (i / segments) * Math.PI * 2;
    pts.push(new THREE.Vector3(Math.cos(a) * radius, 0, -Math.sin(a) * radius));
  }
  return pts;
}

/** Dairesel yörüngeyi eğim açısı kadar X ekseni etrafında döndürerek konum hesaplar. */
function orbitPosition(radius, angle, inclination, target) {
  const x = Math.cos(angle) * radius;
  const z = -Math.sin(angle) * radius;
  target.set(x, -z * Math.sin(inclination), z * Math.cos(inclination));
  return target;
}

/**
 * Güneş, sekiz gezegen, uydular, halkalar, atmosferler ve yörünge çizgilerini kurar;
 * her karede gökcismi hareketlerini simülasyon zamanına göre günceller.
 */
export class SolarSystem {
  constructor(scene, textures, { isMobile = false } = {}) {
    this.root = new THREE.Group();
    this.root.name = 'solar-system';
    scene.add(this.root);

    this.textures = textures;
    this.isMobile = isMobile;
    this.bodies = new Map();
    this.planets = [];
    this.pickables = [];
    this.orbitLines = [];
    this.moonOrbitLines = [];
    this.labelAnchors = [];

    // Tek güçlü ışık kaynağı: Güneş (sönümlemesiz, tüm sistemi eşit aydınlatır)
    this.sunLight = new THREE.PointLight('#fff1dc', 2.9, 0, 0);
    this.root.add(this.sunLight);
    // Gece taraflarının tamamen kaybolmaması için çok düşük soğuk dolgu
    this.ambient = new THREE.AmbientLight('#28365e', 0.62);
    this.root.add(this.ambient);

    // --- Güneş ---
    const sun = createSun(textures, SUN);
    this.root.add(sun.group);
    this.sun = sun;
    this.bodies.set('sun', { ...SUN, group: sun.group, mesh: sun.mesh, isSun: true });
    this.pickables.push(sun.mesh);
    this.labelAnchors.push({ id: 'sun', name: SUN.name, group: sun.group, radius: SUN.radius, color: SUN.color });

    // --- Gezegenler ---
    for (const cfg of PLANETS) this.buildPlanet(cfg);
  }

  buildPlanet(cfg) {
    const t = this.textures;
    const tx = cfg.textures;

    const group = new THREE.Group();
    group.name = cfg.id;
    this.root.add(group);

    const tilt = new THREE.Group();
    tilt.rotation.z = THREE.MathUtils.degToRad(cfg.tiltDeg);
    group.add(tilt);

    const segW = cfg.id === 'earth' ? 96 : this.isMobile ? 48 : 64;
    const segH = Math.round(segW * 0.66);
    const geometry = new THREE.SphereGeometry(1, segW, segH);

    const materialParams = {
      map: t[tx.map],
      roughness: cfg.material.roughness ?? 0.95,
      metalness: cfg.material.metalness ?? 0.0,
      color: new THREE.Color(cfg.material.tint ?? '#ffffff'),
    };
    if (tx.bump) {
      materialParams.bumpMap = t[tx.bump];
      materialParams.bumpScale = tx.bumpScale ?? 0.02;
    }
    if (tx.normalMap) {
      materialParams.normalMap = t[tx.normalMap];
      const ns = tx.normalScale ?? 1;
      materialParams.normalScale = new THREE.Vector2(ns, ns);
    }
    if (tx.roughnessMap) materialParams.roughnessMap = t[tx.roughnessMap];
    if (tx.nightMap) {
      materialParams.emissiveMap = t[tx.nightMap];
      materialParams.emissive = new THREE.Color(cfg.material.emissive ?? '#ffffff');
      materialParams.emissiveIntensity = cfg.material.emissiveIntensity ?? 1;
    }
    const material = new THREE.MeshStandardMaterial(materialParams);

    // Dünya'nın gece ışıkları yalnızca gölgede kalan yarımkürede parlasın
    let earthUniforms = null;
    if (tx.nightMap) {
      earthUniforms = { uSunDir: { value: new THREE.Vector3(0, 0, 1) } };
      material.onBeforeCompile = (shader) => {
        shader.uniforms.uSunDir = earthUniforms.uSunDir;
        shader.fragmentShader = shader.fragmentShader
          .replace('#include <common>', '#include <common>\nuniform vec3 uSunDir;')
          .replace(
            '#include <emissivemap_fragment>',
            `#include <emissivemap_fragment>
             float dayMix = 1.0 - smoothstep(-0.14, 0.16, dot(normalize(vNormal), normalize(uSunDir)));
             totalEmissiveRadiance *= dayMix;`,
          );
      };
      material.customProgramCacheKey = () => 'earth-night-lights';
    }

    const mesh = new THREE.Mesh(geometry, material);
    mesh.scale.setScalar(cfg.radius);
    mesh.name = `${cfg.id}-surface`;
    mesh.userData.bodyId = cfg.id;
    tilt.add(mesh);
    this.pickables.push(mesh);

    // Bulut katmanı (Dünya ve Venüs)
    let cloudMesh = null;
    if (cfg.clouds) {
      const cloudMat = new THREE.MeshStandardMaterial({
        alphaMap: t[cfg.clouds.map],
        color: new THREE.Color(cfg.clouds.color ?? '#ffffff'),
        transparent: true,
        opacity: cfg.clouds.opacity ?? 0.85,
        roughness: 1.0,
        metalness: 0.0,
        depthWrite: false,
      });
      cloudMesh = new THREE.Mesh(new THREE.SphereGeometry(1, segW, segH), cloudMat);
      cloudMesh.scale.setScalar(cfg.radius * 1.014);
      cloudMesh.renderOrder = 2;
      cloudMesh.name = `${cfg.id}-clouds`;
      tilt.add(cloudMesh);
    }

    // Atmosfer halesi
    let atmosphere = null;
    if (cfg.atmosphere) {
      atmosphere = createAtmosphere(cfg.atmosphere);
      atmosphere.mesh.scale.setScalar(cfg.radius * (cfg.atmosphere.scale ?? 1.06));
      tilt.add(atmosphere.mesh);
    }

    // Halkalar (Satürn ve Uranüs)
    let ring = null;
    if (cfg.ring) {
      const ringTex = cfg.ring.texture ? t[cfg.ring.texture] : createUranusRingTexture();
      ring = createRings({
        inner: cfg.radius * cfg.ring.inner,
        outer: cfg.radius * cfg.ring.outer,
        texture: ringTex,
        color: cfg.ring.color ?? '#ffffff',
        opacity: cfg.ring.opacity ?? 1,
        segments: this.isMobile ? 96 : 160,
        emissive: cfg.id === 'saturn' ? '#3a2c1a' : '#1c2a33',
        emissiveIntensity: cfg.id === 'saturn' ? 0.14 : 0.1,
      });
      tilt.add(ring);
    }

    // Yörünge çizgisi
    const inc = THREE.MathUtils.degToRad(cfg.inclinationDeg);
    const orbitPts = circlePoints(cfg.orbitRadius, this.isMobile ? 200 : 320).map((p) => {
      return new THREE.Vector3(p.x, -p.z * Math.sin(inc), p.z * Math.cos(inc));
    });
    const baseOpacity = cfg.id === 'earth' ? 0.32 : 0.24;
    const orbitLine = new THREE.LineLoop(
      new THREE.BufferGeometry().setFromPoints(orbitPts),
      new THREE.LineBasicMaterial({
        color: new THREE.Color(cfg.color),
        transparent: true,
        opacity: baseOpacity,
        depthWrite: false,
      }),
    );
    orbitLine.name = `${cfg.id}-orbit`;
    this.root.add(orbitLine);
    this.orbitLines.push(orbitLine);

    // Uydular
    const moons = [];
    for (const m of cfg.moons ?? []) {
      const pivot = new THREE.Group();
      pivot.rotation.x = m.inclination ?? 0.05;
      group.add(pivot);

      const textureKey = m.texture ?? 'moon';
      const moonTexture = t[textureKey] ?? t.moon;
      const moonMat = new THREE.MeshStandardMaterial({
        map: moonTexture,
        // Gerçek uydu haritaları kendi renklerini taşır; Ay ise mevcut soluk tonuyla kalır.
        color: new THREE.Color(m.texture ? '#ffffff' : (m.tint ?? '#ffffff')),
        roughness: 0.95,
        metalness: 0.0,
        bumpMap: moonTexture,
        bumpScale: m.texture ? 0.006 : 0.012,
      });
      const moonSegW = this.isMobile ? 36 : 48;
      const moonMesh = new THREE.Mesh(new THREE.SphereGeometry(1, moonSegW, Math.round(moonSegW * 0.66)), moonMat);
      moonMesh.scale.setScalar(m.radius);
      moonMesh.name = m.id;
      moonMesh.userData.bodyId = m.id;
      pivot.add(moonMesh);
      this.pickables.push(moonMesh);

      const line = new THREE.LineLoop(
        new THREE.BufferGeometry().setFromPoints(circlePoints(m.orbitRadius, 96)),
        new THREE.LineBasicMaterial({
          color: new THREE.Color(cfg.color),
          transparent: true,
          opacity: 0.42,
          depthWrite: false,
        }),
      );
      line.visible = false;
      pivot.add(line);
      this.moonOrbitLines.push(line);

      moons.push({ cfg: m, mesh: moonMesh, pivot, line });
      this.labelAnchors.push({
        id: m.id,
        name: m.name,
        group: moonMesh,
        radius: m.radius,
        color: m.color ?? m.tint ?? cfg.color,
        parentId: cfg.id,
        isMoon: true,
      });
    }

    // Uydular da gezegenler gibi seçilebilir gök cisimleridir
    for (const m of moons) {
      const mc = m.cfg;
      this.bodies.set(mc.id, {
        ...mc,
        group: m.mesh,
        mesh: m.mesh,
        isMoonBody: true,
        orbitPeriod: mc.period,
        inclination: mc.inclination ?? 0.05,
      });
    }

    const body = {
      ...cfg,
      group,
      tilt,
      mesh,
      clouds: cloudMesh,
      atmosphere,
      ring,
      earthUniforms,
      moons,
      cfg,
      orbitLine,
      orbitBaseOpacity: baseOpacity,
      inclination: inc,
    };
    this.bodies.set(cfg.id, body);
    this.planets.push(body);
    this.labelAnchors.push({ id: cfg.id, name: cfg.name, group, radius: cfg.radius, color: cfg.color });
  }

  /**
   * @param {number} simTime  Simülasyon zamanı (yörünge/dönüş için, zaman hızıyla çarpılır)
   * @param {number} elapsed  Gerçek zaman (Güneş plazması için)
   */
  update(simTime, elapsed, selectedId, showOrbits) {
    // Güneş yüzeyi kendi ekseninde döner, plazma gerçek zamanda akar
    this.sun.update(elapsed);
    this.sun.mesh.rotation.y = (simTime * Math.PI * 2) / SUN.rotationPeriod;

    for (const p of this.planets) {
      const cfg = p.cfg;
      const angle = cfg.startAngle + (simTime * Math.PI * 2) / (cfg.periodYears * YEAR_SECONDS);
      orbitPosition(cfg.orbitRadius, angle, p.inclination, p.group.position);

      const spin = (simTime * Math.PI * 2) / cfg.rotationPeriod;
      p.mesh.rotation.y = spin;
      if (p.clouds) p.clouds.rotation.y = spin * (cfg.clouds.speed ?? 1.15) + 0.35;

      for (const m of p.moons) {
        const ma = m.cfg.startAngle + (simTime * Math.PI * 2) / m.cfg.period;
        m.mesh.position.set(Math.cos(ma) * m.cfg.orbitRadius, 0, -Math.sin(ma) * m.cfg.orbitRadius);
        // Gelgit kilitli dönüş: uydu her zaman aynı yüzünü gezegene döner
        m.mesh.rotation.y = ma;
        const moonSelected = selectedId === m.cfg.id;
        if (m.cfg.hideUnlessSelected) m.mesh.visible = selectedId === cfg.id || moonSelected;
        m.line.visible = showOrbits && (selectedId === cfg.id || moonSelected);
      }

      // Odaklanılan cisim seçiliyken diğer yörüngeler geri plana çekilir
      if (selectedId) {
        const parentOfSelectedMoon = p.moons.some((m) => m.cfg.id === selectedId);
        p.orbitLine.material.opacity = selectedId === cfg.id ? 0.6 : parentOfSelectedMoon ? 0.35 : 0.07;
      } else {
        p.orbitLine.material.opacity = p.orbitBaseOpacity;
      }
    }
  }

  /**
   * Kameraya bağlı shader üniformalarını günceller. Kamera matrisleri
   * güncellendikten sonra çağrılmalıdır (atmosfer ve Dünya gece ışıkları için).
   */
  updateView(camera) {
    for (const p of this.planets) {
      if (p.atmosphere) {
        // Güneş orijinde: gezegenden Güneş'e doğru birim vektör
        _sunDirWorld.copy(p.group.position).negate().normalize();
        p.atmosphere.uniforms.uSunDir.value.copy(_sunDirWorld);
      }
      if (p.earthUniforms) {
        _sunDirWorld.copy(p.group.position).negate().normalize();
        _sunDirView.copy(_sunDirWorld).transformDirection(camera.matrixWorldInverse);
        p.earthUniforms.uSunDir.value.copy(_sunDirView);
      }
    }
  }

  setOrbitsVisible(visible) {
    for (const line of this.orbitLines) line.visible = visible;
    if (!visible) for (const line of this.moonOrbitLines) line.visible = false;
  }

  getBody(id) {
    return this.bodies.get(id);
  }

  /**
   * Tembel yüklenen tam çözünürlüklü uydu haritasını malzemeye uygular ve
   * eski önizleme dokusunu GPU belleğinden serbest bırakır.
   */
  setMoonTexture(id, texture) {
    const body = this.bodies.get(id);
    if (!body?.isMoonBody || !body.texture || !texture) return false;
    const material = body.mesh.material;
    const previous = material.map;
    material.map = texture;
    if (material.bumpMap) material.bumpMap = texture;
    material.color.set('#ffffff');
    material.needsUpdate = true;
    this.textures[body.texture] = texture;
    if (previous && previous !== texture && previous !== this.textures.moon) {
      previous.dispose();
    }
    return true;
  }
}
