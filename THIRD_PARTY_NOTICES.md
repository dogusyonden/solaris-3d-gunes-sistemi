# Üçüncü Taraf Bildirimleri

Bu proje aşağıdaki üçüncü taraf yazılım ve varlıkları kullanır. Bu dosya bilgilendirme amaçlıdır; hukuki görüş değildir.

## three.js — MIT

https://github.com/mrdoob/three.js

```text
The MIT License

Copyright © 2010-2025 three.js authors

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in
all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN
THE SOFTWARE.
```

## Vite — MIT

https://github.com/vitejs/vite

```text
The MIT License

Copyright (c) 2019-present, VoidZero Inc. and Vite contributors

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in
all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN
THE SOFTWARE.
```

## sharp — Apache License 2.0

https://github.com/lovell/sharp  
Copyright 2013 Lovell Fuller and others. Yalnızca geliştirme sırasında doku işleme betiği (`scripts/fetch-textures.mjs`) tarafından kullanılır; çalışma zamanı paketine dahil değildir.  
Lisans metni: https://www.apache.org/licenses/LICENSE-2.0

## playwright-core — Apache License 2.0

https://github.com/microsoft/playwright  
Copyright (c) Microsoft Corporation. Yalnızca geliştirme/test betiği (`scripts/visual-test.mjs`) tarafından kullanılır.  
Lisans metni: https://www.apache.org/licenses/LICENSE-2.0

## Inter — SIL Open Font License 1.1

https://fonts.google.com/specimen/Inter  
Copyright 2016 The Inter Project Authors (https://github.com/rsms/inter).  
Dosyalar: `src/assets/fonts/inter-latin.woff2`, `src/assets/fonts/inter-latin-ext.woff2`  
Lisans metni: https://openfontlicense.org/open-font-license-official-text/ (SIL OFL 1.1)

## Space Grotesk — SIL Open Font License 1.1

https://fonts.google.com/specimen/Space+Grotesk  
Copyright 2018 The Space Grotesk Project Authors (https://github.com/floriankarsten/space-grotesk).  
Dosyalar: `src/assets/fonts/space-grotesk-latin.woff2`, `src/assets/fonts/space-grotesk-latin-ext.woff2`  
Lisans metni: https://openfontlicense.org/open-font-license-official-text/ (SIL OFL 1.1)

## Gezegen dokuları

### Solar System Scope — Solar Textures (CC BY 4.0)

https://www.solarsystemscope.com/textures/  
Lisans: Creative Commons Attribution 4.0 International — https://creativecommons.org/licenses/by/4.0/

Kullanılan dosyalar (ve bunlardan üretilen 2K/1K varyantları):
`sun.jpg`, `mercury.jpg`, `venus_surface.jpg`, `venus_atmosphere.jpg`, `earth_day.jpg`, `earth_night.jpg`, `earth_clouds.jpg`, `earth_normal.jpg`, `earth_specular.jpg`, `mars.jpg`, `jupiter.jpg`, `saturn.jpg`, `saturn_ring.png`, `uranus.jpg`, `neptune.jpg`, `milkyway.jpg`.

Değişiklikler: 4K/2K/1K boyutlarına ölçekleme; `earth_specular.jpg` negatiflenip doğrusal dönüşümle okyanus pürüzlülüğü ~0,40'a taşındı; `milkyway.jpg` parlaklık/doygunluk/gamma ayarı yapıldı. Türev çalışmalar aynı lisans (CC BY 4.0) altındadır.

### NASA Scientific Visualization Studio — CGI Moon Kit (kamu malı)

https://svs.gsfc.nasa.gov/4720  
Kaynak dosya: `lroc_color_16bit_srgb_4k.tif` (LROC renk haritası, 4096×2048). NASA medya kullanım yönergeleri kapsamında kamu malıdır: https://www.nasa.gov/nasa-brand-center/images-and-media/  
Proje dosyası: `moon.jpg` (JPEG'e dönüştürülmüş ve 2K/1K varyantları üretilmiştir). NASA bu projeyi desteklediğini veya onayladığını beyan etmez.

## Uydu yüzey haritaları

Ay dışındaki 7 uydu (`io.jpg`, `europa.jpg`, `ganymede.jpg`, `callisto.jpg`, `titan.jpg`, `enceladus.jpg`, `triton.jpg`) ve bunların `2k/` ile `1k/` varyantları aşağıdaki kaynaklardan üretilmiştir. Tümü equirectangular (simple cylindrical) projeksiyondadır; kuzey yukarıdadır. Üretim: `scripts/fetch-textures.mjs`.

### USGS Astrogeology Science Center / NASA / JPL (kamu malı)

- **Io** — "Io Galileo SSI / Voyager Color Merged Global Mosaic 1km", 11445×5723, 1 km/px.  
  https://astrogeology.usgs.gov/search/map/io_galileo_ssi_voyager_color_merged_global_mosaic_1km  
  Kaynak dosya: https://planetarymaps.usgs.gov/mosaic/Io_GalileoSSI-Voyager_Global_Mosaic_ClrMerge_1km.tif  
  Lisans: kamu malı (USGS/NASA; PDS). Veri: NASA/JPL Galileo SSI + Voyager.
- **Europa (gri taban)** — "Europa Voyager – Galileo SSI Global Mosaic 500m", 19631×9816, 500 m/px, tek bant.  
  https://astrogeology.usgs.gov/search/map/europa_voyager_galileo_ssi_global_mosaic_500m  
  Kaynak dosya: https://planetarymaps.usgs.gov/mosaic/Europa_Voyager_GalileoSSI_global_mosaic_500m.tif  
  Lisans: kamu malı (USGS/NASA; PDS). Renk katmanı aşağıdaki Björn Jónsson haritasından gelir.
- **Ganymede** — "Ganymede Voyager – Galileo SSI Color Global Mosaic 1.4km", 11520×5760, 1,4 km/px, 3 bant.  
  https://astrogeology.usgs.gov/search/map/ganymede_voyager_galileo_ssi_color_global_mosaic_1_4km  
  Kaynak dosya: https://planetarymaps.usgs.gov/mosaic/Ganymede_Voyager_GalileoSSI_Global_ClrMosaic_1435m.tif  
  Lisans: kamu malı (USGS/NASA; PDS).
- **Callisto (gri taban)** — "Callisto Galileo/Voyager Global Mosaic 1km", 15138×7569, 1 km/px, tek bant.  
  https://astrogeology.usgs.gov/search/map/callisto_galileo_voyager_global_mosaic_1km  
  Kaynak dosya: https://planetarymaps.usgs.gov/mosaic/Callisto_Voyager_GalileoSSI_global_mosaic_1km.tif  
  Lisans: kamu malı (USGS/NASA; PDS). Renk katmanı aşağıdaki Björn Jónsson haritasından gelir.
- **Triton** — "Triton Voyager 2 Global Color Mosaic 600m", 14138×7069, 600 m/px, 3 bant.  
  https://astrogeology.usgs.gov/search/map/triton_voyager_2_global_color_mosaic_600m  
  Kaynak dosya: https://planetarymaps.usgs.gov/mosaic/Triton_Voyager2_ClrMosaic_GlobalFill_600m.tif  
  Lisans: kamu malı (USGS/NASA); veri: NASA/JPL, Dr. Paul Schenk (LPI). Voyager 2'de aydınlatılmayan kuzey bölgesi kaynakta siyahtır; projede komşu gerçek verilerden yumuşak doldurulmuştur (gerçek yüzey verisi değildir).

### NASA / JPL-Caltech / SSI / Lunar and Planetary Institute — PIA18435 (kamu malı)

- **Enceladus** — "Color Maps of Enceladus – 2014", Paul Schenk (LPI), Cassini ISS IR3/GRN/UV3 üç renkli küresel harita, 15960×7980, 100 m/px.  
  https://science.nasa.gov/photojournal/color-maps-of-enceladus-2014/  
  Kaynak dosya: https://assets.science.nasa.gov/content/dam/science/psd/photojournal/pia/pia18/pia18435/PIA18435.jpg  
  Lisans: kamu malı (NASA; LPI haritaları kamu malıdır; atıf: NASA/JPL-Caltech/SSI/Lunar and Planetary Institute). Projede parlaklık 1,4× ölçeklenmiştir.

### CaltechDATA — Titan VIMS/ISS birleşik haritası (BSD-3-Clause)

- **Titan** — B. Seignovert, S. Le Mouélic, R. H. Brown, E. Karkoschka, V. Pasek, C. Sotin, E. P. Turtle, "Titan's global map combining VIMS and ISS mosaics" (2019), `Titan_VIMS-ISS.jpg`, 11520×5760, equirectangular.  
  https://data.caltech.edu/records/8q9an-yt176 — DOI: https://doi.org/10.22002/D1.1173  
  Kaynak dosya: https://data.caltech.edu/records/8q9an-yt176/files/Titan_VIMS-ISS.jpg?download=1  
  Lisans: BSD-3-Clause (CaltechDATA kayıt lisansı). Veri: NASA/JPL-Caltech/University of Arizona/LPG-Université de Nantes-CNRS (Cassini VIMS + ISS). Kızılötesi bant oranı yanlış-renk birleşimidir; doğal görünür renk değildir. Kaynak: Le Mouélic vd. (2019), Icarus 319, 121–132, doi:10.1016/j.icarus.2018.09.017.

### Björn Jónsson — Europa ve Callisto renk haritaları

Bu iki harita projede **yalnızca renk/kroma katmanı** olarak kullanılır; parlaklık ve yüzey ayrıntısı yukarıdaki USGS gri mozaiklerinden gelir.

- **Europa** — Björn Jónsson, "Color global map of Europa" (Galileo + Voyager verilerinden; 20000×10000 harita + 400 px imza şeridi).  
  https://www.planetary.org/space-images/color-global-map-of-europa  
  Kaynak dosya: https://planetary.s3.amazonaws.com/web/assets/pictures/20150218_europa_global_map_20000x10000.jpg  
  Lisans: **CC BY-NC-ND 3.0** (https://creativecommons.org/licenses/by-nc-nd/3.0/). Atıf: NASA / JPL / Björn Jónsson. Ticari kullanım ve türev dağıtımı kısıtlıdır; bu proje kâr amacı gütmeyen eğitim amaçlı gösterim içindir. Ticari kullanım/yeniden dağıtım için bu katman uygun lisanslı bir kaynakla değiştirilmelidir.
- **Callisto** — Björn Jónsson, "A map of Callisto" (Voyager + Galileo; 1800×900, basit silindirik projeksiyon).  
  https://bjj.mmedia.is/data/callisto/index.html  
  Kaynak dosya: https://bjj.mmedia.is/data/callisto/callisto.jpg  
  Lisans/izin: Björn Jónsson'un planetary maps sayfası (https://bjj.mmedia.is/data/planetary_maps.html): haritalar kamuya açıktır, özel izin gerekmez, kaynak belirtilmesi rica edilir ("created by Björn Jónsson"); sayfada haritaların başka sitelerde kopyalanmaması ricası yer alır. Bu projede tam harita kopyalanmamış, USGS gri mozaiğiyle birleştirilmiş 2048×1024 ve alt varyantları için yalnızca kroma bilgisi kullanılmıştır. Atıf: NASA / JPL / Björn Jónsson. Kaynak haritada veri boşlukları kısmen klonlanmış veriyle doldurulmuştur; bu nedenle yalnızca renk katmanı kullanılmıştır.

### İşleme özeti (uydular)

- Hedef boyutlar: HD 2048×1024, 2K 1024×512, 1K 512×256; kaynak çözünürlüğünü aşan büyütme yoktur (Callisto renk kaynağı 1800×900 yalnızca kroma için 1,14× ölçeklenir).
- Siyah "veri yok" pikselleri (eşik: tüm kanallar < 10) komşu gerçek piksellerin ortalamasıyla dalga (BFS) doldurmasıyla tamamlanır; doldurulan alanlara yarıçap `gapBlur` (varsayılan 12 px @2048; Triton 160 px @2048) kadar bulanıklık uygulanır.
- Üst/alt %4'lük kutup bölgesi, enlem daralmasından kaynaklanan dikey streak'leri azaltmak için yatay ağırlıklı bulanıklıkla yumuşatılır.
- Sol/sağ kenarlar (UV sarmal dikişi) genişliğin %0,8'i kadar bir bantta çapraz geçişle birleştirilir.
- Europa/Callisto: USGS gri mozaiğinden parlaklık (Y), Jónsson renk haritasından Cb/Cr alınır; parlaklık renk haritasının ortalama tonuna ölçeklenir ve YCbCr → RGB dönüşümü uygulanır.
- Enceladus: parlaklık 1,4× ölçeklenir. Titan: yalnızca yeniden boyutlandırma (renk/dekontrast değişikliği yok).
