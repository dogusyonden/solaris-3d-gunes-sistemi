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
const MOON_NAMES = {
  moon: 'Ay',
  io: 'İo',
  europa: 'Europa',
  ganymede: 'Ganymede',
  callisto: 'Callisto',
  titan: 'Titan',
  enceladus: 'Enceladus',
  triton: 'Triton',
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

  // Uydu haritaları tembel yüklenir: açılışta yalnızca 1K (512×256) önizleme
  const moonIds = Object.keys(MOON_NAMES).filter((id) => id !== 'moon');
  const bootMoons = await page.evaluate((ids) => ids.map((id) => ({ id, ...window.__solaris.moonTextureInfo(id) })), moonIds);
  check(
    'Uydu haritaları açılışta 1K önizleme (512×256) olarak yüklenir',
    bootMoons.every((m) => m.width === 512 && m.height === 256 && /\/textures\/1k\//.test(m.src || '') && m.loaded === false),
    JSON.stringify(bootMoons.map((m) => [m.id, m.width, m.height, m.src])),
  );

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

  // Uydular: menüde gezegenler gibi seçilebilir, kendi bilgi panelleri ve odakları var
  const menuCount = await page.evaluate(() => document.querySelectorAll('#body-list .body-item').length);
  check('Menüde 9 gök cismi + 8 uydu = 17 öğe', menuCount === 17, `sayı=${menuCount}`);

  // Gezegen seçimi kendi uydularının HD haritalarını istek üzerine yükler
  await page.waitForFunction(
    () => ['io', 'europa', 'ganymede', 'callisto', 'titan', 'enceladus', 'triton'].every((id) => window.__solaris.moonTextureInfo(id).loaded),
    null,
    { timeout: 9000 },
  );
  const planetMoons = await page.evaluate(() =>
    ['io', 'europa', 'ganymede', 'callisto', 'titan', 'enceladus', 'triton'].map((id) => ({ id, ...window.__solaris.moonTextureInfo(id) })),
  );
  check(
    'Gezegen seçimi uydularının HD haritalarını yükler (2048×1024)',
    planetMoons.every((m) => m.loaded && m.width === 2048 && m.height === 1024 && new RegExp(`/textures/${m.id}\\.jpg$`).test(m.src || '')),
    JSON.stringify(planetMoons.map((m) => [m.id, m.width, m.height, m.src])),
  );

  const moonSrcs = new Set();
  for (const [id, name] of Object.entries(MOON_NAMES)) {
    await page.evaluate((mid) => document.querySelector(`#body-list button[data-id="${mid}"]`).click(), id);
    await waitFollow(page);
    const info = await page.evaluate(() => {
      const fact = document.querySelector('.fact');
      return {
        title: document.querySelector('.info-title')?.textContent,
        selectedId: window.__solaris.getState().selectedId,
        stats: document.querySelectorAll('.stat').length,
        factVisible: fact ? getComputedStyle(fact).display !== 'none' && fact.getBoundingClientRect().height > 0 : false,
        sub: document.querySelector('.info-sub')?.textContent,
        activeItem: document.querySelector('.body-item.is-active')?.dataset.id,
        labels: [...document.querySelectorAll('.label:not(.is-hidden)')].map((el) => el.dataset.id),
      };
    });
    const ratio = await focusDistanceRatio(page, id);
    check(
      `uydu ${id}: seçim ve bilgi paneli`,
      info.selectedId === id && info.activeItem === id && info.title === name && info.stats === 6 && info.factVisible && /uydusu/.test(info.sub || ''),
      JSON.stringify(info),
    );
    check(
      `uydu ${id}: odak mesafesi ve etiket`,
      Math.abs(ratio - 1) < 0.03 && info.labels.length === 1 && info.labels[0] === id,
      `oran=${ratio.toFixed(3)} etiket=${info.labels.join(',')}`,
    );
    if (id === 'moon') {
      // Ay'ın mevcut NASA LROC haritası değişmeden korunur
      const ay = await page.evaluate(() => {
        const s = window.__solaris;
        const mat = s.solar.getBody('moon').mesh.material;
        const img = mat.map.image;
        return { src: img?.currentSrc ?? img?.src ?? '', w: img?.naturalWidth ?? 0, h: img?.naturalHeight ?? 0, color: mat.color.getHexString() };
      });
      check('Ay: mevcut NASA LROC haritası korunur', /\/textures\/moon\.jpg$/.test(ay.src) && ay.w === 4096 && ay.h === 2048 && ay.color === 'f1efe9', JSON.stringify(ay));
    } else {
      const tex = await page.evaluate(async (mid) => {
        const s = window.__solaris;
        await s.ensureMoonTexture(mid);
        const mat = s.solar.getBody(mid).mesh.material;
        return {
          ...s.moonTextureInfo(mid),
          color: mat.color.getHexString(),
          mapEqBump: mat.map === mat.bumpMap,
          isMoonMap: mat.map.uuid === s.solar.getBody('moon').mesh.material.map.uuid,
        };
      }, id);
      moonSrcs.add(tex.src);
      check(
        `uydu ${id}: kendine özgü HD yüzey haritası`,
        tex.width === 2048 && tex.height === 1024 && tex.loaded && new RegExp(`/textures/${id}\\.jpg$`).test(tex.src || '') && tex.color === 'ffffff' && tex.mapEqBump && !tex.isMoonMap,
        JSON.stringify(tex),
      );
    }
    await page.screenshot({ path: `${OUT}/desktop-moon-${id}.png` });
  }
  check('7 uydunun yüzey haritası birbirinden farklı', moonSrcs.size === 7, [...moonSrcs].join(' | '));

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

  // Yavaş hızlar: 0.25× ve 0.50× listede ve gerçekten yavaş ilerletiyor
  const speedTexts = await page.evaluate(() => [...document.querySelectorAll('#speed-group .speed')].map((b) => b.textContent.trim()));
  check('Hız seçenekleri 0.25× ve 0.50× dahil 7 öğe', JSON.stringify(speedTexts) === JSON.stringify(['0.25×', '0.50×', '1×', '5×', '10×', '50×', '100×']), JSON.stringify(speedTexts));
  for (const [value, expectedLabel, lo, hi] of [[0.25, '0.25×', 0.15, 0.4], [0.5, '0.50×', 0.35, 0.65]]) {
    await page.click(`.speed[data-speed="${value}"]`);
    const slow = await page.evaluate(async () => {
      const s = window.__solaris;
      const t0 = s.getState().simTime;
      const r0 = performance.now();
      await new Promise((r) => setTimeout(r, 1200));
      const dtReal = (performance.now() - r0) / 1000;
      return { rate: (s.getState().simTime - t0) / dtReal, active: document.querySelector('.speed.is-active')?.textContent, scale: s.getState().timeScale };
    });
    check(`${expectedLabel} hızı ~${value}× ilerletir`, slow.rate > lo && slow.rate < hi && slow.active === expectedLabel && slow.scale === value, `oran=${slow.rate.toFixed(3)} ölçek=${slow.scale}`);
  }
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
  check('1920×1080 düzeni', wide.sw <= wide.iw && Math.abs(wide.aspect - 16 / 9) < 0.01 && wide.labels >= 7, JSON.stringify(wide));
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

  // Uydu haritaları açılışta her cihazda 1K önizleme; 768 px'te seçimde 2K'ya yükselir
  const bootTitan = await page.evaluate(() => window.__solaris.moonTextureInfo('titan'));
  check(
    `${label}: uydu haritası açılışta 1K önizleme`,
    bootTitan.width === 512 && bootTitan.height === 256 && /\/textures\/1k\/titan\.jpg$/.test(bootTitan.src || '') && bootTitan.loaded === false,
    JSON.stringify(bootTitan),
  );

  const base = await page.evaluate(() => {
    const sheet = document.getElementById('info-panel');
    const sr = sheet.getBoundingClientRect();
    const bar = document.getElementById('controlbar').getBoundingClientRect();
    const brand = document.querySelector('.brand').getBoundingClientRect();
    const menu = document.getElementById('menu-toggle').getBoundingClientRect();
    const cine = document.getElementById('btn-cinematic').getBoundingClientRect();
    const play = document.getElementById('btn-play').getBoundingClientRect();
    const handle = document.getElementById('sheet-handle').getBoundingClientRect();
    const content = document.getElementById('info-content');
    const labelEl = document.querySelector('.label');
    return {
      sw: document.documentElement.scrollWidth,
      iw: window.innerWidth,
      ih: window.innerHeight,
      state: sheet.dataset.sheet,
      sheet: { top: sr.top, bottom: sr.bottom, height: sr.height },
      bar: { top: bar.top, bottom: bar.bottom, height: bar.height },
      brand: { height: brand.height, bottom: brand.bottom },
      menu: { left: menu.left, top: menu.top, width: menu.width, height: menu.height },
      cine: { right: cine.right, top: cine.top, width: cine.width, height: cine.height },
      play: { left: play.left, right: play.right, top: play.top, bottom: play.bottom, width: play.width, height: play.height },
      handle: { top: handle.top, bottom: handle.bottom, height: handle.height },
      closeHidden: document.getElementById('sheet-close').hidden,
      brandSub: getComputedStyle(document.querySelector('.brand-sub')).display,
      menuLabel: getComputedStyle(document.querySelector('.menu-toggle .label-open')).display,
      contentDisplay: getComputedStyle(content).display,
      title: document.getElementById('sheet-title').textContent,
      regionRole: content.getAttribute('role'),
      regionLabel: content.getAttribute('aria-label'),
      visibleLabels: document.querySelectorAll('.label:not(.is-hidden)').length,
      labelFont: parseFloat(getComputedStyle(labelEl).fontSize),
      sceneRatio: sr.top / window.innerHeight,
      sidebarInert: document.getElementById('sidebar').inert,
      sidebarHidden: document.getElementById('sidebar').getAttribute('aria-hidden'),
    };
  });

  check(`${label}: yatay taşma yok`, base.sw <= base.iw, `${base.sw}/${base.iw}`);
  check(`${label}: 3D sahne baskın (>= %80)`, base.sceneRatio >= 0.8, `oran=${(base.sceneRatio * 100).toFixed(1)}%`);
  check(
    `${label}: alt sayfa minimumda, içerik gizli, kapatma gizli`,
    base.state === 'min' && Math.abs(base.sheet.height - 56) < 1.5 && base.contentDisplay === 'none' && base.closeHidden === true,
    JSON.stringify({ h: base.sheet.height, state: base.state, display: base.contentDisplay }),
  );
  check(`${label}: başlık kompakt, alt başlık gizli`, base.brandSub === 'none' && base.brand.height <= 26 && base.title === 'Güneş Sistemi');
  check(
    `${label}: sağ üst ikon butonları 44px`,
    base.menu.width >= 44 && base.menu.height >= 44 && base.menuLabel === 'none' && base.cine.width >= 44 && base.cine.height >= 44 && base.cine.right <= width,
    JSON.stringify({ menu: base.menu, cine: base.cine }),
  );
  check(`${label}: tek satırlık kontrol çubuğu`, base.bar.height <= 46 && base.bar.bottom <= base.ih - 4, JSON.stringify(base.bar));
  check(
    `${label}: oynat düğmesi 44px ve görünür`,
    base.play.width >= 44 && base.play.height >= 44 && base.play.left >= 0 && base.play.right <= width && base.play.bottom <= base.ih,
    JSON.stringify(base.play),
  );
  check(`${label}: etiketler küçültülmüş ve görünür`, base.labelFont <= 10.5 && base.visibleLabels >= 4, `font=${base.labelFont} görünen=${base.visibleLabels}`);
  check(`${label}: bilgi içeriği adlandırılmış region`, base.regionRole === 'region' && base.regionLabel === 'Bilgi içeriği');
  check(`${label}: kapalı menü inert + aria-hidden`, base.sidebarInert === true && base.sidebarHidden === 'true');
  await page.screenshot({ path: `${OUT}/mobile-${width}x${height}-overview.png` });

  // Genel görünümde orta kademe: 3 satır açıklama + ilk iki özet istatistik
  await page.click('#sheet-handle');
  await page.waitForTimeout(450);
  const ovHalf = await page.evaluate(() => {
    const panel = document.getElementById('info-panel');
    const grid = document.querySelector('.stats-overview');
    const fact = document.querySelector('.fact');
    const visibleStats = [...grid.querySelectorAll('.stat')].filter((el) => getComputedStyle(el).display !== 'none').length;
    return {
      state: panel.dataset.sheet,
      h: panel.getBoundingClientRect().height,
      statsDisplay: getComputedStyle(grid).display,
      visibleStats,
      factDisplay: fact ? getComputedStyle(fact).display : 'none',
    };
  });
  check(
    `${label}: genel görünüm orta kademesi özet istatistik gösterir`,
    ovHalf.state === 'half' && ovHalf.statsDisplay !== 'none' && ovHalf.visibleStats === 2 && ovHalf.factDisplay === 'none' && ovHalf.h < 280,
    JSON.stringify(ovHalf),
  );
  await page.screenshot({ path: `${OUT}/mobile-${width}x${height}-overview-half.png` });
  await page.click('#sheet-close');
  await page.waitForTimeout(420);

  // Oynat/duraklat
  await page.click('#btn-play');
  check(`${label}: oynat/duraklat tıklanabilir`, await page.evaluate(() => window.__solaris.getState().isPlaying === false));
  await page.click('#btn-play');

  // Hız açılır menüsü
  await page.click('#btn-speed');
  await page.waitForTimeout(280);
  const speedOpen = await page.evaluate(() => ({
    open: document.getElementById('controlbar').classList.contains('speed-open'),
    expanded: document.getElementById('btn-speed').getAttribute('aria-expanded'),
    visible: getComputedStyle(document.getElementById('speed-group')).visibility === 'visible',
    rect: document.getElementById('speed-group').getBoundingClientRect().toJSON(),
    sheetTop: document.getElementById('info-panel').getBoundingClientRect().top,
  }));
  check(
    `${label}: hız menüsü açılır ve daraltılmış sayfanın üstünde durur`,
    speedOpen.open && speedOpen.expanded === 'true' && speedOpen.visible && speedOpen.rect.bottom <= speedOpen.sheetTop + 1,
    JSON.stringify(speedOpen),
  );
  const speedMenu = await page.evaluate(() => {
    const g = document.getElementById('speed-group');
    const gr = g.getBoundingClientRect();
    const btns = [...g.querySelectorAll('.speed')].map((b) => {
      const r = b.getBoundingClientRect();
      return { t: b.textContent.trim(), w: r.width, h: r.height, inside: r.left >= 0 && r.right <= window.innerWidth && r.top >= 0 && r.bottom <= window.innerHeight };
    });
    return {
      texts: btns.map((b) => b.t),
      minW: Math.round(Math.min(...btns.map((b) => b.w))),
      minH: Math.round(Math.min(...btns.map((b) => b.h))),
      allInside: btns.every((b) => b.inside),
      cols: getComputedStyle(g).gridTemplateColumns.split(' ').filter(Boolean).length,
      left: Math.round(gr.left),
      right: Math.round(gr.right),
      vw: window.innerWidth,
    };
  });
  check(
    `${label}: hız menüsünde 7 seçenek (0.25×, 0.50× dahil), 44px hedefler ve ekran içinde`,
    JSON.stringify(speedMenu.texts) === JSON.stringify(['0.25×', '0.50×', '1×', '5×', '10×', '50×', '100×']) && speedMenu.minW >= 44 && speedMenu.minH >= 44 && speedMenu.allInside && speedMenu.cols === 4 && speedMenu.left >= 0 && speedMenu.right <= speedMenu.vw,
    JSON.stringify(speedMenu),
  );
  await page.screenshot({ path: `${OUT}/mobile-${width}x${height}-speed.png` });
  await page.click('.speed[data-speed="50"]');
  await page.waitForTimeout(220);
  const speedApplied = await page.evaluate(() => ({
    speed: window.__solaris.getState().timeScale,
    label: document.getElementById('speed-label').textContent,
    open: document.getElementById('controlbar').classList.contains('speed-open'),
  }));
  check(`${label}: hız seçimi uygulanır ve menü kapanır`, speedApplied.speed === 50 && speedApplied.label === '50×' && speedApplied.open === false, JSON.stringify(speedApplied));

  // Yavaş hız çipi: 0.25× seçilince çip etiketi iki ondalıkla güncellenir
  await page.click('#btn-speed');
  await page.waitForTimeout(280);
  await page.click('.speed[data-speed="0.25"]');
  await page.waitForTimeout(220);
  const slowApplied = await page.evaluate(() => ({
    speed: window.__solaris.getState().timeScale,
    label: document.getElementById('speed-label').textContent,
    aria: document.getElementById('btn-speed').getAttribute('aria-label'),
    active: document.querySelector('.speed.is-active')?.textContent,
    open: document.getElementById('controlbar').classList.contains('speed-open'),
    chipW: Math.round(document.getElementById('btn-speed').getBoundingClientRect().width),
    cbL: Math.round(document.getElementById('controlbar').getBoundingClientRect().left),
    cbR: Math.round(document.getElementById('controlbar').getBoundingClientRect().right),
    vw: window.innerWidth,
  }));
  check(
    `${label}: 0.25× seçimi çipte 0.25× olarak görünür, menü kapanır`,
    slowApplied.speed === 0.25 && slowApplied.label === '0.25×' && slowApplied.aria === 'Simülasyon hızı: 0.25×' && slowApplied.active === '0.25×' && slowApplied.open === false && slowApplied.cbL >= 0 && slowApplied.cbR <= slowApplied.vw,
    JSON.stringify(slowApplied),
  );
  await page.evaluate(() => window.__solaris.setSpeed(1));

  // Ayarlar açılır menüsü (yörüngeler / isimler)
  await page.click('#btn-settings');
  await page.waitForTimeout(280);
  await page.screenshot({ path: `${OUT}/mobile-${width}x${height}-settings.png` });
  const settingsOpen = await page.evaluate(() => ({
    open: document.getElementById('controlbar').classList.contains('settings-open'),
    visible: getComputedStyle(document.getElementById('mobile-settings')).visibility === 'visible',
  }));
  check(`${label}: ayarlar menüsü açılır`, settingsOpen.open && settingsOpen.visible, JSON.stringify(settingsOpen));
  await page.click('#m-btn-orbits');
  await page.click('#m-btn-labels');
  await page.waitForTimeout(200);
  const toggles = await page.evaluate(() => ({
    orbits: window.__solaris.getState().showOrbits,
    labels: window.__solaris.getState().showLabels,
    orbitVisible: window.__solaris.solar.orbitLines.some((l) => l.visible),
    visibleLabels: document.querySelectorAll('.label:not(.is-hidden)').length,
    orbitAria: document.getElementById('m-btn-orbits').getAttribute('aria-pressed'),
    labelAria: document.getElementById('m-btn-labels').getAttribute('aria-pressed'),
  }));
  check(
    `${label}: ikincil ayarlar çalışır`,
    toggles.orbits === false && toggles.labels === false && toggles.orbitVisible === false && toggles.visibleLabels === 0 && toggles.orbitAria === 'false' && toggles.labelAria === 'false',
    JSON.stringify(toggles),
  );
  await page.click('#m-btn-orbits');
  await page.click('#m-btn-labels');
  await page.mouse.click(4, Math.round(height * 0.6));
  await page.waitForTimeout(220);
  check(`${label}: dışarı tıklama ayarlar menüsünü kapatır`, await page.evaluate(() => !document.getElementById('controlbar').classList.contains('settings-open')));
  // dışarı tıklama bir gezegen seçmiş olabilir; genel görünüme dön
  await page.click('#btn-reset');
  await waitFree(page);

  // Gök cisimleri menüsü aç/kapa
  await page.click('#menu-toggle');
  await page.waitForTimeout(350);
  const opened = await page.evaluate(() => ({
    open: document.getElementById('sidebar').classList.contains('is-open'),
    expanded: document.getElementById('menu-toggle').getAttribute('aria-expanded'),
    scrim: document.getElementById('scrim').classList.contains('is-visible'),
    inert: document.getElementById('sidebar').inert,
    focusInSidebar: document.getElementById('sidebar').contains(document.activeElement),
  }));
  check(`${label}: gök cisimleri menüsü açılır, odak içeride`, opened.open && opened.expanded === 'true' && opened.scrim && opened.inert === false && opened.focusInSidebar, JSON.stringify(opened));
  await page.screenshot({ path: `${OUT}/mobile-${width}x${height}-menu.png` });
  await page.keyboard.press('Escape');
  await page.waitForTimeout(250);
  const closed = await page.evaluate(() => ({
    open: document.getElementById('sidebar').classList.contains('is-open'),
    inert: document.getElementById('sidebar').inert,
    focusOnToggle: document.activeElement === document.getElementById('menu-toggle'),
  }));
  check(`${label}: Escape menüyü kapatır ve odağı geri verir`, !closed.open && closed.inert && closed.focusOnToggle, JSON.stringify(closed));

  // Satürn seçimi: sayfa otomatik açılmaz (min kalır)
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
    const cy = (-c.y * 0.5 + 0.5) * window.innerHeight;
    const sheet = document.getElementById('info-panel');
    const sr = sheet.getBoundingClientRect();
    const label = document.querySelector('.label[data-id="saturn"]');
    const lr = label.getBoundingClientRect();
    const brand = document.querySelector('.brand').getBoundingClientRect();
    const menu = document.getElementById('menu-toggle').getBoundingClientRect();
    const fact = document.querySelector('.fact');
    return {
      title: document.getElementById('sheet-title').textContent,
      state: sheet.dataset.sheet,
      sheetH: sr.height,
      menuOpen: document.getElementById('sidebar').classList.contains('is-open'),
      cx,
      cy,
      rpx,
      label: { left: lr.left, top: lr.top, right: lr.right, bottom: lr.bottom },
      brand: { left: brand.left, top: brand.top, right: brand.right, bottom: brand.bottom },
      menu: { left: menu.left, top: menu.top, right: menu.right, bottom: menu.bottom },
      factDisplay: fact ? getComputedStyle(fact).display : 'none',
      w: window.innerWidth,
      h: window.innerHeight,
      contentDisplay: getComputedStyle(document.getElementById('info-content')).display,
      closeHidden: document.getElementById('sheet-close').hidden,
      labels: [...document.querySelectorAll('.label:not(.is-hidden)')].map((el) => el.dataset.id),
    };
  });
  check(
    `${label}: seçim sonrası sayfa minimumda kalır`,
    sel.title === 'Satürn' && sel.state === 'min' && sel.sheetH <= 57.5 && sel.contentDisplay === 'none' && sel.closeHidden === true && !sel.menuOpen,
    JSON.stringify({ title: sel.title, state: sel.state, h: sel.sheetH }),
  );
  check(`${label}: mobilde yalnızca seçili gezegen etiketi görünür (uydu etiketi yok)`, sel.labels.length === 1 && sel.labels[0] === 'saturn', JSON.stringify(sel.labels));
  check(
    `${label}: Satürn halkaları kadraja sığıyor`,
    sel.cx - sel.rpx >= -2 && sel.cx + sel.rpx <= sel.w + 2 && sel.cy - sel.rpx >= -2 && sel.cy + sel.rpx <= sel.h + 2,
    `cx=${sel.cx.toFixed(1)} cy=${sel.cy.toFixed(1)} r=${sel.rpx.toFixed(1)}`,
  );
  const labelInView = sel.label.left >= 0 && sel.label.right <= sel.w && sel.label.top >= 0 && sel.label.bottom <= sel.h;
  const labelHits = overlap(sel.label, sel.brand) || overlap(sel.label, sel.menu);
  check(`${label}: seçili etiket görünür alanda, markayla çakışmıyor`, labelInView && !labelHits, JSON.stringify(sel.label));
  await page.screenshot({ path: `${OUT}/mobile-${width}x${height}-saturn.png` });

  // Alt sayfa: tutamaçla orta → geniş; kapatma ile min
  await page.click('#sheet-handle');
  await page.waitForTimeout(450);
  const half = await page.evaluate(() => {
    const sheet = document.getElementById('info-panel');
    const stats = document.querySelector('.stats-grid');
    const fact = document.querySelector('.fact');
    const desc = document.querySelector('.info-desc');
    const close = document.getElementById('sheet-close');
    return {
      state: sheet.dataset.sheet,
      height: sheet.getBoundingClientRect().height,
      statsDisplay: getComputedStyle(stats).display,
      factDisplay: getComputedStyle(fact).display,
      descDisplay: getComputedStyle(desc).display,
      closeHidden: close.hidden,
      expanded: document.getElementById('sheet-handle').getAttribute('aria-expanded'),
    };
  });
  check(
    `${label}: orta kademe açılır; istatistik/fakt gizli, boşluk bırakmaz`,
    half.state === 'half' && half.height > 140 && half.height < 260 && half.statsDisplay === 'none' && half.factDisplay === 'none' && half.descDisplay !== 'none' && half.closeHidden === false && half.expanded === 'true',
    JSON.stringify(half),
  );
  await page.screenshot({ path: `${OUT}/mobile-${width}x${height}-saturn-half.png` });

  await page.click('#sheet-handle');
  await page.waitForTimeout(450);
  const full = await page.evaluate(async () => {
    const sheet = document.getElementById('info-panel');
    const content = document.getElementById('info-content');
    const fact = document.querySelector('.fact');
    const stats = document.querySelector('.stats-grid');
    const pr = sheet.getBoundingClientRect();
    const topBefore = pr.top;
    content.scrollTop = content.scrollHeight;
    await new Promise((r) => setTimeout(r, 120));
    const fr = fact.getBoundingClientRect();
    return {
      state: sheet.dataset.sheet,
      height: pr.height,
      top: topBefore,
      statsDisplay: getComputedStyle(stats).display,
      factDisplay: getComputedStyle(fact).display,
      factHeight: fr.height,
      factVisibleInPanel: fr.top < pr.bottom && fr.bottom > pr.top && fr.height > 0,
      scrollable: content.scrollHeight > content.clientHeight,
      labelsVisible: document.querySelectorAll('.label:not(.is-hidden)').length,
      closeHidden: document.getElementById('sheet-close').hidden,
      headerH: document.querySelector('.sheet-header').getBoundingClientRect().height,
      contentScrollH: content.scrollHeight,
    };
  });
  check(
    `${label}: geniş kademe tüm bilgileri gösterir`,
    full.state === 'full' && full.height > 260 && full.statsDisplay !== 'none' && full.factDisplay !== 'none' && full.factVisibleInPanel && full.closeHidden === false,
    JSON.stringify({ state: full.state, h: full.height, factVisible: full.factVisibleInPanel }),
  );
  check(
    `${label}: geniş kademe içerik kadar yüksek (boş alan bırakmaz)`,
    full.scrollable || full.height <= full.headerH + full.contentScrollH + 14,
    JSON.stringify({ h: full.height, natural: full.headerH + full.contentScrollH, scrollable: full.scrollable }),
  );
  check(`${label}: geniş sayfa marka/menü altına taşmaz`, full.top >= Math.max(sel.brand.bottom, sel.menu.bottom) + 4, `top=${full.top.toFixed(1)}`);
  check(`${label}: geniş sayfada etiketler gizlenir`, full.labelsVisible === 0, `görünen=${full.labelsVisible}`);
  await page.screenshot({ path: `${OUT}/mobile-${width}x${height}-saturn-full.png` });

  // Kapatma butonu → min
  await page.click('#sheet-close');
  await page.waitForTimeout(450);
  check(
    `${label}: kapatma butonu sayfayı küçültür`,
    await page.evaluate(() => document.getElementById('info-panel').dataset.sheet === 'min' && Math.abs(document.getElementById('info-panel').getBoundingClientRect().height - 56) < 1.5),
  );

  // Sürükleme: başlıktan yukarı çekince açılır, aşağı çekince kapanır
  const hdr = await page.locator('#sheet-header').boundingBox();
  const hx = hdr.x + hdr.width / 2;
  const hy = hdr.y + hdr.height / 2;
  await page.mouse.move(hx, hy);
  await page.mouse.down();
  await page.mouse.move(hx, hy - 40, { steps: 4 });
  await page.mouse.move(hx, hy - 170, { steps: 8 });
  await page.mouse.up();
  await page.waitForTimeout(450);
  const afterUp = await page.evaluate(() => ({ state: document.getElementById('info-panel').dataset.sheet, h: document.getElementById('info-panel').getBoundingClientRect().height }));
  check(`${label}: yukarı sürükleme sayfayı açar`, afterUp.state === 'half' || afterUp.state === 'full', JSON.stringify(afterUp));

  const hdr2 = await page.locator('#sheet-header').boundingBox();
  const hx2 = hdr2.x + hdr2.width / 2;
  const hy2 = hdr2.y + hdr2.height / 2;
  await page.mouse.move(hx2, hy2);
  await page.mouse.down();
  await page.mouse.move(hx2, hy2 + 120, { steps: 6 });
  await page.mouse.move(hx2, Math.min(height - 20, hy2 + 520), { steps: 10 });
  await page.mouse.up();
  await page.waitForTimeout(450);
  const afterDown = await page.evaluate(() => ({ state: document.getElementById('info-panel').dataset.sheet, h: document.getElementById('info-panel').getBoundingClientRect().height }));
  check(`${label}: aşağı sürükleme sayfayı küçültür`, afterDown.state === 'min', JSON.stringify(afterDown));

  // Sinematik mod
  await page.click('#btn-cinematic');
  await page.waitForTimeout(600);
  const cine = await page.evaluate(() => {
    const vis = (sel) => {
      const el = document.querySelector(sel);
      const cs = getComputedStyle(el);
      const r = el.getBoundingClientRect();
      return cs.display !== 'none' && cs.visibility !== 'hidden' && r.width > 0;
    };
    const exit = document.getElementById('btn-exit-cinematic').getBoundingClientRect();
    return {
      cls: document.getElementById('app').classList.contains('is-cinematic'),
      brand: vis('.brand'),
      sheet: vis('#info-panel'),
      bar: vis('#controlbar'),
      menu: vis('#menu-toggle'),
      cine: vis('#btn-cinematic'),
      exitVisible: vis('#btn-exit-cinematic'),
      exit: { left: exit.left, top: exit.top, width: exit.width, height: exit.height },
    };
  });
  check(
    `${label}: sinematik mod tüm arayüzü gizler, çıkış butonu kalır`,
    cine.cls && !cine.brand && !cine.sheet && !cine.bar && !cine.menu && !cine.cine && cine.exitVisible && cine.exit.width >= 44 && cine.exit.height >= 44,
    JSON.stringify(cine),
  );
  await page.screenshot({ path: `${OUT}/mobile-${width}x${height}-cinematic.png` });
  await page.click('#btn-exit-cinematic');
  await page.waitForTimeout(500);
  const afterCine = await page.evaluate(() => ({
    cls: document.getElementById('app').classList.contains('is-cinematic'),
    sheetVisible: getComputedStyle(document.getElementById('info-panel')).display !== 'none',
    barVisible: getComputedStyle(document.getElementById('controlbar')).display !== 'none',
  }));
  check(`${label}: sinematik moddan çıkış arayüzü geri getirir`, !afterCine.cls && afterCine.sheetVisible && afterCine.barVisible, JSON.stringify(afterCine));

  // Sıfırla
  await page.click('#btn-reset');
  await waitFree(page);
  check(
    `${label}: sıfırlama çalışır`,
    await page.evaluate(() => window.__solaris.getState().selectedId === null && document.getElementById('sheet-title').textContent === 'Güneş Sistemi'),
  );

  // Uydu seçimi: menüde gezegenler gibi listelenir, kendi bilgi paneliyle açılır
  {
    await page.click('#menu-toggle');
    await page.waitForTimeout(340);
    const drawerCount = await page.evaluate(() => document.querySelectorAll('#body-list .body-item').length);
    await page.evaluate(() => document.querySelector('#body-list button[data-id="titan"]').scrollIntoView({ block: 'center' }));
    await page.waitForTimeout(150);
    await page.click('#body-list button[data-id="titan"]');
    await waitFollow(page);
    const moon = await page.evaluate(() => {
      const panel = document.getElementById('info-panel');
      const label = document.querySelector('.label[data-id="titan"]');
      return {
        title: document.getElementById('sheet-title').textContent,
        state: panel.dataset.sheet,
        labelVisible: Boolean(label && !label.classList.contains('is-hidden')),
        labels: [...document.querySelectorAll('.label:not(.is-hidden)')].map((el) => el.dataset.id),
        panelTitle: document.querySelector('.info-title')?.textContent,
        stats: document.querySelectorAll('.stat').length,
        menuOpen: document.getElementById('sidebar').classList.contains('is-open'),
      };
    });
    check(`${label}: menüde 17 öğe (uydular dahil)`, drawerCount === 17 && !moon.menuOpen, `sayı=${drawerCount}`);
    check(
      `${label}: uydu seçimi (Titan) sayfayı açmaz, etiketi görünür`,
      moon.title === 'Titan' && moon.state === 'min' && moon.panelTitle === 'Titan' && moon.stats === 6 && moon.labelVisible && moon.labels.length === 1 && moon.labels[0] === 'titan',
      JSON.stringify(moon),
    );
    const expectedW = width <= 700 ? 512 : 1024;
    const expectedFolder = width <= 700 ? '1k' : '2k';
    const titanTex = await page.evaluate(async () => {
      const s = window.__solaris;
      await s.ensureMoonTexture('titan');
      const mat = s.solar.getBody('titan').mesh.material;
      return {
        ...s.moonTextureInfo('titan'),
        color: mat.color.getHexString(),
        isMoonMap: mat.map.uuid === s.solar.getBody('moon').mesh.material.map.uuid,
      };
    });
    check(
      `${label}: Titan haritası cihaz kademesine göre ${expectedW}×${expectedW / 2} ve Ay'dan farklı`,
      titanTex.width === expectedW && titanTex.height === expectedW / 2 && (titanTex.src || '').endsWith(`/textures/${expectedFolder}/titan.jpg`) && titanTex.color === 'ffffff' && !titanTex.isMoonMap,
      JSON.stringify(titanTex),
    );
    await page.screenshot({ path: `${OUT}/mobile-${width}x${height}-moon-titan.png` });
    await page.click('#sheet-handle');
    await page.waitForTimeout(450);
    await page.click('#sheet-handle');
    await page.waitForTimeout(450);
    const moonFull = await page.evaluate(() => ({
      state: document.getElementById('info-panel').dataset.sheet,
      fact: getComputedStyle(document.querySelector('.fact')).display,
      h: Math.round(document.getElementById('info-panel').getBoundingClientRect().height),
    }));
    check(`${label}: uydu bilgi sayfası geniş kademede tüm bilgileri gösterir`, moonFull.state === 'full' && moonFull.fact !== 'none' && moonFull.h > 300, JSON.stringify(moonFull));
    await page.screenshot({ path: `${OUT}/mobile-${width}x${height}-moon-titan-full.png` });
    await page.click('#btn-reset');
    await waitFree(page);
  }

  check(`${label}: konsol temiz`, logs.length === 0, logs.join(' | '));
  check(`${label}: başarısız ağ isteği yok`, badRequests.length === 0, badRequests.join(' | '));
  await ctx.close();
}

async function landscape(width, height, label) {
  console.log(`\n— Yatay mobil ${label} —`);
  const { ctx, page, logs, badRequests } = await open({ width, height }, { dpr: 2, mobile: true });
  const st = await page.evaluate(() => {
    const sheet = document.getElementById('info-panel').getBoundingClientRect();
    const bar = document.getElementById('controlbar').getBoundingClientRect();
    return {
      sw: document.documentElement.scrollWidth,
      iw: window.innerWidth,
      ih: window.innerHeight,
      sheet: { top: sheet.top, left: sheet.left, right: sheet.right, bottom: sheet.bottom, height: sheet.height },
      bar: { top: bar.top, left: bar.left, right: bar.right, bottom: bar.bottom, height: bar.height },
      ratio: sheet.top / window.innerHeight,
    };
  });
  check(`${label}: taşma yok`, st.sw <= st.iw, `${st.sw}/${st.iw}`);
  check(`${label}: sahne alanı >= %80`, st.ratio >= 0.8, `oran=${(st.ratio * 100).toFixed(1)}%`);
  check(
    `${label}: sayfa ve kontrol çubuğu aynı satırda, çakışmıyor`,
    st.sheet.right <= st.bar.left - 4 && Math.abs(st.sheet.bottom - st.bar.bottom) < 2 && st.bar.right <= st.iw,
    JSON.stringify({ sheet: st.sheet, bar: st.bar }),
  );
  await page.screenshot({ path: `${OUT}/mobile-landscape-${width}x${height}-overview.png` });

  // Çekmece: iki sütun, 9 cismin tamamı kaydırmadan görünür
  await page.click('#menu-toggle');
  await page.waitForTimeout(340);
  const drawer = await page.evaluate(() => {
    const list = document.getElementById('body-list');
    const items = [...list.querySelectorAll('.body-item')];
    const last = items[items.length - 1].getBoundingClientRect();
    const heading = document.querySelector('#sidebar .panel-heading');
    return {
      count: items.length,
      scrollNeeded: list.scrollHeight > list.clientHeight + 1,
      lastVisible: last.bottom <= window.innerHeight && last.bottom > 0,
      cols: getComputedStyle(list).gridTemplateColumns.split(' ').filter(Boolean).length,
      headingDisplay: heading ? getComputedStyle(heading).display : 'none',
    };
  });
  check(`${label}: çekmece üç sütun ve 17 cismin tamamı görünür`, drawer.count === 17 && drawer.cols === 3 && !drawer.scrollNeeded && drawer.lastVisible && drawer.headingDisplay === 'none', JSON.stringify(drawer));
  await page.screenshot({ path: `${OUT}/mobile-landscape-${width}x${height}-menu.png` });
  await page.keyboard.press('Escape');
  await page.waitForTimeout(260);

  // Satürn seçimi + alt sayfa: yatayda orta kademe atlanır (min ↔ full)
  await page.click('#menu-toggle');
  await page.waitForTimeout(300);
  await page.click('#body-list button[data-id="saturn"]');
  await waitFollow(page);
  const sel = await page.evaluate(() => ({ state: document.getElementById('info-panel').dataset.sheet, h: document.getElementById('info-panel').getBoundingClientRect().height }));
  check(`${label}: seçim sonrası sayfa min kalır`, sel.state === 'min' && sel.h <= 57.5, JSON.stringify(sel));
  await page.click('#sheet-handle');
  await page.waitForTimeout(500);
  const fullState = await page.evaluate(() => {
    const panel = document.getElementById('info-panel');
    const r = panel.getBoundingClientRect();
    return { state: panel.dataset.sheet, h: r.height, top: r.top, factDisplay: getComputedStyle(document.querySelector('.fact')).display };
  });
  check(`${label}: yatayda orta kademe atlanır (min → full)`, fullState.state === 'full' && fullState.h > 200 && fullState.factDisplay !== 'none', JSON.stringify(fullState));
  await page.screenshot({ path: `${OUT}/mobile-landscape-${width}x${height}-saturn-full.png` });
  await page.click('#sheet-close');
  await page.waitForTimeout(460);
  check(`${label}: kapatma sayfayı min'e döndürür`, await page.evaluate(() => document.getElementById('info-panel').dataset.sheet === 'min' && Math.abs(document.getElementById('info-panel').getBoundingClientRect().height - 56) < 1.5));

  check(`${label}: konsol temiz`, logs.length === 0, logs.join(' | '));
  check(`${label}: başarısız ağ isteği yok`, badRequests.length === 0, badRequests.join(' | '));
  await ctx.close();
}

try {
  await desktop();
  await mobile(390, 844, '390×844');
  await mobile(360, 800, '360×800');
  await mobile(430, 932, '430×932');
  await mobile(768, 1024, '768×1024');
  await mobile(320, 568, '320×568');
  await landscape(844, 390, '844×390');
  await landscape(740, 360, '740×360');
} catch (err) {
  failed += 1;
  console.error('Test çalıştırma hatası:', err);
}

await browser.close();

console.log(`\nSonuç: ${passed} kontrol geçti, ${failed} kontrol başarısız.`);
if (failed > 0) process.exitCode = 1;
