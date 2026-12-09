---
title: "Doğrudan Sohbet İçin WhatsApp QR Kodu Nasıl Oluşturulur (Numara Kaydetme Gerekmez)"
description: "Hazır mesaj şablonlu WhatsApp QR kodu oluşturun. Mağazalar, menüler ve müşteri desteği için tek dokunuşla doğrudan sohbet başlatın."
pubDate: 2026-08-25
updatedDate: 2026-12-08
author: "GenerateCustomQR Ekibi"
keywords: "whatsapp qr kod olusturucu, whatsapp sohbet icin qr kod, wa me qr kod, ucretsiz whatsapp isletme qr kod, mesajli whatsapp qr kodu olusturma"
category: "guides"
heroImage: "/blog/heroes/qr-code-for-whatsapp.webp"
heroImageAlt: "#25D366 zümrüt modülleri, merkezi logosu ve Seviye H hata düzeltme özelliğiyle özel WhatsApp wa.me QR kodunun teknik önizlemesi"
readingTime: 6
featured: true
faqs:
  - q: "Müşteriler telefon numaramı kaydetmeden bana WhatsApp'tan mesaj atabilir mi?"
    a: "Evet. Biri wa.me direkt bağlantısıyla oluşturulmuş bir WhatsApp QR kodunu taradığında, numaranızı telefon rehberine kaydetmesine gerek kalmadan doğrudan WhatsApp sohbet penceresi açılır."
  - q: "GenerateCustomQR'da oluşturulan WhatsApp QR kodlarının süresi dolar mı?"
    a: "Hayır. Bunlar resmi wa.me URL yapısını kodlayan statik doğrudan matris QR kodlarıdır. Süresi asla dolmaz, aylık ücreti yoktur ve ömür boyu çalışır."
  - q: "Özel bir hazır karşılama mesajı ekleyebilir miyim?"
    a: "Evet. 'Merhaba, ürün hakkında bilgi almak istiyorum...' gibi bir başlangıç mesajı tanımlayabilirsiniz; böylece kullanıcı taradığında mesaj sohbet çubuğuna otomatik yazılmış olur."
  - q: "Bu özellik hem WhatsApp Business hem de kişisel WhatsApp'ta çalışır mı?"
    a: "Evet. wa.me bağlantıları iPhone, Android, Mac ve Windows üzerindeki kişisel WhatsApp, WhatsApp Business ve WhatsApp Web platformlarının tamamında evrensel olarak çalışır."
howToSteps:
  - name: "Uluslararası telefon numarasını biçimlendirin"
    text: "Telefon numaranızı başında artı işareti (+), boşluk veya tire olmadan uluslararası formatta girin (ör. Türkiye için 905551234567)."
  - name: "İsteğe bağlı bir başlangıç mesajı ekleyin"
    text: "'Merhaba! Mağazanızdaki ürünü gördüm ve bir sorum var' gibi kullanışlı bir karşılama metni yazın."
  - name: "Marka renkleri ve WhatsApp logosuyla özelleştirin"
    text: "Resmi WhatsApp yeşili (#25D366) veya koyu yeşil (#128C7E) seçin, yuvarlatılmış noktaları belirleyin ve Seviye H hata düzeltme ile WhatsApp simgesini ekleyin."
  - name: "Vektörel SVG veya baskıya hazır PDF olarak indirin"
    text: "Tabelalar için kayıpsız SVG, masa kartları ve kartvizitler için 300 DPI PDF formatında indirin."
---

Müşterilerden 11 haneli bir telefon numarasını telefonlarına yazmalarını, rehbere kaydetmelerini ve ardından WhatsApp içinde sizi aramalarını istemek büyük bir zahmet yaratır. Potansiyel müşterilerin **%70'inden fazlası** bu çok adımlı süreçte mesaj atmaktan vazgeçer.

Bir **WhatsApp QR kodu** bu engeli tamamen ortadan kaldırır. Akıllı telefon kamerasıyla tarandığında, önceden doldurulmuş mesajınızla birlikte WhatsApp'ta doğrudan bir sohbet penceresi açılır — **numara kaydetmeye kesinlikle gerek yoktur**.

---

## WhatsApp Tıkla-Sohbet-Et (wa.me) Mekanizması Nasıl Çalışır?

WhatsApp tıkla-sohbet-et derin bağlantıları, [IETF RFC 3986](https://datatracker.ietf.org/doc/html/rfc3986) yüzde kodlama kurallarına göre biçimlendirilen resmi [WhatsApp wa.me URL yapısını](https://faq.whatsapp.com/425247423114725) kullanır. Temiz bir `wa.me` bağlantısını [ISO/IEC 18004](https://www.iso.org/standard/83389.html) statik matrisine kodlamak; iOS, Android ve masaüstü istemcilerinde rehbere numara kaydetmeden tek dokunuşla doğrudan sohbet penceresi açar.

WhatsApp, **`wa.me`** adında resmi bir evrensel derin bağlantı (deep link) altyapısı sunar. Doğru formatlandığında bu bağlantı; iOS, Android, macOS ve Windows sistemlerine WhatsApp'ı başlatmasını ve belirtilen numarayla sohbet açmasını bildirir.

> **WhatsApp Resmi Belgeleri:** "Uluslararası formatta tam telefon numarası olan `<numara>` ile `https://wa.me/<numara>` kullanın. Telefon numarasını eklerken baştaki sıfırları, parantezleri veya tireleri çıkarın." — [WhatsApp Yardım Merkezi](https://faq.whatsapp.com/425247423114725)

<div class="blog-endpoint-box">
  <span class="blog-endpoint-tag">WhatsApp URL Formatı</span>
  <span class="blog-endpoint-url">https://wa.me/&lt;telefonnumarasi&gt;?text=&lt;kodlanmis_mesaj&gt;</span>
</div>

### Biçimlendirme Kuralları:

| WhatsApp QR Modu | Bağlantı Yapısı | Tarama Sonucu | Önerilen Kullanım |
| :--- | :--- | :--- | :--- |
| **Doğrudan Sohbet** | `https://wa.me/<ulke><numara>` | Rehbere kaydetmeden boş sohbeti açar | Kartvizitler, vitrin etiketleri |
| **Hazır Mesajlı** | `https://wa.me/<ulke><numara>?text=...` | Gönderime hazır karşılama metnini yazar | Kutu içi destek, emlak tabelaları |
| **URL Kodlu Metin** | Boşlukları `%20` ile kodlar | Türkçe karakterleri hatasız iletir | Masa siparişi, randevu talepleri |
1. **Sembolsüz uluslararası format**: Ülke kodunu ekleyin ancak `+`, `-`, `( )` veya boşluk bırakmayın.
   - **Doğru:** `https://wa.me/905551234567` (Türkiye numarası `+90 555 123 4567`)
   - **Hatalı:** `https://wa.me/+90-555-123-4567`
2. **Hazır mesaj kodlaması**: Boşluklar `%20` olarak kodlanmalıdır. Örneğin *"Merhaba fiyat bilgisi almak istiyorum"* metni `https://wa.me/905551234567?text=Merhaba%20fiyat%20bilgisi%20almak%20istiyorum` haline gelir.

---

## Adım Adım: WhatsApp QR Kodunuzu Nasıl Oluşturursunuz?

[GenerateCustomQR](/tr/qr-code-with-logo/) ile yüksek kontrastlı bir WhatsApp QR kodu oluşturmak 60 saniyenin altında sürer ve dinamik yönlendirme aboneliği gerektirmez. [Denso Wave Seviye H hata düzeltme](https://www.qrcode.com/en/about/error_correction.html) seçimi kapalı modüllerin %30'una kadarını kurtarırken, baskı için kayıpsız [W3C SVG 2](https://www.w3.org/TR/SVG2/) veya [ISO 32000-2 PDF](https://www.iso.org/standard/75839.html) çıktıları üretir.

GenerateCustomQR ile yüksek dönüşüm sağlayan bir WhatsApp QR kodu oluşturmak için şu 4 adımı takip edin:

### 1. Adım: Telefon Numaranızı ve Karşılama Metninizi Belirleyin
Sade bir sohbet bağlantısı mı yoksa otomatik hazır mesajlı bir link mi istediğinizi seçin.

### 2. Adım: GenerateCustomQR'a Yapıştırın
1. **[GenerateCustomQR Oluşturucuyu](/tr/)** açın.
2. İçerik türü olarak **URL** seçeneğini belirleyin.
3. Hazırladığınız `https://wa.me/...` bağlantısını giriş alanına yapıştırın.

### 3. Adım: QR Kodunuzu Özelleştirin
- **Renkler**: Beyaz zemin üzerinde yüksek kontrast sağlayan resmi WhatsApp yeşili (`#25D366` veya koyu zümrüt `#128C7E`) seçin.
- **Merkez Logo**: Oluşturucudan resmi WhatsApp simgesini seçin veya yükleyin. Motorumuz, logonun okunabilirliği etkilememesi için hata düzeltmeyi otomatik olarak **Seviye H (%30)** seviyesine çıkarır.
- **CTA Çerçevesi**: Tıklanma oranlarını artırmak için *"WhatsApp'tan Bize Ulaşın"* gibi bir alt çerçeve ekleyin.

### 4. Adım: Baskı ve Dijital İçin İndirin
- Sosyal medya ve web için: **PNG (2048px)** indirin.
- Vitrin tabelaları, ambalajlar ve kartvizitler için: **Vektörel SVG** veya **300 DPI PDF** dışa aktarın.

---

## En Yüksek Dönüşüm Sağlayan 5 Ticari Kullanım Alanı

Perakende mağazaları, restoranlar, ürün ambalajları, araç filoları ve emlak ofisleri; [Apple iOS Kamera taraması](https://support.apple.com/en-us/102680) ile [Google Lens Android taramasını](https://support.google.com/camerafromgoogle/answer/12033278) hazır WhatsApp başlangıç mesajlarıyla birleştirerek fiziksel trafiği anında sohbete dönüştürür. Elle 11 haneli numara tuşlamayı kaldırmak %70 müşteri kaybını ortadan kaldırır.

<div class="blog-flow-grid">
  <div class="blog-flow-card">
    <div class="blog-flow-header">
      <span class="blog-flow-step">1</span>
      <p class="blog-flow-title font-bold">Fiziksel Materyal</p>
    </div>
    <p class="blog-flow-desc">Kasa yanı pleksi standı, masa kartı, koli etiketi veya araç giydirme.</p>
  </div>
  <div class="blog-flow-card">
    <div class="blog-flow-header">
      <span class="blog-flow-step">2</span>
      <p class="blog-flow-title font-bold">Anında Kamera Taraması</p>
    </div>
    <p class="blog-flow-desc">Yerel kamera bağlantıyı açar. Uygulama indirmek gerekmez.</p>
  </div>
  <div class="blog-flow-card highlight">
    <div class="blog-flow-header">
      <span class="blog-flow-step">3</span>
      <p class="blog-flow-title font-bold">Tek Tıkla Sohbet</p>
    </div>
    <p class="blog-flow-desc">Hazır mesajla WhatsApp açılır. Numara kaydetmeye gerek yoktur.</p>
  </div>
</div>

### 1. Kasa Yanı ve Perakende Satış Bankoları
Kasanın yanına şık bir pleksi ayaklık koyun:
> *"Haftalık özel indirimler ve flaş kampanyalar için VIP WhatsApp grubumuza katılın."*

### 2. Restoran Masa Kartları ve Sipariş
Masalara bir QR kod ekleyin:
> *"Paket servis siparişi vermek veya şefimizle iletişime geçmek için tarayın."*

### 3. Ürün Ambalajları ve Garanti Aktivasyonu
Kutunun içine bir çıkartma yerleştirin:
> *"Kurulum desteğine mi ihtiyacınız var? Teknik ekibimizle anında WhatsApp'tan yazışın."*

### 4. Araç Giydirme ve Filo Reklamları
Şirket aracınız trafikte veya park halindeyken, yoldan geçenler numaranızı bir kağıda yazmak zorunda kalmadan doğrudan koda doğrultup teklif isteyebilir.

### 5. Emlak ve Satılık Konut Tabelaları
"Satılık" tabelasının altına bir QR kod ekleyerek ilgilenen alıcıların kat planı ve randevu için doğrudan danışmana mesaj atmasını sağlayın.

---

## WhatsApp QR Kodları İçin En İyi Uygulamalar

Güvenilir ticari WhatsApp QR kod dağıtımları [W3C WCAG 2.2 kurallarına](https://www.w3.org/TR/WCAG22/#contrast-minimum) uygun en az 4,5:1 parlaklık kontrastını korur, [Denso Wave standartları](https://www.qrcode.com/en/about/standards.html) gereği 4 modüllük sessiz bölgeyi çevreler ve beyaz kağıtta açık fıstık yeşili `#25D366` yerine koyu zümrüt `#128C7E` veya saf siyah noktalar basar.

> **W3C WCAG 2.2 Kontrast Gereksinimi:** "Grafik nesnelerin ve metinlerin görsel sunumu, güvenilir algılamayı korumak için bitişik arka plan renklerine karşı en az 4,5:1 kontrast oranı gerektirir." — [W3C WCAG 2.2 Contrast Minimum](https://www.w3.org/TR/WCAG22/#contrast-minimum)

<div class="blog-checklist-grid">
  <div class="blog-checklist-card do">
    <div class="blog-checklist-header">
      <svg class="blog-icon icon-check" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="m9 12 2 2 4-4"/></svg>
      Doğru Uygulamalar (Yapın)
    </div>
    <ul class="blog-checklist-list">
      <li class="blog-checklist-item">
        <svg class="blog-icon icon-check" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>
        Açık bir harekete geçirici mesaj ekleyin ("WhatsApp'tan Yazışmak İçin Tarayın")
      </li>
      <li class="blog-checklist-item">
        <svg class="blog-icon icon-check" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>
        Baskıda en az 2 × 2 cm boyutunu koruyun
      </li>
      <li class="blog-checklist-item">
        <svg class="blog-icon icon-check" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>
        Merkeze logo eklerken Seviye H Hata Düzeltme kullanın
      </li>
    </ul>
  </div>

  <div class="blog-checklist-card dont">
    <div class="blog-checklist-header">
      <svg class="blog-icon icon-cross" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="m15 9-6 6"/><path d="m9 9 6 6"/></svg>
      Hatalı Uygulamalar (Kaçının)
    </div>
    <ul class="blog-checklist-list">
      <li class="blog-checklist-item">
        <svg class="blog-icon icon-cross" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>
        Numara parametresi içine artı işareti (+) veya boşluk koymayın
      </li>
      <li class="blog-checklist-item">
        <svg class="blog-icon icon-cross" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>
        Beyaz zemin üzerine açık fıstık yeşili basarak kontrastı düşürmeyin
      </li>
      <li class="blog-checklist-item">
        <svg class="blog-icon icon-cross" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>
        QR kodun etrafındaki 4 modüllük beyaz sessiz alanı kesmeyin
      </li>
    </ul>
  </div>
</div>

---

## Ücretsiz WhatsApp QR Kodunuzu Şimdi Oluşturun

[GenerateCustomQR](/tr/) ile oluşturulan statik WhatsApp QR kodları, resmi [WhatsApp Business QR](https://faq.whatsapp.com/1317564962315842) ve `wa.me` bağlantılarını süresi hiç dolmayan kalıcı matris modüllerine kodlar. Renkleri 4,5:1 kontrastın üzerinde ayarlayın, Seviye H yedekleme ile WhatsApp simgesini yerleştirin ve baskıya hazır vektör dosyalarını hemen indirin.

**[GenerateCustomQR](/tr/)** üzerindeki [URL QR kod oluşturucumuzla](/tr/url-qr-code-generator/) veya [logolu QR kod stüdyomuzla](/tr/qr-code-with-logo/) süresi dolmayan statik WhatsApp QR kodunuzu hazırlayın. En az 4.5:1 kontrastı koruyun ([W3C WCAG 2.2 AA](https://www.w3.org/TR/WCAG22/#contrast-minimum)), merkez logo için [Denso Wave Seviye H hata düzeltmeyi](https://www.qrcode.com/en/about/error_correction.html) seçin ([renk rehberimiz](/tr/blog/qr-code-color-guide/)) ve masaüstü eşleştirme sorunları için [WhatsApp Web QR sorun giderme rehberimize](/tr/blog/whatsapp-web-qr-code-troubleshooting/) göz atın.
