/**
 * Doku indirme ve hazırlama betiği.
 *
 * Kaynaklar:
 *  - NASA SVS CGI Moon Kit (kamuya açık, NASA): Ay renk haritası (4K TIF)
 *  - Solar System Scope "Solar Textures" (CC BY 4.0, NASA verilerinden türetilmiş):
 *    diğer tüm gezegen, Güneş, Dünya ve Samanyolu haritaları
 *
 * Kaynak dosyalar assets-src/ altında önbelleğe alınır. Her doku için üç varyant üretilir:
 *   public/textures/<ad>       → HD (4K/2K)   masaüstü
 *   public/textures/2k/<ad>    → 2K          tablet / geniş kompakt ekranlar
 *   public/textures/1k/<ad>    → 1K          telefonlar (düşük GPU belleği)
 *
 * İndirme atomiktir (.part → rename); bozuk önbellek dosyaları doğrulanıp yeniden indirilir.
 * Çalışma zamanında harici sunucuya ihtiyaç yoktur.
 *
 * Kullanım: npm run textures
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

const SHARP_LIMITS = { limitInputPixels: 100_000_000 };

/**
 * @typedef {Object} SourceItem
 * @property {string} out
 * @property {string} url
 * @property {string} [fallbackUrl]
 * @property {number} width
 * @property {number} height
 * @property {'jpeg'|'png'} format
 * @property {number} [quality]
 * @property {boolean} [negate]
 * @property {[number, number]} [linear]  [a, b] → a*input + b (8-bit)
 * @property {{brightness:number, saturation:number, gamma:number}} [enhance]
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
      signal: AbortSignal.timeout(180000),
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

  const outPath = path.join(OUT_DIR, item.out);
  const out2k = path.join(OUT_2K, item.out);
  const out1k = path.join(OUT_1K, item.out);
  const isRing = item.out === 'saturn_ring.png';

  await writeVariant(srcPath, item, outPath, item.width, item.height, item.quality ?? 88);
  await writeVariant(srcPath, item, out2k, isRing ? 1024 : 2048, isRing ? 32 : 1024, Math.min(item.quality ?? 88, 86));
  await writeVariant(srcPath, item, out1k, isRing ? 512 : 1024, isRing ? 16 : 512, Math.min(item.quality ?? 88, 82));

  const meta = await sharp(outPath).metadata();
  const kb = Math.round((await stat(outPath)).size / 1024);
  console.log(`  ✓ ${item.out.padEnd(24)} ${meta.width}x${meta.height}  ${kb} KB  (+ 2K ve 1K varyantları)`);
}

console.log('Dokular hazırlanıyor (HD + 2K + 1K)...\n');
let failed = 0;
for (const item of SOURCES) {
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
  console.log(`\nBitti. ${SOURCES.length} doku HD, 2K ve 1K varyantlarıyla public/textures altına yazıldı.`);
}
