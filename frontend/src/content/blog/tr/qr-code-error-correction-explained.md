---
title: "QR Kod Hata Düzeltme Seviyeleri Açıklandı: Düşük, Orta, Yüksek ve Ultra (L, M, Q, H)"
description: "QR kodlarda Reed-Solomon hata düzeltme seviyelerini (%7, %15, %25, %30) öğrenin. Logo yerleşimi ve garantili okunabilirlik için doğru seçimi yapın."
pubDate: 2026-08-10
updatedDate: 2026-12-08
author: "GenerateCustomQR Ekibi"
keywords: "qr kod hata düzeltme seviyeleri, qr kod hata duzeltme L M Q H, reed solomon hata duzeltme qr kod, logolu qr kod hata duzeltme, maksimum logo boyutu qr kod"
category: "design-tips"
heroImage: "/blog/heroes/qr-code-error-correction-explained.webp"
heroImageAlt: "QR kodlarda %7 ile %30 arası veri kurtarma sağlayan Reed-Solomon L, M, Q ve H hata düzeltme seviyelerinin teknik şeması"
readingTime: 8
featured: false
faqs:
  - q: "QR kod hata düzeltme nedir?"
    a: "Hata düzeltme, bir QR kod matrisine matematiksel yedeklilik (Reed-Solomon kodlaması) ekleyen bir algoritmadır. Bu sayede kodun %30'a kadarı yırtılsa, lekelense, çizilse veya üzerine bir şirket logosu eklense bile tarayıcılar orijinal veriyi %100 doğrulukla çözer."
  - q: "Logo eklerken hangi hata düzeltme seviyesini seçmeliyim?"
    a: "Merkeze özel bir logo yerleştirirken her zaman Seviye H (Yüksek - %30) veya Seviye Q (%25) seçin. Seviye H, merkezdeki modüllerin bir görselle kapatılmasına rağmen tüm telefonlarda anında okunabilirliği korur."
  - q: "Yüksek hata düzeltme QR kodu daha yoğun ve karmaşık yapar mı?"
    a: "Evet. Daha yüksek hata düzeltme, yedek kurtarma bloklarını depolamak için daha fazla veri modülü gerektirir. Küçük kartvizitlerde hata düzeltme seviyesi ile minimum baskı boyutu arasındaki dengeyi koruyun."
howToSteps:
  - name: "Kullanım alanınızı belirleyin"
    text: "QR kodun dijital ekranda mı (Seviye M), kağıt baskıda mı (Seviye M/Q), yoksa merkezde özel bir logo ile mi (Seviye H) kullanılacağını seçin."
  - name: "GenerateCustomQR'da Hata Düzeltmeyi Seçin"
    text: "GenerateCustomQR'ı açın ve Hata Düzeltmeyi ayarlayın: özel bir logo yüklediğinizde sistem otomatik olarak Yüksek (H) seviyesine geçecektir."
  - name: "Farklı telefon kameralarında test edin"
    text: "Seri üretime geçmeden önce farklı mesafelerden ve ışık açılarından fiziksel tarama testi yapın."
---

Bir QR kodun üzerinde kahve lekesi varken, bir köşesi yırtılmışken veya tam ortasında koca bir şirket logosu bulunurken bile nasıl saniyeler içinde taranabildiğini hiç merak ettiniz mi?

Bu başarının sırrı **Reed-Solomon Hata Düzeltme Algoritmasıdır** — aslında derin uzay iletişimleri ve optik CD'ler için geliştirilmiş dahi bir matematiksel formüldür.

Bu teknik rehberde hata düzeltmenin nasıl çalıştığını, **L, M, Q ve H Seviyeleri** arasındaki farkları ve projeniz için en doğru seviyeyi nasıl seçeceğinizi ayrıntılarıyla inceliyoruz.

---

## 4 QR Kod Hata Düzeltme Seviyesi

Dört ayrı Reed-Solomon kurtarma kademesi —Seviye L (%7), Seviye M (%15), Seviye Q (%25) ve Seviye H (%30)— hasarlı veya kapalı modülleri onarmak için [ISO/IEC 18004:2024](https://www.iso.org/standard/83389.html) ve [Denso Wave hata düzeltme spesifikasyonu](https://www.qrcode.com/en/about/error_correction.html) tarafından standartlaştırılmıştır. Doğru kademe seçimi matris yoğunluğunu fiziksel aşınma direnci ve logo alanıyla dengeler.

| Seviye | Tanımlayıcı | Veri Kurtarma Kapasitesi | Matris Yoğunluğu | En Uygun Kullanım Alanı |
| :---: | :---: | :---: | :---: | :--- |
| **L** | Low (Düşük) | **~%7** veri kurtarma | En Düşük (Seyrek noktalar) | Çok küçük baskılar, temiz ekranlar, logosuz sade bağlantılar |
| **M** | Medium (Orta) | **~%15** veri kurtarma | Standart | Genel pazarlama, el ilanları ve standart web linkleri için **varsayılan standart** |
| **Q** | Quartile (Yüksek) | **~%25** veri kurtarma | Orta-Yoğun | Endüstriyel etiketler, yoğun temaslı alanlar, mikro logolar |
| **H** | High (Ultra) | **~%30** veri kurtarma | En Yoğun (Sıkı desen) | **Merkezde Logo İçeren Kodlar için Zorunlu**, dış mekan panoları, kartvizitler |

---

## Reed-Solomon Hata Düzeltme Arka Planda Nasıl Çalışır?

QR kodlayıcılar, [Denso Wave QR standartlarına](https://www.qrcode.com/en/about/standards.html) uygun biçimde ikili veri yüküne Galois alanı Reed-Solomon polinom eşlik kod sözcükleri ekler ve Seviye H sembol bloklarının %30'unu yedekliliğe ayırır. [Google ML Kit Barcode Scanning](https://developers.google.com/ml-kit/vision/barcode-scanning) gibi görüntü işleme motorları eksik modülleri algıladığında cebirsel denklemler silinen bitleri hatasız çözer.

<div class="blog-equation-card">
  <div class="blog-equation-segment data">
    <span class="segment-label">Kodlanan Veri</span>
    <span class="segment-val">%70</span>
  </div>
  <span class="blog-equation-op">+</span>
  <div class="blog-equation-segment parity">
    <span class="segment-label">Reed-Solomon Eşlik</span>
    <span class="segment-val">%30</span>
  </div>
  <span class="blog-equation-op">=</span>
  <div class="blog-equation-segment total">
    <span class="segment-label">Tam Matris</span>
    <span class="segment-val">Seviye H (%100)</span>
  </div>
</div>

Bir akıllı telefon kamerası kodu okurken:
1. Kamera, yön ve perspektif düzeltmesi yapmak için **3 köşe bulucu gözü** tespit eder.
2. Kod çözücü, 8 maskeleme deseni boyunca ikili modülleri okur.
3. Bir logo ile kapatılmış, yırtılmış veya kirlenmiş modüller varsa, çözücü polinom denklemlerini çözerek eksik piksellerin orijinal değerini yeniden oluşturur.

Hasarlı veya kapalı alan **hata düzeltme eşiğinin (%7–%30) altında kaldığı sürece**, verinin %100'ü sıfır kayıpla çözülür.

---

## Hata Düzeltme ile Matris Yoğunluğu Arasındaki Denge

Yüksek hata düzeltme eşliği, [Denso Wave sürüm tablosunda](https://www.qrcode.com/en/about/version.html) tanımlanan 40 sembol boyutu boyunca modül sayısını artırır; 45 karakterlik bir URL'yi Seviye L'de 25 × 25 Sürüm 2 matrisinden Seviye H'de 33 × 33 Sürüm 4 matrisine taşır. Daha sıkı ızgaralar daha büyük minimum baskı boyutu gerektirir.

### Örnek: 45 Karakterli Bir URL (`https://generatecustomqr.com/tr/url-qr-code`)

- **Seviye L (%7 Kurtarma)**: Matris boyutu **25 × 25 modül** (Versiyon 2). Küçük baskı boyutlarında (örneğin 1.5 cm) taranması son derece kolay olan geniş, iri noktalar.
- **Seviye H (%30 Kurtarma)**: Matris boyutu **33 × 33 modül** (Versiyon 4). Belirgin şekilde daha fazla nokta ve ince detaylar. Kamera sensörlerinin noktaları ayırt edebilmesi için biraz daha büyük fiziksel baskı boyutu (minimum 2.5 cm) gerektirir.

> [!IMPORTANT]
> **Tasarım Kuralı**: Logosuz küçük kartvizitler için **Seviye M** kullanın. Merkeze logo ekleyecekseniz daima **Seviye H** seçin ve en az **25 mm × 25 mm (1 × 1 inç)** boyutunda basın.

---

## Merkez Logo Matematiği: Logonuz Ne Kadar Büyük Olabilir?

Markalı merkez logoları Seviye H (%30 maksimum kurtarma) altında toplam sembol alanının en fazla **%20 ila %25**'ini kaplamalı, böylece [Apple Camera](https://support.apple.com/en-us/102680) lenslerindeki odak bulanıklığı ve parlama için %8 güvenlik payı bırakmalıdır. Temiz dolgu halkaları marka görselini aktif zamanlama desenlerinden ve veri kodlarından ayırır.

> **Denso Wave Eşlik Kuralı:** Seviye H (%30 kurtarma) altında gömülü merkez logolarının **toplam matris alanının %22'si veya altında** tutulması, düşük ışık gürültüsü ve baskı nokta kazancı için hayati Reed-Solomon payını korur.

### Logo Boyutlandırmasında Altın Oran:
- **Seviye H'de Maksimum Logo Alanı**: Logo, toplam matris alanının **en fazla %20 ila %25'ini** kaplamalıdır.
- **%5 Güvenlik Payı Bırakın**: Seviye H teorik olarak %30'a kadar veri kurtarsa da, logoyu %22'nin altında tutmak yetersiz odaklama, parmak gölgeleri ve loş ışık için %8'lik hayati bir güvenlik marjı bırakır.
- **Nokta Ayırma Boşluğu Ekleyin**: Logonun etrafına dairesel veya kare bir beyaz koruma halkası ekleyerek grafik piksellerinin veri noktalarıyla temas etmesini engelleyin.

---

## Gerçek Hayat Aşınma Senaryoları ve Önerilen Seviyeler

Fiziksel kullanım koşulları perakende, konaklama ve lojistik süreçlerinde hata düzeltme tercihini belirler: Seviye H restoran masalarında %30'a kadar kimyasal aşınmaya dayanır, Seviye Q oluklu kargo kutularını %25 kurtarma ile korur ve Seviye M yüksek DPI dijital ekranlar ile e-posta imzalarında seyrek modül geometrisini sürdürür.

| Gerçek Kullanım Senaryosu | Olası Fiziksel Riskler | Önerilen Seviye | Gerekçe |
| :--- | :--- | :---: | :--- |
| **Restoran Masa Etiketleri** | Yemek dökülmeleri, temizlik kimyasalları, çizikler | **Seviye H** | Aylarca süren yoğun müşteri temasına ve fiziksel aşınmaya direnir |
| **Dış Mekan Vinil Afişler** | Güneş solması, yağmur, rüzgar kırışıklıkları | **Seviye Q veya H** | Katlanma veya kısmi gölgelenme olsa dahi kararlı taranır |
| **Ürün Ambalajları ve Kutular** | Ezilen koli köşeleri, sevkiyat sürtünmeleri | **Seviye Q** | Ambalaj baskı kalitesi ile barkod okuma hızını dengeler |
| **E-posta İmzaları ve Ekranlar** | Sıfır fiziksel hasar riski | **Seviye M** | Yüksek DPI retina ekranlarda hızlı yükleme için yoğunluğu düşük tutar |
| **Logolu Özel Marka QR Kodları** | Bilinçli veri kapatma (Logo) | **Seviye H** | Kameranın grafik logonun etrafındaki veriyi eksiksiz okumasını sağlar |

---

## Yüksek Hata Düzeltmeli QR Kod Üretirken 3 Kritik Kural

Yüksek yedekli Seviye H sembolleri; 50 karakterin altındaki kısa URL'ler, [W3C WCAG 2.2 Contrast Minimum](https://www.w3.org/TR/WCAG22/#contrast-minimum) 4.5:1 kontrast oranları ve [W3C SVG 2](https://www.w3.org/TR/SVG2/) veya [ISO 32000-2 PDF](https://www.iso.org/standard/75839.html) vektör çıktılarıyla eşleştirildiğinde hatasız okunur. Bu üç mühendislik kısıtı baskıda yoğun Sürüm 10 modül sıkışmasını önler.

> **ISO/IEC 18004 Vektör İlkesi:** Yoğun Seviye H sembolleri, Sürüm 4–10 arasındaki ince modüllerin baskı sırasında bulanıklaşmaması veya birleşmemesi için kayıpsız **SVG vektörü ya da 300+ DPI PDF** olarak dışa aktarılmalıdır.

1. **Bağlantılarınızı Kısa Tutun**: Seviye H'de 150 karakterlik bir URL, aşırı yoğun bir Versiyon 10 (57×57 modül) matrisi oluşturur; şık ve okunaklı desenler için bağlantıları 50 karakterin altında tutun ve [QR kod boyut rehberimize](/tr/blog/qr-code-size-guide/) göz atın.
2. **4.5:1 Kontrast Oranını Koruyun**: Yüksek yoğunluklu Seviye H kodlar düşük kontrasta karşı daha hassastır — [QR kod renk ve kontrast rehberimizdeki](/tr/blog/qr-code-color-guide/) kuralları uygulayın.
3. **Baskı İçin Vektörel SVG Formatında Dışa Aktarın**: Baskıda piksellenmeyi önlemek için daima ölçeklenebilir SVG veya 300 DPI PDF kullanın ([SVG vs PNG vs PDF karşılaştırması](/tr/blog/svg-vs-png-vs-pdf-qr-code-export/)).

---

## Özet

[ISO/IEC 18004:2024](https://www.iso.org/standard/83389.html) kapsamındaki Reed-Solomon hata düzeltmesi zorlu koşullarda güvenilir tarama sağlar: temiz dijital ekranlar için Seviye M (%15), sevkiyat ambalajları için Seviye Q (%25) ve merkez logolu tasarımlar için Seviye H (%30) seçilmelidir. Seri baskı öncesinde tüm seviyeleri test etmek maliyetli yeniden basım hatalarını ortadan kaldırır.

- Logosuz standart web linkleri, dijital ekranlar ve genel pazarlama için **Seviye M (%15)** tercih edin.
- [Özel logolu QR kod](/tr/qr-code-with-logo/) oluştururken veya yoğun temaslı dış mekan baskılarında **Seviye H (%30)** kullanın.
- Tüm bu seviyeleri 47 nokta stiliyle ücretsiz olarak **[GenerateCustomQR](/tr/)** üzerinde test edin.
