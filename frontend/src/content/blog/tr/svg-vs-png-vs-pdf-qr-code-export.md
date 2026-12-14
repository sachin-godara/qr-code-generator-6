---
title: "QR Kodlar İçin SVG, PNG ve PDF Karşılaştırması — Nihai Baskı ve Web Dışa Aktarma Rehberi (2026)"
description: "QR kodları ne zaman SVG, PNG veya PDF olarak indireceğinizi öğrenin. Vektör ölçekleme, 300 DPI baskı standartları ve net tarama ipuçları."
pubDate: 2026-08-25
updatedDate: 2026-12-14
heroImage: "/blog/heroes/svg-vs-png-vs-pdf-qr-code-export.webp"
heroImageAlt: "300 DPI baskıda keskin modül kenarlarını gösteren SVG vektör, PNG piksel ve PDF QR kod dışa aktarma formatları karşılaştırması"
author: "GenerateCustomQR Ekibi"
keywords: "svg vs png qr kod, qr kod disa aktarma formatlari, vektor qr kod indir, baski icin pdf qr kod, yuksek cozunurluklu qr kod"
category: "comparisons"
readingTime: 6
featured: false
faqs:
  - q: "Kartvizit veya ambalaj baskısı için en iyi format hangisidir?"
    a: "Baskı için SVG ve PDF gibi vektörel formatlar en iyisidir. Piksel tabanlı PNG görsellerinin aksine, vektörler çözünürlükten bağımsızdır ve piksellenme veya bulanıklık olmadan her boyuta kusursuz ölçeklenir (300+ DPI)."
  - q: "Bir QR kod için ne zaman PNG kullanmalıyım?"
    a: "PNG; dosya boyutunun küçük olması gereken ve ekran boyutlarının sabit olduğu web siteleri, e-posta imzaları ve sosyal medya gönderileri için idealdir."
  - q: "SVG formatı Adobe Illustrator veya Figma gibi profesyonel yazılımlarla çalışır mı?"
    a: "Evet. SVG; Illustrator, Photoshop, InDesign, Canva ve Figma tarafından yerel olarak desteklenen açık bir vektör standardıdır. Vektör yollarını doğrudan düzenleyebilir ve baskı mizanpajlarına sorunsuz ekleyebilirsiniz."
howToSteps:
  - name: "Kullanım ortamını belirleyin"
    text: "QR kodunuzun fiziksel baskı (ambalaj, kartvizit, tabela) için mi yoksa dijital ekran (e-posta, web, slayt) için mi olduğunu belirleyin."
  - name: "Baskı için SVG veya PDF seçin"
    text: "Net vektör kenarları ve CMYK baskı öncesi uyumluluğu için SVG veya PDF formatında dışa aktarın."
  - name: "Dijital ortam için yüksek çözünürlüklü PNG seçin"
    text: "Web sayfaları ve e-posta altbilgileri için şeffaf arka planlı PNG formatında dışa aktarın."
---

QR kodunuz için yanlış dosya formatı seçmek tüm baskı sürecini mahvedebilir. Ticari bir matbaaya düşük çözünürlüklü piksel tabanlı bir görsel (örneğin 72 DPI JPG veya PNG) gönderirseniz, modül kenarları bulanıklaşır ve kod akıllı telefon kameraları tarafından taranamaz hale gelir.

Bu teknik rehberde baskı veya dijital projeleriniz için her zaman en doğru formatı seçmeniz adına **SVG, PNG ve PDF** formatlarını karşılaştırıyoruz.

---

## Hızlı Karşılaştırma: SVG, PNG ve PDF

QR kod dışa aktarma formatları [ISO/IEC 18004](https://www.iso.org/standard/83389.html) standardı altında matematiksel ölçekleme, baskı çözünürlüğü ve tarayıcı işleme açısından temel farklar gösterir. [W3C SVG 2](https://www.w3.org/TR/SVG2/) ve [ISO 32000-2 PDF](https://www.iso.org/standard/75839.html) gibi vektör formatları her baskı boyutunda 300+ DPI keskinlik sunarken, [W3C PNG](https://www.w3.org/TR/png-3/) sabit pikselli ekranlar için uygundur.

| Özellik | SVG (Vektörel) | PNG (Piksel Matrisi) | PDF (Vektörel Belge) |
| :--- | :--- | :--- | :--- |
| **Format Türü** | Matematiksel Vektör | Piksel Bitmap | Vektörel Belge |
| **Ölçeklenebilirlik** | Sonsuz (Kayıpsız) | Büyütülünce bozulur | Sonsuz (Kayıpsız) |
| **En Uygun Kullanım** | Grafik Tasarım, Ambalaj | Web, E-posta, Sosyal Medya | Doğrudan Baskı, Matbaa |
| **Şeffaflık Desteği** | Evet | Evet | Evet |
| **Baskı Çözünürlüğü** | Kusursuz (300+ DPI) | Piksel boyutuna bağlıdır | Kusursuz (300+ DPI) |

> "ISO/IEC 18004 standardı, çevredeki grafiklerin bulucu desen algılamasını bozmasını önlemek için QR sembolünün dört kenarı boyunca en az dört modül genişliğinde sessiz alan gerektirir." — [Denso Wave QR Kod Standartları](https://www.qrcode.com/en/about/standards.html)

---

## 1. SVG (Ölçeklenebilir Vektör Grafikleri) — Tasarımcıların Tercihi

Ölçeklenebilir Vektör Grafikleri ([W3C SVG 2](https://www.w3.org/TR/SVG2/)) dosyaları, QR kod modüllerini sabit renkli pikseller yerine matematiksel XML vektör koordinatları (`<path>`) olarak tanımlar. Tasarımcılar standart SVG yollarını 10 mm saat kadranından 10 metrelik panoya kadar piksellenmeden ölçekler ve anında yükleme için 10 KB altında tutar.

<div class="blog-flow-grid">
  <div class="blog-flow-card highlight">
    <div class="blog-flow-header">
      <span class="blog-flow-step">1</span>
      <p class="blog-flow-title font-bold">Sonsuz Ölçekleme</p>
    </div>
    <p class="blog-flow-desc">1 cm'lik saat kadranından 10 metrelik dev otoyol panosuna kadar sıfır netlik kaybıyla büyür.</p>
  </div>
  <div class="blog-flow-card">
    <div class="blog-flow-header">
      <span class="blog-flow-step">2</span>
      <p class="blog-flow-title font-bold">Yazılım Desteği</p>
    </div>
    <p class="blog-flow-desc">Adobe Illustrator, InDesign, CorelDRAW ve Figma'da doğrudan düzenlenebilir.</p>
  </div>
  <div class="blog-flow-card">
    <div class="blog-flow-header">
      <span class="blog-flow-step">3</span>
      <p class="blog-flow-title font-bold">Ultra Hafif</p>
    </div>
    <p class="blog-flow-desc">10 KB altındaki minik dosya boyutu sayesinde anında açılır ve hızlı yüklenir.</p>
  </div>
</div>

> "SVG, şekillerin, yolların ve çizgilerin piksel örnekleme kaybı olmadan tüm cihaz çözünürlüklerinde temiz şekilde ölçeklenmesi için XML tabanlı vektör grafikleri tanımlar." — [W3C SVG 2 Şartnamesi](https://www.w3.org/TR/SVG2/)

---

## 2. PNG (Taşınabilir Ağ Grafikleri) — Web ve Dijital Standart

Taşınabilir Ağ Grafikleri ([W3C PNG](https://www.w3.org/TR/png-3/)), QR modüllerini tam alfa şeffaflığı desteğiyle kesin bir piksel matrisi olarak depolayan kayıpsız bir piksel resim formatıdır. Kodları 1024×1024 piksel veya üzerinde dışa aktarmak web afişleri, slaytlar ve e-postalarda bulanıklık olmadan keskin ekran görünümü sağlar.

- **En İyi Kullanım:** Web sitesi afişleri, sunum slaytları, e-posta imzaları ve mobil uygulamalar.
- **Sınırlama:** Orijinal piksel boyutunun ötesinde büyütüldüğünde bulanıklaşır ve piksellenir.

---

## 3. PDF (Taşınabilir Belge Formatı) — Ticari Matbaa Standardı

Taşınabilir Belge Formatı ([ISO 32000-2](https://www.iso.org/standard/75839.html)), temiz QR vektör geometrisini kilitli, baskıya hazır bir belge kapsayıcısı içine gömer. Ticari matbaalar ve ambalaj üreticileri, baskı öncesi aşamada istenmeyen boyut kaymaları olmadan milimetre ölçülerini, keskin modül sınırlarını ve renk profillerini korumak için PDF kullanır.

- **En İyi Kullanım:** Dosyaları doğrudan ticari matbaalara, tabelacılara ve ambalaj üreticilerine göndermek.
- **Avantaj:** Tam milimetre veya inç ölçülerini koruyarak baskı öncesi üretimde istenmeyen boyut kaymalarını önler.

> "ISO 32000-2, dijital belgelerin uygulama yazılımından veya yazıcı donanımından bağımsız olarak tam sayfa geometrisini ve görsel doğruluğu korumasını sağlayan PDF standardını tanımlar." — [ISO 32000-2 Standart Özeti](https://www.iso.org/standard/75839.html)

---

## 4. Saf Vektör Yolları ile Yüksek Çözünürlüklü Hibrit Kapsayıcılar

GenerateCustomQR, 49 modül nokta geometrisi, 63 göz çerçevesi, 52 göz bebeği, doğrusal ve radyal degradeler, 70 hazır SVG simge, yüklenen SVG logolar, silüetler ve 89 dekoratif/CTA çerçevesi dahil tüm vektörel tasarımları [Denso Wave](https://www.qrcode.com/en/about/standards.html) standartlarına uygun saf matematiksel SVG `<path>` öğeleri ve gömülü TrueType yazı tipli yerel vektör PDF belgeleri (sıfır gömülü raster görsel) olarak üretir.

- **Saf Vektör SVG ve PDF (`<path>` + Gömülü Yazı Tipleri):** Standart kare kodların yanı sıra özel nokta şekilleri, gözler, çok tonlu degradeler, çerçeveler, gölgeler ve vektör logolar çözünürlükten bağımsız XML vektörleri (`<path>`) ve saf vektör PDF belgeleri olarak dışa aktarılır. Adobe Illustrator, InDesign, Inkscape veya Figma'da düğümleri doğrudan düzenleyebilirsiniz.
- **Yüksek Çözünürlüklü Hibrit Kapsayıcılar (2048px+):** Yalnızca piksel tabanlı girdiler — yüklenen arka plan fotoğrafları, yumuşak fotoğraf yarı tonları, Risograph dokusu veya PNG/JPEG/WebP logolar — baskı keskinliğini korumak için `2048px`–`8192px` (300 DPI) hibrit SVG/PDF kapsayıcıları içinde dışa aktarılır.

---

## Dışa Aktarma Karar Matrisi: Hangi Formatı Seçmelisiniz?

Üretim ekipleri QR dışa aktarma formatlarını seçerken fiziksel baskı süreçlerini sabit pikselli dijital kanallar ve [W3C WCAG 2.2](https://www.w3.org/TR/WCAG22/#contrast-minimum) 4.5:1 kontrast sınırlarıyla dengeler. Vektör mizanpaj araçları için SVG, matbaalar için PDF ve ekranlar için 1024 px PNG seçmek maliyetli yeniden baskı ve tarama hatalarını önler.

<div class="blog-checklist-grid">
  <div class="blog-checklist-card do">
    <div class="blog-checklist-header">
      <svg class="blog-icon icon-check" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="m9 12 2 2 4-4"/></svg>
      Önerilen Format Seçimleri (Yapın)
    </div>
    <ul class="blog-checklist-list">
      <li class="blog-checklist-item">
        <svg class="blog-icon icon-check" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>
        Figma, Illustrator veya Canva'da çalışırken <strong>SVG</strong> kullanın
      </li>
      <li class="blog-checklist-item">
        <svg class="blog-icon icon-check" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>
        Tasarımı doğrudan matbaaya e-posta ile gönderirken <strong>PDF</strong> kullanın
      </li>
      <li class="blog-checklist-item">
        <svg class="blog-icon icon-check" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>
        Web ve dijital sunumlar için <strong>PNG</strong> (1024×1024px+) tercih edin
      </li>
    </ul>
  </div>

  <div class="blog-checklist-card dont">
    <div class="blog-checklist-header">
      <svg class="blog-icon icon-cross" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="m15 9-6 6"/><path d="m9 9 6 6"/></svg>
      Yaygın Hatalar (Kaçının)
    </div>
    <ul class="blog-checklist-list">
      <li class="blog-checklist-item">
        <svg class="blog-icon icon-cross" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>
        Fiziksel baskı üretimi için asla 72 DPI düşük kaliteli JPG kullanmayın
      </li>
      <li class="blog-checklist-item">
        <svg class="blog-icon icon-cross" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>
        Küçük PNG dosyalarını dev posterlere yerleştirip büyütmeyin
      </li>
      <li class="blog-checklist-item">
        <svg class="blog-icon icon-cross" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>
        Dışa aktarılan dosyalarda beyaz sessiz alan kenar boşluğunu kırpmayın
      </li>
    </ul>
  </div>
</div>

---

## Ücretsiz Vektörel QR Kodunuzu İndirin

GenerateCustomQR; [ISO/IEC 18004](https://www.qrcode.com/en/about/standards.html) gereği 4 modüllük sessiz alan ve [W3C WCAG 2.2](https://www.w3.org/TR/WCAG22/#contrast-minimum) 4.5:1 kontrast oranıyla baskıya hazır SVG, PDF ve PNG QR kodları dışa aktarır. **[GenerateCustomQR](/tr/)** üzerindeki [ücretsiz statik QR kod oluşturucuyu](/tr/free-qr-code-generator/) kullanın, ardından [baskı tasarım rehberimiz](/tr/blog/qr-code-design-best-practices-for-print/) ve [QR kod boyut rehberimizle](/tr/blog/qr-code-size-guide/) ölçüleri doğrulayın.
