/**
 * Güneş Sistemi veri modeli.
 * Boyutlar ve uzaklıklar bilimsel oranlardan esinlenir; okunabilirlik için
 * yörünge uzaklıkları ve gaz devi yarıçapları kontrollü biçimde sıkıştırılmıştır.
 */

/** 1x hızda Dünya'nın bir tam yörünge turu (saniye). */
export const YEAR_SECONDS = 28;

/**
 * Gerçek AU uzaklığını sahne birimine çevirir (sıkıştırılmış ölçek).
 * Merkür ~12.5, Dünya ~16.5, Neptün ~63.6 sahne birimi.
 * Dış gezegenlerin yörüngeleri genel görünümde tüm sistem sığacak biçimde sıkıştırılır.
 */
export function orbitRadiusForAU(au) {
  return 6 + 10.5 * Math.pow(au, 0.5);
}

const TEX = (folder, file) => `${import.meta.env.BASE_URL}textures/${folder}${file}`;

/** HD (masaüstü), 2K (tablet) ve 1K (telefon) doku varyantlarını tanımlar. */
const tex = (file, srgb, fallback) => ({
  url: TEX('', file),
  url2k: TEX('2k/', file),
  url1k: TEX('1k/', file),
  srgb,
  fallback,
});

/**
 * Yüklenecek doku dosyaları. srgb=false olanlar veri haritalarıdır (normal, roughness).
 * Aynı adlı 2k/ ve 1k/ varyantları `npm run textures` tarafından üretilir.
 */
export const TEXTURE_MANIFEST = {
  sun: tex('sun.jpg', true, '#ff9a2e'),
  mercury: tex('mercury.jpg', true, '#9c958c'),
  venusSurface: tex('venus_surface.jpg', true, '#b9955f'),
  venusAtmosphere: tex('venus_atmosphere.jpg', true, '#e6c98f'),
  earthDay: tex('earth_day.jpg', true, '#1f4e8c'),
  earthNight: tex('earth_night.jpg', true, '#05070c'),
  earthClouds: tex('earth_clouds.jpg', true, '#ffffff'),
  earthNormal: tex('earth_normal.jpg', false, '#8080ff'),
  earthSpecular: tex('earth_specular.jpg', false, '#cccccc'),
  moon: tex('moon.jpg', true, '#b9b6b0'),
  mars: tex('mars.jpg', true, '#b5502a'),
  jupiter: tex('jupiter.jpg', true, '#c9a27a'),
  saturn: tex('saturn.jpg', true, '#d8c08c'),
  saturnRing: tex('saturn_ring.png', true, '#bfae8e'),
  uranus: tex('uranus.jpg', true, '#9fd6de'),
  neptune: tex('neptune.jpg', true, '#3355cc'),
  milkyway: tex('milkyway.jpg', true, '#05060d'),
};

/**
 * Ay dışındaki 7 uydunun gerçek yüzey haritaları (equirectangular).
 * HD (masaüstü) 2048×1024, 2K (tablet) 1024×512, 1K (telefon) 512×256 olarak
 * üretilir. `lazy: true` → açılışta yalnızca 1K önizleme yüklenir; HD/2K
 * varyant uydu (veya ana gezegeni) seçildiğinde istek üzerine yüklenir.
 */
const moonTex = (file, fallback) => ({
  url: TEX('', file),
  url2k: TEX('2k/', file),
  url1k: TEX('1k/', file),
  srgb: true,
  fallback,
  lazy: true,
});

export const MOON_TEXTURE_MANIFEST = {
  io: moonTex('io.jpg', '#c9a45c'),
  europa: moonTex('europa.jpg', '#d6cec2'),
  ganymede: moonTex('ganymede.jpg', '#9a9084'),
  callisto: moonTex('callisto.jpg', '#75695f'),
  titan: moonTex('titan.jpg', '#c48d54'),
  enceladus: moonTex('enceladus.jpg', '#dfe8ee'),
  triton: moonTex('triton.jpg', '#c4b5b9'),
};

export const OVERVIEW = {
  eyebrow: 'GENEL GÖRÜNÜM',
  title: 'Güneş Sistemi',
  subtitle: 'Güneş + 8 gezegen · 4,6 milyar yıllık bir yolculuk',
  description:
    'Güneş’in etrafında dönen sekiz gezegen, uydular ve halkalarla dolu bu minyatür evreni keşfedin. Bir gök cismine tıklayın, kamera yumuşak bir hareketle ona yaklaşsın ve bilimsel künyesini inceleyin.',
  stats: [
    ['Yıldız', '1 (Güneş)'],
    ['Gezegen', '8'],
    ['Bilinen cüce gezegen', '5'],
    ['En yakın yıldız', 'Proxima Centauri · 4,24 ışık yılı'],
    ['Sistemin yaşı', '~4,6 milyar yıl'],
    ['Sahnedeki uydu', '8 (Ay + 7)'],
  ],
  tips: [
    'Bir gök cismine tıklayarak yakından inceleyin',
    'Sürükleyerek 360° döndürün, tekerlekle yakınlaştırın',
    'Boşluk tuşu ile simülasyonu duraklatın',
  ],
};

export const SUN = {
  id: 'sun',
  name: 'Güneş',
  latin: 'Sol',
  type: 'G2V Anakol Yıldızı',
  color: '#ffb347',
  radius: 5.2,
  rotationPeriod: 60, // 1x hızda sahne saniyesi
  focusDistance: 26,
  description:
    'Güneş Sistemi’nin kütlesinin %99,8’ini oluşturan, merkezindeki dev bir füzyon reaktörüyle ısı ve ışık yayan sarı cüce yıldız. Yüzeyindeki plazma her an hareket hâlindedir; lekeler, manyetik alanın büküldüğü bölgelerde belirir.',
  stats: [
    ['Çap', '1.392.700 km'],
    ['Kütle', '1,989 × 10<sup>30</sup> kg'],
    ['Yüzey sıcaklığı', '5.505 °C'],
    ['Çekirdek sıcaklığı', '~15 milyon °C'],
    ['Dönme süresi', '~25–35 gün'],
    ['Dünya’ya uzaklık', '149,6 milyon km'],
  ],
  fact: 'Güneş’in ışığı Dünya’ya yaklaşık 8 dakika 20 saniyede ulaşır; şu an gördüğünüz Güneş, 8 dakika öncesinin Güneş’idir.',
};

/** @type {Array<any>} */
export const PLANETS = [
  {
    id: 'mercury',
    name: 'Merkür',
    latin: 'Mercury',
    type: 'Karasal Gezegen',
    color: '#b9b1a6',
    radius: 0.34,
    distanceAU: 0.387,
    periodYears: 0.2408,
    rotationPeriod: 38,
    tiltDeg: 0.03,
    inclinationDeg: 7.0,
    startAngle: 0.55,
    focusYaw: 0.85,
    focusDistance: 2.55,
    textures: { map: 'mercury', bump: 'mercury', bumpScale: 0.05 },
    material: { roughness: 0.96, metalness: 0.0, tint: '#d6d0c6' },
    atmosphere: null,
    description:
      'Güneş’e en yakın ve en küçük gezegen. Atmosferi neredeyse yok denecek kadar ince olduğu için yüzeyi sayısız kraterle kaplıdır; gündüzleri kavurucu sıcak, geceleri dondurucu soğuktur.',
    stats: [
      ['Çap', '4.879 km'],
      ['Kütle', '3,30 × 10<sup>23</sup> kg'],
      ['Güneş’e uzaklık', '57,9 milyon km · 0,39 AU'],
      ['Yörünge süresi', '88 Dünya günü'],
      ['Kendi ekseninde dönüş', '58,6 Dünya günü'],
      ['Sıcaklık', '−173 °C / +427 °C'],
    ],
    fact: 'Merkür’de bir Güneş günü (gün doğumundan bir sonraki gün doğumuna) 176 Dünya günü sürer; bu, 88 Dünya günü süren bir yılından yaklaşık iki kat uzundur. Kendi ekseni etrafındaki bir dönüşü ise 58,6 Dünya günü sürer.',
  },
  {
    id: 'venus',
    name: 'Venüs',
    latin: 'Venus',
    type: 'Karasal Gezegen',
    color: '#f2cf8a',
    radius: 0.66,
    distanceAU: 0.723,
    periodYears: 0.6152,
    rotationPeriod: 92,
    tiltDeg: 177.36,
    inclinationDeg: 3.39,
    startAngle: 2.35,
    focusYaw: 0.7,
    focusDistance: 4.35,
    textures: {
      map: 'venusSurface',
      cloudMap: 'venusAtmosphere',
      bump: 'venusAtmosphere',
      bumpScale: 0.012,
    },
    material: { roughness: 0.9, metalness: 0.0, tint: '#efd4a2' },
    clouds: { map: 'venusAtmosphere', opacity: 0.94, speed: 1.22, color: '#fff1d8' },
    atmosphere: { color: '#ffd9a0', intensity: 1.2, power: 2.2, scale: 1.18 },
    description:
      'Kalın karbondioksit atmosferi ve sülfürik asit bulutlarıyla örtülü, Güneş Sistemi’nin en sıcak gezegeni. Yüzeyine radar haritalarıyla bakılabilir; ancak gökten bakıldığında yalnızca sarımsı bulut örtüsü görünür.',
    stats: [
      ['Çap', '12.104 km'],
      ['Kütle', '4,87 × 10<sup>24</sup> kg'],
      ['Güneş’e uzaklık', '108,2 milyon km · 0,72 AU'],
      ['Yörünge süresi', '224,7 Dünya günü'],
      ['Kendi ekseninde dönüş', '243 Dünya günü (ters)'],
      ['Sıcaklık', '~464 °C'],
    ],
    fact: 'Venüs kendi ekseni etrafında o kadar yavaş döner ki bir yıldız günü (243 Dünya günü), bir yılından (224,7 Dünya günü) daha uzundur; ayrıca diğer gezegenlerin çoğunun tersine batıya doğru döner. Bir Güneş günü ise yaklaşık 117 Dünya günü sürer.',
  },
  {
    id: 'earth',
    name: 'Dünya',
    latin: 'Earth',
    type: 'Karasal Gezegen',
    color: '#4d9fff',
    radius: 0.72,
    distanceAU: 1.0,
    periodYears: 1.0,
    rotationPeriod: 20,
    tiltDeg: 23.44,
    inclinationDeg: 0.0,
    startAngle: 3.85,
    focusYaw: 1.05,
    focusElevation: 0.22,
    focusDistance: 4.8,
    textures: {
      map: 'earthDay',
      normalMap: 'earthNormal',
      normalScale: 0.75,
      roughnessMap: 'earthSpecular',
      nightMap: 'earthNight',
      cloudMap: 'earthClouds',
      bump: 'earthSpecular',
      bumpScale: 0.006,
    },
    material: {
      roughness: 1.0,
      metalness: 0.0,
      emissive: '#ffd9a0',
      emissiveIntensity: 1.75,
    },
    clouds: { map: 'earthClouds', opacity: 0.86, speed: 1.16 },
    atmosphere: { color: '#5aa9ff', intensity: 1.35, power: 2.2, scale: 1.2 },
    moons: [
      {
        id: 'moon',
        name: 'Ay',
        latin: 'Luna',
        type: 'Doğal Uydu',
        color: '#e2ddd2',
        radius: 0.2,
        orbitRadius: 1.95,
        orbitKm: '384.400 km',
        period: 14,
        inclination: 0.1,
        startAngle: 1.1,
        tint: '#f1efe9',
        hideUnlessSelected: true,
        description:
          'Dünya’nın tek doğal uydusu. Yüzeyi kraterler, koyu lav ovaları ve dağ sıralarıyla kaplıdır; gelgit kilitli olduğu için Dünya’dan hep aynı yüzünü görürüz.',
        stats: [
          ['Çap', '3.474 km'],
          ['Kütle', '7,35 × 10<sup>22</sup> kg'],
          ['Dünya’ya uzaklık', '384.400 km (ortalama)'],
          ['Yörünge süresi', '27,3 Dünya günü'],
          ['Kendi ekseninde dönüş', '27,3 gün (gelgit kilitli)'],
          ['Yüzey sıcaklığı', '−173 °C / +127 °C'],
        ],
        fact: 'Ay, Dünya’nın gelgitlerini dengeler ve eksen eğikliğini görece sabit tutar. İnsanlığın ayak bastığı tek gök cismidir; ilk iniş Apollo 11 ile 1969’da gerçekleşti.',
      },
    ],
    description:
      'Bilinen tek yaşam barındıran gezegen. Yüzeyinin %71’i sıvı suyla kaplıdır; ince atmosferi ve manyetik alanı onu Güneş’in zararlı ışınlarından korur. Gece tarafında şehir ışıkları, gündüz tarafında ise okyanuslar ve kıtalar seçilir.',
    stats: [
      ['Çap', '12.742 km'],
      ['Kütle', '5,97 × 10<sup>24</sup> kg'],
      ['Güneş’e uzaklık', '149,6 milyon km · 1,00 AU'],
      ['Yörünge süresi', '365,25 gün'],
      ['Kendi ekseninde dönüş', '23 saat 56 dakika'],
      ['Ortalama sıcaklık', '~15 °C'],
    ],
    fact: 'Dünya’nın eksen eğikliği 23,44° olduğu için mevsimler oluşur. Ay ise gelgitleri dengeler ve eksenimizi görece sabit tutar.',
  },
  {
    id: 'mars',
    name: 'Mars',
    latin: 'Mars',
    type: 'Karasal Gezegen',
    color: '#e0663a',
    radius: 0.48,
    distanceAU: 1.524,
    periodYears: 1.8808,
    rotationPeriod: 20.6,
    tiltDeg: 25.19,
    inclinationDeg: 1.85,
    startAngle: 5.25,
    focusDistance: 3.35,
    textures: { map: 'mars', bump: 'mars', bumpScale: 0.03 },
    material: { roughness: 0.95, metalness: 0.0 },
    atmosphere: { color: '#ff8a5c', intensity: 0.55, power: 2.4, scale: 1.08 },
    description:
      'Demir oksit tozu nedeniyle kızıla çalan yüzeyiyle “Kızıl Gezegen”. Kutuplarındaki buzullar, dev volkanlar ve devasa kanyonlar onu Dünya’ya en çok benzeyen karasal gezegen yapar. İnce atmosferi geçmişte akan suyun izlerini korur.',
    stats: [
      ['Çap', '6.779 km'],
      ['Kütle', '6,42 × 10<sup>23</sup> kg'],
      ['Güneş’e uzaklık', '227,9 milyon km · 1,52 AU'],
      ['Yörünge süresi', '687 Dünya günü'],
      ['Kendi ekseninde dönüş', '24 saat 37 dakika'],
      ['Ortalama sıcaklık', '−63 °C'],
    ],
    fact: 'Mars’taki Olympus Mons, yaklaşık 22 km yüksekliğiyle Güneş Sistemi’nin bilinen en büyük volkanıdır; Everest’in neredeyse üç katıdır.',
  },
  {
    id: 'jupiter',
    name: 'Jüpiter',
    latin: 'Jupiter',
    type: 'Gaz Devi',
    color: '#d9a066',
    radius: 2.5,
    distanceAU: 5.203,
    periodYears: 11.862,
    rotationPeriod: 8.4,
    tiltDeg: 3.13,
    inclinationDeg: 1.3,
    startAngle: 0.15,
    focusDistance: 14.6,
    textures: { map: 'jupiter', bump: 'jupiter', bumpScale: 0.006 },
    material: { roughness: 0.95, metalness: 0.0 },
    atmosphere: { color: '#ffd9b0', intensity: 0.45, power: 2.4, scale: 1.06 },
    moons: [
      {
        id: 'io',
        name: 'İo',
        latin: 'Io',
        type: 'Doğal Uydu',
        color: '#f2c35b',
        radius: 0.15,
        orbitRadius: 3.75,
        orbitKm: '421.700 km',
        period: 6,
        inclination: 0.04,
        startAngle: 0.3,
        texture: 'io',
        description:
          'Jüpiter’in dört büyük Galileo uydusundan en içte olanı. Sarı-turuncu rengini yüzeyini kaplayan kükürt bileşiklerinden alır; gelgit ısınması içini sürekli erimiş tutar.',
        stats: [
          ['Çap', '3.643 km'],
          ['Kütle', '8,93 × 10<sup>22</sup> kg'],
          ['Jüpiter’e uzaklık', '421.700 km'],
          ['Yörünge süresi', '1,77 Dünya günü'],
          ['Kendi ekseninde dönüş', '1,77 gün (gelgit kilitli)'],
          ['Yüzey sıcaklığı', '−163 °C (volkanlarda 1.300 °C+)'],
        ],
        fact: 'Güneş Sistemi’nin volkanik olarak en aktif cismidir; yüzlerce volkanı sürekli kükürt ve silikat püskürtür. Galileo 1610’da bu uyduyu keşfetti.',
      },
      {
        id: 'europa',
        name: 'Europa',
        latin: 'Europa',
        type: 'Doğal Uydu',
        color: '#e6d9c3',
        radius: 0.13,
        orbitRadius: 4.55,
        orbitKm: '671.000 km',
        period: 9.5,
        inclination: 0.05,
        startAngle: 2.1,
        texture: 'europa',
        description:
          'Jüpiter’in en pürüzsüz uydusu. Parlak buz kabuğu kırmızımsı çatlak ağlarıyla kaplıdır ve altındaki okyanusun varlığına dair güçlü izler taşır.',
        stats: [
          ['Çap', '3.122 km'],
          ['Kütle', '4,80 × 10<sup>22</sup> kg'],
          ['Jüpiter’e uzaklık', '671.000 km'],
          ['Yörünge süresi', '3,55 Dünya günü'],
          ['Kendi ekseninde dönüş', '3,55 gün (gelgit kilitli)'],
          ['Yüzey sıcaklığı', '−160 °C'],
        ],
        fact: 'Europa’nın buz kabuğunun altında tuzlu bir sıvı okyanus bulunduğu düşünülüyor; bu yüzden Dünya dışı yaşam arayışının en önemli hedeflerinden biridir.',
      },
      {
        id: 'ganymede',
        name: 'Ganymede',
        latin: 'Ganymede',
        type: 'Doğal Uydu',
        color: '#b7ab9c',
        radius: 0.2,
        orbitRadius: 5.45,
        orbitKm: '1.070.400 km',
        period: 14,
        inclination: 0.03,
        startAngle: 4.0,
        texture: 'ganymede',
        description:
          'Jüpiter’in en büyük uydusu. Buzlu ve kayalık yüzeyi açık renkli kraterli bölgeler ile koyu, oluklu arazilerden oluşur.',
        stats: [
          ['Çap', '5.268 km'],
          ['Kütle', '1,48 × 10<sup>23</sup> kg'],
          ['Jüpiter’e uzaklık', '1.070.400 km'],
          ['Yörünge süresi', '7,15 Dünya günü'],
          ['Kendi ekseninde dönüş', '7,15 gün (gelgit kilitli)'],
          ['Yüzey sıcaklığı', '−163 °C'],
        ],
        fact: 'Ganymede Güneş Sistemi’nin en büyük uydusudur; Merkür’den bile büyüktür ve kendi manyetik alanına sahip tek uydudur.',
      },
      {
        id: 'callisto',
        name: 'Callisto',
        latin: 'Callisto',
        type: 'Doğal Uydu',
        color: '#8b7f75',
        radius: 0.18,
        orbitRadius: 6.45,
        orbitKm: '1.882.700 km',
        period: 21,
        inclination: 0.06,
        startAngle: 5.4,
        texture: 'callisto',
        description:
          'Jüpiter’in dört Galileo uydusunun en dıştakisi. Koyu, kraterli ve jeolojik olarak durağan yüzeyi, erken Güneş Sistemi’nin izlerini korur.',
        stats: [
          ['Çap', '4.821 km'],
          ['Kütle', '1,08 × 10<sup>23</sup> kg'],
          ['Jüpiter’e uzaklık', '1.882.700 km'],
          ['Yörünge süresi', '16,69 Dünya günü'],
          ['Kendi ekseninde dönüş', '16,69 gün (gelgit kilitli)'],
          ['Yüzey sıcaklığı', '−139 °C'],
        ],
        fact: 'Callisto’nun yüzeyi Güneş Sistemi’ndeki en yoğun kraterle kaplı yüzeylerden biridir; neredeyse 4 milyar yıldır büyük bir jeolojik değişim geçirmemiştir.',
      },
    ],
    description:
      'Güneş Sistemi’nin en büyük gezegeni; kütlesi diğer tüm gezegenlerin toplamının iki buçuk katıdır. Hidrojen ve helyumdan oluşan kalın atmosferi, karakteristik açık-koyu bantlar ve yüzyıllardır gözlemlenen dev fırtınalarla doludur.',
    stats: [
      ['Çap', '139.820 km'],
      ['Kütle', '1,898 × 10<sup>27</sup> kg'],
      ['Güneş’e uzaklık', '778,5 milyon km · 5,20 AU'],
      ['Yörünge süresi', '11,86 Dünya yılı'],
      ['Kendi ekseninde dönüş', '9 saat 56 dakika'],
      ['Ortalama sıcaklık', '−108 °C'],
    ],
    fact: 'Büyük Kırmızı Leke, en az 350 yıldır gözlemlenen ve Dünya’nın tamamını yutabilecek büyüklükte bir antisiklonik fırtınadır.',
  },
  {
    id: 'saturn',
    name: 'Satürn',
    latin: 'Saturn',
    type: 'Gaz Devi',
    color: '#e8cf9a',
    radius: 2.15,
    distanceAU: 9.537,
    periodYears: 29.457,
    rotationPeriod: 9.2,
    tiltDeg: 26.73,
    inclinationDeg: 2.49,
    startAngle: 2.85,
    focusDistance: 13.2,
    textures: { map: 'saturn', bump: 'saturn', bumpScale: 0.005 },
    material: { roughness: 0.95, metalness: 0.0 },
    atmosphere: { color: '#ffe3b0', intensity: 0.5, power: 2.4, scale: 1.06 },
    ring: { inner: 1.24, outer: 2.32, texture: 'saturnRing', opacity: 0.96 },
    moons: [
      {
        id: 'titan',
        name: 'Titan',
        latin: 'Titan',
        type: 'Doğal Uydu',
        color: '#e3a85c',
        radius: 0.2,
        orbitRadius: 6.9,
        orbitKm: '1.221.870 km',
        period: 16,
        inclination: 0.05,
        startAngle: 1.4,
        texture: 'titan',
        description:
          'Satürn’ün en büyük uydusu. Turuncu puslu atmosferi metan ve azot karışımından oluşur; yüzeyi Dünya’dakine benzer bir hidrolojik döngüye sahiptir.',
        stats: [
          ['Çap', '5.150 km'],
          ['Kütle', '1,35 × 10<sup>23</sup> kg'],
          ['Satürn’e uzaklık', '1.221.870 km'],
          ['Yörünge süresi', '15,95 Dünya günü'],
          ['Kendi ekseninde dönüş', '15,95 gün (gelgit kilitli)'],
          ['Yüzey sıcaklığı', '−179 °C'],
        ],
        fact: 'Titan, kalın azot atmosferi olan tek uydudur. Yüzeyinde sıvı metan ve etandan oluşan göller ile denizler bulunur; Cassini–Huygens misyonu 2005’te yüzeyine bir iniş aracı indirdi.',
      },
      {
        id: 'enceladus',
        name: 'Enceladus',
        latin: 'Enceladus',
        type: 'Doğal Uydu',
        color: '#e6f1f6',
        radius: 0.07,
        orbitRadius: 5.75,
        orbitKm: '238.000 km',
        period: 7,
        inclination: 0.03,
        startAngle: 4.2,
        texture: 'enceladus',
        description:
          'Satürn’ün parlak, buzlu küçük uydusu. Yüzeyi kar ve buzla kaplıdır; buz kabuğunun altında sıvı su içeren bir okyanus olduğu düşünülür.',
        stats: [
          ['Çap', '504 km'],
          ['Kütle', '1,08 × 10<sup>20</sup> kg'],
          ['Satürn’e uzaklık', '238.000 km'],
          ['Yörünge süresi', '1,37 Dünya günü'],
          ['Kendi ekseninde dönüş', '1,37 gün (gelgit kilitli)'],
          ['Yüzey sıcaklığı', '−198 °C'],
        ],
        fact: 'Enceladus’un güney kutbundaki gayzerler uzaya su buharı ve buz parçacıkları fışkırtır; bu püskürmeler Satürn’ün E halkasını besler.',
      },
    ],
    description:
      'Muhteşem halka sistemiyle tanınan gaz devi. Halkalar, çoğunlukla su buzu ve kayadan oluşan milyarlarca parçacıktan meydana gelir; kalınlıkları yer yer yalnızca on metre kadardır. Yoğunluğu suyunkinden düşük olan tek gezegendir.',
    stats: [
      ['Çap', '116.460 km'],
      ['Kütle', '5,68 × 10<sup>26</sup> kg'],
      ['Güneş’e uzaklık', '1,43 milyar km · 9,58 AU'],
      ['Yörünge süresi', '29,46 Dünya yılı'],
      ['Kendi ekseninde dönüş', '10 saat 33 dakika'],
      ['Ortalama sıcaklık', '−139 °C'],
    ],
    fact: 'Satürn’ün halkaları yaklaşık 280.000 km genişliğindedir; ancak ortalama kalınlıkları bir futbol sahasının uzunluğundan bile azdır.',
  },
  {
    id: 'uranus',
    name: 'Uranüs',
    latin: 'Uranus',
    type: 'Buz Devi',
    color: '#9fe3ea',
    radius: 1.35,
    distanceAU: 19.191,
    periodYears: 84.011,
    rotationPeriod: 12.8,
    tiltDeg: 97.77,
    inclinationDeg: 0.77,
    startAngle: 4.45,
    focusDistance: 8.4,
    textures: { map: 'uranus' },
    material: { roughness: 0.92, metalness: 0.0 },
    atmosphere: { color: '#a6efff', intensity: 1.0, power: 2.2, scale: 1.18 },
    ring: { inner: 1.55, outer: 2.0, texture: null, opacity: 0.68, color: '#cfeaf2' },
    description:
      'Yan yatmış gibi görünen ekseniyle (97,8°) Güneş Sistemi’nin en sıra dışı gezegeni. Metan gazı atmosferine soluk mavi-turkuaz rengini verir; ince ve koyu halkaları vardır. Muhtemelen geçmişte büyük bir çarpışma sonucu bu eğikliğe kavuşmuştur.',
    stats: [
      ['Çap', '50.724 km'],
      ['Kütle', '8,68 × 10<sup>25</sup> kg'],
      ['Güneş’e uzaklık', '2,87 milyar km · 19,2 AU'],
      ['Yörünge süresi', '84,0 Dünya yılı'],
      ['Kendi ekseninde dönüş', '17 saat 14 dakika (ters)'],
      ['Ortalama sıcaklık', '−195 °C'],
    ],
    fact: 'Uranüs’ün kutuplarından biri yaklaşık 42 Dünya yılı boyunca kesintisiz güneş ışığı alır; ardından 42 yıl süren karanlık bir kış gelir.',
  },
  {
    id: 'neptune',
    name: 'Neptün',
    latin: 'Neptune',
    type: 'Buz Devi',
    color: '#4d7dff',
    radius: 1.3,
    distanceAU: 30.07,
    periodYears: 164.79,
    rotationPeriod: 13.6,
    tiltDeg: 28.32,
    inclinationDeg: 1.77,
    startAngle: 1.55,
    focusDistance: 8.1,
    textures: { map: 'neptune' },
    material: { roughness: 0.92, metalness: 0.0 },
    atmosphere: { color: '#5a86ff', intensity: 1.15, power: 2.2, scale: 1.18 },
    moons: [
      {
        id: 'triton',
        name: 'Triton',
        latin: 'Triton',
        type: 'Doğal Uydu',
        color: '#cdbfc2',
        radius: 0.13,
        orbitRadius: 3.1,
        orbitKm: '354.800 km',
        period: -12,
        inclination: 0.42,
        startAngle: 2.8,
        texture: 'triton',
        description:
          'Neptün’ün en büyük uydusu. Voyager 2’nin 1989’daki geçişinde yüzeyinin azot buzulları ve “kavun kabuğu” dokusuyla kaplı olduğu görüldü; yüzey sıcaklığı Güneş Sistemi’ndeki en düşük değerlerden biridir.',
        stats: [
          ['Çap', '2.707 km'],
          ['Kütle', '2,14 × 10<sup>22</sup> kg'],
          ['Neptün’e uzaklık', '354.800 km'],
          ['Yörünge süresi', '5,88 Dünya günü (ters)'],
          ['Kendi ekseninde dönüş', '5,88 gün (gelgit kilitli)'],
          ['Yüzey sıcaklığı', '−235 °C'],
        ],
        fact: 'Triton, ana gezegeni Neptün’ün dönüşünün tersi yönde dolanır; büyük olasılıkla Kuiper Kuşağı’ndan yakalanmış bir cüce gezegen parçasıdır.',
      },
    ],
    description:
      'Güneş’ten en uzak gezegen; koyu mavi rengini metan atmosferine borçludur. Rüzgârları saatte 2.000 km’yi aşabilen, Güneş Sistemi’nin en hızlı fırtınalarına ev sahipliği yapar. Büyük Karanlık Leke gibi geçici fırtınalar yüzeyinde belirip kaybolur.',
    stats: [
      ['Çap', '49.244 km'],
      ['Kütle', '1,02 × 10<sup>26</sup> kg'],
      ['Güneş’e uzaklık', '4,50 milyar km · 30,1 AU'],
      ['Yörünge süresi', '164,8 Dünya yılı'],
      ['Kendi ekseninde dönüş', '16 saat 6 dakika'],
      ['Ortalama sıcaklık', '−201 °C'],
    ],
    fact: 'Neptün, matematiksel hesaplamalar sayesinde keşfedilen ilk gezegendir: 1846’da Uranüs’ün yörüngesindeki sapmalar incelenerek bulunmuştur.',
  },
];

for (const p of PLANETS) {
  p.orbitRadius = orbitRadiusForAU(p.distanceAU);
  for (const m of p.moons ?? []) {
    m.parentId = p.id;
    m.parentName = p.name;
  }
}

/** Tüm uydular (düz liste). */
export const MOONS = PLANETS.flatMap((p) => p.moons ?? []);

export const BODIES = [SUN, ...PLANETS];

/** Menüde gösterilecek sıralı liste: her gezegenden hemen sonra uyduları gelir. */
export const MENU_BODIES = [SUN];
for (const p of PLANETS) {
  MENU_BODIES.push(p, ...(p.moons ?? []));
}
