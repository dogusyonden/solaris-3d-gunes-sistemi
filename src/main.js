import './style.css';
import * as THREE from 'three';
import { SceneManager } from './core/SceneManager.js';
import { AssetLoader } from './core/AssetLoader.js';
import { CameraController } from './core/CameraController.js';
import { SolarSystem } from './scene/SolarSystem.js';
import { Sky } from './scene/Sky.js';
import { UI } from './ui/UI.js';
import { MOON_TEXTURE_MANIFEST, TEXTURE_MANIFEST } from './data/solarSystem.js';

const canvas = document.getElementById('scene');

/** @type {SceneManager} */ let sceneManager;
/** @type {SolarSystem} */ let solar;
/** @type {Sky} */ let sky;
/** @type {CameraController} */ let cam;
/** @type {UI} */ let ui;
/** @type {AssetLoader} */ let assetLoader;
/** @type {'hd'|'md'|'sm'} */ let textureTier = 'hd';
/** Uydu haritalarının tembel yükleme durumu: id → { tier, promise } */
const moonTextureLoads = new Map();

let selectedId = null;
let isPlaying = true;
let timeScale = 1;
let simTime = 0;
let elapsed = 0;
let showOrbits = true;
let showLabels = true;

const raycaster = new THREE.Raycaster();
const ndc = new THREE.Vector2();
const _v = new THREE.Vector3();
const _hoverVec = new THREE.Vector2();
const pointer = { activePointerId: null, moved: false, downX: 0, downY: 0, downT: 0 };
let hoverPending = false;

ui = new UI({
  onSelect: (id) => selectBody(id),
  onPlayToggle: () => togglePlay(),
  onSpeed: (speed) => setSpeed(speed),
  onToggleOrbits: () => toggleOrbits(),
  onToggleLabels: () => toggleLabels(),
  onReset: () => resetView(),
  onCinematicChange: (active) => cam?.setCinematic(active),
});

/** Cihaz sınıfına göre doku çözünürlüğü: masaüstü HD, tablet 2K, telefon 1K. */
function pickTextureTier() {
  const w = window.innerWidth;
  if (!sceneManager.isMobile && w > 1100) return 'hd';
  return w <= 700 ? 'sm' : 'md';
}

async function boot() {
  try {
    sceneManager = new SceneManager(canvas);
  } catch (err) {
    console.error('WebGL başlatılamadı:', err);
    ui.showFatal(
      'WebGL başlatılamadı. Lütfen donanım hızlandırması açık güncel bir tarayıcı (Chrome, Edge, Firefox, Safari) kullanın.',
    );
    return;
  }

  try {
    const loader = new AssetLoader();
    assetLoader = loader;
    textureTier = pickTextureTier();
    // Uydu haritaları (lazy) açılışta yalnızca 1K önizleme olarak yüklenir.
    const textures = await loader.loadAll(
      { ...TEXTURE_MANIFEST, ...MOON_TEXTURE_MANIFEST },
      sceneManager.maxAnisotropy,
      (loaded, total) => ui.setLoadingProgress(loaded, total),
      { tier: textureTier },
    );

    if (loader.failed.length > 0) {
      ui.showToast(`${loader.failed.length} doku yüklenemedi; bu cisimler için yedek renkler kullanılıyor.`, 6000);
    }

    sky = new Sky(sceneManager.scene, textures, { isMobile: sceneManager.isMobile });
    solar = new SolarSystem(sceneManager.scene, textures, { isMobile: sceneManager.isMobile });
    cam = new CameraController(sceneManager.camera, sceneManager.renderer.domElement);

    ui.initLabels(solar.labelAnchors);
    cam.setViewport(window.innerWidth / window.innerHeight, true);
    cam.update(0, 0);

    bindCanvasEvents();
    // Adres çubuğu açılıp kapanırken (mobil) ve döndürmede yerleşimi güncelle
    let resizeRaf = 0;
    const requestResize = () => {
      if (resizeRaf) return;
      resizeRaf = requestAnimationFrame(() => {
        resizeRaf = 0;
        onResize();
      });
    };
    window.addEventListener('resize', requestResize);
    window.addEventListener('orientationchange', requestResize);
    window.visualViewport?.addEventListener('resize', requestResize);
    document.addEventListener('visibilitychange', () => {
      lastFrame = performance.now();
    });
    canvas.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
      ui.showToast('Grafik bağlamı kayboldu. Sayfayı yenilemeyi deneyin.', 8000);
    });
    window.addEventListener('unhandledrejection', (e) => {
      console.error('Beklenmeyen hata:', e.reason);
    });

    // İlk kareyi çiz, yükleme ekranını kapat, döngüyü başlat
    renderFrame(0, 0);
    ui.hideLoading();
    ui.measureLabels();
    lastFrame = performance.now();
    requestAnimationFrame(animate);

    // Test ve hata ayıklama erişimi: yalnızca geliştirme sunucusunda veya ?test=1 ile
    const testMode = new URLSearchParams(window.location.search).has('test');
    if (import.meta.env.DEV || testMode) {
      window.__solaris = {
        selectBody,
        resetView,
        togglePlay,
        setSpeed,
        solar,
        cam,
        sceneManager,
        assetLoader,
        textureTier,
        ensureMoonTexture,
        moonTextureInfo: (id) => {
          const body = solar.getBody(id);
          const map = body?.mesh?.material?.map;
          const img = map?.image;
          const state = moonTextureLoads.get(id);
          return {
            key: body?.texture ?? null,
            uuid: map?.uuid ?? null,
            width: img?.naturalWidth ?? img?.width ?? null,
            height: img?.naturalHeight ?? img?.height ?? null,
            src: img?.currentSrc ?? img?.src ?? null,
            tier: state?.tier ?? (textureTier === 'sm' ? 'sm' : 'preview'),
            pending: Boolean(state?.promise),
            loaded: Boolean(state?.loaded),
          };
        },
        getState: () => ({ selectedId, isPlaying, timeScale, simTime, showOrbits, showLabels }),
      };
    }
  } catch (err) {
    console.error('Uygulama başlatılamadı:', err);
    ui.showFatal(
      'Uygulama başlatılırken beklenmeyen bir hata oluştu. Lütfen sayfayı yenileyin; sorun sürerse tarayıcı konsolundaki hata mesajına bakın.',
    );
  }
}

// ---------- Simülasyon kontrolleri ----------

/**
 * Bir uydunun tam çözünürlüklü haritasını istek üzerine yükler (masaüstü HD,
 * tablet 2K). Telefonda açılış önizlemesi zaten tam çözünürlüktür (1K).
 * Aynı uydu için birden fazla çağrı tek yüklemeyi paylaşır.
 */
function ensureMoonTexture(id) {
  const def = MOON_TEXTURE_MANIFEST[id];
  if (!def || !solar || !assetLoader) return Promise.resolve(false);
  if (textureTier === 'sm') return Promise.resolve(true);
  const body = solar.getBody(id);
  if (!body?.isMoonBody) return Promise.resolve(false);
  const existing = moonTextureLoads.get(id);
  if (existing?.tier === textureTier) {
    if (existing.loaded) return Promise.resolve(true);
    if (existing.promise) return existing.promise;
  }
  const tier = textureTier;
  const promise = assetLoader.loadVariant(id, def, sceneManager.maxAnisotropy, tier).then((tex) => {
    if (!tex) {
      moonTextureLoads.delete(id);
      return false;
    }
    solar.setMoonTexture(id, tex);
    moonTextureLoads.set(id, { tier, loaded: true, promise: null });
    return true;
  });
  moonTextureLoads.set(id, { tier, loaded: false, promise });
  return promise;
}

function selectBody(id) {
  const body = solar.getBody(id);
  if (!body) return;
  // Uydu seçilince kendi haritası, gezegen seçilince uydularının haritaları yüklenir.
  if (body.texture) {
    ensureMoonTexture(id);
  } else if (body.moons?.length) {
    for (const m of body.moons) if (m.cfg.texture) ensureMoonTexture(m.cfg.id);
  }
  selectedId = id;
  ui.setActive(id);
  ui.renderBody(body);
  cam.focusBody(body);
}

function resetView() {
  selectedId = null;
  ui.setActive(null);
  ui.renderOverview();
  cam.reset();
}

function togglePlay() {
  isPlaying = !isPlaying;
  ui.setPlaying(isPlaying);
}

function setSpeed(speed) {
  timeScale = speed;
  ui.setSpeed(speed);
}

function toggleOrbits() {
  showOrbits = !showOrbits;
  solar.setOrbitsVisible(showOrbits);
  ui.setOrbits(showOrbits);
}

function toggleLabels() {
  showLabels = !showLabels;
  ui.setLabels(showLabels);
}

// ---------- Fare / dokunma etkileşimi ----------

function updateNdc(clientX, clientY) {
  const rect = canvas.getBoundingClientRect();
  ndc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
  ndc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
  return rect;
}

function pickBody(clientX, clientY) {
  const rect = updateNdc(clientX, clientY);
  const camera = sceneManager.camera;
  raycaster.setFromCamera(ndc, camera);
  const hits = raycaster.intersectObjects(solar.pickables, false);
  if (hits.length > 0) return hits[0].object.userData.bodyId;

  // Küçük gezegenler için ekran uzayında yakınlık toleransı
  const halfH = rect.height / 2;
  const tanHalf = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
  let best = null;
  let bestDist = Infinity;
  for (const body of solar.bodies.values()) {
    body.group.getWorldPosition(_v);
    const dist = _v.distanceTo(camera.position);
    _v.project(camera);
    if (_v.z < -1 || _v.z > 1) continue;
    const sx = rect.left + (_v.x * 0.5 + 0.5) * rect.width;
    const sy = rect.top + (-_v.y * 0.5 + 0.5) * rect.height;
    const radiusPx = (body.radius / Math.max(dist, 0.01)) * (halfH / tanHalf);
    const d = Math.hypot(clientX - sx, clientY - sy);
    if (d < Math.max(radiusPx * 1.15, 18) && d < bestDist) {
      bestDist = d;
      best = body.id;
    }
  }
  return best;
}

function bindCanvasEvents() {
  canvas.addEventListener('pointerdown', (e) => {
    // Yalnızca birincil fare düğmesi / ilk dokunma noktası seçim yapabilir
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    if (pointer.activePointerId !== null) return;
    pointer.activePointerId = e.pointerId;
    pointer.moved = false;
    pointer.downX = e.clientX;
    pointer.downY = e.clientY;
    pointer.downT = performance.now();
    canvas.classList.add('dragging');
  });

  canvas.addEventListener('pointermove', (e) => {
    if (pointer.activePointerId === e.pointerId) {
      if (Math.hypot(e.clientX - pointer.downX, e.clientY - pointer.downY) > 6) pointer.moved = true;
      return;
    }
    if (pointer.activePointerId !== null) return;
    if (e.pointerType !== 'mouse' || hoverPending) return;
    hoverPending = true;
    _hoverVec.set(e.clientX, e.clientY);
    requestAnimationFrame(() => {
      hoverPending = false;
      const hit = pickBody(_hoverVec.x, _hoverVec.y);
      canvas.classList.toggle('pointing', Boolean(hit));
    });
  });

  const endPointer = (e) => {
    if (pointer.activePointerId !== e.pointerId) return;
    pointer.activePointerId = null;
    canvas.classList.remove('dragging');
    const quick = performance.now() - pointer.downT < 700;
    if (e.type === 'pointerup' && !pointer.moved && quick) {
      const hit = pickBody(e.clientX, e.clientY);
      if (hit) selectBody(hit);
    }
  };
  canvas.addEventListener('pointerup', endPointer);
  canvas.addEventListener('pointercancel', endPointer);
  canvas.addEventListener('pointerleave', () => {
    if (pointer.activePointerId === null) canvas.classList.remove('pointing');
  });
}

function onResize() {
  const w = window.innerWidth;
  const h = window.innerHeight;
  sceneManager.resize(w, h);
  cam.setViewport(w / h);
  ui.applySheetMetrics();
  ui.measureLabels();
}

// ---------- Kare döngüsü ----------

function renderFrame(cameraDt, simDelta) {
  const camera = sceneManager.camera;

  // Önce gök cisimlerini ilerlet, sonra kamerayı güncelle: kamera her zaman
  // gezegenin güncel konumunu takip eder (yüksek zaman hızlarında gecikme olmaz).
  solar.update(simTime, elapsed, selectedId, showOrbits);
  cam.update(cameraDt, simDelta);
  camera.updateMatrixWorld();
  camera.matrixWorldInverse.copy(camera.matrixWorld).invert();
  solar.updateView(camera);

  sky.update(elapsed, sceneManager.pixelRatio);
  ui.updateLabels(camera, window.innerWidth, window.innerHeight, selectedId, showLabels);
  sceneManager.render();
  ui.setTime(simTime);
}

let lastFrame = performance.now();
let qualityCooldown = 5;
let fpsAccum = 0;
let fpsFrames = 0;

function animate(now) {
  requestAnimationFrame(animate);

  // Gerçek süre (FPS ölçümü ve kamera için) ile simülasyon süresi ayrıdır:
  // düşük FPS'te bile simülasyon gerçek zamana bağlı kalır, FPS doğru ölçülür.
  let realDt = (now - lastFrame) / 1000;
  lastFrame = now;
  if (!Number.isFinite(realDt) || realDt < 0) realDt = 0;
  if (realDt > 1) realDt = 0; // sekme arka plandan döndüyse sıçrama yapma

  const simDelta = isPlaying ? Math.min(realDt, 0.2) * timeScale : 0;
  const cameraDt = Math.min(realDt, 0.1);
  simTime += simDelta;
  elapsed += cameraDt;

  renderFrame(cameraDt, simDelta);

  // Uyarlanabilir kalite: gerçek süreyle ölçülen ortalama FPS düşükse
  // piksel oranını kademeli düşür
  if (qualityCooldown > 0) {
    qualityCooldown -= realDt;
  } else {
    fpsAccum += realDt;
    fpsFrames += 1;
    if (fpsAccum >= 2.5) {
      const fps = fpsFrames / fpsAccum;
      if (fps < 32 && sceneManager.lowerPixelRatio()) qualityCooldown = 6;
      fpsAccum = 0;
      fpsFrames = 0;
    }
  }
}

boot();
