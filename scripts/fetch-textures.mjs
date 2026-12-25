/**
 * Doku indirme ve hazırlama betiği.
 *
 * Kaynaklar:
 *  - NASA SVS CGI Moon Kit (kamuya açık, NASA): Ay renk haritası (4K TIF)
 *  - Solar System Scope "Solar Textures" (CC BY 4.0, NASA verilerinden türetilmiş):
 *    diğer tüm gezegen, Güneş, Dünya ve Samanyolu haritaları
 *  - USGS Astrogeology / NASA / JPL / LPI / CaltechDATA: Ay dışındaki 7 uydunun
 *    gerçek equirectangular yüzey haritaları (kaynak ve lisanslar için README).
 *    Europa ve Callisto'da yüksek çözünürlüklü gri USGS mozaiği (parlaklık) ile
 *    gerçek renkli uydu haritası (renk/kroma) birleştirilir.
 *
 * Kaynak dosyalar assets-src/ altında önbelleğe alınır. Her doku için üç varyant üretilir:
 *   public/textures/<ad>       → HD (gezegenler 4K/2K, uydular 2048×1024) masaüstü
 *   public/textures/2k/<ad>    → 2K (gezegenler 2048×1024, uydular 1024×512) tablet
 *   public/textures/1k/<ad>    → 1K (gezegenler 1024×512, uydular 512×256) telefon/önizleme
 *
 * İndirme atomiktir (.part → rename); bozuk önbellek dosyaları doğrulanıp yeniden indirilir.
 * Çalışma zamanında harici sunucuya ihtiyaç yoktur.
 *
 * Kullanım: npm run textures
 *           npm run textures -- io.jpg europa.jpg   (yalnızca seçili dokuları üret)
 */
import { createWriteStream } from 'node:fs';
import { mkdir, access, stat, rename, unlink } from 'node:fs/promises';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const SRC_DIR = path.join(ROOT, 'assets-src');
const OUT_DIR = path.join(ROOT, 'public', 'textures');
const OUT_2K = path.join(OUT_DIR, '2k');
const OUT_1K = path.join(OUT_DIR, '1k');

const SSS = 'https://www.solarsystemscope.com/textures/download/';
const NASA_MOON =
  'https://assets.science.nasa.gov/content/dam/science/cds/svs/a000000/a004700/a004720/lroc_color_16bit_srgb_4k.tif';
const USGS_MOSAIC = 'https://planetarymaps.usgs.gov/mosaic/';
const NASA_PIA18435 =
  'https://assets.science.nasa.gov/content/dam/science/psd/photojournal/pia/pia18/pia18435/PIA18435.jpg';
const TITAN_VIMS_ISS = 'https://data.caltech.edu/records/8q9an-yt176/files/Titan_VIMS-ISS.jpg?download=1';
const JONSSON_EUROPA = 'https://planetary.s3.amazonaws.com/web/assets/pictures/20150218_europa_global_map_20000x10000.jpg';
const JONSSON_CALLISTO = 'https://bjj.mmedia.is/data/callisto/callisto.jpg';

const SHARP_LIMITS = { limitInputPixels: 250_000_000 };

/** Uydu haritaları: HD 2048×1024, 2K 1024×512, 1K 512×256 (GPU belleği dostu). */
const MOON_TIERS = { width: 2048, height: 1024, width2k: 1024, height2k: 512, width1k: 512, height1k: 256 };

/**
 * @typedef {Object} SourceItem
 * @property {string} out
 * @property {string} url
 * @property {string} [fallbackUrl]
 * @property {number} width
 * @property {number} height
 * @property {number} [width2k]
 * @property {number} [height2k]
 * @property {number} [width1k]
 * @property {number} [height1k]
 * @property {'jpeg'|'png'} format
 * @property {number} [quality]
 * @property {boolean} [negate]
 * @property {[number, number]} [linear]  [a, b] → a*input + b (8-bit)
 * @property {{brightness:number, saturation:number, gamma:number}} [enhance]
 * @property {string} [colorUrl]  Gerçek renk haritası; gri kaynağın parlaklığıyla birleştirilir
 * @property {{left?:number, top?:number, width:number, height:number}} [colorCrop]  Renk kaynağından kırpılacak alan
 * @property {boolean} [moon]  Uydu haritası: boş veri doldurma + sarmal dikiş yumuşatma uygulanır
 * @property {number} [gapBlur]  Boş veri doldurmada yumuşatma yarıçapı (piksel)
 */

/** @type {SourceItem[]} */
const SOURCES = [
  // --- Solar System Scope (CC BY 4.0) ---
  { out: 'sun.jpg', url: SSS + '8k_sun.jpg', width: 4096, height: 2048, format: 'jpeg', quality: 88 },
  { out: 'mercury.jpg', url: SSS + '8k_mercury.jpg', width: 4096, height: 2048, format: 'jpeg', quality: 88 },
  { out: 'venus_surface.jpg', url: SSS + '8k_venus_surface.jpg', width: 2048, height: 1024, format: 'jpeg', quality: 88 },
  { out: 'venus_atmosphere.jpg', url: SSS + '4k_venus_atmosphere.jpg', width: 4096, height: 2048, format: 'jpeg', quality: 86 },
  { out: 'earth_day.jpg', url: SSS + '8k_earth_daymap.jpg', width: 4096, height: 2048, format: 'jpeg', quality: 90 },
  { out: 'earth_night.jpg', url: SSS + '8k_earth_nightmap.jpg', width: 4096, height: 2048, format: 'jpeg', quality: 90 },
  { out: 'earth_clouds.jpg', url: SSS + '8k_earth_clouds.jpg', width: 4096, height: 2048, format: 'jpeg', quality: 88 },
  { out: 'earth_normal.jpg', url: SSS + '8k_earth_normal_map.tif', width: 4096, height: 2048, format: 'jpeg', quality: 92 },
  // Okyanuslar açık renk (pürüzsüz), karalar koyu renktir. Three.js roughnessMap
  // beyazı "pürüzlü" saydığı için harita negatiflenir; ardından doğrusal dönüşümle
  // okyanus pürüzlülüğü ~0.40'a yükseltilir (ayna gibi parlayan beyaz leke oluşmasın).
  {
    out: 'earth_specular.jpg',
    url: SSS + '8k_earth_specular_map.tif',
    width: 4096,
    height: 2048,
    format: 'jpeg',
    quality: 90,
    negate: true,
    linear: [0.58, 102],
  },
  { out: 'mars.jpg', url: SSS + '8k_mars.jpg', width: 4096, height: 2048, format: 'jpeg', quality: 88 },
  { out: 'jupiter.jpg', url: SSS + '8k_jupiter.jpg', width: 4096, height: 2048, format: 'jpeg', quality: 88 },
  { out: 'saturn.jpg', url: SSS + '8k_saturn.jpg', width: 4096, height: 2048, format: 'jpeg', quality: 88 },
  { out: 'saturn_ring.png', url: SSS + '2k_saturn_ring_alpha.png', width: 2048, height: 64, format: 'png' },
  { out: 'uranus.jpg', url: SSS + '2k_uranus.jpg', width: 2048, height: 1024, format: 'jpeg', quality: 90 },
  { out: 'neptune.jpg', url: SSS + '2k_neptune.jpg', width: 2048, height: 1024, format: 'jpeg', quality: 90 },
  // Kaynak Samanyolu haritası çok karanlık; arka planda okunabilmesi için hafifçe aydınlatılır.
  {
    out: 'milkyway.jpg',
    url: SSS + '8k_stars_milky_way.jpg',
    width: 4096,
    height: 2048,
    format: 'jpeg',
    quality: 86,
    enhance: { brightness: 2.4, saturation: 1.7, gamma: 1.45 },
  },

  // --- NASA SVS CGI Moon Kit (kamuya açık) ---
  {
    out: 'moon.jpg',
    url: NASA_MOON,
    fallbackUrl: SSS + '8k_moon.jpg',
    width: 4096,
    height: 2048,
    format: 'jpeg',
    quality: 90,
  },

  // --- Ay dışındaki 7 uydu: gerçek yüzey haritaları (HD 2048×1024 / 2K 1024×512 / 1K 512×256) ---
  // Io: USGS Galileo SSI + Voyager renkli birleşik mozaik (1 km/px, kamu malı).
  {
    out: 'io.jpg',
    url: USGS_MOSAIC + 'Io_GalileoSSI-Voyager_Global_Mosaic_ClrMerge_1km.tif',
    ...MOON_TIERS,
    moon: true,
    format: 'jpeg',
    quality: 88,
  },
  // Europa: USGS 500 m gri mozaik (parlaklık) + Björn Jónsson gerçek renk haritası (kroma).
  {
    out: 'europa.jpg',
    url: USGS_MOSAIC + 'Europa_Voyager_GalileoSSI_global_mosaic_500m.tif',
    colorUrl: JONSSON_EUROPA,
    // Jónsson haritasının altındaki 400 px'lik imza şeridi kırpılır (harita 20000×10000).
    colorCrop: { left: 0, top: 0, width: 20000, height: 10000 },
    ...MOON_TIERS,
    moon: true,
    format: 'jpeg',
    quality: 88,
  },
  // Ganymede: USGS Voyager + Galileo SSI renkli küresel mozaik (1,4 km/px, kamu malı).
  {
    out: 'ganymede.jpg',
    url: USGS_MOSAIC + 'Ganymede_Voyager_GalileoSSI_Global_ClrMosaic_1435m.tif',
    ...MOON_TIERS,
    moon: true,
    format: 'jpeg',
    quality: 88,
  },
  // Callisto: USGS 1 km gri mozaik (parlaklık) + Björn Jónsson gerçek renk haritası (kroma).
  {
    out: 'callisto.jpg',
    url: USGS_MOSAIC + 'Callisto_Voyager_GalileoSSI_global_mosaic_1km.tif',
    colorUrl: JONSSON_CALLISTO,
    ...MOON_TIERS,
    moon: true,
    format: 'jpeg',
    quality: 88,
  },
  // Titan: Cassini VIMS + ISS birleşik gerçek renkli küresel harita (Seignovert vd., 2019; BSD-3-Clause).
  {
    out: 'titan.jpg',
    url: TITAN_VIMS_ISS,
    ...MOON_TIERS,
    moon: true,
    format: 'jpeg',
    quality: 88,
  },
  // Enceladus: NASA/JPL-Caltech/SSI/LPI 2014 3 renkli küresel harita (IR3/GRN/UV3, 100 m/px, kamu malı).
  {
    out: 'enceladus.jpg',
    url: NASA_PIA18435,
    ...MOON_TIERS,
    moon: true,
    // PIA18435 geliştirilmiş 3 renkli (IR3/GRN/UV3) harita; parlak buz yüzeyi
    // sahnede doğru okunsun diye parlaklık 1,4× ölçeklenir (renk dengesi korunur).
    gain: 1.4,
    format: 'jpeg',
    quality: 88,
  },
  // Triton: USGS Voyager 2 renkli küresel mozaik (600 m/px, kamu malı).
  {
    out: 'triton.jpg',
    url: USGS_MOSAIC + 'Triton_Voyager2_ClrMosaic_GlobalFill_600m.tif',
    ...MOON_TIERS,
    moon: true,
    // Voyager 2'nin aydınlatmadığı kuzey bölgesi (haritanın ~%38'i) siyah;
    // komşu gerçek verilerden yumuşak dalga doldurmasıyla tamamlanır (bkz. README).
    // Geniş yarıçap, doldurulan bölgede dikey renk şeritlerini önler.
    gapBlur: 160,
    format: 'jpeg',
    quality: 88,
  },
];

async function exists(p) {
  try {
    await access(p);
    return true;
  } catch {
    return false;
  }
}

function shortName(url) {
  return url.split('/').pop().split('?')[0];
}

/** Önbellekteki dosyanın gerçekten açılabilir bir görsel olup olmadığını doğrular. */
async function isValidImage(file) {
  try {
    if ((await stat(file)).size < 1024) return false;
    const meta = await sharp(file, SHARP_LIMITS).metadata();
    return Boolean(meta.width && meta.height);
  } catch {
    return false;
  }
}

async function download(url, dest) {
  if (await isValidImage(dest)) {
    console.log(`  · önbellekten: ${path.basename(dest)}`);
    return;
  }
  if (await exists(dest)) {
    console.warn(`  ! bozuk önbellek dosyası siliniyor: ${path.basename(dest)}`);
    await unlink(dest).catch(() => {});
  }
  console.log(`  ↓ indiriliyor: ${url}`);
  const part = `${dest}.part`;
  try {
    const res = await fetch(url, {
      headers: { 'User-Agent': 'Mozilla/5.0 (solar-system-project)' },
      signal: AbortSignal.timeout(600000),
    });
    if (!res.ok || !res.body) throw new Error(`HTTP ${res.status} — ${url}`);
    await pipeline(Readable.fromWeb(res.body), createWriteStream(part));
    if (!(await isValidImage(part))) throw new Error(`indirilen dosya geçerli bir görsel değil — ${url}`);
    await rename(part, dest);
  } catch (err) {
    await unlink(part).catch(() => {});
    throw err;
  }
}

function buildPipeline(srcPath, item, width, height) {
  let p = sharp(srcPath, SHARP_LIMITS).rotate();
  if (item.negate) p = p.negate({ alpha: false });
  if (item.enhance) {
    p = p
      .modulate({ brightness: item.enhance.brightness, saturation: item.enhance.saturation })
      .gamma(item.enhance.gamma);
  }
  return p.resize(width, height, { fit: 'fill', kernel: 'lanczos3' });
}

async function writeVariant(srcPath, item, outPath, width, height, quality) {
  // Doğrusal dönüşüm (ör. okyanus pürüzlülüğü) iki aşamada uygulanır; böylece
  // sharp'ın iç işlem sırasına bağımlı kalınmaz: önce negatif + yeniden boyutlandırma,
  // sonra 8-bit ham veri üzerinde a*input + b.
  if (item.linear) {
    let base = sharp(srcPath, SHARP_LIMITS).rotate();
    if (item.negate) base = base.negate({ alpha: false });
    const { data, info } = await base
      .resize(width, height, { fit: 'fill', kernel: 'lanczos3' })
      .toColourspace('srgb')
      .raw()
      .toBuffer({ resolveWithObject: true });
    const [a, b] = item.linear;
    await sharp(data, { raw: { width: info.width, height: info.height, channels: info.channels } })
      .linear(a, b)
      .jpeg({ quality, mozjpeg: true, chromaSubsampling: '4:4:4' })
      .toFile(outPath);
    return;
  }
  const p = buildPipeline(srcPath, item, width, height);
  if (item.format === 'png') {
    await p.png({ compressionLevel: 9 }).toFile(outPath);
  } else {
    await p.jpeg({ quality, mozjpeg: true, chromaSubsampling: '4:4:4' }).toFile(outPath);
  }
}

/** Hızlı ayrılabilir kutu bulanıklığı (RGB Float32 tampon). */
function boxBlurRGB(src, w, h, r) {
  const tmp = new Float32Array(w * h * 3);
  const out = new Float32Array(w * h * 3);
  const div = 2 * r + 1;
  for (let y = 0; y < h; y++) {
    const row = y * w * 3;
    for (let c = 0; c < 3; c++) {
      let sum = 0;
      for (let x = -r; x <= r; x++) sum += src[row + Math.min(w - 1, Math.max(0, x)) * 3 + c];
      for (let x = 0; x < w; x++) {
        tmp[row + x * 3 + c] = sum / div;
        sum += src[row + Math.min(w - 1, x + r + 1) * 3 + c] - src[row + Math.max(0, x - r) * 3 + c];
      }
    }
  }
  for (let x = 0; x < w; x++) {
    for (let c = 0; c < 3; c++) {
      let sum = 0;
      for (let y = -r; y <= r; y++) sum += tmp[(Math.min(h - 1, Math.max(0, y)) * w + x) * 3 + c];
      for (let y = 0; y < h; y++) {
        out[(y * w + x) * 3 + c] = sum / div;
        sum += tmp[(Math.min(h - 1, y + r + 1) * w + x) * 3 + c] - tmp[(Math.max(0, y - r) * w + x) * 3 + c];
      }
    }
  }
  return out;
}

/**
 * Kaynak haritalardaki siyah "veri yok" (no-data) piksellerini doldurur.
 * Sınırda başlayan dalga (BFS) ile her boş piksel, daha önce doldurulmuş
 * komşularının ortalamasını alır (harmonik benzeri yumuşak devam); böylece
 * dikey çizgi/streak oluşmaz. Ardından yalnızca doldurulan piksellere küçük
 * yarıçaplı bulanıklık uygulanır. Kutup ve mozaik boşlukları siyah kalmaz.
 */
function fillNoDataRGB(data, w, h, blur = 12, threshold = 10) {
  const n = w * h;
  const mask = new Uint8Array(n);
  let invalid = 0;
  for (let i = 0; i < n; i++) {
    if (Math.max(data[i * 3], data[i * 3 + 1], data[i * 3 + 2]) < threshold) {
      mask[i] = 1;
      invalid += 1;
    }
  }
  if (!invalid) return { data, filled: 0 };

  const src = new Float32Array(n * 3);
  for (let i = 0; i < n * 3; i++) src[i] = data[i];
  const known = new Uint8Array(n);
  for (let i = 0; i < n; i++) known[i] = mask[i] ? 0 : 1;

  const queue = new Int32Array(n);
  const queued = new Uint8Array(n);
  let head = 0;
  let tail = 0;
  const nb = [-1, 1, -w, w, -w - 1, -w + 1, w - 1, w + 1];
  const enqueue = (i) => {
    if (!known[i] && !queued[i]) {
      queued[i] = 1;
      queue[tail++] = i;
    }
  };
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      if (known[i]) continue;
      let touches = false;
      for (let k = 0; k < 8 && !touches; k++) {
        const j = i + nb[k];
        if (j < 0 || j >= n) continue;
        const dx = Math.abs((j % w) - x);
        if (dx > 1) continue; // satır sarmasını engelle
        if (known[j]) touches = true;
      }
      if (touches) enqueue(i);
    }
  }

  while (head < tail) {
    const i = queue[head++];
    if (known[i]) continue;
    const x = i % w;
    const y = (i - x) / w;
    let r = 0;
    let g = 0;
    let b = 0;
    let cnt = 0;
    for (let k = 0; k < 8; k++) {
      const j = i + nb[k];
      if (j < 0 || j >= n) continue;
      const dx = Math.abs((j % w) - x);
      const dy = Math.abs(((j - (j % w)) / w) - y);
      if (dx > 1 || dy > 1) continue;
      if (!known[j]) continue;
      r += src[j * 3];
      g += src[j * 3 + 1];
      b += src[j * 3 + 2];
      cnt += 1;
    }
    if (cnt === 0) {
      queued[i] = 0;
      continue;
    }
    src[i * 3] = r / cnt;
    src[i * 3 + 1] = g / cnt;
    src[i * 3 + 2] = b / cnt;
    known[i] = 1;
    for (let k = 0; k < 8; k++) {
      const j = i + nb[k];
      if (j < 0 || j >= n) continue;
      const dx = Math.abs((j % w) - x);
      const dy = Math.abs(((j - (j % w)) / w) - y);
      if (dx > 1 || dy > 1) continue;
      enqueue(j);
    }
  }

  // Kuşatılamayan artıklar (teorik) için genel ortalama
  let ar = 0;
  let ag = 0;
  let ab = 0;
  let ac = 0;
  for (let i = 0; i < n; i++) {
    if (!known[i]) continue;
    ar += src[i * 3];
    ag += src[i * 3 + 1];
    ab += src[i * 3 + 2];
    ac += 1;
  }
  for (let i = 0; i < n; i++) {
    if (known[i]) continue;
    src[i * 3] = ar / ac;
    src[i * 3 + 1] = ag / ac;
    src[i * 3 + 2] = ab / ac;
  }

  if (blur > 0) {
    const blurred = boxBlurRGB(src, w, h, blur);
    for (let i = 0; i < n; i++) {
      if (!mask[i]) continue;
      for (let c = 0; c < 3; c++) src[i * 3 + c] = blurred[i * 3 + c];
    }
  }

  for (let i = 0; i < n * 3; i++) data[i] = Math.max(0, Math.min(255, Math.round(src[i])));
  return { data, filled: invalid / n };
}

/**
 * Equirectangular haritanın kutup bölgelerinde (üst/alt %4) enlem daralmasından
 * kaynaklanan dikey çizgi/streak bozulmalarını yatay ağırlıklı bulanıklıkla
 * yumuşatır. Kutba yaklaştıkça ağırlık artar; kutuplar tüm boylamların birleştiği
 * nokta olduğundan bu bölge zaten tek renge yakındır.
 */
function softenPoles(data, w, h, frac = 0.04) {
  const rows = Math.max(2, Math.round(h * frac));
  const r = Math.max(6, Math.round(w / 48));
  const src = new Float32Array(w * h * 3);
  for (let i = 0; i < w * h * 3; i++) src[i] = data[i];
  const blurred = boxBlurRGB(src, w, h, r);
  const blendRow = (y, weight) => {
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 3;
      for (let c = 0; c < 3; c++) data[i + c] = Math.round(data[i + c] * (1 - weight) + blurred[i + c] * weight);
    }
  };
  for (let y = 0; y < rows; y++) {
    const t = 1 - y / rows;
    blendRow(y, t * t);
    blendRow(h - 1 - y, t * t);
  }
}

/**
 * Equirectangular haritanın sol/sağ kenarlarını (UV sarmal dikişi) çapraz
 * geçişle birleştirir; böylece küre üzerinde dikiş çizgisi görünmez.
 */
function blendWrapSeam(data, w, h, band) {
  const orig = Buffer.from(data);
  for (let i = 0; i < band; i++) {
    const wgt = 0.5 * (1 - i / band);
    const li = w - 1 - i;
    const ri = i;
    for (let y = 0; y < h; y++) {
      const a = (y * w + li) * 3;
      const b = (y * w + ri) * 3;
      for (let k = 0; k < 3; k++) {
        const av = orig[a + k];
        const bv = orig[b + k];
        data[a + k] = Math.round((1 - wgt) * av + wgt * bv);
        data[b + k] = Math.round((1 - wgt) * bv + wgt * av);
      }
    }
  }
}

/** Uydu kaynağını hedef çözünürlükte RGB tampona indirger, kırpar ve boşlukları doldurur. */
async function prepareMoonRaw(file, item, width, height, { crop = null, gapBlur = 12 } = {}) {
  let p = sharp(file, SHARP_LIMITS).rotate();
  if (crop) {
    p = p.extract({ left: crop.left ?? 0, top: crop.top ?? 0, width: crop.width, height: crop.height });
  }
  const { data, info } = await p
    .resize(width, height, { fit: 'fill', kernel: 'lanczos3' })
    .removeAlpha()
    .toColourspace('srgb')
    .raw()
    .toBuffer({ resolveWithObject: true });
  if (info.channels !== 3) throw new Error(`beklenmeyen kanal sayısı: ${info.channels}`);
  const rgb = Buffer.from(data);
  const fill = fillNoDataRGB(rgb, width, height, gapBlur);
  return { rgb, fill };
}

/** RGB tamponu JPEG olarak yazar. */
async function encodeRGB(data, width, height, quality, outPath) {
  await sharp(data, { raw: { width, height, channels: 3 } })
    .jpeg({ quality, mozjpeg: true, chromaSubsampling: '4:4:4' })
    .toFile(outPath);
}

/**
 * Yüksek çözünürlüklü gri mozaikten parlaklık (Y), gerçek renkli uydu haritasından
 * kroma (Cb/Cr) alır ve YCbCr → RGB dönüşümüyle birleştirir. Renkler rastgele
 * üretilmez; tüm renk bilgisi gerçek gözlem haritasından gelir. Parlaklık, renk
 * haritasının ortalama tonuna ölçeklenir; böylece çift gölgeleme oluşmaz.
 */
function colorizeBuffers(gray, color, width, height) {
  const n = width * height;
  const cb = new Float32Array(n);
  const cr = new Float32Array(n);
  let sumY = 0;
  let sumG = 0;
  for (let i = 0; i < n; i++) {
    const r = color[i * 3] / 255;
    const gr = color[i * 3 + 1] / 255;
    const b = color[i * 3 + 2] / 255;
    const y = 0.299 * r + 0.587 * gr + 0.114 * b;
    sumY += y;
    sumG += (0.299 * gray[i * 3] + 0.587 * gray[i * 3 + 1] + 0.114 * gray[i * 3 + 2]) / 255;
    cb[i] = (b - y) * 0.564;
    cr[i] = (r - y) * 0.713;
  }
  const gain = sumG > 1e-4 ? sumY / sumG : 1;

  const out = Buffer.allocUnsafe(n * 3);
  for (let i = 0; i < n; i++) {
    const gy = (0.299 * gray[i * 3] + 0.587 * gray[i * 3 + 1] + 0.114 * gray[i * 3 + 2]) / 255;
    const y = Math.min(1, Math.max(0, gy * gain));
    const R = y + 1.402 * cr[i];
    const G = y - 0.344136 * cb[i] - 0.714136 * cr[i];
    const B = y + 1.772 * cb[i];
    out[i * 3] = Math.max(0, Math.min(255, Math.round(R * 255)));
    out[i * 3 + 1] = Math.max(0, Math.min(255, Math.round(G * 255)));
    out[i * 3 + 2] = Math.max(0, Math.min(255, Math.round(B * 255)));
  }
  return out;
}

/** Uydu dokusunun bir varyantını üretir: boşluk doldurma, renklendirme, sarmal dikiş. */
async function writeMoonVariant(grayPath, colorPath, item, outPath, width, height, quality) {
  const scale = width / 2048;
  const gapBlur = Math.max(2, Math.round((item.gapBlur ?? 12) * scale));
  const gray = await prepareMoonRaw(grayPath, item, width, height, { gapBlur });
  let out = gray.rgb;
  if (colorPath) {
    const color = await prepareMoonRaw(colorPath, item, width, height, { crop: item.colorCrop ?? null, gapBlur });
    out = colorizeBuffers(gray.rgb, color.rgb, width, height);
  }
  if (item.gain && item.gain !== 1) {
    for (let i = 0; i < out.length; i++) out[i] = Math.min(255, Math.round(out[i] * item.gain));
  }
  softenPoles(out, width, height, 0.04);
  blendWrapSeam(out, width, height, Math.max(4, Math.round(width * 0.008)));
  await encodeRGB(out, width, height, quality, outPath);
  return { filled: gray.fill.filled };
}

async function processOne(item) {
  await mkdir(SRC_DIR, { recursive: true });
  await mkdir(OUT_2K, { recursive: true });
  await mkdir(OUT_1K, { recursive: true });

  let srcPath = path.join(SRC_DIR, shortName(item.url));
  try {
    await download(item.url, srcPath);
  } catch (err) {
    if (!item.fallbackUrl) throw err;
    console.warn(`  ! birincil kaynak başarısız (${err.message}); yedek kaynak deneniyor.`);
    srcPath = path.join(SRC_DIR, shortName(item.fallbackUrl));
    await download(item.fallbackUrl, srcPath);
  }

  let colorPath = null;
  if (item.colorUrl) {
    colorPath = path.join(SRC_DIR, shortName(item.colorUrl));
    await download(item.colorUrl, colorPath);
  }

  const outPath = path.join(OUT_DIR, item.out);
  const out2k = path.join(OUT_2K, item.out);
  const out1k = path.join(OUT_1K, item.out);
  const isRing = item.out === 'saturn_ring.png';
  const w2k = item.width2k ?? (isRing ? 1024 : 2048);
  const h2k = item.height2k ?? (isRing ? 32 : 1024);
  const w1k = item.width1k ?? (isRing ? 512 : 1024);
  const h1k = item.height1k ?? (isRing ? 16 : 512);

  const write = (out, w, h, q) => {
    if (item.moon) return writeMoonVariant(srcPath, colorPath, item, out, w, h, q);
    if (colorPath) throw new Error('renklendirme yalnızca moon:true dokularda desteklenir');
    return writeVariant(srcPath, item, out, w, h, q);
  };

  await write(outPath, item.width, item.height, item.quality ?? 88);
  await write(out2k, w2k, h2k, Math.min(item.quality ?? 88, 86));
  await write(out1k, w1k, h1k, Math.min(item.quality ?? 88, 82));

  const meta = await sharp(outPath).metadata();
  const kb = Math.round((await stat(outPath)).size / 1024);
  console.log(`  ✓ ${item.out.padEnd(24)} ${meta.width}x${meta.height}  ${kb} KB  (+ 2K ve 1K varyantları)`);
}

// İsteğe bağlı filtre: `npm run textures -- io.jpg europa.jpg` yalnızca seçili dokuları üretir.
const requested = process.argv.slice(2).map((s) => s.toLowerCase());
const queue = requested.length
  ? SOURCES.filter((it) => requested.some((r) => it.out.toLowerCase() === r || it.out.toLowerCase().startsWith(r)))
  : SOURCES;

if (queue.length === 0) {
  console.error(`Eşleşen doku bulunamadı: ${requested.join(', ')}`);
  process.exitCode = 1;
} else {
  console.log(`Dokular hazırlanıyor (HD + 2K + 1K) — ${queue.length} doku...\n`);
  let failed = 0;
  for (const item of queue) {
    try {
      await processOne(item);
    } catch (err) {
      failed += 1;
      console.error(`  ✗ ${item.out} hazırlanamadı: ${err.message}`);
    }
  }

  if (failed > 0) {
    console.error(`\n${failed} doku hazırlanamadı. Yukarıdaki hataları inceleyip tekrar deneyin.`);
    process.exitCode = 1;
  } else {
    console.log(`\nBitti. ${queue.length} doku HD, 2K ve 1K varyantlarıyla public/textures altına yazıldı.`);
  }
}
