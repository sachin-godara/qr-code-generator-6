---
title: "Kendi Sunucunuzda Dinamik QR Kodlar: Aboneliksiz Düzenlenebilir Yönlendirme"
seoTitle: "Kendi Alan Adınızda Dinamik QR (0 $ Rehber)"
description: "Abonelik ücreti ve tarama limiti olmadan kendi alan adınızda HTTP 302 yönlendirmeleri ve yerleşik UTM etiketleriyle dinamik QR kodları kurun."
pubDate: 2026-12-14
updatedDate: 2026-12-14
heroImage: "/blog/heroes/self-hosted-dynamic-qr-redirects.webp"
heroImageAlt: "Statik bir QR matrisinin kendi alan adı HTTP 302 yönlendirmesi üzerinden birinci taraf UTM analizine bağlanmasını gösteren diyagram"
author: "GenerateCustomQR Ekibi"
keywords: "aboneliksiz dinamik qr kod, kendi domaininde qr yonlendirme, utm qr kod olusturucu, nginx 302 qr, cloudflare pages redirects"
category: "guides"
image: "/og-blog.jpg"
imageAlt: "UTM izlemeli kendi sunucunuzda dinamik QR yönlendirme mimarisi"
readingTime: 7
featured: false
faqs:
  - q: "Statik bir QR kod baskıdan sonra farklı bir sayfaya yönlendirilebilir mi?"
    a: "Evet. Basılı matris değiştirilemese de kendi alan adınızda kısa bir yol (ör. markam.com/go/menu) kodlayarak sunucunuzdan HTTP 302 ile dilediğiniz yeni adrese yönlendirme yapabilirsiniz."
  - q: "QR yönlendirmelerinde neden HTTP 301 yerine HTTP 302 tercih edilmelidir?"
    a: "Kalıcı HTTP 301 yanıtları mobil tarayıcılarda aylarca önbelleğe alınır. HTTP 302 veya 307 ise telefonun her taramada güncel hedef kuralını sunucudan sormasını sağlar."
  - q: "Üçüncü taraf takipçiler olmadan UTM kampanyalarını nasıl ölçebilirim?"
    a: "GenerateCustomQR URL formundaki yerleşik UTM Kampanya Oluşturucu ile utm_source, utm_medium ve utm_campaign etiketlerini ekleyerek verileri doğrudan kendi analitik panelinizde görün."
howToSteps:
  - name: "Alan adınızda kısa bir yol belirleyin"
    text: "QR modüllerini geniş ve kolay okunur tutmak için https://alanadiniz.com/go/menu gibi kısa bir adres seçin."
  - name: "GenerateCustomQR içinde UTM etiketi ekleyin"
    text: "URL altında UTM Kampanya Oluşturucu bölümünü açın ve Basılı El İlanı gibi hızlı bir şablon seçin."
  - name: "Sunucuda HTTP 302 kuralı tanımlayın"
    text: "Cloudflare Pages _redirects veya NGINX üzerinden /go/menu isteğini HTTP 302 ile aktif sayfaya yönlendirin."
  - name: "Vektörel SVG veya 300 DPI PDF indirin"
    text: "Baskıların ömür boyu net kalması için M veya H hata düzeltme ile kayıpsız vektör dosya indirin."
---

Ücretli QR platformları yalnızca bir veritabanı yönlendirmesi tutmak için yılda 60 $ ile 228 $ arasında abonelik talep eder. Ödeme durduğunda broşür ve ambalajlardaki kodlar aniden boşa düşer.

Kalıcı bir [ISO/IEC 18004](https://www.iso.org/standard/83389.html) statik QR kodunu kendi alan adınızdaki HTTP 302 yönlendirme kuralıyla birleştirmek baskı sonrası esneklik, saf vektörel çıktı ve sıfır aylık maliyet sunar.

## Ticari Dinamik QR Abonelikleri Neden Risk Oluşturur

Ücretli QR servisleri her basılı matrisin içine kendi kısa alan adını yerleştirerek fiziksel ambalaj, broşür ve afişleri aylık faturalara kalıcı olarak bağlar. [IETF RFC 9110 HTTP standartları](https://www.rfc-editor.org/rfc/rfc9110) altında tarama kotası dolduğunda veya abonelik iptal edildiğinde harici sunucular perakende etiketlerindeki ve restoran masalarındaki bağlantıları tamamen kapatır.

> **FTC Yönlendirme Şeffaflık Uyarısı:** [Federal Ticaret Komisyonu (FTC)](https://consumer.ftc.gov/articles/scammers-hide-harmful-links-qr-codes-steal-your-information), üçüncü taraf kısaltma zincirleri hedef alan adını gizlediği için kullanıcıların şeffaf kendi alan adlarını doğrulamasını önerir.

| Mimari | 5 Yıllık Maliyet | Hedef Değişimi | Kota Riski | Alan Adı Kontrolü |
| :--- | :--- | :--- | :--- | :--- |
| **Doğrudan Statik URL** | 0 $ | Hedef sayfa güncellenebilir | Sıfır limit | %100 kendi alan adınız |
| **Statik + Kendi 302 Kuralınız** | Cloudflare/NGINX’te 0 $ | **Evet (302/307 edge kuralı)** | Sıfır limit | **%100 size ait + UTM** |
| **Ücretli Dinamik QR SaaS** | 350 $–1.140 $+ | Evet (sağlayıcı paneli) | 500–10k/ay sınırı | Harici yönlendirme bağımlılığı |

## Kendi Alan Adınızda Dinamik Yönlendirme + UTM Nasıl Çalışır

Kendi sunucunuzda yönlendirme mimarisi, marka alan adınızın kısa bir yolunu kalıcı [Denso Wave QR matrisi](https://www.qrcode.com/en/about/standards.html) içine gömer. Sunucunuz gelen istekleri önbelleksiz [IETF RFC 9110](https://www.rfc-editor.org/rfc/rfc9110) HTTP 302 yanıtlarıyla aktardığı için hedef sayfayı dilediğiniz an değiştirir ve aracı olmadan doğrudan [UTM kampanya izleme](https://support.google.com/analytics/answer/10917952) elde edersiniz.

<div class="blog-flow-grid">
  <div class="blog-flow-card">
    <div class="blog-flow-header">
      <span class="blog-flow-step">1</span>
      <p class="blog-flow-title font-bold">Statik QR Matrisi</p>
    </div>
    <p class="blog-flow-desc"><code>marka.com/go/menu?utm_source=masa</code> adresini saf vektör olarak kodlar.</p>
  </div>
  <div class="blog-flow-card">
    <div class="blog-flow-header">
      <span class="blog-flow-step">2</span>
      <p class="blog-flow-title font-bold">HTTP 302 Edge Kuralı</p>
    </div>
    <p class="blog-flow-desc">Cloudflare, NGINX veya Vercel hedefi önbelleğe takılmadan anında günceller.</p>
  </div>
  <div class="blog-flow-card highlight">
    <div class="blog-flow-header">
      <span class="blog-flow-step">3</span>
      <p class="blog-flow-title font-bold">Birinci Taraf Analiz</p>
    </div>
    <p class="blog-flow-desc">Hedef sayfa UTM parametrelerini üçüncü taraf tarama günlüğü olmadan doğrudan okur.</p>
  </div>
</div>

## Cloudflare Pages, NGINX ve Önbellek Başlıkları

Mevcut web barındırma sunucunuzda düzenlenebilir kısa yollar yayınlamak [Cloudflare Pages yönlendirme belgeleri](https://developers.cloudflare.com/pages/configuration/redirects/) veya [NGINX HTTP rewrite modülü](https://nginx.org/en/docs/http/ngx_http_rewrite_module.html) ile yalnızca üç satır yapılandırma gerektirir. Kalıcı 301 yerine geçici 302 durum kodu kullanmak akıllı telefon tarayıcılarının eski hedef URL adresini yerel önbellekte kalıcı olarak tutmasını tamamen engeller.

```text
# Cloudflare Pages public/_redirects (302 anında güncelleme sağlar)
/go/menu     https://alanadiniz.com/sonbahar-menu/?utm_source=masa&utm_medium=qr     302
/go/elilani  https://alanadiniz.com/kampanya/?utm_source=el_ilani&utm_medium=qr_imp  302
```

```nginx
# no-store Cache-Control başlığıyla NGINX yapılandırması
location = /go/menu {
    add_header Cache-Control "no-store, must-revalidate" always;
    return 302 https://alanadiniz.com/sonbahar-menu/?utm_source=masa&utm_medium=qr;
}
```

> **MDN HTTP Yönlendirme Standardı:** [MDN Web Docs HTTP Redirections](https://developer.mozilla.org/en-US/docs/Web/HTTP/Redirections) kılavuzuna göre kalıcı 301 yanıtları tarayıcılarda süresiz önbelleğe alınırken 302 Found etkin hedeflerin güvenle değiştirilmesini sağlar.

## Yönlendirmesiz Doğrudan UTM Şablonlarını Yapılandırma

[GenerateCustomQR URL Stüdyosu](/tr/url-qr-code-generator/) ile oluşturulan statik kampanya bağlantıları, açılış sayfası sabit olduğunda hiçbir ek yönlendirme sıçramasına gereksinim duymaz. Yerleşik **UTM Kampanya Oluşturucu** standart [WHATWG URL çözümleme](https://url.spec.whatwg.org/) kurallarıyla mevcut sorgu anahtarlarını ve sayfa içi `#bölüm` parçalarını bozmadan koruyarak temiz ve okunaklı bağlantılar üretir.

1. [GenerateCustomQR](/tr/) ana sayfasında varsayılan **URL** formunu açın.
2. Kısa alan adınızı veya açılış sayfanızı girin (ör. `alanadiniz.com/menu#icecekler`).
3. **UTM Kampanya Oluşturucu** bölümünü açıp **Basılı El İlanı**, **Ambalaj**, **Menü** veya **Etkinlik** şablonlarından birini seçin.
4. Kayıpsız **SVG** veya **300 DPI PDF** çıktısını [SVG vs PNG vs PDF Rehberimiz](/tr/blog/svg-vs-png-vs-pdf-qr-code-export/) ve [Statik vs Dinamik Karşılaştırmamız](/tr/blog/static-vs-dynamic-qr-codes/) doğrultusunda indirin.

> **Denso Wave Modül Yoğunluğu Kuralı:** Kısa UTM değerleri kullanmak [Denso Wave sürüm sınırları](https://www.qrcode.com/en/about/version.html) içinde QR sürümünü düşürerek basılı materyallerde kamera odaklanma hızını yükseltir.
