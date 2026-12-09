---
title: "Ekran Görüntüsünden QR Kod Nasıl Taranır (Telefon, PC ve Mac)"
description: "Telefon, PC veya Mac ekranınızdaki ekran görüntülerinden ve kayıtlı görsellerden ikinci bir kameraya gerek kalmadan QR kod çözme rehberi."
pubDate: 2026-08-28
updatedDate: 2026-12-08
author: "GenerateCustomQR Ekibi"
keywords: "ekran görüntüsünden qr kod tarama, resimden karekod okutma, telefonda kayıtlı qr kod okuma, karekod okuyucu, qr kod okuyucu aç, fotoğraftan qr kod okuma, aynı telefonda qr kod nasıl taranır, resimden qr kod okuyucu"
category: "guides"
heroImage: "/blog/heroes/how-to-scan-qr-code-from-screenshot.webp"
heroImageAlt: "İkinci bir kamera kullanmadan telefon ve bilgisayar ekran görüntüsünden doğrudan QR kod çözme"
readingTime: 6
featured: true
faqs:
  - q: "Telefonumun ekranında görünen bir QR kodu nasıl tarayabilirim?"
    a: "QR kodun ekran görüntüsünü alın. iPhone'da Fotoğraflar uygulamasını açarak sağ alttaki Canlı Metin / QR simgesine dokunun. Android'de Google Fotoğraflar'ı açıp 'Lens' seçeneğine dokunun. Alternatif olarak tarayıcınızda /tr/qr-kod-okuyucu/ adresini açarak ekran görüntüsünü yükleyin."
  - q: "PC veya Mac'te Ctrl+V ile yapıştırarak QR kod tarayabilir miyim?"
    a: "Evet! Herhangi bir web tarayıcısında /tr/qr-kod-okuyucu/ sayfasını açın ve panonuza kopyalanmış bir görsel varken Ctrl+V (Windows) veya Cmd+V (Mac) tuşlarına basın. Tarayıcı içi motorumuz milisaniyeler içinde kodu çözer."
  - q: "QR kod ekran görüntüm neden taranmıyor?"
    a: "Yaygın nedenler: (1) Ekran görüntüsü çok dar kırpılmış ve beyaz sessiz alan kesilmiş. (2) WhatsApp veya Telegram gibi mesajlaşma uygulamalarında aşırı sıkıştırma yapılmış. (3) Koyu tema arka plan renklerini tersine çevirmiş. (4) Çözünürlük 150x150 pikselin altında."
howToSteps:
  - name: "Ekran görüntüsü alın"
    text: "Telefonunuzda (Güç + Ses Kısma veya Yan Düğme + Ses Açma) ya da bilgisayarınızda (Win + Shift + S veya Cmd + Shift + 4) QR kodun net bir ekran görüntüsünü alın."
  - name: "GenerateCustomQR Web Tarayıcısını Açın"
    text: "Tarayıcınızda /tr/qr-kod-okuyucu/ adresine gidin, 'Görsel Yükle' sekmesini seçin veya Ctrl+V tuşlarına basın."
  - name: "Çözülen veriyi görüntüleyin ve işlem yapın"
    text: "Okuyucu; URL, Wi-Fi bilgisi, vCard veya mesajı anında çözerek tek tıkla işlem butonları sunar."
---

Hepimiz o klasik akıllı telefon ikilemini yaşamışızdır: birisi size bir görselin veya PDF belgesinin içinde bir etkinlik davetiyesi, ödeme kodu veya web sitesi bağlantısı gönderir. QR koda telefonunuzun ekranından bakıyorsunuzdur, ancak kameranız aynı telefonun *arkasındadır*.

Kameranızı doğrultamadığınız bir QR kodu nasıl tararsınız?

Neyse ki ikinci bir cihaza veya kağıt baskıya ihtiyacınız yok. İşte iPhone, Android, Windows ve Mac cihazlarda ekran görüntülerinden ve kayıtlı görsellerden QR kod taramanın eksiksiz rehberi.

---

## Yöntem 1: Evrensel Web Okuyucu (Tüm Cihazlar İçin En Hızlısı)

[MDN Barcode Detection API](https://developer.mozilla.org/en-US/docs/Web/API/Barcode_Detection_API) ve WebAssembly üzerine kurulu tarayıcı tabanlı QR çözücüler, yerel PNG, JPEG, WebP ve SVG dosyalarından veriyi milisaniyeler içinde çıkarır. [GenerateCustomQR Okuyucuyu](/tr/qr-kod-okuyucu/) `Ctrl+V` yapıştırma veya sürükle-bırak ile kullanmak hassas ekran görüntülerini iPhone, Android, Windows ve macOS'ta tamamen cihaz içinde tutar.

Herhangi bir cihazda kurulum gerektirmeyen en kolay yöntem, **[GenerateCustomQR Online QR Kod Okuyucu](/tr/qr-kod-okuyucu/)** gibi tarayıcı tabanlı, istemci taraflı bir QR çözücü kullanmaktır.

<div class="blog-flow-grid">
  <div class="blog-flow-card">
    <div class="blog-flow-header">
      <span class="blog-flow-step">1</span>
      <p class="blog-flow-title font-bold">Ekran Görüntüsü Alın</p>
    </div>
    <p class="blog-flow-desc">iPhone, Android, PC veya Mac'inizde ekran görüntüsünü kaydedin.</p>
  </div>
  <div class="blog-flow-card">
    <div class="blog-flow-header">
      <span class="blog-flow-step">2</span>
      <p class="blog-flow-title font-bold">Yapıştırın (Ctrl+V) / Yükleyin</p>
    </div>
    <p class="blog-flow-desc">Görseli web okuyucuya sürükleyin veya doğrudan panodan yapıştırın.</p>
  </div>
  <div class="blog-flow-card highlight">
    <div class="blog-flow-header">
      <span class="blog-flow-step">3</span>
      <p class="blog-flow-title font-bold">Anında İşlem Yapın</p>
    </div>
    <p class="blog-flow-desc">Tek tıkla siteyi açın, Wi-Fi'a bağlanın veya kişiyi rehbere kaydedin.</p>
  </div>
</div>

### Adımlar:
1. Safari, Chrome, Edge veya Firefox tarayıcınızda **[generatecustomqr.com/tr/qr-kod-okuyucu](/tr/qr-kod-okuyucu/)** sayfasını açın.
2. **Görsel Yükle** sekmesini seçin.
3. Seçeneklerden birini kullanın:
   - **"Dosya Seç"** düğmesine tıklayarak kayıtlı ekran görüntüsünü (`.png`, `.jpg`, `.webp`, `.svg`) seçin.
   - **Ctrl+V (Windows) veya Cmd+V (Mac)** tuşlarına basarak panonuzdan doğrudan yapıştırın.
   - Görseli doğrudan yükleme alanına **sürükleyip bırakın**.
4. Okuyucu kodu milisaniyeler içinde çözer, bağlantı güvenliğini doğrular ve size tek tıkla işlem butonları sunar (Bağlantıyı Aç, Wi-Fi'a Bağlan, vCard Kaydet veya WhatsApp Sohbeti Başlat).

> [!TIP]
> **Gizlilik Notu**: GenerateCustomQR, görselleri WebAssembly üzerinden %100 istemci tarafında yerel olarak çözer. Ekran görüntüleriniz hiçbir zaman uzak bir sunucuya yüklenmez veya kaydedilmez.

---

## Yöntem 2: iPhone ve iPad'de Ekran Görüntüsü Okuma (iOS 15+)

Apple, iPhone XS ve sonraki modellerde [Canlı Metin (Live Text)](https://support.apple.com/guide/iphone/use-live-text-iph37fdd714b/ios) optik barkod tanıma özelliğini doğrudan yerel Fotoğraflar uygulamasına entegre eder. [Apple Destek](https://support.apple.com/en-us/102680) bilgilerine göre kayıtlı bir ekran görüntüsünü açıp sağ alttaki QR göstergesine dokunmak üçüncü taraf uygulama olmadan [ISO/IEC 18004](https://www.iso.org/standard/83389.html) bağlantılarını çözer.

Apple, yerel Fotoğraflar uygulamasına doğrudan **Canlı Metin (Live Text) ve QR Algılama** özelliği entegre etmiştir.

> **Apple Canlı Metin İlkesi:** [Apple Destek](https://support.apple.com/guide/iphone/use-live-text-iph37fdd714b/ios) kılavuzuna göre *Ayarlar → Genel → Dil ve Bölge* altından Canlı Metin açıldığında iOS, kayıtlı her fotoğraf içindeki QR kodları tamamen cihaz üzerinde yerel olarak algılar.

### Adımlar:
1. QR kodun ekran görüntüsünü alın (modern iPhone'larda **Yan Düğme + Ses Açma**, eski modellerde **Üst Düğme + Ana Ekran** tuşlarına basın).
2. **Fotoğraflar uygulamasını** açın ve ekran görüntüsünü görüntüleyin.
3. Görselin sağ alt köşesindeki **Canlı Metin simgesine** bakın (kare çerçeve içinde üç yatay çizgi).
4. Fotoğraftaki QR koda doğrudan dokunun. Açılan menüden URL'yi ve seçenekleri (*Safari'de Aç*, *Okuma Listesine Ekle*, *Bağlantıyı Kopyala* vb.) görüntüleyin.

### iPhone'da QR simgesi görünmüyorsa ne yapılmalı?
- **Ayarlar → Genel → Dil ve Bölge** menüsünü açarak **Canlı Metin** özelliğinin **AÇIK** olduğundan emin olun.
- Ekran görüntüsü düşük çözünürlüklüyse, QR kod ekranın daha fazlasını kaplayacak şekilde parmaklarınızla yakınlaştırın, ardından koda dokunun.

---

## Yöntem 3: Android ve Samsung Cihazlarda Ekran Görüntüsü Okuma

Android telefonlar kayıtlı ekran görüntülerini Google Fotoğraflar Lens entegrasyonu ve Galaxy modellerinde Samsung Galeri Bixby Vision aracılığıyla yerel olarak çözer. [Google ML Kit](https://developers.google.com/ml-kit/vision/barcode-scanning) ve [Google Kamera](https://support.google.com/camerafromgoogle/answer/12033278) görüntü modelleriyle çalışan cihaz içi analizörler galeri görsellerindeki köşe desenlerini tespit ederek bir saniyenin altında tıklanabilir bağlantılar sunar.

Android iki yerleşik yöntem sunar: **Google Fotoğraflar (Google Lens)** ve Samsung'un yerel **Galeri Bixby Vision** aracı.

### Seçenek A: Google Fotoğraflar Kullanımı (Tüm Android Telefonlar)
1. Ekran görüntüsünü alın (**Güç + Ses Kısma** tuşlarına basın).
2. **Google Fotoğraflar** uygulamasını açın ve ekran görüntüsünü açın.
3. Alt araç çubuğunda bulunan **Lens** düğmesine dokunun.
4. Google Lens, QR desenini otomatik olarak tanımlar, URL bağlantısını vurgular ve bağlantıyı açmanız için tıklanabilir bir buton sunar.

### Seçenek B: Samsung Galeri Kullanımı
1. Samsung Galaxy cihazınızda **Galeri uygulamasını** açın.
2. QR kodu içeren ekran görüntüsünü açın.
3. Sağ alt köşedeki sarı **"T" (Metin/QR)** simgesine veya üst araç çubuğundaki **Göz (Bixby Vision)** simgesine dokunun.
4. Vurgulanan web bağlantısına dokunarak Samsung Internet veya Chrome'da açın.

---

## Yöntem 4: Windows PC ve Mac'te Ekran Görüntüsü Okuma

Windows 11, Windows 10 veya macOS Sonoma çalıştıran masaüstü bilgisayarlar, yerel ekran alıntısı kısayollarıyla e-posta, PDF ve sohbetlerdeki QR kodlarını okur. `Win+Shift+S` veya `Cmd+Shift+4` ile kopyalanan bölgeyi [MDN Barcode Detection API](https://developer.mozilla.org/en-US/docs/Web/API/Barcode_Detection_API) destekli web okuyucuya yapıştırmak [ISO/IEC 18004](https://www.iso.org/standard/83389.html) verilerini anında çözer.

Dizüstü veya masaüstü bilgisayarınızda çalışırken bir e-postada, PDF belgesinde veya Discord sohbetinde QR kod gördüğünüzde:

| İşletim Sistemi | Ekran Görüntüsü Kısayolu | En Hızlı Çözme Yöntemi |
| :--- | :--- | :--- |
| **Windows 11 / 10** | `Win + Shift + S` (Ekran Alıntısı Aracı) | [Web Okuyucuya](/tr/qr-kod-okuyucu/) yapıştırın (`Ctrl+V`) |
| **macOS (Sonoma / Sequoia)** | `Cmd + Shift + 4` | Önizleme (Canlı Metin) veya [Web Okuyucuya](/tr/qr-kod-okuyucu/) yapıştırın |
| **Google Chrome (Tüm Sistemler)** | Görsele sağ tıklayın | Sağ tık → *"Görseli Google ile Ara"* |

### Windows'ta (Ekran Alıntısı Aracı + Web Okuyucu):
1. `Win + Shift + S` tuşlarına basarak ekrandaki QR kodun etrafını bir dikdörtgen içine alın.
2. **[generatecustomqr.com/tr/qr-kod-okuyucu](/tr/qr-kod-okuyucu/)** sayfasını açın.
3. `Ctrl + V` tuşlarına basın. Görsel panodan anında yapıştırılır ve çözülür.

---

## QR Kod Ekran Görüntülerinin Taranmamasının 4 Yaygın Nedeni

Ekran görüntüsü okuma hataları genellikle ölçülebilir dört görsel kusurdan kaynaklanır: koyu mod renk terslemesi, kırpılmış [Denso Wave sessiz alanları](https://www.qrcode.com/en/about/standards.html), mesajlaşma uygulamalarındaki agresif JPEG sıkıştırması veya 150 × 150 piksel altı düşük çözünürlük. 20 piksellik beyaz kenar boşluğu korumak ve 300 pikselin üzerine yakınlaştırmak çoğu hatayı giderir.

Ekran görüntünüz doğru okunmuyorsa şu dört yaygın teknik sorunu kontrol edin:

> **Denso Wave Sessiz Alan Kuralı:** [Denso Wave QR Kod Standartlarına](https://www.qrcode.com/en/about/standards.html) göre her sembol, optik okuyucuların köşe işaretlerini arayüz öğelerinden ayırabilmesi için dört kenarında en az dört modül genişliğinde temiz bir kenar boşluğu gerektirir.

### 1. Koyu Temanın Renkleri Ters Çevirmesi
- QR tarayıcılar **açık renkli arka plan üzerinde koyu noktalar** bekler. Bir mobil koyu tema görseli zifiri karanlık arka plan üzerinde beyaz modüllere dönüştürdüyse standart kamera algoritmaları başarısız olur.
- *Çözüm*: Ters modül algılama özelliğine sahip bir tarayıcı kullanın (GenerateCustomQR Okuyucu gibi).

### 2. Sessiz Alanın (Quiet Zone) Kesilmesi
- Her QR kodun 4 kenarında boş bir kenar boşluğu (**Sessiz Alan**) bulunması gerekir. Ekran görüntünüz tam köşe göz hizasından kesilirse, tarayıcılar matris yönünü tespit edemez.
- *Çözüm*: QR karenin etrafında en az 20–30 piksellik beyaz boşluk içeren daha geniş bir ekran görüntüsü alın.

### 3. Mesajlaşma Uygulamalarında Sıkıştırma Bulanıklığı
- Arkadaşlarınız size WhatsApp, Telegram veya Messenger üzerinden ekran görüntüsü gönderdiğinde, uygulama görseli sıkıştırarak modül köşelerini bulanıklaştırır.
- *Çözüm*: Göndericiden görseli **"Belge / Sıkıştırmasız Dosya"** olarak göndermesini isteyin veya ekran görüntüsü almadan önce orijinal ekrana yakınlaştırın.

### 4. Düşük Çözünürlük (< 150x150 px)
- QR kod 4K monitör ekran görüntüsünde çok küçük görünüyorsa, modüller sadece 1–2 piksel genişliğinde kalabilir.
- *Çözüm*: Ekran görüntüsü almadan önce tarayıcınızda veya PDF okuyucunuzda (`Ctrl + Artı` veya yakınlaştırma ile) QR kod en az 300 piksel genişliğe ulaşana kadar yakınlaştırın.

---

## Ekran Görüntüsü Tarama En İyi Uygulamaları: Yapılması ve Yapılmaması Gerekenler

Tutarlı ekran görüntüsü okuması, [W3C PNG](https://www.w3.org/TR/png-3/) kenar keskinliğini korumaya, en az 20 piksel sessiz alan boşluğu bırakmaya ve [W3C WCAG 2.2](https://www.w3.org/TR/WCAG22/#contrast-minimum) 4.5:1 kontrast sınırının altındaki koyu mod renk terslemelerinden kaçınmaya bağlıdır. En az 300 × 300 px kare yakalamak sıkıştırma bulanıklığını önler.

<div class="blog-checklist-grid">
  <div class="blog-checklist-card do">
    <div class="blog-checklist-header">
      <svg class="blog-icon icon-check" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="m9 12 2 2 4-4"/></svg>
      Doğru Uygulamalar (Yapın)
    </div>
    <ul class="blog-checklist-list">
      <li class="blog-checklist-item">
        <svg class="blog-icon icon-check" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>
        Kodun etrafında en az 20 piksel sessiz alan (beyaz kenar boşluğu) bırakın
      </li>
      <li class="blog-checklist-item">
        <svg class="blog-icon icon-check" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>
        En az 300 × 300 piksel net modül çözünürlüğü elde etmek için yakınlaştırın
      </li>
      <li class="blog-checklist-item">
        <svg class="blog-icon icon-check" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>
        Ctrl+V yapıştırma desteğine sahip WebAssembly web okuyucumuzu kullanın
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
        Köşe göz işaretlerini sıfıra sıfır kırpmayın (sessiz alanı yok eder)
      </li>
      <li class="blog-checklist-item">
        <svg class="blog-icon icon-cross" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>
        Grup sohbetlerinden gelen aşırı sıkıştırılmış JPEG ekran görüntülerini kullanmayın
      </li>
      <li class="blog-checklist-item">
        <svg class="blog-icon icon-cross" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>
        Özel tarama araçları olmadan koyu zemin üzerine beyaz desenler kullanmayın
      </li>
    </ul>
  </div>
</div>

---

## Temiz ve Okunabilir Vektörel QR Kodlar Oluşturun

Çözülen bir bağlantının temiz bir versiyonunu paylaşmanız mı gerekiyor? **[Ücretsiz QR Kod Oluşturucumuzu](/tr/)** kullanarak saniyeler içinde [W3C SVG 2](https://www.w3.org/TR/SVG2/) veya [ISO 32000-2 PDF](https://www.iso.org/standard/75839.html) formatında 300 DPI baskı kalitesinde net bir vektörel QR kod oluşturun. Yerel iOS desteği için **[resmi Apple QR kılavuzunu](https://support.apple.com/en-us/102680)** inceleyin ve koyu mod ekran görüntülerinde **[W3C WCAG 2.2 AA kontrast](https://www.w3.org/TR/WCAG22/#contrast-minimum)** düzeyini koruyun.
