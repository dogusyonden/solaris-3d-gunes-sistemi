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
