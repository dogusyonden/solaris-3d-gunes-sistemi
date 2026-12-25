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
- **Ay ve uydular:** Dünya'nın Ay'ı (Dünya seçildiğinde görünür); Jüpiter'in dört Galileo uydusu (İo, Europa, Ganymede, Callisto); Satürn'ün Titan ve Enceladus'u; Neptün'ün Triton'u. Uydular da gezegenler gibi sol menüde listelenir, seçilip kamerayla odaklanabilir ve kendi bilgi panellerine (tür, açıklama, 6 istatistik, "Biliyor muydunuz?") sahiptir. Ay dışındaki 7 uydu, Ay dokusunun renklendirilmiş kopyası yerine **kendilerine özgü gerçek equirectangular yüzey haritalarını** kullanır (NASA/JPL/USGS/LPI/CaltechDATA kaynaklı; ayrıntılar için *Doku Kaynakları*). Uydu haritaları açılışta yalnızca 1K önizleme olarak yüklenir; tam çözünürlüklü HD/2K varyant uydu veya ana gezegeni seçildiğinde istek üzerine alınır. Seçili gezegenin uydu yörüngeleri ve (masaüstünde) uydu etiketleri görünür olur.
- **Halkalar:** Satürn'ün alfa kanallı, radyal olarak sarılmış ayrıntılı halkaları ve Uranüs'ün 97,8° eğik eksenine dik ince halkaları.
- **Uzay ortamı:** Samanyolu gökküresi, 12.000 (mobilde 6.500) prosedürel yıldız, hafif nebula bulutları ve uzak galaksiler.
- **Etkileşim:** Fare/dokunmayla 360° kamera döndürme, yakınlaştırma, bir gök cismine tıklayınca yumuşak sinematik yaklaşma, hareket ederken takip ve her gezegen için ayrı bilimsel bilgi paneli. Geçiş animasyonu sırasında kamera girdisi yok sayılır; böylece geçiş yarıda kesilip yanlış mesafede kilitlenmez.
- **Kontroller:** Oynat/duraklat, 0.25× / 0.50× / 1× / 5× / 10× / 50× / 100× zaman hızı, yörünge çizgileri, isim etiketleri, genel görünüme dönüş ve geçen süre göstergesi.
- **Duyarlı arayüz:** Masaüstünde sol menü + sağ bilgi paneli + tam kontrol çubuğu. Tablet/mobilde tam ekran görselleştirme odaklı arayüz: küçük marka, iki ikon buton, sürüklenebilir 3 kademeli alt sayfa ve tek satırlık yüzen kontrol çubuğu; hız ve görünüm ayarları açılır menülerde; sinematik mod. Tüm arayüz Türkçedir.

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

`public/textures/` içindeki 72 doku dosyası (17 gezegen/Güneş/Ay + 7 uydu haritası = 24 doku × HD / 2K / 1K) projeye dahildir; uygulama çalışırken hiçbir harici sunucuya bağlanmaz. Dokuları kaynaktan yeniden indirmek ve işlemek isterseniz:

```bash
npm run textures
```

Bu betik kaynak dosyaları `assets-src/` altında önbelleğe alır (indirmeler `.part` → rename ile atomiktir, bozuk önbellek dosyaları doğrulanıp yeniden indirilir), `sharp` ile üç çözünürlük varyantı üretir ve `public/textures/` altına yazar. Yalnızca belirli dokuları yeniden üretmek için `npm run textures -- io.jpg europa.jpg` gibi dosya adları verilebilir. Bir kaynak indirilemezse betik hata koduyla çıkar ve hangi dokunun başarısız olduğunu bildirir.

## Kontroller

| Eylem | Sonuç |
| --- | --- |
| Sol tuşla sürükle / tek parmakla sürükle | Kamerayı 360° döndürür |
| Tekerlek / iki parmakla yakınlaştır | Yakınlaştırır / uzaklaştırır |
| Sağ tuşla sürükle | Görünümü kaydırır |
| Gök cismine (gezegen, Güneş, uydu veya sol menüdeki satıra) tıkla | Kamerayı yumuşakça odaklar, bilgi panelini açar. Menüde 17 gök cismi vardır: Güneş + 8 gezegen + 8 uydu (her gezegenin uyduları altında girintili) |
| `Boşluk` (odak bir düğmede değilken) | Simülasyonu duraklatır / devam ettirir; basılı tutmak tekrar tetiklemez |
| `Esc` | Açık mobil menüyü / açılır menüyü / sinematik modu kapatır; odağı açan düğmeye geri verir |
| Alt çubuktaki oynat/duraklat | Yörünge, dönüş ve uydu hareketlerini durdurur / başlatır |
| 0.25× · 0.50× · 1× · 5× · 10× · 50× · 100× (masaüstü) | Zaman hızını değiştirir (gezegen dönüşleri, yörüngeler, uydular ve bulutlar dahil); 1× altındaki hızlar simülasyonu yavaşlatır |
| Yörüngeler · İsimler (masaüstü) | Gezegen yörünge çizgilerini ve isim etiketlerini gösterir / gizler |
| Genel Görünüm | Kamerayı tüm sistemi gösteren başlangıç açısına döndürür |
| Mobil: alt sayfa tutamacı / başlığı | Tıklama döngüsü: kapalı → orta → geniş → kapalı (yatayda kapalı ↔ geniş); yukarı/aşağı sürükleme kademeyi değiştirir, kapatma (X) sayfayı küçültür |
| Mobil: hız çipi (`1×`) | 0.25× / 0.50× / 1× / 5× / 10× / 50× / 100× seçeneklerini 4 sütunlu yüzen menüde açar; seçim çipe yansır |
| Mobil: ayarlar düğmesi | Yörüngeler ve İsimler anahtarlarını açar; açık durum onay işaretiyle gösterilir |
| Mobil: sağ üst ikonlar | Gök cisimleri çekmecesini açar (modal, dışarı dokunma / `Esc` kapatır) ve sinematik moda geçirir |
| Mobil: sinematik mod | Tüm arayüz ve etiketleri gizler; yalnızca sahne ve sağ üstteki çıkış butonu kalır |
| Mobil menüde dışarı dokunma / `Esc` / Kapat | Menüyü kapatır |

Notlar:

- Güneş'in plazma hareketi gerçek zamanda akar; duraklatma simülasyondaki gök cisimlerini durdurur.
- İsim etiketleri dekoratiftir ve tıklamayı engellemez; seçim sol menüden veya doğrudan gök cismine tıklayarak yapılır.
- Odaklanılan cisim seçiliyken diğer gezegen etiketleri gizlenir, diğer yörüngeler geri plana çekilir; yalnızca seçili cisim ve (masaüstünde) uyduları etiketlenir. Kompakt/mobil düzende uydu etiketleri yalnızca uydunun kendisi seçiliyken gösterilir; uydular seçilebilir ve odaklanabilir.
- Mobil/tablette alt bilgi sayfası varsayılan olarak kapalı (56px) başlar ve her gök cismi seçiminde kapalı kalır. Üç kademe: kapalı (yalnızca tutamaç + ad), orta (3 satır açıklama; genel görünümde ilk iki özet istatistik), geniş (tüm istatistikler + "Biliyor muydunuz?"). Orta ve geniş kademe yükseklikleri içeriğe göre otomatik hesaplanır; geniş kademe ekranın üst sınırına ulaşırsa içerik kaydırılır. Sayfa açıkken sahne etiketleri gizlenir.
- Mobil menü açıkken arka plan karartılır, odak menü içinde tutulur; kapalıyken menü `inert` ve `aria-hidden` durumundadır.
- Yatay telefonda (≥640px genişlik, ≤560px yükseklik) alt sayfa solda, kontrol çubuğu sağda aynı satırdadır; alt sayfa iki kademelidir (kapalı ↔ geniş) ve çekmece iki sütunlu düzendedir.

### Mobil Arayüz

Mobil tasarım, sahneyi ön plana alan harita benzeri bir katman düzeni kullanır (≤1100px):

- **Sahne:** Tam ekran; varsayılan görünümde ekranın ≈%86–89'u (yatayda ≈%84) görselleştirmeye ayrılır.
- **Üst katman:** 24px logo + 13px başlık (alt başlık gizli), sağ üstte 44px gök cisimleri ve sinematik mod butonları.
- **Alt sayfa:** 56px kapanabilir tutamaç + ad; orta/geniş kademelerde sadeleştirilmiş içerik (mobilde tekrar eden başlık, eyebrow, kamera notu ve ipuçları gizlenir; istatistikler çerçevesiz düzende, "Biliyor muydunuz?" ince bir ayırıcıyla gösterilir).
- **Kontrol çubuğu:** Tek satır, kapsayıcı kutusu olmadan 44px hedefler: oynat/duraklat, hız çipi, sıfırla, ayarlar. Hız ve ayarlar yüzen menülerdir.
- **Teknik:** `#app` için `100dvh` (fallback `100vh`), `env(safe-area-inset-*)` tabanlı `--safe-*` değişkenleri, `visualViewport`/`orientationchange`/resize güncellemeleri, `touch-action: none` ile alt sayfa sürüklemesinin kamera kontrollerinden ayrılması.
- **Öncesi/sonrası ekran görüntüleri:** `docs/mobile-redesign/before/` ve `docs/mobile-redesign/after/` (360, 390, 430, 768 genişlikler; 844×390 ve 740×360 yatay; 1440×900 masaüstü). `after/` ayrıca 7 uydu + Ay için yakın plan masaüstü görüntülerini (`desktop-moon-*.png`) ve mobil Titan görüntülerini (`mobile-*-moon-titan*.png`) içerir.

## Ölçek ve Bilimsel Notlar

- Görselleştirme, gerçek oranların okunabilirlik için kontrollü biçimde sıkıştırıldığı bir modeldir; birebir fiziksel ölçek değildir.
- Yörünge uzaklıkları: `r = 6 + 10.5 × AU^0.5` sahne birimi (Merkür ≈ 12,5; Dünya ≈ 16,5; Neptün ≈ 63,6). Sıralama ve göreli yörünge hızları gerçek yörünge periyotlarına dayanır; 1× hızda Dünya yılı 28 saniyedir (10 FPS ve üzeri kare hızlarında gerçek zamanla uyumludur; düşük FPS'te simülasyon zamanı yavaşça geride kalır).
- Gezegen yarıçapları bilimsel oranlardan esinlenir ancak birebir oransal değildir; okunabilirlik için ayarlanmıştır (Dünya 0,72; Jüpiter 2,5; Satürn 2,15; Uranüs 1,35; Neptün 1,3; Merkür 0,34; Venüs 0,66; Mars 0,48 sahne birimi).
- Eksen eğiklikleri (Dünya 23,44°; Satürn 26,73°; Uranüs 97,77°), yörünge eğimleri ve dönüş yönleri gerçek değerlerden alınmıştır: yörüngeler +Y açısal momentumu yönündedir; eksen eğikliği 90°'nin altındaki gezegenler (Merkür, Dünya, Mars, Jüpiter, Satürn, Neptün) yörüngeleriyle aynı yönde (prograd) döner; Venüs ve Uranüs retrograddır. Dönüş hızları gerçek göreli oranlara yakındır fakat görsel okunabilirlik için yavaşlatılmıştır (1× hızda Dünya'nın kendi ekseninde bir dönüşü 20 saniyedir).
- Bilgi panellerindeki "Kendi ekseninde dönüş" değerleri yıldız dönme periyodudur (Dünya için 23 saat 56 dakika). Merkür ve Venüs'ün "Biliyor muydunuz?" metinlerinde Güneş günü ile yıldız günü ayrımı açıkça belirtilmiştir (Merkür'de Güneş günü 176 Dünya günü; Venüs'te yıldız günü 243 Dünya günü, Güneş günü ~117 Dünya günü).
- Uydu yörünge ve dönüş hızları görselleştirme amacıyla sıkıştırılmıştır; uydular gelgit kilitli döner.
- Bilgi panellerindeki çap, kütle, uzaklık, sıcaklık, yörünge süresi ve uydu sayıları NASA / JPL güneş sistemi kaynaklarındaki yaklaşık değerlerdir. "Bilinen cüce gezegen: 5" ve "Sahnedeki uydu: 8 (Ay + 7)" satırları sırasıyla bilinen cüce gezegen sayısını ve sahnede modellenen uydu sayısını belirtir.

## Doku Kaynakları ve Lisanslar

Tüm dokular proje içinde `public/textures/` altında yerel dosyalar olarak saklanır: 24 doku (17 gezegen/Güneş/Ay + 7 uydu) HD, 2K ve 1K varyantlarıyla birlikte toplam **72 dosya, ~23,8 MiB**. Kaynak dosyalar ve işleme adımları `scripts/fetch-textures.mjs` betiğinde listelenmiştir. Üçüncü taraf lisans metinleri için `THIRD_PARTY_NOTICES.md` dosyasına bakın.

| Proje dosyası | Kaynak | Lisans |
| --- | --- | --- |
| `sun.jpg`, `mercury.jpg`, `venus_surface.jpg`, `venus_atmosphere.jpg`, `earth_day.jpg`, `earth_night.jpg`, `earth_clouds.jpg`, `earth_normal.jpg`, `earth_specular.jpg`, `mars.jpg`, `jupiter.jpg`, `saturn.jpg`, `saturn_ring.png`, `uranus.jpg`, `neptune.jpg`, `milkyway.jpg` | **Solar System Scope — Solar Textures** (https://www.solarsystemscope.com/textures/) | **CC BY 4.0** (https://creativecommons.org/licenses/by/4.0/) |
| `moon.jpg` | **NASA Scientific Visualization Studio — CGI Moon Kit** (https://svs.gsfc.nasa.gov/4720), LROC renk haritası `lroc_color_16bit_srgb_4k.tif` | **Kamu malı** (NASA Medya Kullanım Yönergeleri: https://www.nasa.gov/nasa-brand-center/images-and-media/) |
| `io.jpg` | **USGS Astrogeology** — Io Galileo SSI / Voyager Color Merged Global Mosaic 1 km (`Io_GalileoSSI-Voyager_Global_Mosaic_ClrMerge_1km.tif`, 11445×5723, 1 km/px; https://astrogeology.usgs.gov/search/map/io_galileo_ssi_voyager_color_merged_global_mosaic_1km) | **Kamu malı** (USGS/NASA; PDS) |
| `europa.jpg` | **USGS Astrogeology** — Europa Voyager / Galileo SSI Global Mosaic 500 m (`Europa_Voyager_GalileoSSI_global_mosaic_500m.tif`, 19631×9816, gri, 500 m/px; https://astrogeology.usgs.gov/search/map/europa_voyager_galileo_ssi_global_mosaic_500m) **+** renk/kroma: **Björn Jónsson**, "Color global map of Europa" (Galileo + Voyager verileri; 20000×10000 harita, 400 px imza şeridi kırpıldı; https://www.planetary.org/space-images/color-global-map-of-europa) | USGS gri harita **kamu malı**; Jónsson renk haritası **CC BY-NC-ND 3.0** (yalnızca kroma; ticari kullanım/dağıtım için uygun değildir, bkz. not) |
| `ganymede.jpg` | **USGS Astrogeology** — Ganymede Voyager / Galileo SSI Color Global Mosaic 1,4 km (`Ganymede_Voyager_GalileoSSI_Global_ClrMosaic_1435m.tif`, 11520×5760, 1,4 km/px; https://astrogeology.usgs.gov/search/map/ganymede_voyager_galileo_ssi_color_global_mosaic_1_4km) | **Kamu malı** (USGS/NASA; PDS) |
| `callisto.jpg` | **USGS Astrogeology** — Callisto Galileo/Voyager Global Mosaic 1 km (`Callisto_Voyager_GalileoSSI_global_mosaic_1km.tif`, 15138×7569, gri, 1 km/px; https://astrogeology.usgs.gov/search/map/callisto_galileo_voyager_global_mosaic_1km) **+** renk/kroma: **Björn Jónsson**, "A map of Callisto" (Voyager + Galileo, 1800×900; https://bjj.mmedia.is/data/callisto/index.html) | USGS gri harita **kamu malı**; Jónsson renk haritası **atıfla serbest kullanım** (kaynak sayfası: "publicly available… mention their origin") |
| `titan.jpg` | **CaltechDATA** — "Titan's global map combining VIMS and ISS mosaics" (Seignovert, Le Mouélic, Brown, Karkoschka, Pasek, Sotin, Turtle, 2019; `Titan_VIMS-ISS.jpg`, 11520×5760, equirectangular; DOI 10.22002/D1.1173; https://data.caltech.edu/records/8q9an-yt176) | **BSD-3-Clause** (CaltechDATA kayıt lisansı; veri: NASA/JPL-Caltech/Univ. of Arizona/LPG-Univ. de Nantes-CNRS) |
| `enceladus.jpg` | **NASA/JPL-Caltech/SSI/Lunar and Planetary Institute** — "Color Maps of Enceladus – 2014", PIA18435 (Paul Schenk; Cassini ISS IR3/GRN/UV3 3 renkli küresel harita, 15960×7980, 100 m/px; https://science.nasa.gov/photojournal/color-maps-of-enceladus-2014/) | **Kamu malı** (NASA; LPI haritaları kamu malı; atıf: NASA/JPL-Caltech/SSI/LPI) |
| `triton.jpg` | **USGS Astrogeology / NASA / JPL / LPI** — Triton Voyager 2 Global Color Mosaic 600 m (`Triton_Voyager2_ClrMosaic_GlobalFill_600m.tif`, 14138×7069, 600 m/px; https://astrogeology.usgs.gov/search/map/triton_voyager_2_global_color_mosaic_600m) | **Kamu malı** (USGS/NASA; atıf: NASA/JPL/LPI/Dr. Paul Schenk) |

### Uydu haritaları hakkında

- **Gerçek veri, yapay zekâ yok:** 7 uydu haritası da uzay aracı görüntülerinden (Galileo, Voyager 1/2, Cassini) üretilmiş gerçek bilimsel mozaiklerdir; yapay zekâ ile üretilmiş veya rastgele renklendirilmiş doku kullanılmamıştır.
- **Europa ve Callisto'da renk aktarımı:** Bu iki uydu için resmî USGS küresel mozaiği gri (tek bant) olduğundan, yüksek çözünürlüklü USGS mozaiğinden parlaklık (Y), gerçek renkli gözlem haritasından kroma (Cb/Cr) alınmış ve YCbCr → RGB dönüşümüyle birleştirilmiştir. Renkler Björn Jónsson'un Galileo/Voyager verilerinden ürettiği gerçek renk haritalarından gelir; parlaklık USGS mozaiğinin ortalama tonuna ölçeklenir. Callisto renk kaynağı 1800×900 olduğundan yalnızca kroma için 2048×1024'e ölçeklenmiştir; parlaklık/ayrıntı 15138×7569'luk USGS kaynağından gelir.
- **Titan kızılötesi mozaik:** Titan'ın yüzeyi görünür ışıkta kalın pusla örtülüdür. Kullanılan harita, Cassini VIMS bant oranları (R: 1,59/1,27 µm, G: 2,03/1,27 µm, B: 1,27/1,08 µm) ile ISS 938 nm albedo haritasının birleştirildiği **kızılötesi yanlış-renk** bilimsel haritadır; doğal görünür renk değildir.
- **Enceladus renk haritası:** PIA18435 geliştirilmiş 3 renkli (IR3/GRN/UV3) haritadır; parlak buz yüzeyi sahnede doğru okunsun diye parlaklık 1,4× ölçeklenmiştir (renk dengesi değiştirilmemiştir).
- **Triton'un gözlenmeyen kuzey bölgesi:** Voyager 2, Triton'un kuzey bölgesini aydınlatmadığı için haritanın yaklaşık %38'i kaynakta siyahtır. Bu alan sahte detay üretilmeden, sınırda başlayan dalga doldurması (komşu gerçek piksellerin ortalaması) ve geniş yumuşatmayla doldurulmuştur; **bu bölge gerçek yüzey verisi değildir** ve haritada düz, koyu bir kuzey kapağı olarak görünür.
- **Boşluk doldurma, kutuplar ve dikişler:** Kaynak mozaiklerdeki siyah "veri yok" alanları (kutup boşlukları, mozaik boşlukları; Europa ~%4, Ganymede ~%3,5, Callisto ~%3,7) komşu gerçek piksellerden yumuşak doldurulur. Haritanın üst/alt %4'ünde enlem daralmasından kaynaklanan dikey streak'ler yatay ağırlıklı bulanıklıkla yumuşatılır. Sol/sağ kenarlar (UV sarmal dikişi) çapraz geçişle birleştirilir. Kaynak mozaiklerin kendi içindeki dikiş/bant izleri (ör. Ganymede'nin USGS renk mozaiğindeki parlaklık bantları) gerçek veri sınırı olarak korunmuştur.
- **Çözünürlük ve upscale:** Tüm kaynaklar hedef boyutların üzerindedir (en küçüğü Callisto renk kaynağı 1800×900; yalnızca kroma katmanı 1,14× ölçeklenir). Uydular HD **2048×1024**, 2K **1024×512**, 1K **512×256** olarak üretilir; kaynak çözünürlüğünü aşan büyütme yapılmaz.
- **Tembel yükleme:** Açılışta 7 uydu için yalnızca 1K (512×256) önizleme indirilir (~185 KB toplam). Masaüstünde (HD) veya tablette (2K) bir uydu ya da ana gezegeni seçildiğinde tam çözünürlüklü varyant istek üzerine yüklenir ve eski önizleme dokusu GPU belleğinden serbest bırakılır. Telefonda 1K zaten tam çözünürlüktür; ek indirme yapılmaz. Yükleme başarısız olursa mevcut önizleme/yedek renk dokusu korunur.
- **Lisans notu (Europa):** Jónsson'un Europa renk haritası Planetary Society üzerinde CC BY-NC-ND 3.0 ile yayımlanmıştır; bu proje kâr amacı gütmeyen eğitim amaçlı bir gösterimdir ve harita yalnızca kroma katmanı olarak kullanılmıştır. Ticari kullanım veya yeniden dağıtım planlanıyorsa Europa için CC BY-NC-ND kısıtı olmayan bir renk kaynağıyla değiştirilmelidir. Ayrıntılar `THIRD_PARTY_NOTICES.md` dosyasındadır.

### Solar System Scope dokuları hakkında

- Paket sahibinin açıklaması: *"Textures in this pack are based on NASA elevation and imagery data. Colors and shades of the textures are tuned according to true-color photos made by Messenger, Viking and Cassini spacecrafts, and, of course, the Hubble Space Telescope."* Bazı bölgelerde haritalanmamış alanlar çevreyle uyumlu kurgusal araziyle doldurulmuştur; renkler hafifçe doygunlaştırılmıştır.
- İndirilen kaynaklar: Güneş, Merkür, Venüs yüzeyi, Dünya (gündüz/gece/bulut/normal/specular), Mars, Jüpiter, Satürn ve Samanyolu için 8K; Venüs atmosferi için 4K; Satürn halkası ve Uranüs/Neptün için 2K. Ay için NASA SVS'in 4K TIF dosyası indirildi (Solar System Scope'un 8K Ay haritası yalnızca yedek kaynak olarak betikte tanımlıdır ve normal çalıştırmada kullanılmaz).
- İşleme: Görseller `sharp` ile HD (4096×2048 veya 2048×1024), 2K (2048×1024) ve 1K (1024×512) varyantlarına ölçeklendi; Satürn halkası sırasıyla 2048×64, 1024×32 ve 512×16'dır. `earth_specular.jpg` `roughnessMap` olarak kullanılabilmesi için negatiflendi ve doğrusal dönüşümle okyanus pürüzlülüğü ~0,40'a taşındı (ayna gibi parlayan beyaz leke oluşmasın diye). `milkyway.jpg` arka planda okunabilmesi için hafifçe parlatıldı. `moon.jpg` NASA TIF dosyasından JPEG'e dönüştürüldü. Solar System Scope türevleri aynı lisans (CC BY 4.0) altındadır; NASA Ay türevi kamu malıdır.
- Atıf önerisi: *Solar System Scope (https://www.solarsystemscope.com/textures/), CC BY 4.0.*

### Erişim notları (şeffaflık)

- NASA SVS ve Solar System Scope kaynaklarına erişildi; listedeki tüm dosyalar indirildi ve projeye dahil edildi.
- Solar System Scope'un `8k_uranus.jpg` ve `8k_neptune.jpg` adresleri indirilebilir bir görsel döndürmedi (GET isteğinde HTTP 404; sunucu HEAD isteklerine HTML yanıtı döndürüyor); bu iki gezegen için 2K kaynaklar kullanıldı.
- ESA arşivlerinden doğrudan doku indirilmedi. ESA misyonlarına (ör. Mars Express, Venus Express) ait verilere dayanan haritalar, NASA verileriyle birlikte Solar System Scope paketi üzerinden dolaylı olarak temsil edilmektedir; bu README'de ayrıca ESA kaynağı varmış gibi gösterilmemiştir.
- Uydu haritaları için USGS Astrogeology (`planetarymaps.usgs.gov`; Io, Europa, Ganymede, Callisto, Triton), NASA Photojournal (PIA18435 Enceladus), CaltechDATA (Titan VIMS/ISS birleşik haritası) ve Björn Jónsson'un Europa/Callisto renk haritaları indirildi; tümü işlenerek projeye dahil edildi. İndirilen kaynak dosyalar (assets-src) depoya dahil edilmez; yalnızca işlenmiş türevler `public/textures/` altında saklanır.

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
│   └── textures/              # 24 HD doku + 2k/ ve 1k/ varyantları (72 dosya, ~23,8 MiB)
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
- **Cihaza göre doku çözünürlüğü:** Masaüstünde HD (gezegenler 4K/2K, uydular 2048×1024), geniş kompakt ekranlarda/tabletlerde 2K (gezegenler 2048×1024, uydular 1024×512), telefonlarda (≤700 px) 1K varyantlar (gezegenler 1024×512, uydular 512×256) yüklenir. Tahmini GPU doku belleği (RGBA8 + mipmap, sahnedeki tüm dokular): açılışta masaüstü ~596 MiB (7 uydu önizlemesi dahil), telefon ~51 MiB. Masaüstünde 7 uydunun tamamı seçildiğinde ~666 MiB'e (+75 MiB), tablette ~+20 MiB'e çıkar; telefon açılış önizlemesi zaten tam çözünürlüktür (ek artış yok).
- **Tembel uydu dokuları:** 7 uydu haritası açılışta yalnızca 1K önizleme (toplam ~185 KB) olarak yüklenir; HD/2K varyant uydu ya da ana gezegeni seçildiğinde `AssetLoader.loadVariant` ile istenir, eski önizleme dokusu `dispose()` ile serbest bırakılır. Böylece ilk yükleme süresi ve başlangıç GPU belleği neredeyse değişmez.
- Dokular en fazla 4 eşzamanlı istekle yüklenir; her doku için 30 sn zaman aşımı ve yedek doku vardır.

### Doku değişikliği öncesi/sonrası ölçüm (üretim derlemesi, headless Chromium + SwiftShader)

Aynı ortamda `e8eed47` (önce: uydular Ay dokusunun tonlanmış kopyası) ve bu sürüm (sonra: 7 gerçek uydu haritası, tembel yükleme) karşılaştırıldı. Ölçümler 3 açılışın medyanı; FPS 3 saniyelik rAF penceresi; GPU belleği sahnedeki eşsiz dokuların RGBA8 + mipmap tahminidir.

| Ölçüm | Önce | Sonra | Fark |
| --- | --- | --- | --- |
| Masaüstü 1440×900 açılış süresi (medyan) | 3,06 s | 2,23 s | ölçüm gürültüsü içinde (2,2–3,1 s) |
| Masaüstü açılış doku isteği / boyutu | 17 / 14,73 MiB | 24 / 14,91 MiB | +7 önizleme / +0,18 MiB |
| Masaüstü açılış GPU doku belleği | 591,2 MiB | 595,8 MiB | +4,7 MiB |
| Masaüstü tüm uydular seçili GPU belleği | 591,2 MiB | 665,8 MiB | +74,7 MiB |
| Masaüstü ek uydu indirmesi (7 HD) | 0 | 3,26 MiB | +3,26 MiB |
| Masaüstü genel görünüm / İo odak FPS | 240,2 / 240,2 | 234,6 / 240,2 | fark yok (rAF ~240 Hz sınırı) |
| Mobil 390×844 açılış süresi (medyan) | 1,38 s | 1,39 s | +0,01 s |
| Mobil açılış doku isteği / boyutu | 17 / 0,93 MiB | 24 / 1,10 MiB | +7 önizleme / +0,18 MiB |
| Mobil açılış GPU doku belleği | 46,5 MiB | 51,2 MiB | +4,7 MiB |
| Mobil tüm uydular seçili GPU belleği | 46,5 MiB | 51,2 MiB | +4,7 MiB (ek indirme yok) |
| Mobil genel görünüm / odak FPS | 238,7 / 240,1 | 240,2 / 240,0 | fark yok |

Sonuç: ilk yükleme maliyeti yalnızca ~185 KB / ~4,7 MiB GPU; tam uydu haritaları yalnızca gerektiğinde indirilir. Masaüstünde tüm uydular gezildiğinde toplam doku belleği ~666 MiB'dir (önceki ~591 MiB'e göre +%12,6); FPS ve JS yığını (~12–13 MB) ölçülebilir biçimde değişmemiştir. Ölçümler yazılımsal SwiftShader ile alındığından gerçek GPU değerleri donanıma göre farklılık gösterebilir.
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

- Yükleme, 17 gezegen/Güneş/Ay dokusunun tamamı + 7 uydu önizlemesi (24 istek), başarısız ağ isteği/konsol kontrolü.
- Genel görünüm: başlık, 6 istatistik, etiket çakışmaları, panel/marka engelleri, etiketlerin tıklamayı engellememesi.
- 9 gezegen/Güneş + 8 uydu (toplam 17 gök cismi): seçim, bilgi paneli (tür, 6 istatistik, "Biliyor muydunuz?"), odak mesafesi, odakta yalnızca seçili cismin etiketlenmesi; Satürn halkalarının kadraja sığması. Mobilde (390/360/430/768/320) menüde 17 öğe, Titan seçimi, uydu bilgi sayfası.
- Uydu yüzey haritaları: açılışta 7 uydunun yalnızca 1K (512×256) önizleme olması; gezegen seçiminin kendi uydularının HD (2048×1024) haritalarını yüklemesi; 7 uydunun her biri için HD haritanın 2048×1024, kaynak URL'sinin `/textures/<id>.jpg`, malzeme renginin beyaz (tonlama yok) ve Ay'ın `moon.jpg` haritasından farklı olması; 7 haritanın birbirinden farklı olması; Ay'ın mevcut NASA LROC haritasının (4096×2048, `f1efe9` tonu) değişmeden kalması. Mobilde Titan haritasının cihaz kademesine göre 512×256 (≤700 px, 1K) veya 1024×512 (768 px, 2K) yüklenmesi.
- Kamera: geçiş sırasında sürükleme/tekerleğin odağı bozmaması, takip modunda döndürme ve yakınlaştırma, odaklıyken masaüstünden kompakt düzene resize sonrası yeni odak mesafesine uyarlanma, sıfırlama, sahne tıklamasıyla doğru seçim.
- Duraklatma (simülasyon zamanı durur), 0.25× / 0.50× / 100× hız oranları (0.25× ve 0.50× gerçekten yavaş ilerletir), hız listesinin 7 seçeneği, yörünge/isim açma-kapama.
- 1920×1080 ve 1024×768 yeniden boyutlandırma; `h1` → `main` belge sırası.
- Mobil 390×844, 360×800, 430×932, 768×1024, 320×568 ve yatay 844×390 / 740×360: sahne alanı ≥ %80, alt sayfanın 56px kapalı başlaması ve seçimde kapalı kalması, üç kademe (tutamaç döngüsü, kapatma, yukarı/aşağı sürükleme, orta kademede istatistik/fakt gizli, geniş kademede tüm bilgiler + kaydırma, içerik kadar otomatik yükseklik), genel görünümde orta kademede ilk iki özet istatistik, mobilde seçili cisim dışındaki etiketlerin gizlenmesi, hız ve ayarlar açılır menüleri (dışarı tıklama, onay işareti; hız menüsünde 7 seçenek, 4 sütun, 44px hedefler ve 0.25× seçiminin çipe yansıması), modal çekmece (odak, `Esc`, scrim, inert), sinematik mod ve çıkış, yatayda üç sütunlu çekmece (17 cismin tamamı görünür) + yan yana sayfa/çubuk, yatayda orta kademenin atlanması, bilgi içeriği bölgesinin (`role="region"`) adlandırılmış olması.

Son çalıştırmada 327 kontrolün tamamı geçmiştir. Test çalıştırmasında tarayıcı konsolunda hata veya uyarı görülmemiştir. Bağımsız QA denetiminde 109 kontrolün 108'i geçmiş, tek düşük bulgu (740×360 yatayda 1px çakışma) sonrasında giderilmiştir.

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
- Uydular artık Ay dokusunun tonlanmış kopyasını kullanmaz; her biri kendi gerçek yüzey haritasına sahiptir. Bununla birlikte:
  - **Triton:** Voyager 2'de aydınlatılmayan kuzey bölgesi (~%38) gerçek veri değildir; komşu verilerden yumuşak doldurulmuştur (düz koyu kuzey kapağı).
  - **Titan:** Yüzey görünür ışıkta pusla örtülü olduğundan harita kızılötesi yanlış-renk (VIMS/ISS) birleşimidir; doğal turuncu görünüm değildir.
  - **Europa:** Renk katmanı Björn Jónsson'un CC BY-NC-ND 3.0 lisanslı haritasından (kroma) gelir; ticari kullanım/yeniden dağıtım için uygun değildir. **Callisto:** renk katmanı Jónsson'un atıfla serbest haritasından gelir. Kaynak mozaiklerin kendi iç dikiş/bant izleri korunmuştur.
  - Kaynak çözünürlükleri sınırlıdır (Callisto renk kaynağı 1800×900); en yakın zoom'da doku yumuşaması görülebilir.
- Klavye ile kamera döndürme/yakınlaştırma yoktur; klavye erişimi menü, bilgi paneli ve kontrol çubuğu üzerindendir.
- Mobilde uydu etiketleri yalnızca uydunun kendisi seçiliyken gösterilir (uydular küçük küreler ve yörüngeleriyle görünür); genel görünümde sığmayan iç gezegen etiketleri çakışmayı önlemek için gizlenebilir.
- Testler Chromium (headless, SwiftShader) üzerinde yürütülmüştür; gerçek iOS Safari / Android cihaz performansı, çentikli ekran `safe-area` değerleri ve dokunmatik pinch-zoom bu ortamda doğrulanmamıştır.
