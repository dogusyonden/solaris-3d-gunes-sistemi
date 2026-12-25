import * as THREE from 'three';

const LOAD_TIMEOUT_MS = 30000;
const CONCURRENCY = 4;

/** Bir doku yüklenemezse uygulamanın çökmemesi için basit bir renk dokusu üretir. */
function makeFallbackTexture(color) {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, 64, 64);
  g.addColorStop(0, color || '#8a8a8a');
  g.addColorStop(0.5, '#4a4a4a');
  g.addColorStop(1, color || '#8a8a8a');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function withTimeout(promise, ms, label) {
  let timer;
  const timeout = new Promise((_, reject) => {
    timer = setTimeout(() => reject(new Error(`zaman aşımı (${ms} ms): ${label}`)), ms);
  });
  return Promise.race([promise, timeout]).finally(() => clearTimeout(timer));
}

/**
 * Tüm gezegen dokularını yerel /textures klasöründen yükler.
 * Cihaz sınıfına göre doku çözünürlüğü seçilir:
 *   - 'hd' (masaüstü): 4K/2K kaynaklar
 *   - 'md' (tablet):   2K türevler
 *   - 'sm' (telefon):  1K türevler  (mobil GPU belleğini düşük tutar)
 * Aynı anda en fazla CONCURRENCY doku yüklenir; hatalı dokular yedeklenir.
 */
export class AssetLoader {
  constructor() {
    this.textures = {};
    this.failed = [];
  }

  async loadAll(manifest, anisotropy, onProgress, { tier = 'hd' } = {}) {
    const entries = Object.entries(manifest);
    const loader = new THREE.TextureLoader();
    let loaded = 0;
    let cursor = 0;

    const pickUrl = (def) => {
      if (tier === 'sm') return def.url1k ?? def.url;
      if (tier === 'md') return def.url2k ?? def.url;
      return def.url;
    };

    const worker = async () => {
      while (cursor < entries.length) {
        const [key, def] = entries[cursor++];
        const url = pickUrl(def);
        try {
          const tex = await withTimeout(loader.loadAsync(url), LOAD_TIMEOUT_MS, url);
          tex.colorSpace = def.srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
          tex.anisotropy = anisotropy;
          tex.wrapS = THREE.RepeatWrapping;
          tex.wrapT = THREE.ClampToEdgeWrapping;
          tex.needsUpdate = true;
          this.textures[key] = tex;
        } catch (err) {
          console.warn(`Doku yüklenemedi: ${url}`, err);
          this.failed.push(url);
          this.textures[key] = makeFallbackTexture(def.fallback);
        }
        loaded += 1;
        onProgress?.(loaded, entries.length, key);
      }
    };

    const workers = Array.from({ length: Math.min(CONCURRENCY, entries.length) }, () => worker());
    await Promise.all(workers);
    return this.textures;
  }
}
