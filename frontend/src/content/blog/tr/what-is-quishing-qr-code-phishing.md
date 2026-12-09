---
title: "Quishing Nedir? QR Kod Oltalama Saldırıları Nasıl Tanınır ve Korunulur? (2026 Kapsamlı Rehber)"
seoTitle: "Quishing Nedir? QR Kod Oltalama Saldırıları Rehberi"
description: "Quishing (QR kod oltalama) saldırıları rehberi. Siber suçluların e-posta filtrelerini nasıl aştığını ve kurumunuzu koruma yöntemlerini öğrenin."
pubDate: 2026-08-25
updatedDate: 2026-12-08
heroImage: "/blog/heroes/what-is-quishing-qr-code-phishing.webp"
heroImageAlt: "Dört aşamalı quishing QR kod oltalama saldırı zincirini ve kurumsal savunma katmanlarını gösteren güvenlik şeması"
author: "GenerateCustomQR Güvenlik Araştırma Ekibi"
keywords: "quishing nedir, qr kod oltalama, quishing nasil onlenir, bu qr kod guvenli mi, qr kod guvenligi, kurumsal quishing savunmasi"
category: "industry"
readingTime: 10
featured: true
faqs:
  - q: "Quishing nedir?"
    a: "Quishing ('QR' ve 'Phishing' kelimelerinin birleşimi), geleneksel metin köprüleri yerine 2D optik karekodların kullanıldığı; güvenli e-posta ağ geçitlerini (SEG) atlatarak kurumsal kimlik bilgilerini çalmayı hedefleyen gelişmiş bir sosyal mühendislik siber saldırısıdır."
  - q: "Quishing neden geleneksel e-posta oltalamasından daha tehlikelidir?"
    a: "Kullanıcıyı kurumsal güvenlik duvarı ve EDR koruması altındaki bilgisayardan, korunmasız kişisel akıllı telefonuna geçmeye zorlar. Ayrıca optik QR görselleri, hedef web adresini klasik metin ayrıştırıcı e-posta filtrelerinden gizler."
  - q: "Bir QR kod yalnızca taranarak telefonumu otomatik olarak hackleyebilir mi?"
    a: "Tarama işlemi temel olarak kodlanmış metni veya bağlantıyı çözer. Ancak kullanıcı açılan sayfayla etkileşime girdiğinde tarayıcı açıklarını tetikleyebilir, sahte Wi-Fi ağına bağlayabilir veya kimlik hırsızlığı yapan sahte MFA portallarına yönlendirebilir."
  - q: "Taramadan veya tıklamadan önce bir QR kodun kötü niyetli olduğunu nasıl anlarım?"
    a: "Fiziksel yüzeyde sahte bir yapıştırma etiketi olup olmadığını kontrol edin. Kamera kodu tanıdığında açılan bağlantı önizlemesindeki alan adını, yazım hatalarını (typosquatting) ve şüpheli URL kısaltıcılarını dikkatle inceleyin."
  - q: "Kurumsal güvenlik ekipleri quishing saldırılarına karşı nasıl savunma yapmalıdır?"
    a: "Görsel işleme (OCR/Computer Vision) yetenekli yapay zeka destekli e-posta güvenliği kurun, proxy saldırılarına karşı bağışık olan FIDO2/WebAuthn donanım güvenlik anahtarlarını (YubiKey) zorunlu kılın ve mobil cihaz yönetimi (MDM) uygulayın."
  - q: "Statik QR kodlar dinamik QR kodlardan daha mı güvenlidir?"
    a: "Evet. Statik QR kodlar hedef adresi hiçbir aracı sunucu olmadan doğrudan geometrik matrise kodlar. Dinamik kodlar ise hacklenebilecek veya kötüye kullanılabilecek üçüncü taraf yönlendirme sunucularından geçer."
howToSteps:
  - name: "Fiziksel yüzeyi kontrol edin"
    text: "Otopark otomatı veya restoran masalarındaki orijinal levha üzerine sonradan yapıştırılmış şüpheli bir çıkartma olup olmadığını kontrol edin."
  - name: "Kamera URL önizlemesini inceleyin"
    text: "Uyarıya körü körüne dokunmayın. Ana alan adının resmi kuruma ait olduğunu ve HTTPS kullandığını doğrulayın."
  - name: "FIDO2 donanım anahtarları kullanın"
    text: "Çalışanlar sahte bir giriş sayfasına yönlendirilse bile kimlik bilgilerinin çalınmasını önleyen fiziksel güvenlik anahtarlarını devreye alın."
  - name: "Gizlilik odaklı tarayıcılar kullanın"
    text: "Kötü amaçlı komutları çalıştırmadan ham içeriği güvenle inceleyen GenerateCustomQR Tarayıcı gibi istemci taraflı araçları tercih edin."
---

QR kodların ticaret, restoranlar ve kurumsal operasyonlarda hızla yaygınlaşmasıyla birlikte siber suçlular bu teknolojiyi on yılın en hızlı büyüyen siber tehditlerinden birine dönüştürdü: **Quishing** (QR Kod Oltalama Saldırısı).

E-posta metninde düz bağlantılara dayanan klasik oltalama saldırılarının aksine quishing, zararlı adresleri optik 2D barkod görsellerinin içine gömer. Bu yöntem geleneksel e-posta güvenlik ağ geçitlerini (SEG) etkisiz hale getirerek saldırganların kurumsal ağlara sızmasına olanak tanır.

---

## Quishing Neden Geleneksel Güvenlik Duvarlarını Aşar?

Quishing (QR kod oltalama), incelenebilir düz metin bağlantıları yerine optik barkod görsellerinin içine zararlı [RFC 3986](https://datatracker.ietf.org/doc/html/rfc3986) URI adresleri kodlayarak geleneksel güvenlik denetimlerini aşar. [FBI IC3 PSA220118 uyarısına](https://www.ic3.gov/PSA/2022/PSA220118) göre optik yönlendirme, çalışanları denetimli şirket bilgisayarlarından uç nokta koruması bulunmayan kişisel telefonlara taşır.

Dört teknik etken, QR kod tabanlı oltalama saldırılarını klasik e-posta oltalamasından daha zor yakalanır hale getirir:

| Risk Etkeni | Klasik Bağlantılı Oltalama | Optik Quishing Saldırısı | Teknik Savunma |
| :--- | :--- | :--- | :--- |
| **E-posta Denetimi** | Güvenlik ağ geçitleri metin URL'leri tarar | Hedef bağlantı PNG veya PDF görsellerin içine gizlenir | Ağ geçitlerinde optik QR çözümleme (OCR) |
| **Çalışma Cihazı** | EDR ve güvenlik duvarlı şirket bilgisayarı | Yönetilmeyen kişisel akıllı telefon | Kurumsal MDM DNS filtreleme ve FIDO2 anahtarları |
| **Görsel Kontrol** | Kullanıcı fareyle üzerine gelerek linki görür | İnsan gözü QR noktalarını doğrudan okuyamaz | Tarama sonrası kamera ekranındaki tam alan adını inceleyin |
| **Fiziksel Kalıcılık** | Geçici dijital kampanyalar | Otopark otomatı veya afişlere yapıştırılan sahte etiketler | Açık alandaki kodlarda üst üste yapıştırma kontrolü yapın |

Quishing saldırılarının temel gücü, kullanıcıyı denetimli şirket bilgisayarından kişisel telefonuna geçirerek güvenlik katmanlarının dışına çıkarmasıdır.

> "Siber suçlular, kurbanları oturum açma ve finansal bilgileri çalan kötü amaçlı sitelere yönlendirmek amacıyla QR kodları manipüle etmektedir; taranan herhangi bir bağlantıyı açmadan önce URL önizlemesini doğrulayın." — [FBI IC3 Kamu Hizmeti Duyurusu PSA220118](https://www.ic3.gov/PSA/2022/PSA220118)

---

## Quishing Saldırı Zincirinin Anatomisi

Ortadaki saldırgan (AiTM) quishing kampanyaları, kurumsal e-posta teslimatından yönetilmeyen mobil cihazlarda kimlik bilgisi hırsızlığına uzanan dört aşamalı yapılandırılmış bir zincir izler. Saldırganlar, [NIST tarafından tanımlanan oltalama](https://csrc.nist.gov/glossary/term/phishing) yemlerini klonlanmış kimlik portallarıyla birleştirerek çalışanlar şirket ağı dışında ekleri taradıktan sonra canlı MFA oturum çerezlerini ele geçirir.

<div class="blog-threat-container">
  <div class="blog-threat-header">
    <svg class="blog-icon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.5 3.81 17 5 19 5a1 1 0 0 1 1 1z"/><path d="M12 8v4"/><path d="M12 16h.01"/></svg>
    4 Aşamalı Quishing Saldırı Zinciri
  </div>
  <div class="blog-threat-flow">
    <div class="blog-threat-card">
      <span class="blog-threat-tag">Aşama 1: İletim</span>
      <p class="blog-threat-title">Optik E-posta Eki</p>
      <p class="blog-threat-desc">Saldırgan; İK bildirimi, maaş bordrosu veya Microsoft 365 MFA sıfırlama uyarısı süsü verilmiş PDF/PNG görseli gönderir.</p>
    </div>
    <div class="blog-threat-card">
      <span class="blog-threat-tag">Aşama 2: Cihaz Atlama</span>
      <p class="blog-threat-title">Mobil Cihaza Geçiş</p>
      <p class="blog-threat-desc">Çalışan kodu kişisel telefonuyla tarar; şirket VPN'i, kurumsal proxy filtreleri ve EDR korumasının dışına çıkar.</p>
    </div>
    <div class="blog-threat-card">
      <span class="blog-threat-tag">Aşama 3: Aldatma</span>
      <p class="blog-threat-title">Klon Giriş Portalı</p>
      <p class="blog-threat-desc">Mobil tarayıcı, ters proxy araçlarıyla birebir kopyalanmış sahte bir Microsoft, Okta veya Google giriş sayfasını yükler.</p>
    </div>
    <div class="blog-threat-card">
      <span class="blog-threat-tag">Aşama 4: İhlal</span>
      <p class="blog-threat-title">Oturum Çalma</p>
      <p class="blog-threat-desc">Saldırgan kullanıcı adı, şifre ve anlık MFA oturum belirteçlerini canlı olarak yakalayarak kurumsal bulut hesabını ele geçirir.</p>
    </div>
  </div>
</div>

---

## Geleneksel Güvenlik Duvarları Neden Yetersiz Kalıyor?

Standart Güvenli E-posta Ağ Geçitleri (SEG), ASCII bağlantı etiketlerini ve düz metin köprülerini incelediği için gömülü [ISO/IEC 18004](https://www.iso.org/standard/83389.html) barkod grafiklerini varsayılan olarak ayrıştırmadan geçirir. Optik QR yükleri hedefleri PNG veya PDF eklerinde gizleyip gecikmeli bulut yönlendirmeleri kullandığından geleneksel kara listeler aktif oltalama yemlerini tamamen kaçırır.

Standart Güvenlik Ağ Geçitleri (SEG) metin tabanlı analiz için geliştirilmiştir. Bir e-postada normal bir bağlantı olduğunda `href` etiketini okur ve kara listedeki alan adlarıyla karşılaştırır.

Quishing bu koruma kalkanını şu yollarla aşar:

1. **Metin Köprüsü Yoktur:** E-posta gövdesinde incelenecek tıklanabilir bir web linki bulunmaz; yalnızca bir resim dosyası yer alır.
2. **Dinamik Yönlendirme Kalkanı:** Saldırganlar ilk sayfayı SharePoint, Google Docs veya Canva gibi güvenilir alan adlarında barındırır. E-posta teslim edildikten saatler sonra adresi sahte portala yönlendirirler.
3. **Optik Karıştırma:** OCR (Optik Karakter Tanıma) tarayıcılarını yanıltmak için arka plana hafif gürültü pikselleri eklenirken telefon kameralarının kodu kolayca okuması sağlanır.

> "Dolandırıcılar kişisel bilgileri çalmak amacıyla QR kodların içine zararlı bağlantılar gizler ve sahte mesajları sıklıkla acil teslimat bildirimleri veya hesap güvenliği uyarıları gibi gösterir." — [Federal Ticaret Komisyonu (FTC) Tüketici Tavsiyesi](https://consumer.ftc.gov/articles/scammers-hide-harmful-links-qr-codes-steal-your-information)

---

## En Yaygın 4 Quishing Saldırı Vektörü

Tehdit aktörleri kurumsal gelen kutuları, belediye otopark altyapıları, konaklama mekanları ve halka açık kablosuz ağlarda dört ana quishing vektörü kullanır. [Federal Ticaret Komisyonu (FTC)](https://consumer.ftc.gov/articles/scammers-hide-harmful-links-qr-codes-steal-your-information) tarafından belgelendiği üzere, üst üste yapıştırılan vinil etiketler ve sahte MFA sıfırlama ekleri kurbanları sürekli yanıltır.

### 1. Kurumsal Sahte MFA Sıfırlama Bildirimleri
En yaygın saldırı türüdür. Çalışanlara hesaplarının kapatılmaması için 24 saat içinde QR kodu tarayarak iki faktörlü doğrulamayı (MFA) güncellemeleri gerektiği söylenir.

### 2. Otopark Otomatları ve Halka Açık Ödeme Levhaları
Suçlular, belediye otoparkları ve elektrikli araç şarj istasyonlarındaki orijinal ödeme karekodlarının üzerine sahte yapıştırma etiketler yapıştırarak kredi kartı bilgilerini kopyalar.

### 3. Restoran Masalarındaki Sahte Menü Kodları
Kalabalık mekanlarda masa üstü karekodların üzeri sahte etiketlerle kapatılır. Açılan sayfa kullanıcıdan kredi kartı bilgisi ister veya casus yazılım indirir.

### 4. Sahte "Ücretsiz Wi-Fi" QR Kodları
Havalimanları ve otellerde "Ücretsiz Yüksek Hızlı İnternet" vadeden karekodlarla cihazlar sahte erişim noktalarına bağlanarak ağ trafiği dinlenir (MitM).

---

## Yaygın Quishing Saldırı Senaryoları ve Mekanizması

Operasyonel quishing olayları genellikle BT güvenlik son tarihlerini taklit eden kurumsal PDF ekleri içinde veya gözetimsiz açık alan ödeme kiosklarında ortaya çıkar. Her iki mekanizma da kullanıcıların tanıdık görsel iş akışlarına olan güvenini istismar ederek kurbanlar [RFC 3986](https://datatracker.ietf.org/doc/html/rfc3986) alan adını incelemeden mobil tarayıcıları sahte ödeme veya giriş sayfalarına yönlendirir.

### Senaryo 1: Acil İK veya MFA Yenileme Ekli PDF Mesajları
Saldırganlar sahte MFA süresi dolumu veya maaş/hak güncellemesi temalı PDF eklerinin içine QR kodlar yerleştirir. Kişisel telefondan tarandığında kurumun giriş sayfasını taklit eden bir ters vekil sunucu (AiTM), FIDO2 donanım anahtarı zorunlu değilse hem parolayı hem de oturum çerezini ele geçirir.

### Senaryo 2: Ödeme ve Otopark Noktalarına Yapıştırılan Sahte Etiketler
Dolandırıcılar halka açık otopark veya şarj istasyonlarındaki orijinal QR kodların üzerine sahte çıkartmalar yapıştırır. Kodu okutan sürücüler resmi kurum alan adı yerine taklit `.cc` veya `.top` ödeme sayfalarına yönlendirilir.

---

## Saldırganlar Zararlı QR Bağlantılarını Nasıl Gizler?

Siber suçlular zararlı QR hedeflerini yazım taklitli marka alan adları, güvenilir arama motorlarındaki açık yönlendirme zincirleri ve [ZXing URI](https://github.com/zxing/zxing/wiki/Barcode-Contents) veri yükleriyle gizler. Bu yapısal URL kalıplarını tanımak ve [iOS](https://support.apple.com/en-us/102680) ile [Android](https://support.google.com/camerafromgoogle/answer/12033278) yerel kamera önizleme şeritlerini kontrol etmek aldatıcı bağlantıları dokunmadan önce açığa çıkarır.

<div class="blog-endpoint-box">
  <span class="blog-endpoint-tag">Yazım Taklidi (Typosquatting)</span>
  <span class="blog-endpoint-url">https://login.micros0ft-online-security.com/mfa/auth-session</span>
</div>

<div class="blog-endpoint-box">
  <span class="blog-endpoint-tag">Açık Yönlendirme İstismarı</span>
  <span class="blog-endpoint-url">https://www.google.com/url?q=https://phishing-portal-internal.ru</span>
</div>

<div class="blog-endpoint-box">
  <span class="blog-endpoint-tag">Data URI Yükü</span>
  <span class="blog-endpoint-url">data:text/html;base64,PHNjcmlwdD53aW5kb3cubG9jYXRpb249...</span>
</div>

> "Oltalama (phishing), e-posta veya bir web sitesindeki sahte bir talep aracılığıyla banka hesap numaraları gibi hassas verileri ele geçirmeye çalışmaya yönelik bir tekniktir." — [NIST Bilgisayar Güvenliği Kaynak Merkezi (CSRC)](https://csrc.nist.gov/glossary/term/phishing)

---

## Kurumsal Savunma Rehberi: 4 Katmanlı Güvenlik

Kurumsal güvenlik ekipleri optik QR oltalamasını; yapay zeka destekli görsel e-posta denetimi, donanıma bağlı FIDO2 kimlik doğrulama anahtarları, mobil DNS filtreleme ve düzenli çalışan tatbikatlarını birleştirerek durdurur. Tarayıcı düzeyinde [Barcode Detection API](https://developer.mozilla.org/en-US/docs/Web/API/Barcode_Detection_API) taraması ve sıfır güven kimlik doğrulaması uygulamak, kullanıcılar zararlı görselleri tarasa bile oturum çalmayı engeller.

<div class="blog-flow-grid">
  <div class="blog-flow-card">
    <div class="blog-flow-header">
      <span class="blog-flow-step">1</span>
      <p class="blog-flow-title font-bold">Görsel İşleme (CV)</p>
    </div>
    <p class="blog-flow-desc">Görselleri tarayan, QR içeriğini çözen ve derin linkleri analiz eden yapay zeka e-posta güvenliği kullanın.</p>
  </div>
  <div class="blog-flow-card">
    <div class="blog-flow-header">
      <span class="blog-flow-step">2</span>
      <p class="blog-flow-title font-bold">FIDO2 Donanım Anahtarı</p>
    </div>
    <p class="blog-flow-desc">Fiziksel YubiKey zorunlu kılın. FIDO2 doğrulamayı gerçek alan adına bağlar; sahte sitelerde şifre çalınamaz.</p>
  </div>
  <div class="blog-flow-card">
    <div class="blog-flow-header">
      <span class="blog-flow-step">3</span>
      <p class="blog-flow-title font-bold">Mobil Tehdit Koruması</p>
    </div>
    <p class="blog-flow-desc">Şirket e-postalarına erişen tüm telefonlara aktif DNS filtreleme özellikli MDM kurun.</p>
  </div>
  <div class="blog-flow-card highlight">
    <div class="blog-flow-header">
      <span class="blog-flow-step">4</span>
      <p class="blog-flow-title font-bold">Quishing Tatbikatları</p>
    </div>
    <p class="blog-flow-desc">Çalışanlara periyodik olarak optik QR oltalama simülasyonları uygulayın.</p>
  </div>
</div>

---

## Kullanıcı ve Çalışan Güvenliği Kontrol Listesi

Bireysel dikkat, [Apple iPhone](https://support.apple.com/en-us/102680) ve [Google Kamera](https://support.google.com/camerafromgoogle/answer/12033278) üzerindeki yerel alan adı önizlemeleriyle birleştiğinde fiziksel etiket müdahalelerinin ve gelen kutusu kaynaklı quishing ihlallerinin çoğunu önler. Dış mekan çıkartmalarında çift katmanlı kenarları kontrol etmek ve tam HTTPS kök alan adını doğrulamak bankacılık, bordro ve kurumsal hesapları korur.

<div class="blog-checklist-grid">
  <div class="blog-checklist-card do">
    <div class="blog-checklist-header">
      <svg class="blog-icon icon-check" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.5 3.81 17 5 19 5a1 1 0 0 1 1 1z"/><path d="m9 12 2 2 4-4"/></svg>
      Zorunlu Güvenlik Alışkanlıkları (Yapın)
    </div>
    <ul class="blog-checklist-list">
      <li class="blog-checklist-item">
        <svg class="blog-icon icon-check" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>
        Dokunmadan önce kamera ekranındaki tam alan adı önizlemesini mutlaka okuyun
      </li>
      <li class="blog-checklist-item">
        <svg class="blog-icon icon-check" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>
        Otopark otomatlarındaki kodlara parmağınızla dokunarak çıkartma olup olmadığını kontrol edin
      </li>
      <li class="blog-checklist-item">
        <svg class="blog-icon icon-check" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>
        Banka ve şirket girişleri için tarayıcı yer işaretlerini kullanın
      </li>
      <li class="blog-checklist-item">
        <svg class="blog-icon icon-check" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>
        Şüpheli kodları istemci taraflı gizlilik odaklı bir tarayıcıyla inceleyin
      </li>
    </ul>
  </div>

  <div class="blog-checklist-card dont">
    <div class="blog-checklist-header">
      <svg class="blog-icon icon-cross" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 16h.01"/><path d="M12 8v4"/><path d="M15.312 2a2 2 0 0 1 1.414.586l4.688 4.688A2 2 0 0 1 22 8.688v6.624a2 2 0 0 1-.586 1.414l-4.688 4.688a2 2 0 0 1-1.414.586H8.688a2 2 0 0 1-1.414-.586l-4.688-4.688A2 2 0 0 1 2 15.312V8.688a2 2 0 0 1 .586-1.414l4.688-4.688A2 2 0 0 1 8.688 2z"/></svg>
      Kritik Hatalar (Kaçının)
    </div>
    <ul class="blog-checklist-list">
      <li class="blog-checklist-item">
        <svg class="blog-icon icon-cross" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>
        E-posta QR kodundan açılan mobil sayfaya asla şirket şifrenizi girmeyin
      </li>
      <li class="blog-checklist-item">
        <svg class="blog-icon icon-cross" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>
        Tanımadığınız bir tarama sonrası gelen MFA onay isteklerini onaylamayın
      </li>
      <li class="blog-checklist-item">
        <svg class="blog-icon icon-cross" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>
        Reklam dolu güvenilmez üçüncü taraf QR tarayıcı uygulamalarını yüklemeyin
      </li>
      <li class="blog-checklist-item">
        <svg class="blog-icon icon-cross" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>
        Üçüncü taraf yönlendirme sunucularına bağımlı dinamik kodlar kullanmayın
      </li>
    </ul>
  </div>
</div>

---

## Doğrudan Statik QR Kodlama Yönlendirme Saldırılarına Karşı Neden Daha Güvenlidir?

Dinamik QR aracıları her taramayı üçüncü taraf yönlendirme veritabanlarından geçirerek basılı ambalaj ve tabelaları hesap ele geçirme riskine açık bırakır. [Denso Wave QR standartları](https://www.qrcode.com/en/about/standards.html) kapsamındaki statik kodlama ise değişmez hedef adresi doğrudan geometrik modül matrisine gömerek aracı vekil sunucuları ve tarama telemetrisi kaydını tamamen ortadan kaldırır.

**[GenerateCustomQR](/tr/)** ile oluşturulan statik kodlar, hedefinizi tarama anında aracı yönlendirme sunucusu olmadan doğrudan QR matrisinin içine kodlar (canlı önizleme ve PNG üretimi doğrudan tarayıcınızda çalışır):

- **Doğrudan Alan Adı Hedefi:** Kodlanan veri, aracı izleme bağlantıları olmadan doğrudan resmi adresinize gider.
- **Tarama Telemetrisi Tutulmaz:** Tarama anında zaman damgası, IP adresi veya konum kaydı oluşturulmaz.
- **Yönlendirme Ele Geçirmesine Kapalı:** Statik içerik basıldıktan sonra sabit kalır; dış bir hesap ele geçirilse bile uzaktan değiştirilemez.

> "iPhone ve iPad'de yerleşik Kamera uygulamasını bir QR koda doğrultmak, Safari hedefi açmadan önce çözülen alan adını gösteren bir bildirim şeridi görüntüler." — [Apple Destek QR Kod Rehberi](https://support.apple.com/en-us/102680)

---

## Özet ve Güvenlik Adımları

Etkili quishing savunması; kullanıcı alan adı doğrulaması, donanım FIDO2 kimlik doğrulaması, doğrudan statik QR kodlama ve bilinmeyen adresleri açmadan önce çevrimdışı içerik denetimini birleştirir. [FBI IC3](https://www.ic3.gov/PSA/2022/PSA220118) ve [FTC](https://consumer.ftc.gov/articles/scammers-hide-harmful-links-qr-codes-steal-your-information) uyarılarını izlemek hem kurumsal gelen kutularında hem de fiziksel noktalarda kimlik bilgisi riskini azaltır.

Ayrıca [statik ve dinamik QR kod karşılaştırmamıza](/tr/blog/static-vs-dynamic-qr-codes/) göz atarak şu dört adımı uygulayın:

1. **Personeli Eğitin:** E-posta eklerindeki QR kodlardan açılan sayfalarda alan adını kontrol etmeyi alışkanlık haline getirin.
2. **Kimlik Doğrulamayı Güçlendirin:** FIDO2 donanım anahtarlarına geçerek vekil sunucu oltalamasını engelleyin.
3. **Doğrudan Statik Kodları Seçin:** **[GenerateCustomQR](/tr/)** üzerinden yönlendirme sunucusuna bağımlı olmayan kalıcı statik kodlar oluşturun.
4. **Güvenli Ön İnceleme Yapın:** Bilinmeyen bağlantıları açmadan önce ham içeriği **[QR Kod Tarayıcımız](/tr/qr-kod-okuyucu/)** (*Yalnızca Yerel Mod* seçeneğiyle) üzerinden kontrol edin.
