# SOLARİS — 3B Güneş Sistemi

Three.js ve Vite ile geliştirilmiş, sinematik ve etkileşimli bir 3B Güneş Sistemi deneyimi. NASA verilerine dayanan yüksek çözünürlüklü gezegen dokuları, shader tabanlı canlı Güneş yüzeyi, yumuşak kamera geçişleri ve Türkçe, modern bir arayüz içerir.

![Genel görünüm](docs/screenshots/desktop-overview.png)

| Dünya | Satürn |
| --- | --- |
| ![Dünya](docs/screenshots/desktop-earth.png) | ![Satürn](docs/screenshots/desktop-saturn.png) |

| Jüpiter | Mobil görünüm |
| --- | --- |
| ![Jüpiter](docs/screenshots/desktop-jupiter.png) | ![Mobil](docs/screenshots/mobile-overview.png) |

## Özellikler

- **Güneş:** GLSL ile üretilen akan plazma yüzeyi, güneş lekeleri, ince plazma lifleri, yumuşak korona kabuğu, aktif bölge parlamaları ve bloom ile kontrollü ışık halesi.
- **Sekiz gezegen:** Gerçek yüzey haritaları; Dünya'da gündüz haritası, normal map, okyanus pürüzlülük haritası (roughness), ayrı bulut katmanı, yalnızca gece tarafında parlayan şehir ışıkları ve ayrı atmosfer halesi.
- **Ay ve uydular:** Dünya'nın Ay'ı (Dünya seçildiğinde görünür); Jüpiter'in dört Galileo uydusu (İo, Europa, Ganymede, Callisto); Satürn'ün Titan ve Enceladus'u; Neptün'ün Triton'u. Seçili gezegenin uydu yörüngeleri ve etiketleri görünür olur.
- **Halkalar:** Satürn'ün alfa kanallı, radyal olarak sarılmış ayrıntılı halkaları ve Uranüs'ün 97,8° eğik eksenine dik ince halkaları.
- **Uzay ortamı:** Samanyolu gökküresi, 12.000 (mobilde 6.500) prosedürel yıldız, hafif nebula bulutları ve uzak galaksiler.
- **Etkileşim:** Fare/dokunmayla 360° kamera döndürme, yakınlaştırma, bir gök cismine tıklayınca yumuşak sinematik yaklaşma, hareket ederken takip ve her gezegen için ayrı bilimsel bilgi paneli. Geçiş animasyonu sırasında kamera girdisi yok sayılır; böylece geçiş yarıda kesilip yanlış mesafede kilitlenmez.
- **Kontroller:** Oynat/duraklat, 1× / 5× / 10× / 50× / 100× zaman hızı, yörünge çizgileri, isim etiketleri, genel görünüme dönüş ve geçen süre göstergesi.
- **Duyarlı arayüz:** Masaüstünde sol menü + sağ bilgi paneli; tablet/mobilde karartma katmanlı modal çekmece menü + genişletilebilir alt bilgi sayfası ("Daha fazla / Daha az"). Tüm arayüz Türkçedir.

## Kurulum ve Çalıştırma

Gereksinim: **Node.js `^20.19.0 || >=22.12.0`** (Vite 8 gereksinimi; bu proje Node 26.15.1 ve npm 11.21.3 ile test edildi). Node 21 veya 22.0–22.11 desteklenmez.

```bash
npm install
npm run dev
```

Uygulama **http://127.0.0.1:5173** adresinde açılır.

### Tek komutla Windows başlatma

`start.bat` dosyasına çift tıklayın. Betik Node.js ve npm varlığını, Node sürümünü kontrol eder; gerekirse `npm install` çalıştırır, geliştirme sunucusunu başlatır ve tarayıcıyı otomatik açar. Hata durumunda pencere kapanmadan mesaj gösterir.

### Üretim derlemesi

```bash
npm run build      # dist/ klasörünü üretir
npm run preview    # http://127.0.0.1:4173 adresinde önizler
```

Üretim derlemesinde test/hata ayıklama API'si (`window.__solaris`) kapalıdır; yalnızca geliştirme sunucusunda veya adrese `?test=1` eklendiğinde açılır.

### Dokuları yeniden üretme (isteğe bağlı)

`public/textures/` içindeki 51 doku dosyası (17 doku × HD / 2K / 1K) projeye dahildir; uygulama çalışırken hiçbir harici sunucuya bağlanmaz. Dokuları kaynaktan yeniden indirmek ve işlemek isterseniz:

```bash
npm run textures
```

Bu betik kaynak dosyaları `assets-src/` altında önbelleğe alır (indirmeler `.part` → rename ile atomiktir, bozuk önbellek dosyaları doğrulanıp yeniden indirilir), `sharp` ile üç çözünürlük varyantı üretir ve `public/textures/` altına yazar. Bir kaynak indirilemezse betik hata koduyla çıkar ve hangi dokunun başarısız olduğunu bildirir.

## Kontroller

| Eylem | Sonuç |
| --- | --- |
| Sol tuşla sürükle / tek parmakla sürükle | Kamerayı 360° döndürür |
| Tekerlek / iki parmakla yakınlaştır | Yakınlaştırır / uzaklaştırır |
| Sağ tuşla sürükle | Görünümü kaydırır |
| Gezegene, Güneş'e veya sol menüdeki satıra tıkla | Kamerayı yumuşakça odaklar, bilgi panelini açar |
| `Boşluk` (odak bir düğmede değilken) | Simülasyonu duraklatır / devam ettirir; basılı tutmak tekrar tetiklemez |
| `Esc` | Açık mobil menüyü kapatır ve odağı menü düğmesine geri verir |
| Alt çubuktaki oynat/duraklat | Yörünge, dönüş ve uydu hareketlerini durdurur / başlatır |
| 1× · 5× · 10× · 50× · 100× | Zaman hızını değiştirir (gezegen dönüşleri, yörüngeler, uydular ve bulutlar dahil) |
| Yörüngeler | Gezegen yörünge çizgilerini gösterir / gizler |
| İsimler | Gezegen ve uydu etiketlerini gösterir / gizler |
| Genel Görünüm | Kamerayı tüm sistemi gösteren başlangıç açısına döndürür |
| "Daha fazla / Daha az" (mobil/tablet) | Alt bilgi sayfasını genişletir / daraltır; kalan istatistikler ve "Biliyor muydunuz?" görünür olur |
| Mobil menüde dışarı dokunma / `Esc` / Kapat | Menüyü kapatır |

Notlar:

- Güneş'in plazma hareketi gerçek zamanda akar; duraklatma simülasyondaki gök cisimlerini durdurur.
- İsim etiketleri dekoratiftir ve tıklamayı engellemez; seçim sol menüden veya doğrudan gök cismine tıklayarak yapılır.
- Odaklanılan cisim seçiliyken diğer gezegen etiketleri gizlenir, diğer yörüngeler geri plana çekilir; yalnızca seçili cisim ve varsa uyduları etiketlenir.
- Mobil/tablette alt bilgi sayfası varsayılan olarak daraltılmıştır; kalan içeriğe tutamaçtan genişleterek veya kaydırarak ulaşılır. Genişletilmiş sayfa marka ve menü düğmesinin altına taşmayacak biçimde sınırlandırılır; bu sırada kompakt düzende sahne etiketleri gizlenir.
- Mobil menü açıkken arka plan karartılır, odak menü içinde tutulur; kapalıyken menü `inert` ve `aria-hidden` durumundadır.

## Ölçek ve Bilimsel Notlar

- Görselleştirme, gerçek oranların okunabilirlik için kontrollü biçimde sıkıştırıldığı bir modeldir; birebir fiziksel ölçek değildir.
- Yörünge uzaklıkları: `r = 6 + 10.5 × AU^0.5` sahne birimi (Merkür ≈ 12,5; Dünya ≈ 16,5; Neptün ≈ 63,6). Sıralama ve göreli yörünge hızları gerçek yörünge periyotlarına dayanır; 1× hızda Dünya yılı 28 saniyedir (10 FPS ve üzeri kare hızlarında gerçek zamanla uyumludur; düşük FPS'te simülasyon zamanı yavaşça geride kalır).
- Gezegen yarıçapları bilimsel oranlardan esinlenir ancak birebir oransal değildir; okunabilirlik için ayarlanmıştır (Dünya 0,72; Jüpiter 2,5; Satürn 2,15; Uranüs 1,35; Neptün 1,3; Merkür 0,34; Venüs 0,66; Mars 0,48 sahne birimi).
- Eksen eğiklikleri (Dünya 23,44°; Satürn 26,73°; Uranüs 97,77°), yörünge eğimleri ve dönüş yönleri gerçek değerlerden alınmıştır: yörüngeler +Y açısal momentumu yönündedir; eksen eğikliği 90°'nin altındaki gezegenler (Merkür, Dünya, Mars, Jüpiter, Satürn, Neptün) yörüngeleriyle aynı yönde (prograd) döner; Venüs ve Uranüs retrograddır. Dönüş hızları gerçek göreli oranlara yakındır fakat görsel okunabilirlik için yavaşlatılmıştır (1× hızda Dünya'nın kendi ekseninde bir dönüşü 20 saniyedir).
- Bilgi panellerindeki "Kendi ekseninde dönüş" değerleri yıldız dönme periyodudur (Dünya için 23 saat 56 dakika). Merkür ve Venüs'ün "Biliyor muydunuz?" metinlerinde Güneş günü ile yıldız günü ayrımı açıkça belirtilmiştir (Merkür'de Güneş günü 176 Dünya günü; Venüs'te yıldız günü 243 Dünya günü, Güneş günü ~117 Dünya günü).
- Uydu yörünge ve dönüş hızları görselleştirme amacıyla sıkıştırılmıştır; uydular gelgit kilitli döner.
- Bilgi panellerindeki çap, kütle, uzaklık, sıcaklık, yörünge süresi ve uydu sayıları NASA / JPL güneş sistemi kaynaklarındaki yaklaşık değerlerdir. "Bilinen cüce gezegen: 5" ve "Sahnedeki uydu: 8 (Ay + 7)" satırları sırasıyla bilinen cüce gezegen sayısını ve sahnede modellenen uydu sayısını belirtir.

## Doku Kaynakları ve Lisanslar

Tüm dokular proje içinde `public/textures/` altında yerel dosyalar olarak saklanır: 17 doku HD (4K/2K), 2K ve 1K varyantlarıyla birlikte toplam **51 dosya, ~19,6 MiB**. Kaynak dosyalar ve işleme adımları `scripts/fetch-textures.mjs` betiğinde listelenmiştir. Üçüncü taraf lisans metinleri için `THIRD_PARTY_NOTICES.md` dosyasına bakın.

| Proje dosyası | Kaynak | Lisans |
| --- | --- | --- |
| `sun.jpg`, `mercury.jpg`, `venus_surface.jpg`, `venus_atmosphere.jpg`, `earth_day.jpg`, `earth_night.jpg`, `earth_clouds.jpg`, `earth_normal.jpg`, `earth_specular.jpg`, `mars.jpg`, `jupiter.jpg`, `saturn.jpg`, `saturn_ring.png`, `uranus.jpg`, `neptune.jpg`, `milkyway.jpg` | **Solar System Scope — Solar Textures** (https://www.solarsystemscope.com/textures/) | **CC BY 4.0** (https://creativecommons.org/licenses/by/4.0/) |
| `moon.jpg` | **NASA Scientific Visualization Studio — CGI Moon Kit** (https://svs.gsfc.nasa.gov/4720), LROC renk haritası `lroc_color_16bit_srgb_4k.tif` | **Kamu malı** (NASA Medya Kullanım Yönergeleri: https://www.nasa.gov/nasa-brand-center/images-and-media/) |

### Solar System Scope dokuları hakkında

- Paket sahibinin açıklaması: *"Textures in this pack are based on NASA elevation and imagery data. Colors and shades of the textures are tuned according to true-color photos made by Messenger, Viking and Cassini spacecrafts, and, of course, the Hubble Space Telescope."* Bazı bölgelerde haritalanmamış alanlar çevreyle uyumlu kurgusal araziyle doldurulmuştur; renkler hafifçe doygunlaştırılmıştır.
- İndirilen kaynaklar: Güneş, Merkür, Venüs yüzeyi, Dünya (gündüz/gece/bulut/normal/specular), Mars, Jüpiter, Satürn ve Samanyolu için 8K; Venüs atmosferi için 4K; Satürn halkası ve Uranüs/Neptün için 2K. Ay için NASA SVS'in 4K TIF dosyası indirildi (Solar System Scope'un 8K Ay haritası yalnızca yedek kaynak olarak betikte tanımlıdır ve normal çalıştırmada kullanılmaz).
- İşleme: Görseller `sharp` ile HD (4096×2048 veya 2048×1024), 2K (2048×1024) ve 1K (1024×512) varyantlarına ölçeklendi; Satürn halkası sırasıyla 2048×64, 1024×32 ve 512×16'dır. `earth_specular.jpg` `roughnessMap` olarak kullanılabilmesi için negatiflendi ve doğrusal dönüşümle okyanus pürüzlülüğü ~0,40'a taşındı (ayna gibi parlayan beyaz leke oluşmasın diye). `milkyway.jpg` arka planda okunabilmesi için hafifçe parlatıldı. `moon.jpg` NASA TIF dosyasından JPEG'e dönüştürüldü. Solar System Scope türevleri aynı lisans (CC BY 4.0) altındadır; NASA Ay türevi kamu malıdır.
- Atıf önerisi: *Solar System Scope (https://www.solarsystemscope.com/textures/), CC BY 4.0.*

### Erişim notları (şeffaflık)

- NASA SVS ve Solar System Scope kaynaklarına erişildi; listedeki tüm dosyalar indirildi ve projeye dahil edildi.
- Solar System Scope'un `8k_uranus.jpg` ve `8k_neptune.jpg` adresleri indirilebilir bir görsel döndürmedi (GET isteğinde HTTP 404; sunucu HEAD isteklerine HTML yanıtı döndürüyor); bu iki gezegen için 2K kaynaklar kullanıldı.
- ESA arşivlerinden doğrudan doku indirilmedi. ESA misyonlarına (ör. Mars Express, Venus Express) ait verilere dayanan haritalar, NASA verileriyle birlikte Solar System Scope paketi üzerinden dolaylı olarak temsil edilmektedir; bu README'de ayrıca ESA kaynağı varmış gibi gösterilmemiştir.

### Yazı tipleri ve kütüphaneler

| Öğe | Kaynak | Lisans |
| --- | --- | --- |
| Inter (latin + latin-ext, `src/assets/fonts/`) | Google Fonts | SIL Open Font License 1.1 |
| Space Grotesk (latin + latin-ext, `src/assets/fonts/`) | Google Fonts | SIL Open Font License 1.1 |
| three | https://threejs.org | MIT |
| vite | https://vite.dev | MIT |
| sharp (yalnızca doku işleme betiği) | https://sharp.pixelplumbing.com | Apache-2.0 |
| playwright-core (yalnızca görsel test betiği) | https://playwright.dev | Apache-2.0 |

Yıldız alanı, nebula bulutları, galaksi sprite'ları, Uranüs halka dokusu, gökyüzü ve Güneş shader'ları ile tüm arayüz öğeleri bu proje için kodla üretilmiştir. Latin-ext font alt kümeleri Türkçe karakterleri (Ğ, ğ, İ, Ş, ş) kapsar; üst simgeler (10<sup>24</sup> gibi) `<sup>` etiketiyle yazılır.

## Proje Yapısı

```text
.
├── index.html                 # Arayüz iskeleti (Türkçe, semantik h1/main)
├── package.json               # Bağımlılıklar, engines ve npm betikleri
├── vite.config.js
├── start.bat                  # Windows tek tıkla başlatma (sürüm kontrollü)
├── README.md
├── THIRD_PARTY_NOTICES.md     # Üçüncü taraf lisans bildirimleri
├── public/
│   └── textures/              # 17 HD doku + 2k/ ve 1k/ varyantları (~19,6 MiB)
├── scripts/
│   ├── fetch-textures.mjs     # Atomik indirme + sharp ile HD/2K/1K üretimi
│   └── visual-test.mjs        # Playwright ile assertion'lı regresyon testi
├── docs/screenshots/          # README ekran görüntüleri
└── src/
    ├── main.js                # Başlatma, kare döngüsü, tıklama seçimi, hata yönetimi
    ├── style.css              # Cam efektli arayüz, modal menü, alt sayfa, duyarlı düzen
    ├── data/solarSystem.js    # Gök cismi verileri, Türkçe bilgiler, doku manifesti
    ├── core/
    │   ├── SceneManager.js    # WebGLRenderer, MSAA'lı composer, bloom + ACES, uyarlanabilir kalite
    │   ├── AssetLoader.js     # Cihaz sınıfına göre doku seçimi, eşzamanlılık sınırı, zaman aşımı
    │   └── CameraController.js# OrbitControls, dinamik odak mesafesi, takip, view offset
    ├── scene/
    │   ├── SolarSystem.js     # Gezegenler, uydular, halkalar, yörüngeler, ışıklar
    │   ├── Sun.js             # Güneş shader'ları, korona, hale, patlamalar
    │   ├── Atmosphere.js      # Yumuşak fresnel atmosfer kabuğu
    │   ├── Rings.js           # Halka geometrisi ve Uranüs halka dokusu
    │   └── Sky.js             # Samanyolu, yıldızlar, nebula, galaksiler
    ├── shaders/noise.js       # Ortak GLSL simplex gürültüsü
    ├── ui/UI.js               # Menü, bilgi paneli, alt sayfa, kontroller, etiketler
    └── assets/fonts/          # Yerel woff2 yazı tipleri (latin + latin-ext)
```

## Performans ve Optimizasyon

- Sahnede tek güçlü ışık kaynağı (`PointLight`, Güneş) ve düşük bir ortam ışığı kullanılır; gölge haritası hesaplanmaz.
- **Cihaza göre doku çözünürlüğü:** Masaüstünde HD (4K/2K), geniş kompakt ekranlarda/tabletlerde 2K, telefonlarda (≤700 px) 1K varyantlar yüklenir. Tahmini GPU doku belleği (RGBA8 + mipmap): masaüstü ~587 MiB (13×4K + 3×2K + halka), tablet ~150 MiB, telefon ~45 MiB. Bu, mobil GPU bellek baskısını ve OOM riskini büyük ölçüde azaltır.
- Dokular en fazla 4 eşzamanlı istekle yüklenir; her doku için 30 sn zaman aşımı ve yedek doku vardır.
- Piksel oranı masaüstünde en fazla 1,75, mobilde 1,25 ile sınırlanır. Ortalama FPS gerçek süreyle ölçülür (2,5 saniyelik pencere); 32'nin altına düşerse çözünürlük kademeli olarak azaltılır.
- Sahne, MSAA'lı (masaüstü 4×, mobil 2×) HalfFloat bir render hedefine çizilir; bloom eşiği 0,86 ile yalnızca gerçekten parlak bölgelerde çalışır. `antialias` yalnızca ekran quad'ına uygulanan renderer seçeneğine bırakılmamıştır.
- Gerçek süre ile simülasyon süresi ayrıdır: düşük FPS'te bile simülasyon (20 FPS'e kadar) gerçek zamana bağlı kalır, FPS ölçümü ve kamera geçişleri doğru çalışır. Sekme arka plandan döndüğünde zaman sıçraması engellenir.
- Yıldızlar tek bir `Points` nesnesi ve özel shader ile çizilir; nebula ve galaksiler önbelleğe alınmış canvas dokulu sprite'lardır.
- Üretim derlemesi `vite build` ile tek JS/CSS paketi ve yerel dokular olarak çıkar; harici istek yoktur.

## Test

Geliştirme sunucusu açıkken:

```bash
npm run test:visual
```

Betik, Chrome'u Playwright ile başlatır ve her senaryoyu gerçek assertion'larla doğrular (başarısızlıkta veya konsolda hata/uyarı görüldüğünde süreç 1 koduyla çıkar). Kapsam:

- Yükleme, 17 dokunun tamamı, başarısız ağ isteği/konsol kontrolü.
- Genel görünüm: başlık, 6 istatistik, etiket çakışmaları, panel/marka engelleri, etiketlerin tıklamayı engellememesi.
- 9 gök cisminin tamamı: seçim, bilgi paneli, "Biliyor muydunuz?", odak mesafesi, odakta yalnızca seçili cisim + uydularının etiketlenmesi; Satürn halkalarının kadraja sığması.
- Kamera: geçiş sırasında sürükleme/tekerleğin odağı bozmaması, takip modunda döndürme ve yakınlaştırma, odaklıyken masaüstünden kompakt düzene resize sonrası yeni odak mesafesine uyarlanma, sıfırlama, sahne tıklamasıyla doğru seçim.
- Duraklatma (simülasyon zamanı durur), 100× hız oranı, yörünge/isim açma-kapama.
- 1920×1080 ve 1024×768 yeniden boyutlandırma; `h1` → `main` belge sırası.
- Mobil 390×844, 360×740, 320×568 ve yatay 844×390: yatay taşma yok, kontrol çubuğu sığar, oynat düğmesi görünür/tıklanabilir, modal menü (odak, `Esc`, scrim, inert), Satürn seçimi ve halkaların kadraja sığması, seçili etiketin görünür alanda ve markayla çakışmaması, daraltılmış sahne alanı ≥ %45, genişletilmiş alt sayfanın menü düğmesiyle çakışmaması ve tutamacın her yerinden tıklanabilmesi, genişletilmiş sayfada etiketlerin gizlenmesi, "Biliyor muydunuz?" bölümünün alt sayfa genişletilerek görülmesi, bilgi içeriği bölgesinin (`role="region"`) adlandırılmış olması.

Son çalıştırmada 133 kontrolün tamamı geçmiştir. Test çalıştırmasında tarayıcı konsolunda hata veya uyarı görülmemiştir.

> Not: `scripts/visual-test.mjs` içindeki `CHROME` yolu Windows'taki standart Google Chrome kurulumuna göredir; farklı bir tarayıcı için `CHROME_PATH` ortam değişkenini kullanın. Üretim derlemesini test etmek için `SOLARIS_URL="http://127.0.0.1:4173/?test=1"` ayarlanabilir.

## Vercel'de Yayınlama

Proje Vercel'e dağıtıma hazırdır:

- `vercel.json` → framework `vite`, build komutu `npm run build`, çıktı klasörü `dist`, statik varlıklar için önbellek başlıkları.
- `.nvmrc` → Node.js `22` (Vite 8 için 22.12+ gerekir; Vercel güncel 22.x kullanır).
- Uygulama tamamen statiktir; sunucu tarafı fonksiyon, veritabanı veya ortam değişkeni gerekmez. Tüm dokular ve yazı tipleri depoda yerel olarak bulunur.

### Vercel Paneli ile (önerilen)

1. GitHub deposunu Vercel'e bağlayın: https://vercel.com/new
2. GitHub hesabınızla giriş yapıp `dogusyonden/solaris-3d-gunes-sistemi` deposunu **Import** edin. (Depo özel ise Vercel'in GitHub erişim iznini onaylayın.)
3. Ayarlar otomatik algılanır: **Framework Preset: Vite**, **Build Command: `npm run build`**, **Output Directory: `dist`**, **Install Command: `npm install`**. Node.js sürümü `.nvmrc` sayesinde 22.x olur.
4. **Deploy** düğmesine basın. İlk dağıtım genellikle 1–2 dakika sürer.
5. Yayın adresi Vercel panelinde görünür; proje adı `solaris-3d-gunes-sistemi` olduğu için beklenen adres `https://solaris-3d-gunes-sistemi.vercel.app` şeklindedir (adres Vercel tarafından atanır; kesin bağlantı dağıtım sonrası panelde doğrulanmalıdır).

### Vercel CLI ile (alternatif)

```bash
npm install -g vercel
vercel login          # tarayıcıda Vercel hesabınızla giriş yapın
vercel --prod         # ilk çalıştırmada proje ayarlarını onaylayın
```

CLI ilk kurulumda framework'ü `vite`, build komutunu `npm run build` ve çıktı klasörünü `dist` olarak algılar; `vercel.json` bu ayarları zaten tanımlar.

Her `main` dalına yapılan push, Vercel'de otomatik üretim dağıtımı (Production Deployment) tetikler; diğer dallar önizleme (Preview) dağıtımı oluşturur.

## Bilinen Sınırlar

- Satürn halkaları gezegene gölge düşürmez; halka-gezegen gölge etkileşimi yaklaşık olarak modellenmemiştir.
- Uydular Ay dokusunun renklendirilmiş hâlini kullanır (İo, Europa, Titan vb. için ayrı yüzey haritaları yoktur).
- Klavye ile kamera döndürme/yakınlaştırma yoktur; klavye erişimi menü, bilgi paneli ve kontrol çubuğu üzerindendir.
- Testler Chromium (headless, SwiftShader) üzerinde yürütülmüştür; gerçek iOS Safari / Android cihaz performansı ve dokunmatik pinch-zoom bu ortamda doğrulanmamıştır.
