import * as THREE from 'three';
import { MENU_BODIES, OVERVIEW, YEAR_SECONDS } from '../data/solarSystem.js';

const _v = new THREE.Vector3();

const COMPACT_BREAKPOINT = 1100;
const SHEET_STATES = ['min', 'half', 'full'];
const SHEET_LABELS = {
  min: 'Bilgi panelini aç',
  half: 'Bilgi panelini tam genişlet',
  full: 'Bilgi panelini küçült',
};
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

/** Hız etiketi: 1× altındaki değerler iki ondalıkla (0.25×, 0.50×), diğerleri tam sayı. */
function formatSpeed(speed) {
  return `${speed < 1 ? speed.toFixed(2) : speed}×`;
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
  const isMoon = Boolean(body.parentId);
  const au = isMoon
    ? `${body.parentName} uydusu`
    : body.distanceAU
      ? formatAU(body.distanceAU)
      : 'Güneş Sistemi’nin merkezi';
  return `
    <div class="info-content swap">
      <div class="info-eyebrow" style="--c:${body.color}"><span class="dot"></span>${body.type}</div>
      <h2 class="info-title">${body.name}</h2>
      <p class="info-sub"><span class="info-latin">${body.latin}</span><span class="info-sep"> · </span><span class="info-au">${au}</span></p>
      <p class="info-desc">${body.description}</p>
      <div class="stats-grid stats-body">${statsHtml(body.stats)}</div>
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
      <p class="info-sub info-sub-overview">${OVERVIEW.subtitle}</p>
      <p class="info-desc">${OVERVIEW.description}</p>
      <div class="stats-grid stats-overview">${statsHtml(OVERVIEW.stats)}</div>
      <ul class="tips">${OVERVIEW.tips.map((t) => `<li>${t}</li>`).join('')}</ul>
    </div>`;
}

function overlaps(a, b) {
  return a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
}

/**
 * Tüm HTML arayüzünü yönetir: sol menü, bilgi paneli / mobil alt sayfa,
 * kontrol çubuğu, gezegen etiketleri, sinematik mod, yükleme ekranı ve bildirimler.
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
    this.sheetHeader = document.getElementById('sheet-header');
    this.sheetHandle = document.getElementById('sheet-handle');
    this.sheetTitle = document.getElementById('sheet-title');
    this.sheetClose = document.getElementById('sheet-close');
    this.labelsRoot = document.getElementById('labels');
    this.menuToggle = document.getElementById('menu-toggle');
    this.controlbar = document.getElementById('controlbar');
    this.btnPlay = document.getElementById('btn-play');
    this.btnOrbits = document.getElementById('btn-orbits');
    this.btnLabels = document.getElementById('btn-labels');
    this.btnReset = document.getElementById('btn-reset');
    this.timeReadout = document.getElementById('time-readout');
    this.btnSpeed = document.getElementById('btn-speed');
    this.speedLabel = document.getElementById('speed-label');
    this.btnSettings = document.getElementById('btn-settings');
    this.mobileSettings = document.getElementById('mobile-settings');
    this.mBtnOrbits = document.getElementById('m-btn-orbits');
    this.mBtnLabels = document.getElementById('m-btn-labels');
    this.btnCinematic = document.getElementById('btn-cinematic');
    this.btnExitCinematic = document.getElementById('btn-exit-cinematic');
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
    this.sheetState = 'min';
    this.sheetExpanded = false;
    this.sheetMetrics = { min: 56, half: 320, full: 640 };
    this._sheetDrag = null;
    this._suppressSheetClick = false;
    this._popover = null;
    this.cinematic = false;

    // Yükleme sırasında arka plandaki arayüz etkileşime kapalı olsun
    for (const el of [this.stage, this.brand, this.menuToggle, this.btnCinematic, this.sidebar, this.controlbar]) {
      if (el) el.inert = true;
    }

    this.#buildBodyList();
    this.#bindControls();
    this.#bindSheet();
    this.#bindPopovers();
    this.applySheetMetrics();
    this.updateSidebarA11y();
    this.renderOverview();
    if (document.fonts?.ready) {
      document.fonts.ready.then(() => {
        this.applySheetMetrics();
        this.measureLabels();
      });
    }
  }

  isCompact() {
    return window.innerWidth <= COMPACT_BREAKPOINT;
  }

  /** Kısa yatay telefon düzeni: alt sayfa ve kontrol çubuğu aynı satırda, iki kademe. */
  isLandscapeCompact() {
    return this.isCompact() && window.innerWidth > window.innerHeight && window.innerWidth >= 640;
  }

  #buildBodyList() {
    this.bodyList.innerHTML = '';
    for (const body of MENU_BODIES) {
      const isMoon = Boolean(body.parentId);
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `body-item${isMoon ? ' is-moon' : ''}`;
      btn.dataset.id = body.id;
      btn.style.setProperty('--c', body.color ?? body.tint ?? '#cccccc');
      const isSun = body.id === 'sun';
      const sub = isSun ? 'Anakol Yıldızı' : isMoon ? `${body.parentName} uydusu` : body.type;
      const au = isSun ? 'Merkez' : isMoon ? (body.orbitKm ?? '') : formatAU(body.distanceAU);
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
      btn.addEventListener('click', () => {
        this.cb.onSpeed?.(Number(btn.dataset.speed));
        this.closePopovers();
      });
    });

    this.btnOrbits.addEventListener('click', () => this.cb.onToggleOrbits?.());
    this.btnLabels.addEventListener('click', () => this.cb.onToggleLabels?.());
    this.mBtnOrbits.addEventListener('click', () => this.cb.onToggleOrbits?.());
    this.mBtnLabels.addEventListener('click', () => this.cb.onToggleLabels?.());

    this.btnReset.addEventListener('click', () => {
      this.cb.onReset?.();
      this.closeSidebar(false);
      this.closePopovers();
    });

    this.menuToggle.addEventListener('click', () => {
      if (this.sidebarOpen) this.closeSidebar(true);
      else this.openSidebar();
    });
    this.scrim.addEventListener('click', () => this.closeSidebar(true));

    this.btnSpeed.addEventListener('click', () => this.togglePopover('speed'));
    this.btnSettings.addEventListener('click', () => this.togglePopover('settings'));

    this.btnCinematic.addEventListener('click', () => this.setCinematic(true));
    this.btnExitCinematic.addEventListener('click', () => this.setCinematic(false));

    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        if (this.cinematic) {
          this.setCinematic(false);
          return;
        }
        if (this.sidebarOpen) {
          this.closeSidebar(true);
          return;
        }
        if (this._popover) {
          const opener = this._popover === 'speed' ? this.btnSpeed : this.btnSettings;
          this.closePopovers();
          opener.focus({ preventScroll: true });
          return;
        }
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

    window.addEventListener('resize', () => {
      this.closePopovers();
      this.updateSidebarA11y();
      this.applySheetMetrics();
    });
  }

  #bindPopovers() {
    // Popover dışına yapılan her dokunuş/tıklama açık menüleri kapatır
    document.addEventListener(
      'pointerdown',
      (e) => {
        if (this._popover && !this.controlbar.contains(e.target)) this.closePopovers();
      },
      true,
    );
  }

  #bindSheet() {
    const header = this.sheetHeader;

    header.addEventListener('pointerdown', (e) => {
      if (!this.isCompact() || this.cinematic) return;
      if (e.target instanceof Element && e.target.closest('#sheet-close')) return;
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      if (this._sheetDrag) return;
      this.closePopovers();
      this._sheetDrag = {
        id: e.pointerId,
        startY: e.clientY,
        startHeight: this.infoPanel.getBoundingClientRect().height,
        lastY: e.clientY,
        lastT: performance.now(),
        velocity: 0,
        moved: false,
        startedOnButton: Boolean(e.target instanceof Element && e.target.closest('button')),
      };
      header.setPointerCapture?.(e.pointerId);
    });

    header.addEventListener('pointermove', (e) => {
      const d = this._sheetDrag;
      if (!d || d.id !== e.pointerId) return;
      const dy = e.clientY - d.startY;
      if (!d.moved && Math.abs(dy) < 6) return;
      if (!d.moved) {
        d.moved = true;
        this.infoPanel.classList.add('is-dragging');
      }
      const now = performance.now();
      const dt = Math.max(1, now - d.lastT);
      d.velocity = (e.clientY - d.lastY) / dt;
      d.lastY = e.clientY;
      d.lastT = now;

      const m = this.sheetMetrics;
      const height = clamp(d.startHeight - dy, m.min, m.full);
      this.infoPanel.style.height = `${height}px`;

      const landscape = this.isLandscapeCompact();
      const mid1 = landscape ? (m.min + m.full) / 2 : (m.min + m.half) / 2;
      const mid2 = (m.half + m.full) / 2;
      const visual = height < mid1 ? 'min' : landscape ? 'full' : height < mid2 ? 'half' : 'full';
      if (this.infoPanel.dataset.sheet !== visual) {
        this.infoPanel.dataset.sheet = visual;
        this.#applySheetAria(visual);
      }
    });

    const finish = (e) => {
      const d = this._sheetDrag;
      if (!d || d.id !== e.pointerId) return;
      this._sheetDrag = null;
      header.releasePointerCapture?.(e.pointerId);

      if (!d.moved) {
        // Dokunma/tıklama: pointer capture nedeniyle click olayı butona ulaşmayabilir,
        // bu yüzden aç/kapa döngüsünü burada tetikleyip olası yerel click'i bastırırız.
        if (e.type === 'pointerup') {
          this._suppressSheetClick = true;
          window.setTimeout(() => {
            this._suppressSheetClick = false;
          }, 80);
          this.cycleSheet();
        }
        return;
      }

      this._suppressSheetClick = true;
      window.setTimeout(() => {
        this._suppressSheetClick = false;
      }, 80);

      const m = this.sheetMetrics;
      const current = this.infoPanel.getBoundingClientRect().height;
      const bias = clamp(d.velocity * 140, -120, 120);
      const effective = current - bias;
      const landscape = this.isLandscapeCompact();
      const mid1 = landscape ? (m.min + m.full) / 2 : (m.min + m.half) / 2;
      const mid2 = (m.half + m.full) / 2;
      const target = effective < mid1 ? 'min' : landscape ? 'full' : effective < mid2 ? 'half' : 'full';
      this.setSheetState(target);
    };

    header.addEventListener('pointerup', finish);
    header.addEventListener('pointercancel', finish);

    this.sheetHandle.addEventListener('click', () => {
      if (this._suppressSheetClick) return;
      this.cycleSheet();
    });
    this.sheetClose.addEventListener('click', () => this.setSheetState('min'));
  }

  #applySheetAria(state) {
    const expanded = state !== 'min';
    this.sheetHandle.setAttribute('aria-expanded', String(expanded));
    this.sheetHandle.setAttribute('aria-label', SHEET_LABELS[state]);
    this.sheetClose.hidden = state === 'min';
    this.sheetClose.setAttribute('aria-hidden', String(state === 'min'));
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

  // ---------- Popover menüleri (mobil) ----------

  togglePopover(name) {
    if (!this.isCompact()) return;
    const next = this._popover === name ? null : name;
    if (next) this.setSheetState('min');
    this._popover = next;
    this.controlbar.classList.toggle('speed-open', next === 'speed');
    this.controlbar.classList.toggle('settings-open', next === 'settings');
    this.btnSpeed.setAttribute('aria-expanded', String(next === 'speed'));
    this.btnSettings.setAttribute('aria-expanded', String(next === 'settings'));
  }

  closePopovers() {
    if (!this._popover) return;
    this._popover = null;
    this.controlbar.classList.remove('speed-open', 'settings-open');
    this.btnSpeed.setAttribute('aria-expanded', 'false');
    this.btnSettings.setAttribute('aria-expanded', 'false');
  }

  // ---------- Sinematik mod (mobil) ----------

  setCinematic(active) {
    if (active && !this.isCompact()) return;
    if (this.cinematic === active) return;
    this.cinematic = active;
    this.closePopovers();
    if (active) {
      this.closeSidebar(false);
      this.setSheetState('min');
    }
    this.app.classList.toggle('is-cinematic', active);
    this.btnCinematic.setAttribute('aria-pressed', String(active));
    this.btnExitCinematic.setAttribute('aria-hidden', String(!active));
    this.cb.onCinematicChange?.(active);
  }

  // ---------- Mobil menü (modal çekmece) ----------

  openSidebar() {
    if (!this.isCompact()) return;
    this.closePopovers();
    this.sidebarOpen = true;
    this.updateSidebarA11y();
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
      this.app.classList.remove('menu-open');
      this.sidebar.classList.remove('is-open');
      this.scrim.classList.remove('is-visible');
      this.scrim.setAttribute('aria-hidden', 'true');
      this.menuToggle.setAttribute('aria-expanded', 'false');
      this.sidebar.inert = false;
      this.sidebar.removeAttribute('aria-hidden');
      if (this.cinematic) {
        this.cinematic = false;
        this.app.classList.remove('is-cinematic');
        this.btnCinematic.setAttribute('aria-pressed', 'false');
        this.btnExitCinematic.setAttribute('aria-hidden', 'true');
        this.cb.onCinematicChange?.(false);
      }
      return;
    }
    const open = this.sidebarOpen;
    this.app.classList.toggle('menu-open', open);
    this.sidebar.classList.toggle('is-open', open);
    this.scrim.classList.toggle('is-visible', open);
    this.scrim.setAttribute('aria-hidden', String(!open));
    this.menuToggle.setAttribute('aria-expanded', String(open));
    this.menuToggle.setAttribute('aria-label', open ? 'Gök cisimleri menüsünü kapat' : 'Gök cisimleri menüsünü aç');
    this.sidebar.inert = !open;
    this.sidebar.setAttribute('aria-hidden', String(!open));
  }

  // ---------- Alt sayfa (bottom sheet) ----------

  getSafeInset(varName) {
    const value = getComputedStyle(document.documentElement).getPropertyValue(varName);
    return parseFloat(value) || 0;
  }

  /**
   * Yarım ve geniş kademelerin doğal (içerik kadar) yüksekliğini ölçer.
   * Ölçüm senkron ve görünmezdir: panel geçici olarak auto yüksekliğe alınır,
   * kademe stiline göre içerik yüksekliği okunur ve önceki durum geri yüklenir.
   */
  measureSheetNatural() {
    const panel = this.infoPanel;
    if (!panel || !this.isCompact()) return { half: 320, full: 640 };
    const prevState = panel.dataset.sheet;
    const prevHeight = panel.style.height;
    const prevTransition = panel.style.transition;
    panel.style.transition = 'none';
    panel.style.height = 'auto';
    const border = panel.offsetHeight - panel.clientHeight;
    const headerH = this.sheetHeader.getBoundingClientRect().height;
    panel.dataset.sheet = 'half';
    const half = Math.ceil(headerH + this.infoContent.scrollHeight + border);
    panel.dataset.sheet = 'full';
    const full = Math.ceil(headerH + this.infoContent.scrollHeight + border);
    panel.dataset.sheet = prevState;
    panel.style.height = prevHeight;
    panel.style.transition = prevTransition;
    return { half, full };
  }

  computeSheetMetrics() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    const safeBottom = this.getSafeInset('--safe-bottom');
    const safeTop = this.getSafeInset('--safe-top');
    const landscape = w > h && w >= 640;
    const min = 56;
    const topMargin = Math.max(60, safeTop + 52);
    // Yatay düzende sayfa ve kontrol çubuğu aynı satırdadır (alt boşluk 8px)
    const sheetBottomOffset = (landscape ? 8 : 56) + safeBottom;
    const maxFull = Math.max(min + 160, Math.round(h - sheetBottomOffset - topMargin));
    const natural = this.measureSheetNatural();
    const full = Math.max(min + 120, Math.min(natural.full, maxFull));
    let half = Math.min(natural.half, Math.round(maxFull * 0.6));
    half = Math.min(half, full - 60);
    half = Math.max(half, min + 60);
    return { min, half, full };
  }

  applySheetMetrics() {
    const m = this.computeSheetMetrics();
    this.sheetMetrics = m;
    this.infoPanel.style.setProperty('--sheet-min', `${m.min}px`);
    this.infoPanel.style.setProperty('--sheet-half', `${m.half}px`);
    this.infoPanel.style.setProperty('--sheet-full', `${m.full}px`);
  }

  setSheetState(state) {
    if (!SHEET_STATES.includes(state)) state = 'min';
    if (state === 'half' && this.isLandscapeCompact()) state = 'full';
    this.sheetState = state;
    this.sheetExpanded = state !== 'min';
    if (!this.isCompact()) return;
    this.infoPanel.classList.remove('is-dragging');
    this.infoPanel.dataset.sheet = state;
    this.infoPanel.style.height = '';
    this.#applySheetAria(state);
    if (state === 'full') this.infoContent.scrollTop = 0;
  }

  cycleSheet() {
    if (!this.isCompact() || this.cinematic) return;
    const landscape = this.isLandscapeCompact();
    const next = landscape
      ? this.sheetState === 'min'
        ? 'full'
        : 'min'
      : this.sheetState === 'min'
        ? 'half'
        : this.sheetState === 'half'
          ? 'full'
          : 'min';
    this.setSheetState(next);
  }

  renderOverview() {
    this.infoContent.innerHTML = overviewHtml();
    this.sheetTitle.textContent = OVERVIEW.title;
    this.infoContent.scrollTop = 0;
    if (this.isCompact()) this.applySheetMetrics();
    this.setSheetState('min');
  }

  renderBody(body) {
    this.infoContent.innerHTML = bodyInfoHtml(body);
    this.sheetTitle.textContent = body.name;
    this.infoContent.scrollTop = 0;
    if (this.isCompact()) this.applySheetMetrics();
    this.setSheetState('min');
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
    add(this.btnCinematic, 4);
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
    // Alt sayfa açıkken veya sinematik modda kompakt düzende etiketler gizlenir
    if (!labelsVisible || this.cinematic || (this.sheetExpanded && window.innerWidth <= COMPACT_BREAKPOINT)) {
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
      // Kompakt düzende uydu etiketleri yalnızca uydunun kendisi seçiliyken gösterilir
      // (gezegen halkalarıyla çakışmayı önler); masaüstünde ebeveyn seçilince görünür.
      if (a.isMoon && width <= COMPACT_BREAKPOINT && a.id !== selectedId) {
        item.el.classList.add('is-hidden');
        continue;
      }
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
      const isSelected = a.id === selectedId;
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
    const label = formatSpeed(speed);
    this.speedLabel.textContent = label;
    this.btnSpeed.setAttribute('aria-label', `Simülasyon hızı: ${label}`);
  }

  setOrbits(on) {
    for (const btn of [this.btnOrbits, this.mBtnOrbits]) {
      btn.classList.toggle('is-on', on);
      btn.setAttribute('aria-pressed', String(on));
    }
  }

  setLabels(on) {
    for (const btn of [this.btnLabels, this.mBtnLabels]) {
      btn.classList.toggle('is-on', on);
      btn.setAttribute('aria-pressed', String(on));
    }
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
    for (const el of [this.stage, this.brand, this.menuToggle, this.btnCinematic, this.sidebar, this.controlbar]) {
      if (el) el.inert = false;
    }
    this.app.classList.remove('is-loading');
    this.applySheetMetrics();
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
