/**
 * Görsel ve işlevsel regresyon testi (geliştirme aracı).
 * Ön koşul: `npm run dev` çalışıyor olmalı.
 * Kullanım: npm run test:visual
 *
 * Her senaryo gerçek assertion'larla doğrulanır; herhangi bir kontrol başarısız
 * olursa veya tarayıcı konsolunda hata/uyarı görülürse süreç 1 koduyla çıkar.
 * Ekran görüntüleri assets-src/shots/ klasörüne yazılır.
 */
import { chromium } from 'playwright-core';
import { mkdir } from 'node:fs/promises';

const OUT = 'assets-src/shots';
await mkdir(OUT, { recursive: true });

const CHROME = process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const URL = process.env.SOLARIS_URL || 'http://127.0.0.1:5173/?test=1';
const BODY_NAMES = {
  sun: 'Güneş',
  mercury: 'Merkür',
  venus: 'Venüs',
  earth: 'Dünya',
  mars: 'Mars',
  jupiter: 'Jüpiter',
  saturn: 'Satürn',
  uranus: 'Uranüs',
  neptune: 'Neptün',
};

let failed = 0;
let passed = 0;
function check(name, condition, detail = '') {
  if (condition) {
    passed += 1;
  } else {
    failed += 1;
    console.log(`  ✗ ${name}${detail ? ' — ' + detail : ''}`);
  }
}

const browser = await chromium.launch({
  executablePath: CHROME,
  headless: true,
  args: ['--ignore-gpu-blocklist', '--enable-webgl', '--use-angle=default', '--enable-unsafe-swiftshader'],
});

async function open(viewport, extra = {}) {
  const ctx = await browser.newContext({
    viewport,
    deviceScaleFactor: extra.dpr ?? 1,
    isMobile: !!extra.mobile,
    hasTouch: !!extra.mobile,
  });
  const page = await ctx.newPage();
  const logs = [];
  const badRequests = [];
  page.on('console', (m) => {
    if (m.type() === 'error' || m.type() === 'warning') logs.push(`[${m.type()}] ${m.text()}`);
  });
  page.on('pageerror', (e) => logs.push(`[pageerror] ${e.message}`));
  page.on('response', (r) => {
    if (r.status() >= 400) badRequests.push(`${r.status()} ${r.url()}`);
  });
  page.on('requestfailed', (r) => badRequests.push(`FAILED ${r.url()}`));
  await page.goto(URL, { waitUntil: 'load' });
  await page.waitForFunction(() => window.__solaris && !document.getElementById('loading'), null, { timeout: 60000 });
  await page.waitForTimeout(900);
  return { ctx, page, logs, badRequests };
}

async function waitFollow(page) {
  await page.waitForFunction(() => window.__solaris.cam.mode === 'follow', null, { timeout: 9000 });
  await page.waitForTimeout(120);
}

async function waitFree(page) {
  await page.waitForFunction(() => window.__solaris.cam.mode === 'free' && window.__solaris.getState().selectedId === null, null, {
    timeout: 9000,
  });
  await page.waitForTimeout(120);
}

/** Seçili gezegene olan kamera mesafesinin beklenen odak mesafesine oranı. */
async function focusDistanceRatio(page, id) {
  return page.evaluate((bodyId) => {
    const s = window.__solaris;
    const body = s.solar.getBody(bodyId);
    const V = s.sceneManager.camera.position.constructor;
    const p = body.group.getWorldPosition(new V());
    const d = s.sceneManager.camera.position.distanceTo(p);
    return d / s.cam.computeFocusDistance(body);
  }, id);
}

/** Görünür etiketlerin dikdörtgenleri ve çakışma ölçümleri. */
async function labelReport(page) {
  return page.evaluate(() => {
    const labels = [...document.querySelectorAll('.label:not(.is-hidden)')].map((el) => {
      const r = el.getBoundingClientRect();
      return { id: el.dataset.id, text: el.textContent.trim(), left: r.left, top: r.top, right: r.right, bottom: r.bottom };
    });
    const rect = (sel) => {
      const el = document.querySelector(sel);
      if (!el) return null;
      const cs = getComputedStyle(el);
      if (cs.display === 'none' || cs.visibility === 'hidden') return null;
      const r = el.getBoundingClientRect();
      return { left: r.left, top: r.top, right: r.right, bottom: r.bottom };
    };
    return {
      labels,
      brand: rect('.brand'),
      menu: rect('#menu-toggle'),
      sidebar: rect('#sidebar'),
      info: rect('#info-panel'),
      bar: rect('#controlbar'),
      width: window.innerWidth,
      height: window.innerHeight,
    };
  });
}

const overlap = (a, b) => a.left < b.right - 0.5 && a.right > b.left + 0.5 && a.top < b.bottom - 0.5 && a.bottom > b.top + 0.5;

// =====================================================================
// MASAÜSTÜ
// =====================================================================
async function desktop() {
  console.log('\n— Masaüstü 1440×900 —');
  const { ctx, page, logs, badRequests } = await open({ width: 1440, height: 900 });

  const overview = await page.evaluate(() => ({
    title: document.querySelector('.info-title')?.textContent,
    stats: document.querySelectorAll('.stat').length,
    labels: document.querySelectorAll('.label:not(.is-hidden)').length,
    h1: document.querySelector('h1')?.textContent,
    main: document.querySelectorAll('main').length,
    h1BeforeMain: Boolean(
      document.querySelector('h1')?.compareDocumentPosition(document.querySelector('main')) & Node.DOCUMENT_POSITION_FOLLOWING,
    ),
    sidebarInert: document.getElementById('sidebar').inert,
  }));
  check('Genel görünüm başlığı', overview.title === 'Güneş Sistemi');
  check('Genel görünüm 6 istatistik', overview.stats === 6);
  check('Genel görünümde en az 8 etiket görünür', overview.labels >= 8, `görünen=${overview.labels}`);
  check('Kalıcı h1 marka başlığı var', overview.h1 === 'SOLARİS');
  check('main landmark var', overview.main === 1);
  check("h1 DOM'da main'den önce gelir", overview.h1BeforeMain === true);
  check('Masaüstünde sidebar inert değil', overview.sidebarInert === false);

  // Etiketler birbirleriyle ve panellerle çakışmamalı
  const lr = await labelReport(page);
  let labelOverlaps = 0;
  for (let i = 0; i < lr.labels.length; i++) {
    for (let j = i + 1; j < lr.labels.length; j++) {
      if (overlap(lr.labels[i], lr.labels[j])) labelOverlaps += 1;
    }
  }
  check('Genel görünümde etiket-etiket çakışması yok', labelOverlaps === 0, `çakışma=${labelOverlaps}`);
  let obstacleHits = 0;
  for (const l of lr.labels) {
    for (const key of ['brand', 'sidebar', 'info', 'bar']) {
      if (lr[key] && overlap(l, lr[key])) obstacleHits += 1;
    }
  }
  check('Etiketler panel/marka/kontrol çubuğuyla çakışmıyor', obstacleHits === 0, `çakışma=${obstacleHits}`);
  const labelPointer = await page.evaluate(() => getComputedStyle(document.querySelector('.label')).pointerEvents);
  check('Etiketler tıklamayı engellemiyor (pointer-events: none)', labelPointer === 'none');
  await page.screenshot({ path: `${OUT}/desktop-overview.png` });

  // Tüm gök cisimleri: seçim, bilgi paneli, odak mesafesi, etiket filtresi
  for (const id of Object.keys(BODY_NAMES)) {
    await page.click(`#body-list button[data-id="${id}"]`);
    await waitFollow(page);
    const info = await page.evaluate(() => {
      const fact = document.querySelector('.fact');
      return {
        title: document.querySelector('.info-title')?.textContent,
        selectedId: window.__solaris.getState().selectedId,
        stats: document.querySelectorAll('.stat').length,
        factText: fact?.textContent.trim().length ?? 0,
        factVisible: fact ? getComputedStyle(fact).display !== 'none' && fact.getBoundingClientRect().height > 0 : false,
        activeItem: document.querySelector('.body-item.is-active')?.dataset.id,
        labels: [...document.querySelectorAll('.label:not(.is-hidden)')].map((el) => el.dataset.id),
      };
    });
    check(`${id}: seçim`, info.selectedId === id && info.activeItem === id);
    check(`${id}: bilgi paneli`, info.title === BODY_NAMES[id] && info.stats === 6 && info.factText > 20 && info.factVisible);
    const ratio = await focusDistanceRatio(page, id);
    check(`${id}: odak mesafesi doğru`, Math.abs(ratio - 1) < 0.03, `oran=${ratio.toFixed(3)}`);
    const others = info.labels.filter((x) => x !== id && !['moon', 'io', 'europa', 'ganymede', 'callisto', 'titan', 'enceladus', 'triton'].includes(x));
    check(`${id}: odakta başka gezegen etiketi yok`, others.length === 0, `fazla=${others.join(',')}`);
    if (id === 'saturn') {
      const sat = await page.evaluate(() => {
        const s = window.__solaris;
        const body = s.solar.getBody('saturn');
        const V = s.sceneManager.camera.position.constructor;
        const p = body.group.getWorldPosition(new V());
        const d = s.sceneManager.camera.position.distanceTo(p);
        const cam = s.sceneManager.camera;
        const rpx = ((body.radius * body.cfg.ring.outer) / d) * (window.innerHeight / 2) / Math.tan((cam.fov * Math.PI) / 360);
        p.project(cam);
        const cx = (p.x * 0.5 + 0.5) * window.innerWidth;
        return { cx, rpx, w: window.innerWidth };
      });
      check('Satürn halkaları masaüstü kadraja sığıyor', sat.cx - sat.rpx > 300 && sat.cx + sat.rpx < 1050, JSON.stringify(sat));
    }
    await page.screenshot({ path: `${OUT}/desktop-${id}.png` });
  }

  // Sıfırlama
  await page.click('#btn-reset');
  await waitFree(page);
  const reset = await page.evaluate(() => ({
    title: document.querySelector('.info-title')?.textContent,
    mode: window.__solaris.cam.mode,
    active: document.querySelectorAll('.body-item.is-active').length,
  }));
  check('Sıfırlama genel görünüme döner', reset.title === 'Güneş Sistemi' && reset.mode === 'free' && reset.active === 0);

  // Duraklatma: simülasyon zamanı durur, Güneş plazması gerçek zamanda akar
  await page.click('#btn-play');
  const paused = await page.evaluate(async () => {
    const s = window.__solaris;
    const t0 = s.getState().simTime;
    const sun = s.solar.sun;
    await new Promise((r) => setTimeout(r, 450));
    return { delta: s.getState().simTime - t0, playing: s.getState().isPlaying, aria: document.getElementById('btn-play').getAttribute('aria-label') };
  });
  check('Duraklatma simülasyon zamanını durdurur', Math.abs(paused.delta) < 0.02 && paused.playing === false, JSON.stringify(paused));
  check('Duraklatma düğmesi erişilebilir adı güncellenir', paused.aria === 'Simülasyonu devam ettir');
  await page.click('#btn-play');
  check('Devam ettirme çalışır', await page.evaluate(() => window.__solaris.getState().isPlaying === true));

  // Hız kontrolü
  await page.click('.speed[data-speed="100"]');
  const speed = await page.evaluate(async () => {
    const s = window.__solaris;
    const t0 = s.getState().simTime;
    const r0 = performance.now();
    await new Promise((r) => setTimeout(r, 500));
    const dtReal = (performance.now() - r0) / 1000;
    return { rate: (s.getState().simTime - t0) / dtReal, active: document.querySelector('.speed.is-active')?.textContent };
  });
  check('100× hız gerçekten ~100× ilerletir', speed.rate > 70 && speed.rate < 130 && speed.active === '100×', `oran=${speed.rate.toFixed(1)}`);
  await page.click('.speed[data-speed="1"]');

  // Görünürlük kontrolleri
  await page.click('#btn-orbits');
  await page.click('#btn-labels');
  await page.waitForTimeout(250);
  const off = await page.evaluate(() => ({
    orbits: window.__solaris.getState().showOrbits,
    labels: window.__solaris.getState().showLabels,
    orbitVisible: window.__solaris.solar.orbitLines.some((l) => l.visible),
    visibleLabels: document.querySelectorAll('.label:not(.is-hidden)').length,
    orbitAria: document.getElementById('btn-orbits').getAttribute('aria-pressed'),
  }));
  check('Yörüngeler ve isimler kapatılabilir', off.orbits === false && off.labels === false && off.orbitVisible === false && off.visibleLabels === 0 && off.orbitAria === 'false');
  await page.click('#btn-orbits');
  await page.click('#btn-labels');
  await page.waitForTimeout(200);

  // Geçiş sırasında sürükleme/tekerlek geçişi bozmamalı (QA H1 regresyonu)
  await page.click('#body-list button[data-id="earth"]');
  await page.waitForTimeout(280);
  await page.mouse.move(720, 180);
  await page.mouse.down();
  await page.mouse.move(900, 240, { steps: 10 });
  await page.mouse.up();
  await page.mouse.wheel(0, -600);
  await waitFollow(page);
  const midRatio = await focusDistanceRatio(page, 'earth');
  check('Geçiş sırasındaki girdi odağı bozmaz', Math.abs(midRatio - 1) < 0.03, `oran=${midRatio.toFixed(3)}`);

  // Takip modunda sürükleme / yakınlaştırma
  const before = await page.evaluate(() => {
    const s = window.__solaris;
    const V = s.sceneManager.camera.position.constructor;
    const body = s.solar.getBody('earth');
    const p = body.group.getWorldPosition(new V());
    return { cam: s.sceneManager.camera.position.toArray(), dist: s.sceneManager.camera.position.distanceTo(p) };
  });
  await page.mouse.move(720, 400);
  await page.mouse.down();
  await page.mouse.move(860, 430, { steps: 10 });
  await page.mouse.up();
  await page.waitForTimeout(350);
  const afterDrag = await page.evaluate(() => {
    const s = window.__solaris;
    const V = s.sceneManager.camera.position.constructor;
    const body = s.solar.getBody('earth');
    const p = body.group.getWorldPosition(new V());
    return { cam: s.sceneManager.camera.position.toArray(), dist: s.sceneManager.camera.position.distanceTo(p) };
  });
  check('Takip modunda sürükleme kamerayı döndürür', Math.hypot(afterDrag.cam[0] - before.cam[0], afterDrag.cam[1] - before.cam[1], afterDrag.cam[2] - before.cam[2]) > 0.2);
  await page.mouse.move(720, 400);
  await page.mouse.wheel(0, -500);
  await page.waitForTimeout(500);
  const afterZoom = await page.evaluate(() => {
    const s = window.__solaris;
    const V = s.sceneManager.camera.position.constructor;
    const body = s.solar.getBody('earth');
    const p = body.group.getWorldPosition(new V());
    return s.sceneManager.camera.position.distanceTo(p);
  });
  check('Takip modunda tekerlek yakınlaştırır', Math.abs(afterZoom - afterDrag.dist) > 0.15, `${afterDrag.dist.toFixed(2)} → ${afterZoom.toFixed(2)}`);

  // Sıfırla + sahne tıklaması (etiketler tıklamayı yutmamalı)
  await page.click('#btn-reset');
  await waitFree(page);
  const earthPos = await page.evaluate(() => {
    const s = window.__solaris;
    const V = s.sceneManager.camera.position.constructor;
    const v = s.solar.getBody('earth').group.getWorldPosition(new V());
    v.project(s.sceneManager.camera);
    return { x: (v.x * 0.5 + 0.5) * window.innerWidth, y: (-v.y * 0.5 + 0.5) * window.innerHeight };
  });
  await page.mouse.click(earthPos.x, earthPos.y);
  await page.waitForTimeout(400);
  check('Sahnedeki gezegene tıklamak doğru cismi seçer', (await page.evaluate(() => window.__solaris.getState().selectedId)) === 'earth', JSON.stringify(earthPos));
  await page.click('#btn-reset');
  await waitFree(page);

  // Yeniden boyutlandırma
  await page.setViewportSize({ width: 1920, height: 1080 });
  await page.waitForTimeout(600);
  await page.screenshot({ path: `${OUT}/desktop-1920.png` });
  const wide = await page.evaluate(() => ({
    sw: document.documentElement.scrollWidth,
    iw: window.innerWidth,
    aspect: +window.__solaris.sceneManager.camera.aspect.toFixed(3),
    labels: document.querySelectorAll('.label:not(.is-hidden)').length,
  }));
  check('1920×1080 düzeni', wide.sw <= wide.iw && Math.abs(wide.aspect - 16 / 9) < 0.01 && wide.labels >= 8, JSON.stringify(wide));
  await page.setViewportSize({ width: 1024, height: 768 });
  await page.waitForTimeout(700);
  const compact = await page.evaluate(() => ({
    sw: document.documentElement.scrollWidth,
    iw: window.innerWidth,
    menuVisible: getComputedStyle(document.getElementById('menu-toggle')).display !== 'none',
    sheetHandle: getComputedStyle(document.getElementById('sheet-handle')).display !== 'none',
  }));
  check('1024×768 kompakt düzen', compact.sw <= compact.iw && compact.menuVisible && compact.sheetHandle, JSON.stringify(compact));
  await page.screenshot({ path: `${OUT}/tablet-1024.png` });

  // Odaklıyken masaüstünden kompakt düzene resize: kamera yeni düzene uyarlanmalı (QA N1)
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.waitForTimeout(500);
  await page.click('#body-list button[data-id="saturn"]');
  await waitFollow(page);
  await page.setViewportSize({ width: 900, height: 700 });
  await page.waitForTimeout(800);
  const resizeFocus = await page.evaluate(() => {
    const s = window.__solaris;
    const body = s.solar.getBody('saturn');
    const cam = s.sceneManager.camera;
    const V = cam.position.constructor;
    const p = body.group.getWorldPosition(new V());
    const d = cam.position.distanceTo(p);
    const rpx = ((body.radius * body.cfg.ring.outer) / d) * (window.innerHeight / 2) * (cam.aspect > 1 ? 1 : 1) / Math.tan((cam.fov * Math.PI) / 360);
    const c = p.clone();
    c.project(cam);
    const cx = (c.x * 0.5 + 0.5) * window.innerWidth;
    const cy = (-c.y * 0.5 + 0.5) * window.innerHeight;
    const panelTop = document.getElementById('info-panel').getBoundingClientRect().top;
    return { ratio: d / s.cam.computeFocusDistance(body), cx, cy, rpx, panelTop, w: window.innerWidth, h: window.innerHeight };
  });
  check('Odaklıyken kompakt düzene resize: odak oranı 1', Math.abs(resizeFocus.ratio - 1) < 0.04, `oran=${resizeFocus.ratio.toFixed(3)}`);
  check(
    'Odaklıyken resize: Satürn halkaları kadrajda ve panelin üstünde',
    resizeFocus.cx - resizeFocus.rpx >= -2 &&
      resizeFocus.cx + resizeFocus.rpx <= resizeFocus.w + 2 &&
      resizeFocus.cy - resizeFocus.rpx >= -2 &&
      resizeFocus.cy + resizeFocus.rpx <= resizeFocus.panelTop + 2,
    JSON.stringify(resizeFocus),
  );
  await page.screenshot({ path: `${OUT}/tablet-900x700-saturn.png` });
  await page.click('#btn-reset');
  await waitFree(page);

  check('Masaüstü konsol temiz', logs.length === 0, logs.join(' | '));
  check('Masaüstü başarısız ağ isteği yok', badRequests.length === 0, badRequests.join(' | '));
  await ctx.close();
}

// =====================================================================
// MOBİL
// =====================================================================
async function mobile(width, height, label, dpr = 2) {
  console.log(`\n— Mobil ${width}×${height} —`);
  const { ctx, page, logs, badRequests } = await open({ width, height }, { dpr, mobile: true });
  const base = await page.evaluate(() => {
    const bar = document.getElementById('controlbar');
    const sidebar = document.getElementById('sidebar');
    const play = document.getElementById('btn-play').getBoundingClientRect();
    const panelTop = document.getElementById('info-panel').getBoundingClientRect().top;
    const content = document.getElementById('info-content');
    return {
      sw: document.documentElement.scrollWidth,
      iw: window.innerWidth,
      barFit: bar.scrollWidth <= bar.clientWidth + 1,
      play: { left: play.left, right: play.right, top: play.top, bottom: play.bottom },
      sidebarInert: sidebar.inert,
      sidebarHidden: sidebar.getAttribute('aria-hidden'),
      sheetHandle: getComputedStyle(document.getElementById('sheet-handle')).display !== 'none',
      sceneRatio: panelTop / window.innerHeight,
      regionRole: content.getAttribute('role'),
      regionLabel: content.getAttribute('aria-label'),
    };
  });
  check(`${label}: yatay taşma yok`, base.sw <= base.iw, `${base.sw}/${base.iw}`);
  check(`${label}: kontrol çubuğu sığıyor`, base.barFit);
  check(`${label}: oynat düğmesi görünür alanda`, base.play.left >= 0 && base.play.right <= width && base.play.top >= 0 && base.play.bottom <= height, JSON.stringify(base.play));
  check(`${label}: kapalı menü inert + aria-hidden`, base.sidebarInert === true && base.sidebarHidden === 'true');
  check(`${label}: bilgi paneli tutamağı görünür`, base.sheetHandle === true);
  check(`${label}: daraltılmış sahne alanı >= %45`, base.sceneRatio >= 0.45, `oran=${(base.sceneRatio * 100).toFixed(1)}%`);
  check(`${label}: bilgi içeriği bölgesi adlandırılmış`, base.regionRole === 'region' && base.regionLabel === 'Bilgi içeriği', JSON.stringify({ role: base.regionRole, label: base.regionLabel }));
  await page.screenshot({ path: `${OUT}/mobile-${width}x${height}-overview.png` });

  // Oynat/duraklat gerçekten tıklanabilir
  await page.click('#btn-play');
  check(`${label}: oynat/duraklat tıklanabilir`, await page.evaluate(() => window.__solaris.getState().isPlaying === false));
  await page.click('#btn-play');

  // Menü aç/kapa: odak, Escape, scrim
  await page.click('#menu-toggle');
  await page.waitForTimeout(350);
  const opened = await page.evaluate(() => ({
    open: document.getElementById('sidebar').classList.contains('is-open'),
    expanded: document.getElementById('menu-toggle').getAttribute('aria-expanded'),
    scrim: document.getElementById('scrim').classList.contains('is-visible'),
    inert: document.getElementById('sidebar').inert,
    focusInSidebar: document.getElementById('sidebar').contains(document.activeElement),
  }));
  check(`${label}: menü açılır, odak içeride`, opened.open && opened.expanded === 'true' && opened.scrim && opened.inert === false && opened.focusInSidebar, JSON.stringify(opened));
  await page.screenshot({ path: `${OUT}/mobile-${width}x${height}-menu.png` });
  await page.keyboard.press('Escape');
  await page.waitForTimeout(250);
  const closed = await page.evaluate(() => ({
    open: document.getElementById('sidebar').classList.contains('is-open'),
    inert: document.getElementById('sidebar').inert,
    focusOnToggle: document.activeElement === document.getElementById('menu-toggle'),
  }));
  check(`${label}: Escape menüyü kapatır ve odağı geri verir`, !closed.open && closed.inert && closed.focusOnToggle, JSON.stringify(closed));

  // Dışarı tıklama (scrim) menüyü kapatır
  await page.click('#menu-toggle');
  await page.waitForTimeout(300);
  await page.mouse.click(width - 12, Math.round(height * 0.5));
  await page.waitForTimeout(300);
  check(`${label}: scrim'e tıklamak menüyü kapatır`, await page.evaluate(() => !document.getElementById('sidebar').classList.contains('is-open')));

  // Satürn seçimi
  await page.click('#menu-toggle');
  await page.waitForTimeout(300);
  await page.click('#body-list button[data-id="saturn"]');
  await waitFollow(page);
  const sel = await page.evaluate(() => {
    const s = window.__solaris;
    const body = s.solar.getBody('saturn');
    const V = s.sceneManager.camera.position.constructor;
    const p = body.group.getWorldPosition(new V());
    const cam = s.sceneManager.camera;
    const d = cam.position.distanceTo(p);
    const rpx = ((body.radius * body.cfg.ring.outer) / d) * (window.innerHeight / 2) / Math.tan((cam.fov * Math.PI) / 360);
    const c = p.clone();
    c.project(cam);
    const cx = (c.x * 0.5 + 0.5) * window.innerWidth;
    const label = document.querySelector('.label[data-id="saturn"]');
    const lr = label.getBoundingClientRect();
    const brand = document.querySelector('.brand').getBoundingClientRect();
    const menu = document.getElementById('menu-toggle').getBoundingClientRect();
    const fact = document.querySelector('.fact');
    return {
      title: document.querySelector('.info-title')?.textContent,
      menuOpen: document.getElementById('sidebar').classList.contains('is-open'),
      cx,
      rpx,
      label: { left: lr.left, top: lr.top, right: lr.right, bottom: lr.bottom },
      brand: { left: brand.left, top: brand.top, right: brand.right, bottom: brand.bottom },
      menu: { left: menu.left, top: menu.top, right: menu.right, bottom: menu.bottom },
      factDisplay: fact ? getComputedStyle(fact).display : 'none',
      factHeight: fact ? fact.getBoundingClientRect().height : 0,
      w: window.innerWidth,
      h: window.innerHeight,
    };
  });
  check(`${label}: Satürn seçimi ve panel`, sel.title === 'Satürn' && !sel.menuOpen);
  check(`${label}: Satürn halkaları yatayda kadraja sığıyor`, sel.cx - sel.rpx >= -2 && sel.cx + sel.rpx <= sel.w + 2, `cx=${sel.cx.toFixed(1)} r=${sel.rpx.toFixed(1)} w=${sel.w}`);
  const labelInView = sel.label.left >= 0 && sel.label.right <= sel.w && sel.label.top >= 0 && sel.label.bottom <= sel.h;
  const labelHitsBrand = overlap(sel.label, sel.brand) || overlap(sel.label, sel.menu);
  check(`${label}: seçili etiket görünür alanda ve markayla çakışmıyor`, labelInView && !labelHitsBrand, JSON.stringify({ label: sel.label, brand: sel.brand, menu: sel.menu }));
  check(`${label}: "Biliyor muydunuz?" bölümü DOM'da ve gizli değil`, sel.factDisplay !== 'none' && sel.factHeight > 0);
  await page.screenshot({ path: `${OUT}/mobile-${width}x${height}-saturn.png` });

  // Alt sayfayı genişlet ve fakt bölümünü kaydırarak gör
  await page.click('#sheet-handle');
  await page.waitForTimeout(550);
  const expanded = await page.evaluate(async () => {
    const panel = document.getElementById('info-panel');
    const content = document.getElementById('info-content');
    const fact = document.querySelector('.fact');
    content.scrollTop = content.scrollHeight;
    await new Promise((r) => setTimeout(r, 120));
    const fr = fact.getBoundingClientRect();
    const pr = panel.getBoundingClientRect();
    const handle = document.getElementById('sheet-handle');
    const hr = handle.getBoundingClientRect();
    const menu = document.getElementById('menu-toggle').getBoundingClientRect();
    const hit = document.elementFromPoint(hr.left + 6, hr.top + hr.height / 2);
    return {
      expandedClass: panel.classList.contains('is-expanded'),
      aria: handle.getAttribute('aria-expanded'),
      hint: handle.textContent.trim(),
      factVisibleInPanel: fr.top < pr.bottom && fr.bottom > pr.top && fr.height > 0,
      scrollable: content.scrollHeight > content.clientHeight,
      sheetTop: pr.top,
      menuBottom: menu.bottom,
      handleHit: hit === handle || handle.contains(hit),
      labelsVisible: document.querySelectorAll('.label:not(.is-hidden)').length,
    };
  });
  check(`${label}: alt sayfa genişler, fakt görünür`, expanded.expandedClass && expanded.aria === 'true' && expanded.factVisibleInPanel && expanded.scrollable, JSON.stringify(expanded));
  check(`${label}: genişletilmiş sayfa menü düğmesiyle çakışmıyor`, expanded.sheetTop >= expanded.menuBottom - 1, `sheetTop=${expanded.sheetTop.toFixed(1)} menuBottom=${expanded.menuBottom.toFixed(1)}`);
  check(`${label}: tutamaç her yerinden tıklanabilir`, expanded.handleHit === true);
  check(`${label}: genişletilmiş sayfada etiketler gizli`, expanded.labelsVisible === 0, `görünen=${expanded.labelsVisible}`);
  await page.screenshot({ path: `${OUT}/mobile-${width}x${height}-saturn-expanded.png` });

  // Sıfırla
  await page.click('#btn-reset');
  await waitFree(page);
  check(`${label}: sıfırlama çalışır`, await page.evaluate(() => window.__solaris.getState().selectedId === null));

  check(`${label}: konsol temiz`, logs.length === 0, logs.join(' | '));
  check(`${label}: başarısız ağ isteği yok`, badRequests.length === 0, badRequests.join(' | '));
  await ctx.close();
}

async function landscape() {
  console.log('\n— Yatay mobil 844×390 —');
  const { ctx, page, logs, badRequests } = await open({ width: 844, height: 390 }, { dpr: 2, mobile: true });
  const st = await page.evaluate(() => {
    const panel = document.getElementById('info-panel').getBoundingClientRect();
    const bar = document.getElementById('controlbar');
    return {
      sw: document.documentElement.scrollWidth,
      iw: window.innerWidth,
      panelTop: panel.top,
      h: window.innerHeight,
      barFit: bar.scrollWidth <= bar.clientWidth + 1,
      barBottom: bar.getBoundingClientRect().bottom,
    };
  });
  check('Yatay mobil: taşma yok, çubuk sığıyor', st.sw <= st.iw && st.barFit && st.barBottom <= st.h, JSON.stringify(st));
  check('Yatay mobil: sahne alanı en az %45', st.panelTop / st.h >= 0.45, `oran=${(st.panelTop / st.h).toFixed(3)}`);
  await page.screenshot({ path: `${OUT}/mobile-landscape-overview.png` });
  check('Yatay mobil konsol temiz', logs.length === 0, logs.join(' | '));
  check('Yatay mobil başarısız ağ isteği yok', badRequests.length === 0, badRequests.join(' | '));
  await ctx.close();
}

try {
  await desktop();
  await mobile(390, 844, '390×844');
  await mobile(360, 740, '360×740');
  await mobile(320, 568, '320×568');
  await landscape();
} catch (err) {
  failed += 1;
  console.error('Test çalıştırma hatası:', err);
}

await browser.close();

console.log(`\nSonuç: ${passed} kontrol geçti, ${failed} kontrol başarısız.`);
if (failed > 0) process.exitCode = 1;
