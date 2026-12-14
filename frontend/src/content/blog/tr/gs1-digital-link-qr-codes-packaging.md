---
title: "GS1 Digital Link QR Kodları: Sunrise 2027 Ambalaj Rehberi"
seoTitle: "GS1 Digital Link QR Rehberi (Sunrise 2027)"
description: "Perakende ambalajlarınızı GTIN-14 Mod-10 doğrulama, Parti (10), Seri (21) ve Son Kullanma (17) alanlarıyla GS1 Sunrise 2027 standardına hazırlayın."
pubDate: 2026-12-14
updatedDate: 2026-12-14
heroImage: "/blog/heroes/gs1-digital-link-qr-codes-packaging.webp"
heroImageAlt: "AI (01) GTIN-14, Parti (10), Seri (21) ve Son Kullanma (17) kodlayan GS1 Digital Link 2D ambalaj QR kodu"
author: "GenerateCustomQR Ekibi"
keywords: "gs1 digital link qr kod, gs1 sunrise 2027, gtin-14 qr olusturucu, mod-10 kontrol basamagi, ambalaj qr pos"
category: "industry"
image: "/og-blog.jpg"
imageAlt: "Perakende ambalajlar için GS1 Digital Link QR standardı"
readingTime: 7
featured: false
faqs:
  - q: "Perakende ambalajlarda GS1 Sunrise 2027 hedefi nedir?"
    a: "GS1 Sunrise 2027, dünya genelindeki kasa ve POS barkod okuyucularının geleneksel 1D EAN/UPC çizgi barkodların yanında veya yerine GS1 Digital Link verisi taşıyan 2D QR kodlarını okumasını zorunlu kılan küresel standarttır."
  - q: "EAN-13 veya UPC-A barkodunu 14 haneye sıfırla tamamlamak sağlamayı bozar mı?"
    a: "Hayır. GS1 Mod-10 ağırlıklandırması en sağdaki veri basamağından sola doğru 3 ve 1 çarpanlarını kullandığından, 8, 12 veya 13 haneli kodların başına sıfır eklemek kontrol basamağını hiç değiştirmez."
  - q: "Neden ambalajda ayrı barkod ve QR yerine tek bir GS1 Digital Link kullanılır?"
    a: "Tek bir GS1 Digital Link web adresi hem kasa terminallerinin GTIN fiyat anahtarını anında almasını sağlar hem de tüketici telefonlarında ürün kılavuzunu veya alerjen bilgisini açar."
howToSteps:
  - name: "QR Stüdyo içinde GS1 Bağlantı seçin"
    text: "GenerateCustomQR İçerik sekmesinde Mesajlaşma ve Uygulamalar bölümünü açıp GS1 Bağlantı seçeneğini tıklayın."
  - name: "GTIN girin ve Mod-10 denetleyin"
    text: "8, 12, 13 veya 14 haneli barkod numaranızı girin; stüdyo GTIN-14 dönüşümünü ve Mod-10 sağlamasını otomatik yapar."
  - name: "İsteğe bağlı parti, seri ve tarih ekleyin"
    text: "https://id.gs1.org veya kendi alan adınız altında Parti AI (10), Seri AI (21) ve YYMMDD Son Kullanma AI (17) girin."
  - name: "Kayıpsız baskı SVG veya PDF indirin"
    text: "Ambalaj bıçak izi için vektör SVG veya 300 DPI PDF indirin ve çözülen GS1 alanlarını QR Okuyucu ile doğrulayın."
---

Küresel perakende ambalajları, yalnızca kasada okunan tek amaçlı çizgilerden hem kasa fiyatlandırmasını hem de tüketici web sayfalarını eşzamanlı yöneten akıllı 2D matrislere geçiyor.

**GS1 Sunrise 2027** geçişi kapsamında **GS1 Digital Link**, ürün GTIN numarasını kasalar ve akıllı telefonlarca okunabilen standart bir web adresine dönüştürür.

## Sunrise 2027 Öncesi GS1 Digital Link Neyi Dönüştürür

Perakende kutuları yıllarca iki ayrı barkodu yan yana taşımak zorunda kaldı: kasa ödemeleri için [ISO/IEC 15420 EAN/UPC](https://www.iso.org/standard/46143.html) çizgi kodu ve ayrı bir pazarlama QR kodu. [GS1 Sunrise 2027 girişimi](https://www.gs1.org/industries/retail/sunrise-2027) ile küresel [GS1 Digital Link Standardı](https://www.gs1.org/standards/gs1-digital-link) POS kimliğini ve web içeriğini tek simgede birleştirir.

> **GS1 Küresel Geçiş Hedefi:** [GS1 Global Standards](https://www.gs1.org/industries/retail/sunrise-2027) takvimine göre 2027 sonuna kadar tüm perakende satış noktası okuyucularının GS1 Digital Link verisi içeren 2D barkodları desteklemesi gerekmektedir.

| Özellik | 1D Barkod (EAN-13 / UPC-A) | GS1 Digital Link QR Kodu |
| :--- | :--- | :--- |
| **Kasa (POS) Okutma** | Klasik çizgisel lazer okuma | **Hızlı 2D kasa okuma + GTIN-14** |
| **Parti ve SKT İzleme** | Desteklemez | **Yerleşik AI `(10)` ve AI `(17)`** |
| **Akıllı Telefon Tepkisi** | Ayrı barkod uygulaması ister | **Doğrudan iOS/Android web açar** |
| **Etiket Alanı** | Geniş yatay şerit | Kompakt kare matris (`>= 20 mm`) |

## Standart URI Yapısı: GTIN-14 (01), Parti (10), Seri (21) ve SKT (17)

Resmi [GS1 Digital Link 1.4 Web URI Özelliği](https://ref.gs1.org/standards/digital-link/uri-syntax/) ürün birincil anahtarı olan AI `01` ve 14 haneli GTIN kodunu doğrudan URL yoluna yerleştirir. Parti `10` ve seri `21` gibi niteleyiciler alt yol segmenti olurken, `YYMMDD` son kullanma `17` standart sorgu parametresi olarak eklenir.

```text
https://id.gs1.org/01/04006381333931/10/LOT2026A/21/SN10024?17=271231
```

> **GS1 Mod-10 Kontrol Basamağı Kuralı:** [GS1 Kontrol Basamağı Kılavuzu](https://www.gs1.org/services/how-calculate-check-digit-manually) gereği 8, 12 veya 13 haneli ürün kodlarının başına sıfır ekleyerek 14 haneye tamamlamak sağdan sola `3-1-3-1` Mod-10 sağlamasını kesinlikle bozmaz.

## Ambalaj Baskı Geometrisi ve Optik Okuyucu Kuralları

Silindirik tenekeler, shrink folyolar veya karton kutular üzerine GS1 2D kodu basmak hem [ISO/IEC 18004](https://www.iso.org/standard/83389.html) hem de güncel [GS1 Genel Şartnamesi](https://www.gs1.org/standards/barcodes-epcrfid-id-keys/gs1-general-specifications) sınırlarına eksiksiz uymayı gerektirir. [WCAG 2.2 AA (`>= 4.5:1`) kontrast](https://www.w3.org/TR/WCAG22/#contrast-minimum) ve dört modüllük tamamen boş sessiz bölge kasa bantlarındaki okuma hatalarını önler.

<div class="blog-flow-grid">
  <div class="blog-flow-card">
    <div class="blog-flow-header">
      <span class="blog-flow-step">1</span>
      <p class="blog-flow-title font-bold">Mod-10 GTIN Denetimi</p>
    </div>
    <p class="blog-flow-desc">EAN-8, UPC-A, EAN-13 ve GTIN-14 numaralarındaki yazım hatalarını anında reddeder.</p>
  </div>
  <div class="blog-flow-card">
    <div class="blog-flow-header">
      <span class="blog-flow-step">2</span>
      <p class="blog-flow-title font-bold">Saf Vektör Bıçak İzi</p>
    </div>
    <p class="blog-flow-desc">Kayıpsız SVG ve 300 DPI PDF çıktıları Adobe Illustrator ambalaj dosyalarına doğrudan aktarılır.</p>
  </div>
  <div class="blog-flow-card highlight">
    <div class="blog-flow-header">
      <span class="blog-flow-step">3</span>
      <p class="blog-flow-title font-bold">AI İzlenebilirlik Testi</p>
    </div>
    <p class="blog-flow-desc">Ayrıştırılan GTIN, Parti (10), Seri (21) ve SKT (17) etiketlerini yerel Okuyucu’da doğrular.</p>
  </div>
</div>

## Stüdyoda GS1 Digital Link Üretme ve Doğrulama

Ambalaj mühendisleri ve ürün yöneticileri uyumlu çözümleyici adreslerini [GenerateCustomQR Stüdyosu](/tr/free-qr-code-generator/) ile ücretsiz oluşturabilir, [Baskı Tasarım Rehberimizdeki](/tr/blog/qr-code-design-best-practices-for-print/) ölçülerle indirebilir ve [tarayıcı tabanlı yerel QR Okuyucu](/tr/qr-kod-okuyucu/) ile her AI alanını anında doğrulayabilir. [Denso Wave Seviye M veya Q hata düzeltme](https://www.qrcode.com/en/about/error_correction.html) küçük etiketlerde simgeyi kompakt tutar.

> **Baskı Öncesi Ambalaj Onayı:** Seri kalıp kazıma öncesi tüm ambalaj provalarını 1:1 gerçek baskı boyutunda hem perakende POS okuyucularla hem de [GenerateCustomQR yerel Okuyucu](/tr/qr-kod-okuyucu/) ile tarayarak GTIN-14, parti ve son kullanma tarihini doğrulayın.
