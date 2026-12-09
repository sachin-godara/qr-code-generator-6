---
title: "Otel ve Airbnb İçin Wi-Fi QR Kodu — Misafir Ağı Kurulum Rehberi"
description: "Oteliniz, Airbnb daireniz veya pansiyonunuz için özel Wi-Fi QR kodu oluşturun; misafirler şifre yazmadan tek taramayla ağa bağlansın."
pubDate: 2026-08-22
updatedDate: 2026-12-08
heroImage: "/blog/heroes/wifi-qr-code-for-hotels.webp"
heroImageAlt: "WPA2 misafir ağı bilgileri ve 300 DPI baskı özellikleriyle otel komodini için Wi-Fi QR kod akrilik stant örneği"
author: "GenerateCustomQR Ekibi"
keywords: "otel wifi qr kod, airbnb wifi qr kod, otel internet karekod, misafir agi qr kod, wifi qr kod baski, wifi sifresi karekod"
category: "use-cases"
readingTime: 6
featured: false
faqs:
  - q: "Otellerde Wi-Fi QR kodu nasıl çalışır?"
    a: "Wi-Fi QR kodu; ağ adınızı (SSID), şifrenizi ve şifreleme türünü standart bir WIFI: protokolü olarak kodlar. Misafir telefonunun kamerasıyla kodu taradığında ekranda tek dokunuşla 'Ağa Katıl' uyarısı açılır — şifre yazmaya gerek kalmaz."
  - q: "Wi-Fi QR kodunu halka açık yerlerde sergilemek güvenli midir?"
    a: "Evet, önlemler alındığında tamamen güvenlidir. Ana işletme ağınızdan izole edilmiş ayrı bir 'Misafir' (Guest) ağı oluşturun. WPA2 veya WPA3 şifreleme kullanın ve şifreyi periyodik olarak güncelleyin."
  - q: "Wi-Fi QR kodları iPhone ve Android telefonlarda çalışır mı?"
    a: "Evet. iOS 11+ iPhone ve Android 10+ cihazların yerleşik kameraları Wi-Fi QR kodlarını yerel olarak tanır ve anında bağlantı uyarısı gösterir. Hiçbir uygulama indirmeye gerek yoktur."
  - q: "Wi-Fi şifremi değiştirdiğimde ne yapmalıyım?"
    a: "Güncellenen şifreyle yeni bir Wi-Fi QR kodu oluşturmanız gerekir. GenerateCustomQR ile işlem ücretsiz ve anında olduğundan, şifre değiştikçe kodu yenileyip kolayca basabilirsiniz."
  - q: "Otel Wi-Fi QR kodu hangi boyutta basılmalıdır?"
    a: "Yatak başı kartları için en az 4×4 cm, lobi tabelaları veya vitrinler için 8×8 cm veya daha büyük basılmalıdır. Net baskı için SVG veya PDF formatını kullanın."
howToSteps:
  - name: "Wi-Fi ağ bilgilerinizi girin"
    text: "GenerateCustomQR'da Wi-Fi türünü seçin. Ağ adınızı (SSID), şifrenizi ve güvenlik türünü (genellikle WPA2) eksiksiz yazın."
  - name: "Tesisinizin kurumsal kimliğine göre tasarlayın"
    text: "Otel logonuzu ekleyin, oda dekorunuza uygun renk ve nokta stillerini seçin."
  - name: "Baskıya hazır formatta indirin"
    text: "Profesyonel baskı kalitesi için SVG veya PDF formatında dışa aktarın."
  - name: "Misafirlerin görebileceği noktalara yerleştirin"
    text: "Odalar, lobi resepsiyonu, restoran masaları ve asansör yanlarına mat akrilik ayaklıklarla yerleştirin."
---

Her otel misafiri ve Airbnb konuğu aynı soruyu sorar: *"Wi-Fi şifresi nedir?"* Özel bir Wi-Fi QR kodu bu soruyu tamamen ortadan kaldırır — misafirler kamerayı tutar ve anında bağlanır.

## Oteller ve Airbnb Neden Wi-Fi QR Kodu Kullanmalı?

Oteller ve konaklama tesisleri, kablosuz ağ bilgilerini [ISO/IEC 18004](https://www.iso.org/standard/83389.html) QR matrisleri içine standartlaştırılmış [ZXing `WIFI:` dizeleri](https://github.com/zxing/zxing/wiki/Barcode-Contents) olarak kodlayarak resepsiyondaki tekrarlayan şifre sorularını tamamen ortadan kaldırır. [Apple iOS 11+](https://support.apple.com/en-us/102680) ve [Google Android 10+](https://support.google.com/camerafromgoogle/answer/12033278) yerleşik kameraları bu kodları otomatik tanıyarak tek dokunuşla bağlantı penceresi açar.

### Yaşanan Sorunlar
- Misafirler sürekli resepsiyona veya ev sahibine şifreyi sorar
- Karmaşık şifreleri (`xK9#mLp$2qR` gibi) küçük telefon klavyesinde yazmak zordur
- Kağıt notlar kaybolur, buruşur veya yıpranır
- Şifre değiştiğinde tüm notların tekrar yazılması gerekir

### Çözüm
Bir Wi-Fi QR kodu ağ adını (SSID), şifreyi ve güvenlik türünü doğrudan görselin içine kodlar. Misafir taradığında cihazı **otomatik olarak bağlanır**.

## Wi-Fi QR Kodu Nasıl Oluşturulur?

[ZXing Wi-Fi şartnamesi](https://github.com/zxing/zxing/wiki/Barcode-Contents) uyarınca yönlendiricinin tam SSID adını, WPA2 parolasını ve gizli ağ ayarını girerek konaklama Wi-Fi QR kodu oluşturmak 60 saniyeden kısa sürer. Statik sembolleri [W3C SVG 2](https://www.w3.org/TR/SVG2/) veya [ISO 32000-2 PDF](https://www.iso.org/standard/75839.html) olarak dışa aktarmak komodin kartlarında bulanıklığı önler.

1. **[GenerateCustomQR Wi-Fi Oluşturucuya](/tr/wifi-qr-code/)** gidin.
2. **Ağ Adınızı (SSID)** tam olarak yazın (büyük/küçük harfe duyarlıdır).
3. **Wi-Fi Şifrenizi** girin.
4. **Şifreleme Türünü** seçin (çoğu ağ için WPA/WPA2).
5. Ağınız gizliyse "Gizli Ağ" seçeneğini işaretleyin.
6. Tasarımı işletmenizin kurumsal renklerine göre uyarlayın.
7. Vektörel formatta indirip basın.

[Wi-Fi QR Kodunuzu Hemen Oluşturun →](/tr/wifi-qr-code/)

> "WIFI: URI sözdizimi; kablosuz kimlik doğrulama türünü, SSID adını, parolayı ve gizlilik durumunu doğrudan statik bir QR kod içine kodlayarak mobil cihazların yazmadan bağlanmasını sağlar." — [ZXing Barkod İçerik Şartnamesi](https://github.com/zxing/zxing/wiki/Barcode-Contents)

---

## Wi-Fi QR Kodları İçin En İyi Yerleşim Alanları

Anahtar kartı kılıfları, başucu komodinleri, resepsiyon bankoları ve karşılama dosyalarındaki stratejik yerleşim, sembol boyutunu [Denso Wave boyutlandırma ilkeleri](https://www.qrcode.com/en/about/standards.html) altındaki okuma mesafesine göre ayarlar. Kart kılıfları için 3×3 cm etiketler ve lobiler için 8×8 cm stantlar 20 cm ile 1,5 metre arası güvenilir okuma sağlar.

### Oteller

| Yerleşim Yeri | Boyut | Baskı Formatı |
| :--- | :--- | :--- |
| **Oda anahtar kartı kılıfı** | 3 cm × 3 cm | Çıkartma etiket |
| **Komodin üzeri masa kartı** | 5 cm × 5 cm | Ayaklı kart |
| **Resepsiyon danışma bankosu** | 8 cm × 8 cm | Akrilik pleksi stant |
| **Toplantı odası** | 10 cm × 10 cm | Duvar panosu |
| **Hoş geldiniz mektubu** | 4 cm × 4 cm | Basılı mektup |

### Airbnb ve Günlük Kiralık Evler

| Yerleşim Yeri | Neden Çok Etkilidir? |
| :--- | :--- |
| **Hoş geldiniz karşılama dosyası** | Misafirlerin eve girince ilk baktığı yerdir |
| **Buzdolabı magneti** | Konaklama boyunca göz önünde kalır |
| **Çerçeveli duvar tablosu** | Şık ve profesyonel bir görünüm sunar |
| **Yatak başı komodini** | Yataktan kalkmadan tek dokunuşla bağlanma sağlar |
| **Mutfak tezgahı standı** | Ortak yaşam alanında herkesin erişimine açıktır |

### Restoranlar ve Kafeler

| Yerleşim Yeri | Neden Çok Etkilidir? |
| :--- | :--- |
| **Masa üstü menülükler** | Masaya oturan her müşteri anında görür |
| **Menü altbilgisi** | Sipariş verirken internete bağlanmayı sağlar |
| **Kasa ve bar alanı** | Sıra beklerken kolayca taranır |
| **Giriş kapısı ve vitrin** | Dışarıdan geçenlere ücretsiz Wi-Fi olduğunu duyurur |

---

## Ağırlama Sektörü İçin Tasarım İpuçları

Özel konaklama QR tabelaları otel marka paletlerini, özel nokta stillerini ve gömülü logoları [W3C WCAG 2.2](https://www.w3.org/TR/WCAG22/#contrast-minimum) tarafından zorunlu kılınan 4.5:1 ön plan-arka plan kontrast oranıyla dengeler. Net eylem çağrısı çerçevelerini okunabilir SSID metni ve [Denso Wave Seviye H](https://www.qrcode.com/en/about/error_correction.html) hata düzeltme ile birleştirmek kesintisiz bağlantı sunar.

### Tesisinizin Marka Kimliğine Uyarlayın
- **Lüks Oteller**: Gece mavisi, altın yaldız detaylar, zarif nokta stilleri
- **Butik Oteller**: Özel marka renkleri ve merkezde otel logosu
- **Airbnb Daireleri**: Sıcak, samimi renkler ve modern tasarım
- **Kafeler**: Kahve tonları ve kafe amblemi

### Net Bir Harekete Geçirici Mesaj Ekleyin
Kodun üzerine veya altına mutlaka ne yapılacağını yazın:
- *"İnternete Bağlanmak İçin Tarayın"*
- *"Ücretsiz Misafir Wi-Fi Ağı"*

### Şifreyi Metin Olarak da Belirtin
Eski model dizüstü bilgisayarlar veya bazı cihazlar için QR kodun yanına şifreyi metin olarak da ekleyin:

<div class="blog-mockup-card">
  <div class="blog-mockup-badge">
    <svg class="blog-icon" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20h.01"/><path d="M2 8.82a15 15 0 0 1 20 0"/><path d="M5 12.859a10 10 0 0 1 14 0"/><path d="M8.5 16.429a5 5 0 0 1 7 0"/></svg>
    Tabela Tasarım Önizlemesi
  </div>
  <div class="blog-mockup-details">
    <div class="blog-mockup-row">
      <span class="blog-mockup-label">Ağ Adı (SSID):</span>
      <span class="blog-mockup-value">Otel_Misafir_5G</span>
    </div>
    <div class="blog-mockup-row">
      <span class="blog-mockup-label">Şifre:</span>
      <span class="blog-mockup-value">Hosgeldiniz2026!</span>
    </div>
  </div>
  <div class="blog-mockup-footer">
    📱 Veya kameranızı QR koda tutarak şifresiz bağlanın
  </div>
</div>

---

## Güvenlik İpuçları

Misafir Wi-Fi kurulumları, ziyaretçi trafiğini WPA2 veya WPA3 şifrelemeli ayrı bir konuk VLAN'ına yalıtarak otel yönetim sistemlerini ve POS terminallerini korur. [FBI IC3 halka açık QR güvenlik tavsiyelerine](https://www.ic3.gov/PSA/2022/PSA220118) uymak ve parolaları aylık olarak yenilemek izinsiz ağ dinlemelerini ve fiziksel etiket müdahalelerini önler.

### Ayrı Bir Misafir Ağı (Guest Network) Kullanın
**Ana yönetim ağınızı asla misafirlerle paylaşmayın.** Router ayarlarınızdan ayrı bir Misafir Ağı açın.

### Şifreleri Düzenli Olarak Güncelleyin
Oteller için konuk Wi-Fi şifrelerini aylık veya sezonluk periyotlarla güncelleyin. Airbnb konaklamalarında misafir değişimlerinde şifreyi yenilemek güvenliği artırır.

### WPA2 ve WPA3 Karşılaştırması

| Şifreleme | Güvenlik Seviyesi | Cihaz Uyumluluğu |
| :--- | :--- | :--- |
| **WPA2** | Yüksek | Tüm cihazlarla %100 uyumlu (Önerilen) |
| **WPA3** | En Yüksek | Yalnızca yeni model telefonlar |
| **WEP** | Güvensiz | Kesinlikle kullanmayın — kolayca kırılır |
| **Açık (Şifresiz)** | Sıfır Güvenlik | Şifresiz halka açık ağ kurmayın |

> "Seviye H hata düzeltme, hasarlı veya engellenmiş QR kod sözcüklerinin yüzde 30'una kadarını geri yükleyerek logolu veya yıpranmış konaklama kartlarının taranabilir kalmasını sağlar." — [Denso Wave Hata Düzeltme Standardı](https://www.qrcode.com/en/about/error_correction.html)

---

## Sorun Giderme Tablosu

Wi-Fi QR bağlantı hataları genellikle büyük/küçük harfe duyarlı SSID yazım yanlışlarından, şifredeki özel karakterlerden, yalnızca 5 GHz yayınlardan veya eski cihazlardaki kamera izinlerinden kaynaklanır. [Apple Kamera](https://support.apple.com/en-us/102680) ve [Google Kamera](https://support.google.com/camerafromgoogle/answer/12033278) ayarlarını 2.4 GHz SSID ile birlikte kontrol etmek misafir sorunlarını saniyeler içinde çözer.

| Sorun | Çözüm |
| :--- | :--- |
| QR kod bağlanmıyor | SSID ağ adı yazımını kontrol edin (büyük/küçük harfe duyarlıdır) |
| iPhone bağlanıyor, Android bağlanmıyor | Eski Android sürümlerinde kamera ayarlarından QR taramayı açın |
| "Kimlik doğrulama başarısız" hatası | Şifrenin tam doğruluğunu kontrol edin |
| Gizli ağ bulunamıyor | Kod oluştururken "Gizli Ağ" seçeneğini aktif edin |

---

## Baskı ve Sergileme Seçenekleri

Mat akrilik masa stantları, 200+ gsm lamine karşılama kartları ve duvara monte çerçeveler misafir Wi-Fi kodlarını neme, temizlik kimyasallarına ve tavan spot parlamasına karşı korur. Çalışmaları [W3C SVG 2](https://www.w3.org/TR/SVG2/) veya 300 DPI [ISO 32000-2 PDF](https://www.iso.org/standard/75839.html) olarak dışa aktarmak ticari ve bireysel baskılarda keskin bulucu desenler sunar.

### Profesyonel Baskı
- **Akrilik Masa Stantları**: Komodin ve resepsiyon masaları için idealdir
- **Lamine Kartlar**: Suya dayanıklı, kolayca dezenfekte edilir
- **Duvara Monte Çerçeveler**: Kalıcı ve kurumsal bir görünüm sağlar

### Kendi Baskınızı Yapma (DIY)
[GenerateCustomQR](/tr/wifi-qr-code/) üzerinden QR kodunuzu SVG veya yüksek çözünürlüklü PNG olarak indirin ve uzun ömürlü kullanım için lamine ederek odalara yerleştirin.

---

## Ağırlama Sektörü Wi-Fi Kontrol Listesi: Yapılması ve Kaçınılması Gerekenler

Konaklama dağıtım denetimleri dört kritik standardı doğrular: yalıtılmış misafir SSID ağı, WPA2 uyumluluğu, mat akrilikte en az 5×5 cm baskı ve basılı yedek şifre metni. Parlak kuşe kağıttan ve ortak yönetici yönlendiricilerinden kaçınmak parlamayı önler ve tesis genelinde [ISO/IEC 18004](https://www.iso.org/standard/83389.html) erişimini güvence altına alır.

<div class="blog-checklist-grid">
  <div class="blog-checklist-card do">
    <div class="blog-checklist-header">
      <svg class="blog-icon icon-check" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="m9 12 2 2 4-4"/></svg>
      Doğru Uygulamalar (Yapın)
    </div>
    <ul class="blog-checklist-list">
      <li class="blog-checklist-item">
        <svg class="blog-icon icon-check" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>
        İşletme pos cihazlarından izole ayrı bir misafir ağı (SSID) kurun
      </li>
      <li class="blog-checklist-item">
        <svg class="blog-icon icon-check" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>
        Maksimum cihaz uyumluluğu için WPA2 şifreleme seçin
      </li>
      <li class="blog-checklist-item">
        <svg class="blog-icon icon-check" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>
        Odalarda en az 5×5 cm ebatlarında mat pleksi stantlara basın
      </li>
      <li class="blog-checklist-item">
        <svg class="blog-icon icon-check" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>
        Eski dizüstü bilgisayarlar için şifreyi metin olarak da yazın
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
        Ana idari ağ şifresini misafirlerle asla paylaşmayın
      </li>
      <li class="blog-checklist-item">
        <svg class="blog-icon icon-cross" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>
        Spot lamba altında parlayan parlak kuşe kağıt kullanmayın
      </li>
      <li class="blog-checklist-item">
        <svg class="blog-icon icon-cross" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>
        Modem şifresi değiştiğinde eski QR kodları toplamayı unutmayın
      </li>
    </ul>
  </div>
</div>

---

## Ücretsiz Wi-Fi QR Kodunuzu Oluşturun

GenerateCustomQR, sıfır izleme yönlendirmesi, özel CTA çerçeveleri ve [ISO/IEC 18004](https://www.iso.org/standard/83389.html) uyumlu baskıya hazır vektör dışa aktarmalarıyla ücretsiz statik konaklama Wi-Fi QR kodları üretir. Misafir ağ kodunuzu hemen oluşturun, [W3C WCAG 2.2](https://www.w3.org/TR/WCAG22/#contrast-minimum) mürekkep kontrastını doğrulayın ve ticari baskı öncesi tasarım rehberimizi inceleyin.

> "Koyu modüller ile mat arka planlar arasında en az 4.5:1 kontrast oranını korumak, loş yatak odası aydınlatmasında güvenilir optik tanımayı garanti eder." — [W3C WCAG 2.2 Kontrast Minimumu](https://www.w3.org/TR/WCAG22/#contrast-minimum)

- [Wi-Fi QR Kodu Oluşturun →](/tr/wifi-qr-code/)
- [vCard Kartvizit QR Kodu Oluşturun →](/tr/vcard-qr-code/)
- [Baskı İpuçları Rehberini İnceleyin →](/tr/blog/qr-code-design-best-practices-for-print/)

> [!TIP]
> Oda içi masa kartları ve karşılama broşürleri için **[Denso Wave Seviye H hata düzeltme](https://www.qrcode.com/en/about/error_correction.html)** ile dışa aktarın ve düşük ışıkta hızlı tarama için **[W3C WCAG 2.2 AA kontrast](https://www.w3.org/TR/WCAG22/#contrast-minimum)** oranını doğrulayın.
