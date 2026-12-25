import * as THREE from 'three';
import { BODIES, OVERVIEW, YEAR_SECONDS } from '../data/solarSystem.js';

const _v = new THREE.Vector3();

const COMPACT_BREAKPOINT = 1100;
const LABEL_PRIORITY = {
  sun: 1,
  jupiter: 2,
  saturn: 3,
  uranus: 4,
  neptune: 5,
  earth: 6,
  mars: 7,
  venus: 8,
  mercury: 9,
};

function formatAU(au) {
  return `${au.toFixed(2).replace('.', ',')} AU`;
}

function clamp(value, min, max) {
  return Math.min(Math.max(value, min), max);
}

function iconSvg(name) {
  if (name === 'focus') {
    return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="7.2"/><circle cx="12" cy="12" r="1.6" fill="currentColor" stroke="none"/><path d="M12 2.8v2.6M12 18.6v2.6M2.8 12h2.6M18.6 12h2.6"/></svg>`;
  }
  return '';
}

function statsHtml(stats) {
  return stats
    .map(([label, value], i) => {
      const wide = i === 2 || String(value).replace(/<[^>]+>/g, '').length > 23 ? ' stat-wide' : '';
      return `<div class="stat${wide}"><span class="stat-label">${label}</span><span class="stat-value">${value}</span></div>`;
    })
    .join('');
}

function bodyInfoHtml(body) {
  const au = body.distanceAU ? formatAU(body.distanceAU) : 'Güneş Sistemi’nin merkezi';
  return `
    <div class="info-content swap">
      <div class="info-eyebrow" style="--c:${body.color}"><span class="dot"></span>${body.type}</div>
      <h2 class="info-title">${body.name}</h2>
      <p class="info-sub">${body.latin} · ${au}</p>
      <p class="info-desc">${body.description}</p>
      <div class="stats-grid">${statsHtml(body.stats)}</div>
      <div class="fact">
        <span class="fact-title">Biliyor muydunuz?</span>
        <p>${body.fact}</p>
      </div>
      <div class="info-foot">${iconSvg('focus')}<span>Kamera ${body.name} üzerinde kilitli. Sürükleyerek çevresinde dönebilir, tekerlekle yakınlaşabilirsiniz.</span></div>
    </div>`;
}

function overviewHtml() {
  return `
    <div class="info-content swap">
      <div class="info-eyebrow" style="--c:var(--accent)"><span class="dot"></span>${OVERVIEW.eyebrow}</div>
      <h2 class="info-title">${OVERVIEW.title}</h2>
      <p class="info-sub">${OVERVIEW.subtitle}</p>
      <p class="info-desc">${OVERVIEW.description}</p>
      <div class="stats-grid">${statsHtml(OVERVIEW.stats)}</div>
      <ul class="tips">${OVERVIEW.tips.map((t) => `<li>${t}</li>`).join('')}</ul>
    </div>`;
}

function overlaps(a, b) {
  return a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
}

/**
 * Tüm HTML arayüzünü yönetir: sol menü, sağ/alt bilgi paneli, alt kontrol çubuğu,
 * gezegen etiketleri, yükleme ekranı ve bildirimler.
 */
export class UI {
  constructor(callbacks) {
    this.cb = callbacks;
    this.app = document.getElementById('app');
    this.stage = document.getElementById('stage');
    this.brand = document.querySelector('.brand');
    this.sidebar = document.getElementById('sidebar');
    this.scrim = document.getElementById('scrim');
    this.bodyList = document.getElementById('body-list');
    this.infoPanel = document.getElementById('info-panel');
    this.infoContent = document.getElementById('info-content');
    this.sheetHandle = document.getElementById('sheet-handle');
    this.sheetHint = document.getElementById('sheet-hint');
    this.labelsRoot = document.getElementById('labels');
    this.menuToggle = document.getElementById('menu-toggle');
    this.controlbar = document.getElementById('controlbar');
    this.btnPlay = document.getElementById('btn-play');
    this.btnOrbits = document.getElementById('btn-orbits');
    this.btnLabels = document.getElementById('btn-labels');
    this.btnReset = document.getElementById('btn-reset');
    this.timeReadout = document.getElementById('time-readout');
    this.toastEl = document.getElementById('toast');
    this.loadingEl = document.getElementById('loading');
    this.loadingFill = document.getElementById('loading-fill');
    this.loadingBar = document.getElementById('loading-bar');
    this.loadingStatus = document.getElementById('loading-status');

    this.bodyButtons = new Map();
    this.labelItems = [];
    this._placedRects = [];
    this._labelCandidates = [];
    this._planetScreens = [];
    this._lastTimeText = '';
    this._toastTimer = null;
    this._loading = true;
    this.sidebarOpen = false;
    this.sheetExpanded = false;

    // Yükleme sırasında arka plandaki arayüz etkileşime kapalı olsun
    for (const el of [this.stage, this.brand, this.menuToggle, this.sidebar, this.controlbar]) {
      if (el) el.inert = true;
    }

    this.#buildBodyList();
    this.#bindControls();
    this.updateSidebarA11y();
    this.renderOverview();
  }

  isCompact() {
    return window.innerWidth <= COMPACT_BREAKPOINT;
  }

  #buildBodyList() {
    this.bodyList.innerHTML = '';
    for (const body of BODIES) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'body-item';
      btn.dataset.id = body.id;
      btn.style.setProperty('--c', body.color);
      const isSun = body.id === 'sun';
      const sub = isSun ? 'Anakol Yıldızı' : body.type;
      const au = isSun ? 'Merkez' : formatAU(body.distanceAU);
      btn.setAttribute('aria-label', `${body.name} — ${sub}`);
      btn.innerHTML = `
        <span class="body-swatch" aria-hidden="true"></span>
        <span class="body-meta">
          <span class="body-name">${body.name}</span>
          <span class="body-sub">${sub}</span>
        </span>
        <span class="body-au">${au}</span>`;
      btn.addEventListener('click', () => {
        this.cb.onSelect?.(body.id);
        this.closeSidebar(false);
      });
      this.bodyList.appendChild(btn);
      this.bodyButtons.set(body.id, btn);
    }
  }

  #bindControls() {
    this.btnPlay.addEventListener('click', () => this.cb.onPlayToggle?.());

    this.app.querySelectorAll('.speed').forEach((btn) => {
      btn.addEventListener('click', () => this.cb.onSpeed?.(Number(btn.dataset.speed)));
    });

    this.btnOrbits.addEventListener('click', () => this.cb.onToggleOrbits?.());
    this.btnLabels.addEventListener('click', () => this.cb.onToggleLabels?.());
    this.btnReset.addEventListener('click', () => {
      this.cb.onReset?.();
      this.closeSidebar(false);
    });

    this.menuToggle.addEventListener('click', () => {
      if (this.sidebarOpen) this.closeSidebar(true);
      else this.openSidebar();
    });
    this.scrim.addEventListener('click', () => this.closeSidebar(true));
    this.sheetHandle.addEventListener('click', () => this.setSheetExpanded(!this.sheetExpanded));

    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && this.sidebarOpen) {
        this.closeSidebar(true);
        return;
      }
      if (e.key === 'Tab' && this.sidebarOpen && this.isCompact()) {
        this.#trapSidebarFocus(e);
        return;
      }
      const target = e.target;
      const isButton = target instanceof Element && target.closest('button');
      if (e.code === 'Space' && !isButton && !e.repeat) {
        e.preventDefault();
        this.cb.onPlayToggle?.();
      }
    });

    window.addEventListener('resize', () => this.updateSidebarA11y());
  }

  #trapSidebarFocus(e) {
    const focusables = [...this.sidebar.querySelectorAll('button:not([disabled])')];
    if (focusables.length === 0) return;
    const first = focusables[0];
    const last = focusables[focusables.length - 1];
    const active = document.activeElement;
    if (e.shiftKey) {
      if (active === first || !this.sidebar.contains(active)) {
        e.preventDefault();
        last.focus();
      }
    } else if (active === last || !this.sidebar.contains(active)) {
      e.preventDefault();
      first.focus();
    }
  }

  // ---------- Mobil menü (modal çekmece) ----------

  openSidebar() {
    if (!this.isCompact()) return;
    this.sidebarOpen = true;
    this.updateSidebarA11y();
    // Görünürlük geçişi tamamlandıktan hemen sonra ilk menü öğesine odaklan
    window.setTimeout(() => {
      if (!this.sidebarOpen) return;
      const first = this.sidebar.querySelector('button');
      first?.focus({ preventScroll: true });
    }, 30);
  }

  closeSidebar(restoreFocus = false) {
    if (!this.sidebarOpen) return;
    this.sidebarOpen = false;
    this.updateSidebarA11y();
    if (restoreFocus && this.isCompact()) this.menuToggle.focus({ preventScroll: true });
  }

  updateSidebarA11y() {
    if (this._loading) return;
    const compact = this.isCompact();
    if (!compact) {
      this.sidebarOpen = false;
      this.sidebar.classList.remove('is-open');
      this.scrim.classList.remove('is-visible');
      this.scrim.setAttribute('aria-hidden', 'true');
      this.menuToggle.setAttribute('aria-expanded', 'false');
      this.sidebar.inert = false;
      this.sidebar.removeAttribute('aria-hidden');
      return;
    }
    const open = this.sidebarOpen;
    this.sidebar.classList.toggle('is-open', open);
    this.scrim.classList.toggle('is-visible', open);
    this.scrim.setAttribute('aria-hidden', String(!open));
    this.menuToggle.setAttribute('aria-expanded', String(open));
    this.menuToggle.setAttribute('aria-label', open ? 'Gök cisimleri menüsünü kapat' : 'Gök cisimleri menüsünü aç');
    this.sidebar.inert = !open;
    this.sidebar.setAttribute('aria-hidden', String(!open));
  }

  // ---------- Bilgi paneli ve alt sayfa (bottom sheet) ----------

  setSheetExpanded(expanded) {
    this.sheetExpanded = expanded;
    this.infoPanel.classList.toggle('is-expanded', expanded);
    this.sheetHandle.setAttribute('aria-expanded', String(expanded));
    this.sheetHandle.setAttribute('aria-label', expanded ? 'Bilgi panelini daralt' : 'Bilgi panelini genişlet');
    this.sheetHint.textContent = expanded ? 'Daha az' : 'Daha fazla';
  }

  renderOverview() {
    this.infoContent.innerHTML = overviewHtml();
    this.setSheetExpanded(false);
    this.infoContent.scrollTop = 0;
  }

  renderBody(body) {
    this.infoContent.innerHTML = bodyInfoHtml(body);
    this.setSheetExpanded(false);
    this.infoContent.scrollTop = 0;
  }

  setActive(id) {
    for (const [key, btn] of this.bodyButtons) {
      const active = key === id;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-current', active ? 'true' : 'false');
    }
  }

  // ---------- Etiketler (dekoratif, tıklamayı engellemez) ----------

  initLabels(anchors) {
    this.labelsRoot.innerHTML = '';
    this.labelItems = [];
    for (const anchor of anchors) {
      const el = document.createElement('span');
      el.className = `label${anchor.isMoon ? ' is-moon' : ''}`;
      el.dataset.id = anchor.id;
      el.style.setProperty('--c', anchor.color);
      el.innerHTML = `<span class="label-dot"></span><span>${anchor.name}</span>`;
      this.labelsRoot.appendChild(el);
      const priority = anchor.isMoon ? 30 : (LABEL_PRIORITY[anchor.id] ?? 10);
      this.labelItems.push({ anchor, el, w: 64, h: 20, priority });
    }
    this.measureLabels();
    if (document.fonts?.ready) {
      document.fonts.ready.then(() => this.measureLabels());
    }
  }

  /** Etiket boyutlarını ölçer (font yüklendikten veya yeniden boyutlandırmadan sonra). */
  measureLabels() {
    for (const item of this.labelItems) {
      item.w = item.el.offsetWidth || 64;
      item.h = item.el.offsetHeight || 20;
    }
  }

  collectObstacles() {
    const rects = [];
    const add = (el, pad = 6) => {
      if (!el) return;
      const cs = getComputedStyle(el);
      if (cs.display === 'none' || cs.visibility === 'hidden' || parseFloat(cs.opacity) === 0) return;
      const r = el.getBoundingClientRect();
      if (r.width === 0 || r.height === 0) return;
      rects.push({ left: r.left - pad, right: r.right + pad, top: r.top - pad, bottom: r.bottom + pad });
    };
    add(this.brand, 4);
    add(this.menuToggle, 4);
    add(this.sidebar, 4);
    add(this.infoPanel, 4);
    add(this.controlbar, 4);
    return rects;
  }

  /**
   * Etiketleri ekrana yansıtır.
   *  - Odak modunda yalnızca seçili cisim ve uyduları gösterilir.
   *  - Seçili etiket ekran uzayında gezegenin hemen üstünde (veya sığmazsa altında) durur.
   *  - Genel görünümde etiketler gezegen disklerinin, panellerin, markanın ve
   *    kontrol çubuğunun üzerine binmeyecek şekilde aday konumlara yerleştirilir.
   */
  updateLabels(camera, width, height, selectedId, labelsVisible) {
    const hideAll = () => {
      for (const item of this.labelItems) {
        item.el.classList.add('is-hidden');
        item.el.classList.remove('is-active');
      }
    };
    // Alt bilgi sayfası genişletilmişken kompakt düzende etiketler gizlenir
    if (!labelsVisible || (this.sheetExpanded && window.innerWidth <= COMPACT_BREAKPOINT)) {
      hideAll();
      return;
    }

    const halfH = height / 2;
    const tanHalf = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    const placed = this._placedRects;
    const candidates = this._labelCandidates;
    const planetScreens = this._planetScreens;
    placed.length = 0;
    candidates.length = 0;
    planetScreens.length = 0;

    // Tüm gezegenlerin ekran konumları (etiketlerin diskleri kapatmaması için)
    for (const item of this.labelItems) {
      const a = item.anchor;
      if (a.isMoon) continue;
      a.group.getWorldPosition(_v);
      const dist = _v.distanceTo(camera.position);
      _v.project(camera);
      if (!(_v.z > -1 && _v.z < 1)) continue;
      planetScreens.push({
        id: a.id,
        x: (_v.x * 0.5 + 0.5) * width,
        y: (-_v.y * 0.5 + 0.5) * height,
        r: (a.radius / Math.max(dist, 0.01)) * (halfH / tanHalf),
      });
    }

    const obstacles = this.collectObstacles();

    for (const item of this.labelItems) {
      const a = item.anchor;
      if (selectedId) {
        const relevant = a.id === selectedId || a.parentId === selectedId;
        if (!relevant) {
          item.el.classList.add('is-hidden');
          continue;
        }
      } else if (a.isMoon) {
        item.el.classList.add('is-hidden');
        continue;
      }

      a.group.getWorldPosition(_v);
      const dist = _v.distanceTo(camera.position);
      _v.project(camera);
      if (!(_v.z > -1 && _v.z < 1 && _v.x > -1.3 && _v.x < 1.3 && _v.y > -1.3 && _v.y < 1.3)) {
        item.el.classList.add('is-hidden');
        continue;
      }
      const sx = (_v.x * 0.5 + 0.5) * width;
      const sy = (-_v.y * 0.5 + 0.5) * height;
      const rpx = (a.radius / Math.max(dist, 0.01)) * (halfH / tanHalf);
      const isSelected = !a.isMoon && a.id === selectedId;
      candidates.push({
        item,
        anchor: a,
        sx,
        sy,
        rpx,
        isSelected,
        isMoon: Boolean(a.isMoon),
        priority: isSelected ? 0 : item.priority,
      });
    }

    candidates.sort((a, b) => a.priority - b.priority);

    const blocked = (rect) => {
      if (rect.top < 4 || rect.bottom > height - 6 || rect.left < 4 || rect.right > width - 4) return true;
      for (const r of placed) if (overlaps(rect, r)) return true;
      for (const r of obstacles) if (overlaps(rect, r)) return true;
      return false;
    };
    const hitsCircle = (rect, cx, cy, radius) => {
      const nx = clamp(cx, rect.left, rect.right);
      const ny = clamp(cy, rect.top, rect.bottom);
      const dx = cx - nx;
      const dy = cy - ny;
      return dx * dx + dy * dy < radius * radius;
    };

    for (const c of candidates) {
      const { item, anchor, sx, sy, rpx, isSelected, isMoon } = c;
      const w = item.w || 64;
      const h = item.h || 20;
      let finalX = sx;
      let finalY = sy - rpx - 10;
      let ok = false;

      if (isSelected) {
        // Seçili etiket her zaman görünür: önce gezegenin üstü, marka/menü veya
        // ekran sınırıyla çakışırsa altı, o da olmazsa güvenli alana kenetlenir.
        const x = clamp(sx, w / 2 + 8, width - w / 2 - 8);
        const aboveY = sy - rpx - 12;
        const belowY = sy + rpx + 12 + h;
        const aboveRect = { left: x - w / 2 - 3, right: x + w / 2 + 3, top: aboveY - h - 2, bottom: aboveY + 2 };
        const belowRect = { left: x - w / 2 - 3, right: x + w / 2 + 3, top: belowY - h - 2, bottom: belowY + 2 };
        const inBounds = (r) => r.top >= 4 && r.bottom <= height - 6 && r.left >= 4 && r.right <= width - 4;
        const hitsObstacle = (r) => obstacles.some((o) => overlaps(r, o));
        finalX = x;
        if (inBounds(aboveRect) && !hitsObstacle(aboveRect)) {
          finalY = aboveY;
        } else if (inBounds(belowRect) && !hitsObstacle(belowRect)) {
          finalY = belowY;
        } else {
          finalY = clamp(aboveY, 6 + h, height - 8);
        }
        ok = true;
      } else if (isMoon) {
        const parent = planetScreens.find((p) => p.id === anchor.parentId);
        const positions = [
          [sx, sy - rpx - 8],
          [sx, sy - rpx - 8 - (h + 4)],
          [sx + rpx + 12 + w / 2, sy - rpx * 0.4],
          [sx - rpx - 12 - w / 2, sy - rpx * 0.4],
          [sx, sy + rpx + 10 + h],
        ];
        for (const [x, y] of positions) {
          const rect = { left: x - w / 2 - 3, right: x + w / 2 + 3, top: y - h - 2, bottom: y + 2 };
          if (blocked(rect)) continue;
          if (parent && hitsCircle(rect, parent.x, parent.y, parent.r + 6)) continue;
          finalX = x;
          finalY = y;
          ok = true;
          break;
        }
        if (!ok) {
          item.el.classList.add('is-hidden');
          continue;
        }
      } else {
        const gap = 9;
        const baseY = sy - rpx - gap;
        const dy1 = h + 4;
        const dx1 = w * 0.55 + 8;
        const dx2 = w * 0.95 + 12;
        const offsets = [
          [0, 0],
          [0, -dy1],
          [0, -2 * dy1],
          [0, -3 * dy1],
          [0, h + 6],
          [0, 2 * (h + 6)],
          [-dx1, 0],
          [dx1, 0],
          [-dx1, -dy1],
          [dx1, -dy1],
          [-dx1, h + 6],
          [dx1, h + 6],
          [-dx2, 0],
          [dx2, 0],
        ];
        for (const [dx, dy] of offsets) {
          const x = clamp(sx + dx, w / 2 + 4, width - w / 2 - 4);
          const y = baseY + dy;
          const rect = { left: x - w / 2 - 3, right: x + w / 2 + 3, top: y - h - 2, bottom: y + 2 };
          if (blocked(rect)) continue;
          let coversPlanet = false;
          for (const p of planetScreens) {
            if (p.id === anchor.id) continue;
            if (hitsCircle(rect, p.x, p.y, p.r + 2)) {
              coversPlanet = true;
              break;
            }
          }
          if (coversPlanet) continue;
          finalX = x;
          finalY = y;
          ok = true;
          break;
        }
        if (!ok) {
          item.el.classList.add('is-hidden');
          continue;
        }
      }

      if (!ok) {
        item.el.classList.add('is-hidden');
        continue;
      }
      placed.push({ left: finalX - w / 2 - 3, right: finalX + w / 2 + 3, top: finalY - h - 2, bottom: finalY + 2 });
      item.el.style.transform = `translate3d(${finalX.toFixed(1)}px, ${finalY.toFixed(1)}px, 0) translate(-50%, -100%)`;
      item.el.classList.remove('is-hidden');
      item.el.classList.toggle('is-active', isSelected);
    }

    // Gizlenen etiketlerde aktif vurgu sınıfı birikmesin
    for (const item of this.labelItems) {
      if (item.el.classList.contains('is-hidden')) item.el.classList.remove('is-active');
    }
  }

  // ---------- Kontroller ----------

  setPlaying(playing) {
    this.btnPlay.classList.toggle('is-paused', !playing);
    this.btnPlay.setAttribute('aria-label', playing ? 'Simülasyonu duraklat' : 'Simülasyonu devam ettir');
  }

  setSpeed(speed) {
    this.app.querySelectorAll('.speed').forEach((btn) => {
      const active = Number(btn.dataset.speed) === speed;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', String(active));
    });
  }

  setOrbits(on) {
    this.btnOrbits.classList.toggle('is-on', on);
    this.btnOrbits.setAttribute('aria-pressed', String(on));
  }

  setLabels(on) {
    this.btnLabels.classList.toggle('is-on', on);
    this.btnLabels.setAttribute('aria-pressed', String(on));
  }

  setTime(simTime) {
    const years = simTime / YEAR_SECONDS;
    const text = `${years.toLocaleString('tr-TR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })} yıl`;
    if (text !== this._lastTimeText) {
      this._lastTimeText = text;
      this.timeReadout.textContent = text;
      this.timeReadout.title = `Simülasyonda geçen süre: ${years.toLocaleString('tr-TR', { maximumFractionDigits: 2 })} Dünya yılı`;
    }
  }

  // ---------- Yükleme ve bildirimler ----------

  setLoadingProgress(loaded, total) {
    const pct = Math.round((loaded / total) * 100);
    if (this.loadingFill) this.loadingFill.style.width = `${pct}%`;
    if (this.loadingBar) {
      this.loadingBar.setAttribute('aria-valuenow', String(pct));
      this.loadingBar.setAttribute('aria-valuetext', `%${pct}`);
    }
    if (this.loadingStatus) this.loadingStatus.textContent = `Dokular yükleniyor… %${pct} · ${loaded} / ${total}`;
  }

  hideLoading() {
    if (!this.loadingEl) return;
    this.loadingEl.classList.add('is-done');
    window.setTimeout(() => this.loadingEl?.remove(), 1100);
    this._loading = false;
    for (const el of [this.stage, this.brand, this.menuToggle, this.sidebar, this.controlbar]) {
      if (el) el.inert = false;
    }
    this.app.classList.remove('is-loading');
    this.updateSidebarA11y();
  }

  showFatal(message) {
    if (!this.loadingEl) return;
    this._loading = false;
    const inner = this.loadingEl.querySelector('.loading-inner');
    if (inner) {
      inner.innerHTML = `
        <p class="loading-title">SOLARİS</p>
        <p class="loading-sub" style="margin-top:14px;max-width:360px;line-height:1.6;letter-spacing:.04em;text-transform:none">${message}</p>`;
    }
  }

  showToast(message, duration = 3600) {
    if (!this.toastEl) return;
    this.toastEl.textContent = message;
    this.toastEl.classList.add('is-visible');
    window.clearTimeout(this._toastTimer);
    this._toastTimer = window.setTimeout(() => this.toastEl.classList.remove('is-visible'), duration);
  }
}
