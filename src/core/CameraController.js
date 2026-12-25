import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { YEAR_SECONDS } from '../data/solarSystem.js';

const _bodyPos = new THREE.Vector3();
const _desired = new THREE.Vector3();
const _delta = new THREE.Vector3();
const _offset = new THREE.Vector3();
const _up = new THREE.Vector3(0, 1, 0);
const _orbitNormal = new THREE.Vector3();

const COMPACT_BREAKPOINT = 1100;
const OUTER_ORBIT_RADIUS = 63.6; // Neptün yörüngesi (sahne birimi)

function easeInOutCubic(t) {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

/**
 * OrbitControls tabanlı kamera yöneticisi:
 *  - serbest 360° döndürme / yakınlaştırma
 *  - bir gök cismine yumuşak geçiş ve hareket ederken onu takip etme
 *  - genel görünüme yumuşak dönüş
 *
 * Geçiş animasyonu sırasında OrbitControls geçici olarak devre dışı bırakılır;
 * böylece kullanıcı girdisi geçişi yarıda kesip kamerayı yanlış mesafede kilitleyemez.
 */
export class CameraController {
  constructor(camera, domElement) {
    this.camera = camera;
    this.controls = new OrbitControls(camera, domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.065;
    this.controls.rotateSpeed = 0.42;
    this.controls.zoomSpeed = 0.75;
    this.controls.panSpeed = 0.6;
    this.controls.screenSpacePanning = true;
    this.controls.minDistance = 1.2;
    this.controls.maxDistance = 320;
    this.controls.target.set(0, 0, 2);

    this.mode = 'free'; // 'free' | 'transition' | 'follow'
    this.followBody = null;
    this.transition = null;
    this.hasUserMoved = false;
    this._lastFollowPos = new THREE.Vector3();
    this._followBaseDist = 0;
    this.cinematic = false;
    this.reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

    this.overview = {
      position: new THREE.Vector3(0, 66, 142),
      target: new THREE.Vector3(0, 0, 2),
    };

    this.controls.addEventListener('start', () => {
      this.hasUserMoved = true;
    });
  }

  /**
   * Açık panellere göre sahnenin kullanabileceği boş alanı hesaplar.
   * CSS'teki kompakt düzen ölçüleriyle (alt bilgi paneli + kontrol çubuğu) uyumludur.
   */
  getSafeInset(varName) {
    const value = getComputedStyle(document.documentElement).getPropertyValue(varName);
    return parseFloat(value) || 0;
  }

  getLayout() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    const aspect = w / h;
    const compact = w <= COMPACT_BREAKPOINT;
    const fov = aspect < 0.8 ? 58 : aspect < 1.15 ? 50 : 42;
    const tanHalf = Math.tan(THREE.MathUtils.degToRad(fov / 2));

    let availW;
    let availH;
    let offsetX = 0;
    let offsetY = 0;

    if (compact) {
      availW = w;
      if (this.cinematic) {
        // Sinematik modda tüm ekran sahneye ayrılır
        availH = h;
      } else {
        // CSS ile uyumlu: dikey düzende altta daraltılmış alt sayfa (56px) + kontrol çubuğu (44px)
        // ve boşluklar; yatay düzende (>=640px genişlik) alt sayfa ve çubuk aynı satırdadır.
        const safeBottom = this.getSafeInset('--safe-bottom');
        const landscape = w > h && w >= 640;
        const bottomBlock = (landscape ? 72 : 112) + safeBottom;
        availH = Math.max(h * 0.35, h - bottomBlock);
        offsetY = Math.round(bottomBlock / 2);
      }
    } else {
      availW = Math.max(360, w - 300 - 380);
      availH = Math.max(300, h - 110);
      // Sol menü ile sağ panel arasındaki alanın merkezine hizala
      offsetX = Math.round(w / 2 - (300 + (w - 380)) / 2);
    }

    return { w, h, aspect, compact, fov, tanHalf, availW, availH, offsetX, offsetY };
  }

  /**
   * Ekran boyutuna ve açık panellere göre genel görünüm kamerasını hesaplar.
   * Görüntüyü sol/sağ panellerin (masaüstü) veya alt bilgi panelinin (mobil)
   * arasında kalan boş alana ortalamak için lens kaydırması (view offset) kullanır.
   */
  setViewport(aspect, snap = false) {
    const layout = this.getLayout();
    const { w, h, fov, tanHalf, availW, availH, offsetX, offsetY } = layout;

    if (Math.abs(this.camera.fov - fov) > 0.01) {
      this.camera.fov = fov;
      this.camera.updateProjectionMatrix();
    }

    if (offsetX !== 0 || offsetY !== 0) {
      this.camera.setViewOffset(w, h, offsetX, offsetY, w, h);
    } else {
      this.camera.clearViewOffset();
    }

    // Genel görünüm uzaklığı: masaüstünde paneller arası boş alana, kompakt düzende
    // yörünge elipsinin (yatay + dikey) görünür alana sığmasına göre hesaplanır.
    let dist;
    if (layout.compact) {
      const R = OUTER_ORBIT_RADIUS * 1.05;
      const pxLimitW = (availW * 0.48) / R;
      // Yörünge elipsinin dikey yarıçapı ~0.46R kadardır
      const pxLimitH = (availH * 0.46) / (R * 0.46);
      const pxLimit = Math.max(0.4, Math.min(pxLimitW, pxLimitH));
      dist = THREE.MathUtils.clamp(h / 2 / (tanHalf * pxLimit), 90, 420);
    } else {
      const R = OUTER_ORBIT_RADIUS * 1.08;
      dist = THREE.MathUtils.clamp((h * R) / (tanHalf * Math.min(availW, availH)), 150, 300);
    }
    this.overview.position.set(0, 0.42 * dist, 0.9 * dist);
    this.overview.target.set(0, 0, 2);

    if (snap || (this.mode === 'free' && !this.hasUserMoved)) {
      this.camera.position.copy(this.overview.position);
      this.controls.target.copy(this.overview.target);
      this.controls.update();
    }

    // Düzen değiştiğinde (ör. masaüstünden kompakt görünüme geçiş) odaklı kamerayı
    // yeni boş alana ve yeni odak mesafesine uyarla; kullanıcının göreli zoom oranı korunur.
    if (this.mode === 'transition' && this.transition?.body) {
      this.transition.dist = this.computeFocusDistance(this.transition.body);
    }
    if (this.mode === 'follow' && this.followBody) {
      const body = this.followBody;
      body.group.getWorldPosition(_bodyPos);
      _offset.subVectors(this.camera.position, _bodyPos);
      if (_offset.lengthSq() > 1e-8) {
        const newBase = this.computeFocusDistance(body);
        const current = _offset.length();
        const zoomRatio = this._followBaseDist > 0 ? current / this._followBaseDist : 1;
        const newDist = newBase * THREE.MathUtils.clamp(zoomRatio, 0.4, 3);
        this._followBaseDist = newBase;
        _offset.setLength(newDist);
        this.camera.position.copy(_bodyPos).add(_offset);
        this.controls.target.copy(_bodyPos);
        this.controls.update();
      }
    }
  }

  /**
   * Odak mesafesini gök cisminin boyutuna (halkalar dahil), görüş açısına ve
   * mevcut boş alana göre hesaplar. Halkalı gezegenlerde halka çapı kadraja sığar.
   */
  computeFocusDistance(body) {
    const layout = this.getLayout();
    const ringed = Boolean(body.cfg?.ring);
    const fitRadius = ringed ? body.radius * body.cfg.ring.outer : body.radius;
    const minAvail = Math.min(layout.availW, layout.availH);
    const targetFraction = body.isSun ? 0.62 : ringed ? 0.8 : 0.46;
    const targetPx = Math.max(60, targetFraction * minAvail);
    const dist = (fitRadius * layout.h) / (layout.tanHalf * targetPx);
    return Math.max(dist, body.radius * 1.7 + 0.4);
  }

  /** Mobil sinematik mod: tüm ekranı sahneye ayırır / çıkışta düzeni geri yükler. */
  setCinematic(active) {
    if (this.cinematic === active) return;
    this.cinematic = active;
    this.setViewport(window.innerWidth / window.innerHeight, this.mode === 'free' && !this.hasUserMoved);
  }

  /** Bir gök cismine sinematik yaklaşma. */
  focusBody(body, duration = 2.0) {
    const bodyPos = body.group.getWorldPosition(new THREE.Vector3());
    const dist = this.computeFocusDistance(body);
    const effectiveDuration = this.reducedMotion.matches ? 0.12 : duration;
    let fixedOffset = null;

    if (body.isSun) {
      // Güneş'e mevcut bakış açısını koruyarak, hafif yukarıdan yaklaş
      _offset.copy(this.camera.position).sub(bodyPos);
      if (_offset.lengthSq() < 1e-4) _offset.set(0.25, 0.45, 1);
      _offset.normalize();
      _offset.y = Math.max(_offset.y, 0.24);
      _offset.normalize().multiplyScalar(dist);
      fixedOffset = _offset.clone();
    }

    // Gezegenler için ofset her karede gezegenin güncel konumuna göre yeniden
    // hesaplanır: gezegen→Güneş yönünden 29° yana döndürülüp hafif yukarı kaldırılır.
    // Böylece yüksek zaman hızlarında bile kamera her zaman aydınlık tarafa iner.
    this.transition = {
      body,
      fromPos: this.camera.position.clone(),
      fromTarget: this.controls.target.clone(),
      fixedOffset,
      yaw: body.focusYaw ?? 0.5,
      elevation: body.focusElevation ?? 0.26,
      dist,
      elapsed: 0,
      duration: effectiveDuration,
    };
    this.mode = 'transition';
    this.followBody = null;
    this.controls.enabled = false;
    this.controls.minDistance = Math.max(body.radius * 1.6, 0.35);
    this.controls.maxDistance = 320;
  }

  /** Genel görünüme yumuşak dönüş. */
  reset(duration = 1.9) {
    this.transition = {
      body: null,
      fromPos: this.camera.position.clone(),
      fromTarget: this.controls.target.clone(),
      elapsed: 0,
      duration: this.reducedMotion.matches ? 0.12 : duration,
    };
    this.mode = 'transition';
    this.followBody = null;
    this.hasUserMoved = false;
    this.controls.enabled = false;
    this.controls.minDistance = 1.2;
    this.controls.maxDistance = 320;
  }

  /**
   * @param {number} dt        Kamera/gerçek zaman adımı (saniye)
   * @param {number} simDelta  Bu karede ilerleyen simülasyon süresi (saniye)
   */
  update(dt, simDelta = 0) {
    if (this.mode === 'transition' && this.transition) {
      const tr = this.transition;
      tr.elapsed += dt;
      const t = Math.min(tr.elapsed / tr.duration, 1);
      const e = easeInOutCubic(t);

      if (tr.body) {
        tr.body.group.getWorldPosition(_bodyPos);
        if (tr.fixedOffset) {
          _desired.copy(_bodyPos).add(tr.fixedOffset);
        } else {
          _offset.copy(_bodyPos).normalize().negate().applyAxisAngle(_up, tr.yaw);
          _offset.y = tr.elevation;
          _offset.normalize().multiplyScalar(tr.dist);
          _desired.copy(_bodyPos).add(_offset);
        }
        this.camera.position.lerpVectors(tr.fromPos, _desired, e);
        this.controls.target.lerpVectors(tr.fromTarget, _bodyPos, e);
        if (t >= 1) {
          this.mode = 'follow';
          this.followBody = tr.body;
          this._followBaseDist = tr.dist;
          this._lastFollowPos.copy(_bodyPos);
          this.transition = null;
          this.controls.enabled = true;
        }
      } else {
        this.camera.position.lerpVectors(tr.fromPos, this.overview.position, e);
        this.controls.target.lerpVectors(tr.fromTarget, this.overview.target, e);
        if (t >= 1) {
          this.mode = 'free';
          this.transition = null;
          this.hasUserMoved = false;
          this.controls.enabled = true;
        }
      }
      this.camera.lookAt(this.controls.target);
      return;
    }

    if (this.mode === 'follow' && this.followBody) {
      const body = this.followBody;
      body.group.getWorldPosition(_bodyPos);
      _delta.subVectors(_bodyPos, this._lastFollowPos);

      if (!body.isSun) {
        // Gezegenlerde yörünge açısı yıl cinsinden periyottan, uydularda ise
        // gezegen etrafındaki yörünge periyodundan hesaplanır. Kamera ofseti aynı
        // açı kadar döndürülür: odaklanılan cisim her zaman aydınlık yüzüyle görünür.
        let dTheta = 0;
        if (body.cfg?.periodYears) {
          dTheta = (simDelta * Math.PI * 2) / (body.cfg.periodYears * YEAR_SECONDS);
        } else if (body.orbitPeriod) {
          dTheta = (simDelta * Math.PI * 2) / body.orbitPeriod;
        }
        const inc = body.inclination ?? 0;
        _orbitNormal.set(0, Math.cos(inc), Math.sin(inc));
        if (Math.abs(dTheta) > 1e-9) {
          _offset.subVectors(this.camera.position, this._lastFollowPos);
          _offset.applyAxisAngle(_orbitNormal, dTheta);
          this.camera.position.copy(_bodyPos).add(_offset);
          this.controls.target.copy(_bodyPos);
        } else {
          this.camera.position.add(_delta);
          this.controls.target.add(_delta);
        }
      } else {
        this.camera.position.add(_delta);
        this.controls.target.add(_delta);
      }
      this._lastFollowPos.copy(_bodyPos);
    }

    this.controls.update();
  }
}
