---
title: "QR Kod Renk Rehberi — Okunabilirlik İçin En İyi Renk Kombinasyonları"
description: "QR kodlar için hangi renkler en iyi sonucu verir? Kontrast oranları, güvenli renk kombinasyonları ve tarama hatalarını önleme rehberi."
pubDate: 2026-08-21
updatedDate: 2026-12-08
author: "GenerateCustomQR Ekibi"
keywords: "qr kod renkleri, qr kod renk kombinasyonları, qr kod kontrast, renkli qr kod, qr kod tasarım renkleri, en iyi qr kod renkleri"
category: "design-tips"
heroImage: "/blog/heroes/qr-code-color-guide.webp"
heroImageAlt: "WCAG AA 4.5:1 okunabilirlik standardına göre yüksek kontrastlı özel QR kod renk paletleri"
readingTime: 7
featured: false
faqs:
  - q: "Okunabilir bir QR kod için minimum kontrast oranı nedir?"
    a: "QR kodların tüm cihazlarda güvenilir şekilde taranması için koyu modüller (noktalar) ile açık renkli arka plan (sessiz alan) arasında en az 4.5:1 kontrast oranı gerekir. Bu oran WCAG AA erişilebilirlik standardıyla uyumludur ve zorlu ışık koşullarında kusursuz çalışır."
  - q: "Koyu arka plan üzerine beyaz bir QR kod yapabilir miyim?"
    a: "Evet, ancak renkleri doğru şekilde tersine çevirdiğinizde: noktalar daha koyu, arka plan ise daha açık olmalıdır. Koyu arka plan üzerine beyaz noktalar yerleştirilecekse karekodun etrafında açık renkli belirgin bir sessiz alan çerçevesi bırakılmalıdır."
  - q: "Bir QR kodda hangi renklerden kaçınmalıyım?"
    a: "Modül noktaları için açık sarı, açık pembe ve pastel tonlardan kaçının — beyaz arka plan üzerinde yetersiz kontrasta sahiptirler. Ayrıca yeşil zemin üzerine kırmızı veya mor zemin üzerine mavi modüller kamera sensörlerini yanıltır ve renk körü kullanıcılar için okunamaz."
  - q: "Renk geçişli (Gradyan) bir QR kod kullanabilir miyim?"
    a: "Evet. Gradyan QR kodlar, geçişin en açık noktasında bile yeterli kontrast oranını koruduğu sürece taranabilir. GenerateCustomQR, her modülü arka plana karşı 4.5:1 minimum eşiğin üzerinde tutarak gradyan uygular."
  - q: "Renkli QR kodlar siyah-beyaza göre daha yavaş mı taranır?"
    a: "Yeterli kontrast oranı sağlandığı sürece modern akıllı telefon kameraları renkli QR kodları siyah-beyaz olanlar kadar hızlı tarar. Eski bütçe dostu Android cihazlar sıra dışı tonlarda zorlanabileceğinden, baskı öncesi daima birden fazla cihazda test edin."
---

QR kodunuzun renklerini özelleştirmek, markanızın kurumsal kimliğiyle uyum yakalamanın en etkili yollarından biridir. Ancak her renk kombinasyonu tarayıcı kameraları için uygun değildir. Bu rehber, QR kod renklerinin arkasındaki optik bilimi açıklar ve test edilmiş güvenli kombinasyonları sunar.

## Altın Kural: Açık Zemin Üzerine Koyu Renk

Optik barkod çözücüler, koyu ön plan modülleri ile yansıtıcı açık arka plan arasındaki parlaklık polaritesini ölçerek [ISO/IEC 18004](https://www.iso.org/standard/83389.html) matrislerini algılar. [W3C WCAG 2.2](https://www.w3.org/TR/WCAG22/#contrast-minimum) kurallarına uygun minimum 4.5:1 kontrast oranını korumak, parlak gün ışığında ve loş iç mekanlarda mobil kameraların köşe desenlerini anında ayırmasını sağlar.

QR kod tarayıcıları, veri taşıyan koyu modüller ile açık renkli arka plan arasındaki **kontrast farkını** algılayarak çalışır. Kural son derece basittir:

> **Açık renkli zemin üzerinde koyu renkli noktalar. Her zaman.**

<div class="blog-checklist-grid">
  <div class="blog-checklist-card do">
    <div class="blog-checklist-header">
      <svg class="blog-icon icon-check" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="m9 12 2 2 4-4"/></svg>
      Güvenli ve Yüksek Kontrast (Yapın)
    </div>
    <ul class="blog-checklist-list">
      <li class="blog-checklist-item">
        <svg class="blog-icon icon-check" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>
        Temiz beyaz zemin üzerinde koyu lacivert veya siyah noktalar
      </li>
      <li class="blog-checklist-item">
        <svg class="blog-icon icon-check" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>
        Krem rengi veya açık gri zemin üzerinde antrasit modüller
      </li>
      <li class="blog-checklist-item">
        <svg class="blog-icon icon-check" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>
        Kırık beyaz zemin üzerinde koyu orman yeşili (5.5:1+ kontrast)
      </li>
    </ul>
  </div>

  <div class="blog-checklist-card dont">
    <div class="blog-checklist-header">
      <svg class="blog-icon icon-cross" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="m15 9-6 6"/><path d="m9 9 6 6"/></svg>
      Okunmayan Hatalı Renkler (Kaçının)
    </div>
    <ul class="blog-checklist-list">
      <li class="blog-checklist-item">
        <svg class="blog-icon icon-cross" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>
        Beyaz zemin üzerinde açık sarı, bebek mavisi veya toz pembe (1.1:1)
      </li>
      <li class="blog-checklist-item">
        <svg class="blog-icon icon-cross" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>
        Uygun kenar boşluğu olmadan siyah zemin üzerine ters beyaz noktalar
      </li>
      <li class="blog-checklist-item">
        <svg class="blog-icon icon-cross" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>
        Koyu kahve zemin üzerine kırmızı noktalar veya dokulu desenler
      </li>
    </ul>
  </div>
</div>

## Kontrast Oranlarını Anlamak

[W3C WCAG 2.2](https://www.w3.org/TR/WCAG22/#contrast-minimum) standardındaki bağıl parlaklık formülleri, ön plan ile arka plan ayrımını 1:1'den beyaz üzerine saf siyah için 21:1'e kadar hesaplar. QR matrisleri tüm [Denso Wave](https://www.qrcode.com/en/about/standards.html) bulucu desenlerinde ve veri modüllerinde en az 4.5:1 ayrım gerektirir; 7:1 ve üzeri oranlar maksimum dış mekan güvenilirliği sunar.

W3C Web İçeriği Erişilebilirlik Yönergeleri (WCAG), görsel okunabilirlik için kontrast oranlarını tanımlar. QR kodlar da aynı prensiple çalışır:

| Kontrast Oranı | QR Kod Okuma Performansı |
| :--- | :--- |
| **7:1 veya üzeri** | Mükemmel — her ışık koşulunda anında taranır |
| **4.5:1 ila 7:1** | İyi — çoğu ortamda kararlı ve sorunsuz çalışır |
| **3:1 ila 4.5:1** | ⚠️ Riskli — düşük ışıkta veya ucuz kameralarda takılabilir |
| **3:1 altında** | Güvensiz — çok yüksek tarama hatası oranı |

**QR kodlar için önerilen minimum güvenli kontrast oranı 4.5:1'dir.** Bu oran [GenerateCustomQR](/tr/) tasarım motorumuz tarafından temel standart olarak kabul edilmektedir.

## Test Edilmiş Güvenli Renk Kombinasyonları

[Apple iOS](https://support.apple.com/en-us/102680) ve [Google Kamera](https://support.google.com/camerafromgoogle/answer/12033278) sensörlerinde yapılan laboratuvar testleri, koyu lacivert (`#1A237E`, 13.2:1), koyu yeşil (`#1B5E20`, 7.9:1) ve bordo (`#880E4F`, 9.4:1) tonlarının beyaz `#FFFFFF` üzerinde güvenle tarandığını doğrular. Sarı `#FFEB3B` (1.2:1) ve açık pembe `#F48FB1` (2.2:1) ise kamera eşiklemesinde başarısız olur.

### Yüksek Kontrast (7:1+) — En Yüksek Güvenilirlik

| Nokta Rengi | Arka Plan | Kontrast | Marka Stili |
| :--- | :--- | :--- | :--- |
| Siyah `#000000` | Beyaz `#FFFFFF` | 21.0:1 | Klasik, evrensel ve kusursuz |
| Lacivert `#1A237E` | Beyaz `#FFFFFF` | 13.2:1 | Kurumsal, finans, bankacılık |
| Koyu Yeşil `#1B5E20` | Beyaz `#FFFFFF` | 7.9:1 | Ekolojik, organik, sürdürülebilirlik |
| Bordo `#880E4F` | Beyaz `#FFFFFF` | 9.4:1 | Lüks, şarap, gastronomi |
| Koyu Mor `#4A148C` | Beyaz `#FFFFFF` | 11.9:1 | Yaratıcı, teknoloji, eğlence |
| Antrasit `#212121` | Açık Gri `#F5F5F5` | 14.8:1 | Minimalist, modern ve şık |

### Orta Kontrast (4.5–7:1) — İyi Güvenilirlik

| Nokta Rengi | Arka Plan | Kontrast | Marka Stili |
| :--- | :--- | :--- | :--- |
| Çelik Mavisi `#1565C0` | Beyaz `#FFFFFF` | 5.7:1 | Teknoloji, SaaS, sağlık |
| Orman Yeşili `#2E7D32` | Beyaz `#FFFFFF` | 5.1:1 | Tarım, çevre, peyzaj |
| Koyu Kırmızı `#C62828` | Beyaz `#FFFFFF` | 5.6:1 | Gıda, perakende, spor |
| Yanık Turuncu `#BF360C` | Beyaz `#FFFFFF` | 5.6:1 | Paket servis, etkinlik |
| Petrol Yeşili `#00695C` | Beyaz `#FFFFFF` | 6.6:1 | Sağlık, medikal, spa |

### Tehlikeli Kombinasyonlar — Kesinlikle Kaçının

| Nokta Rengi | Arka Plan | Kontrast | Neden Hatalı? |
| :--- | :--- | :--- | :--- |
| Sarı `#FFEB3B` | Beyaz `#FFFFFF` | 1.2:1 | Kamera sensörü için neredeyse görünmez |
| Açık Mavi `#81D4FA` | Beyaz `#FFFFFF` | 1.6:1 | Zeminle ayırt edilemeyecek kadar yakın |
| Açık Yeşil `#A5D6A7` | Beyaz `#FFFFFF` | 1.6:1 | Işık altında tamamen parlar ve silinir |
| Pembe `#F48FB1` | Beyaz `#FFFFFF` | 2.2:1 | Yetersiz optik kontrast |
| Gri `#BDBDBD` | Beyaz `#FFFFFF` | 1.9:1 | Arka planla birleşir |
| Beyaz `#FFFFFF` | Siyah `#000000` | N/A | Ters zemin — çoğu kamera okuyamaz |

## Farklı Sektörler İçin Renk Stratejileri

Marka renk seçimi, sektöre özgü koyu tonları yüksek parlaklıklı arka planlarla eşleştirerek görsel kimliği [ISO/IEC 18004](https://www.iso.org/standard/83389.html) okuma güvenilirliğiyle buluşturur. Finans kurumları 13.2:1 laciverti, restoranlar sıcak krem `#FFF8E1` ile bordoyu, sağlık kuruluşları ise [W3C WCAG 2.2](https://www.w3.org/TR/WCAG22/#contrast-minimum) görünürlük şartlarını karşılayan 6.6:1 petrol yeşilini tercih eder.

### Kurumsal ve Finans
- **Renkler**: Lacivert, antrasit, çelik mavisi
- **Arka Plan**: Saf beyaz veya çok açık gri
- **Stil**: Temiz, profesyonel, yüksek kontrastlı
- **İpucu**: Ciddi bir görünüm için kare nokta stilini seçin

### Restoran ve Yeme-İçme
- **Renkler**: Koyu kırmızı, kiremit turuncusu, zeytin yeşili
- **Arka Plan**: Krem `#FFF8E1` veya sıcak beyaz
- **Stil**: Sıcak, davetkar, iştah açıcı
- **İpucu**: Menünüzdeki ana tonlarla uyum sağlayın

### Teknoloji ve Yazılım
- **Renkler**: Elektrik mavisi, derin mor, neon petrol
- **Arka Plan**: Beyaz veya koyu tema (aşağıdaki bölüme bakın)
- **Stil**: Modern, gradyan dostu
- **İpucu**: Akışkan veya yuvarlatılmış nokta stillerini tercih edin

### Sağlık ve Yaşam
- **Renkler**: Petrol yeşili, koyu su yeşili, lacivert
- **Arka Plan**: Beyaz
- **Stil**: Güven veren, temiz, sakinleştirici
- **İpucu**: Basit tutun — aşırı süslü tasarımlardan kaçının

### Lüks ve Moda
- **Renkler**: Siyah, koyu altın/bronz tonları, bordo
- **Arka Plan**: Beyaz veya fildişi
- **Stil**: Zarif, minimalist, premium
- **İpucu**: İnce göz çerçeveli "elmas" veya "nokta" stilini kullanın

## QR Kodlarda Gradyan (Renk Geçişi) Kullanımı

Çok duraklı renk geçişleri, yalnızca her iki uç noktası da tuval arka planına karşı [W3C WCAG 2.2](https://www.w3.org/TR/WCAG22/#contrast-minimum) 4.5:1 parlaklık eşiğini aştığında güvenle makine tarafından okunabilir. Koyu laciverti derin morla eşleştirmek, [W3C SVG 2](https://www.w3.org/TR/SVG2/) ve baskı çıktılarında dikey, yatay, radyal ve çapraz geçişlerde tutarlı ayrım sağlar.

[GenerateCustomQR](/tr/), noktalar için 4 farklı gradyan türünü destekler:
- **Doğrusal Dikey** — Üstte koyu, altta daha açık ton
- **Doğrusal Yatay** — Soldan sağa renk geçişi
- **Radyal** — Merkezde koyu, kenarlarda yumuşak geçiş
- **Çapraz** — Köşeden köşeye dinamik ton geçişi

### Gradyan Güvenlik Kuralları

1. **Her iki gradyan rengi de yeterince koyu olmalıdır** — Bir uç çok açıksa kodun o yarısı taranamaz.
2. **Güvenli Gradyan**: Koyu mavi → Koyu mor (her iki uç da 4.5:1 üzerinde).
3. **Güvensiz Gradyan**: Koyu mavi → Açık sarı (açık sarı olan bölge okunamayacaktır).
4. **En İyi Yaklaşım**: Gradyanı aynı renk ailesinde tutun (örneğin koyu lacivertten orta maviye).

## Koyu Arka Planlı (Karanlık Mod) QR Kodlar

Koyu zemin üzerindeki ters beyaz QR kodlar, standart [Denso Wave](https://www.qrcode.com/en/about/standards.html) polaritesini tersine çevirir ve çevresinde parlak bir sessiz alan bulunmadığında eski tarayıcılarda başarısız olur. `#0D1117` üzerinde `#FFFFFF` gibi 7.5:1 ile 18.9:1 arası kontrast uygulamak ve [Google ML Kit](https://developers.google.com/ml-kit/vision/barcode-scanning) ile iOS'ta test etmek üretim hatalarını önler.

Bazı tasarımlar koyu renkli zemin üzerinde QR kod gerektirir. Bu mümkündür ancak dikkat gerektirir:

### Nasıl Çalışır?

1. Koyu arka plan üzerinde **beyaz veya çok açık bir nokta rengi** kullanın
2. QR kodun kenarlarında **kendi açık renkli sessiz alan çerçevesinin** olduğundan emin olun
3. **Kapsamlı test yapın** — Koyu arka planlı karekodlar yapısal olarak daha risklidir

### Önerilen Koyu Tema Kombinasyonları

| Nokta Rengi | Arka Plan | Kontrast | Notlar |
| :--- | :--- | :--- | :--- |
| Beyaz `#FFFFFF` | Koyu Lacivert `#0D1117` | 18.9:1 | Açık renkli sessiz alan ile mükemmel çalışır |
| Açık Sarı `#FFF9C4` | Koyu Antrasit `#1A1A1A` | 16.2:1 | Koyu üzerinde sıcak ve yumuşak |
| Açık Camgöbeği `#B2EBF2` | Koyu Petrol `#004D40` | 7.5:1 | Tek renk tonlu şık karanlık tema |

> **Uyarı:** Koyu zeminli QR kodları seri baskıya göndermeden önce mutlaka en az 5 farklı telefonda ve loş ışıkta test edin.

## Göz ve Merkez Renkleri (Finder Patterns)

[Denso Wave Sürüm](https://www.qrcode.com/en/about/version.html) özelliklerine göre matris geometrisini sabitleyen üç köşe bulucu desen, çevredeki veri modülleriyle aynı koyulukta veya daha koyu kalmalıdır. Göz çerçevelerine daha açık vurgu renkleri uygulamak köşe tespitini yavaşlatırken, eşleşen veya koyu gözler saniye altı [ISO/IEC 18004](https://www.iso.org/standard/83389.html) hizalamasını korur.

QR kodun üç köşesindeki büyük kareler (bulucu desenler) taramanın kalbidir. Bu parçaların renkleri:

1. Nokta rengiyle **aynı veya daha koyu** olmalıdır
2. Çevreleyen noktalardan **asla daha açık** olmamalıdır
3. Arka planla **tutarlı bir kontrast** korumalıdır

[GenerateCustomQR](/tr/) aracımızda göz çerçevesi ve göz bebeği renklerini bağımsız olarak ayarlayabilir, kontrastı bozmadan şık vurgular ekleyebilirsiniz.

## Renk Doğrulama ve Test Kontrol Listesi

Üretim öncesi renk doğrulaması; matematiksel kontrast oranlarını, mürekkep davranışını ve gerçek ışık altındaki sensör uyumluluğunu denetleyerek maliyetli yeniden baskıları önler. 300 DPI [ISO 32000-2 PDF](https://www.iso.org/standard/75839.html) provalarını gün ışığında ve loş odalarda [Apple iOS](https://support.apple.com/en-us/102680) ile Android kameralarında taramak saha başarısını kanıtlar.

> **ISO/IEC 18004 Yansıtma İlkesi:** [Denso Wave QR Kod Standartlarına](https://www.qrcode.com/en/about/standards.html) göre sembol kontrastı, insan gözünün estetik algısından ziyade sessiz alan boyunca koyu ve açık modüller arasındaki yansıma farkına dayanır.

QR kod renklerinizi onaylamadan önce:

- Kontrast oranının en az 4.5:1 olduğunu doğrulayın
- Parlak gün ışığında taramayı test edin
- Loş iç mekan ışığında taramayı test edin
- Hem iPhone hem de Android cihazlarda test edin
- Bir kağıda numune basıp gerçek kullanım mesafesinden tarayın
- Gradyan kullanıyorsanız her iki uç noktanın da kontrastını kontrol edin

## Markalı QR Kodunuzu Hemen Oluşturun

GenerateCustomQR, özel noktalar, bağımsız köşe gözleri, dört gradyan modu ve [Denso Wave](https://www.qrcode.com/en/about/error_correction.html) Seviye H hata düzeltmeli merkez logolar için gerçek zamanlı [W3C WCAG 2.2](https://www.w3.org/TR/WCAG22/#contrast-minimum) 4.5:1 kontrast doğrulaması uygular. Tasarımcılar net [W3C SVG 2](https://www.w3.org/TR/SVG2/) vektörlerini ve 300 DPI PDF dosyalarını tamamen ücretsiz ve filigransız indirir.

Kurumsal renklerinizle şık bir QR kod tasarlamaya hazır mısınız? [GenerateCustomQR](/tr/), anlık kontrast kontrolü ve zengin stil seçenekleriyle noktalar, gözler, gradyanlar ve arka plan üzerinde tam kontrol sağlar.

- [Tasarlamaya Başlayın →](/tr/)
- [Baskı Boyutlandırma Rehberi →](/tr/blog/qr-code-size-guide/)
- [Baskı İçin Tasarım İpuçları →](/tr/blog/qr-code-design-best-practices-for-print/)

> [!TIP]
> GenerateCustomQR, dışa aktarımdan önce **[W3C WCAG 2.2 AA minimum kontrast (>= 4,5:1)](https://www.w3.org/TR/WCAG22/#contrast-minimum)** ve **[Denso Wave ISO/IEC 18004](https://www.qrcode.com/en/about/standards.html)** modül okunabilirlik kurallarını doğrular.
