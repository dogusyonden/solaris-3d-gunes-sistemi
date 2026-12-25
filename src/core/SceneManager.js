import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

/**
 * WebGL renderer, sahne, kamera ve sinematik son işleme zincirini (bloom + ACES)
 * yönetir. Sahne, MSAA'lı bir HalfFloat render hedefe çizilir; böylece kenarlar
 * yumuşatılır ve bloom yalnızca gerçekten parlak bölgelerde çalışır.
 * Piksel oranı cihaz gücüne göre sınırlanır ve gerektiğinde düşürülür.
 */
export class SceneManager {
  constructor(canvas) {
    this.isMobile = window.matchMedia('(pointer: coarse)').matches || window.innerWidth < 768;
    this.maxPixelRatio = this.isMobile ? 1.25 : 1.75;
    this.minPixelRatio = 0.8;
    this.pixelRatio = Math.min(window.devicePixelRatio || 1, this.maxPixelRatio);
    this.width = window.innerWidth;
    this.height = window.innerHeight;

    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: false,
      powerPreference: 'high-performance',
      alpha: false,
      stencil: false,
    });
    this.renderer.setPixelRatio(this.pixelRatio);
    this.renderer.setSize(this.width, this.height, false);
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.0;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;

    this.maxAnisotropy = Math.min(this.isMobile ? 4 : 8, this.renderer.capabilities.getMaxAnisotropy());

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#02030a');

    this.camera = new THREE.PerspectiveCamera(42, this.width / this.height, 0.1, 3200);
    this.camera.position.set(0, 62, 140);

    const renderTarget = new THREE.WebGLRenderTarget(this.width, this.height, {
      type: THREE.HalfFloatType,
      samples: this.isMobile ? 2 : 4,
    });
    this.composer = new EffectComposer(this.renderer, renderTarget);
    this.composer.setPixelRatio(this.pixelRatio);
    this.composer.setSize(this.width, this.height);
    this.composer.addPass(new RenderPass(this.scene, this.camera));

    this.bloomPass = new UnrealBloomPass(
      new THREE.Vector2(this.width, this.height),
      this.isMobile ? 0.42 : 0.52,
      0.55,
      0.86,
    );
    this.composer.addPass(this.bloomPass);
    this.composer.addPass(new OutputPass());
  }

  resize(width, height) {
    this.width = width;
    this.height = height;
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height, false);
    this.composer.setSize(width, height);
  }

  /** Performans düşükse çözünürlüğü kademeli olarak azaltır (yalnızca aşağı yönlü). */
  lowerPixelRatio() {
    if (this.pixelRatio <= this.minPixelRatio + 0.01) return false;
    this.pixelRatio = Math.max(this.minPixelRatio, this.pixelRatio - 0.25);
    this.renderer.setPixelRatio(this.pixelRatio);
    this.composer.setPixelRatio(this.pixelRatio);
    this.composer.setSize(this.width, this.height);
    return true;
  }

  render() {
    this.composer.render();
  }
}
