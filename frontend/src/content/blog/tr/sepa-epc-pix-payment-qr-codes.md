---
title: "SEPA EPC GiroCode ve Pix BR Code: Ödeme QR Standartları Rehberi"
seoTitle: "SEPA EPC GiroCode ve Pix BR Code QR Rehberi"
description: "Avrupa SEPA EPC BCD v002 GiroCode (IBAN Mod-97) ve Brezilya Pix statik BR Code (EMVCo CRC-16) ödeme QR standartlarının teknik incelemesi."
pubDate: 2026-12-14
updatedDate: 2026-12-14
heroImage: "/blog/heroes/sepa-epc-pix-payment-qr-codes.webp"
heroImageAlt: "Avrupa SEPA EPC BCD v002 GiroCode ile Brezilya Pix BR Code EMVCo ödeme QR kodlarının teknik karşılaştırması"
author: "GenerateCustomQR Ekibi"
keywords: "sepa epc qr kod, girocode olusturucu, pix br code qr, epc069-12, emvco pix crc16, iban mod-97 dogrulama"
category: "guides"
image: "/og-blog.jpg"
imageAlt: "SEPA EPC GiroCode ve Pix BR Code teknik standartları"
readingTime: 8
featured: false
faqs:
  - q: "SEPA EPC GiroCode için azami bayt sınırı nedir?"
    a: "Avrupa Ödemeler Konseyi EPC069-12 standardına göre tüm BCD v002 içeriği en fazla 331 UTF-8 baytı olmalı ve QR Sürüm 13 içinde M Hata Düzeltme düzeyinde kodlanmalıdır."
  - q: "Tekrar kullanılabilen statik Pix kodlarında Tag 01 neden atlanır?"
    a: "EMVCo Tag 01 (değer 12) tek kullanımlık dinamik işlemleri belirtir. Pek çok Brezilya bankacılık uygulaması bu etiketi taşıyan statik kasa QR kodlarını reddeder."
  - q: "SEPA EPC veya Pix statik kodları aracı komisyon gerektirir mi?"
    a: "Hayır. Her iki standart da banka havale talimatlarını doğrudan ISO/IEC 18004 matrisine gömer ve üçüncü taraf abonelik ya da yönlendirme sunucusu olmadan çalışır."
howToSteps:
  - name: "QR Stüdyo içinde SEPA EPC veya Pix BR seçin"
    text: "GenerateCustomQR İçerik sekmesinde Ödemeler bölümünü açıp Avrupa IBAN tahsilatı için SEPA EPC veya Brezilya için Pix BR seçin."
  - name: "Kontrol basamaklarını ve sınırları doğrulayın"
    text: "IBAN numaranızı (ISO 13616 Mod-97 ile anında denetlenir) veya Pix anahtarınızı (Mod-11 CPF/CNPJ, +55 telefon, e-posta, UUID) girin."
  - name: "Hata Düzeltme Seviyesi M veya H belirleyin"
    text: "EPC069-12 uyumu için Seviye M (%15) kullanın veya merkez logo ekliyorsanız Seviye H (%30) seçin."
  - name: "Vektörel SVG veya 300 DPI PDF indirin"
    text: "Matbaa faturaları, kasa stantları ve ambalaj fişleri için net vektör dosyaları dışa aktarın."
---

Statik ödeme QR kodları fatura, restoran hesabı ve kasa stantlarında uzun IBAN ile vergi numaralarını elle yazma hatalarını ortadan kaldırır. İkili veri kurallarına tam uyum sağlamak gerçek bankacılık uygulamalarının kodu anında tanımasını garanti eder.

Küresel bankacılıkta iki açık statik ödeme standardı öne çıkar: Avrupa’da **SEPA EPC GiroCode** ve Brezilya’da **Pix BR Code**.

## Avrupa SEPA EPC GiroCode (EPC069-12 v002) Standardı

Avrupa bankacılık uygulamaları temassız SEPA havale işlemlerini [Avrupa Ödemeler Konseyi EPC069-12](https://www.europeanpaymentscouncil.eu/document-library/guidance-documents/quick-response-code-guidelines-enable-data-capture-initiation) tarafından yayımlanan standart 12 satırlı **BCD v002** metin biçimiyle çözer. Geçerli her ödeme kodu [ISO 13616 IBAN Mod-97](https://www.iso.org/standard/81090.html) denetimini eksiksiz geçer, isteğe bağlı boş ara satır konumlarını korur ve 331 UTF-8 bayt sınırını kesinlikle aşmaz.

> **EPC069-12 Sürüm ve Bayt Kuralı:** [Avrupa Ödemeler Konseyi yönergeleri](https://www.europeanpaymentscouncil.eu/document-library/guidance-documents/quick-response-code-guidelines-enable-data-capture-initiation), kodun Seviye M (%15) hata düzeltme ve zorunlu UTF-8 (`1`) kodlamasıyla en fazla QR Sürüm 13 içine sığmasını zorunlu kılar.

| Satır | EPC Alanı | Biçim Kuralı | Örnek |
| :--- | :--- | :--- | :--- |
| **1–4** | Üst Bilgi | `BCD` / `002` / `1` (UTF-8) / `SCT` | `BCD\n002\n1\nSCT` |
| **5** | BIC | AEA içinde isteğe bağlı (`8` veya `11` hane; boş satır korunur) | `COBADEFFXXX` |
| **6–7** | Alıcı ve IBAN | En fazla `70` karakter + [ISO 13616](https://www.iso.org/standard/81090.html) IBAN | `DE89370400440532013000` |
| **8–11** | EUR / Amaç / Ref | `EUR0.01..999999999.99`, RF ref VEYA metin (`<=140`) | `EUR42.50` |

## Brezilya Pix Statik BR Code (BCB EMVCo MPM) Mimarisi

Brezilya Pix ödeme etiketleri [EMVCo Satıcı Sunumlu QR Özelliği](https://www.emvco.com/emv-technologies/qrcode/) ve [Brezilya Merkez Bankası BR Code Kılavuzu](https://www.bcb.gov.br/estabilidadefinanceira/pix) ile tanımlanan TLV etiketlerini kullanır. Tekrar kullanılabilir statik kodlar Tag `01` alanını atlar, Tag `26` içine `br.gov.bcb.pix` yazar, Mod-11 CPF/CNPJ doğrular ve `6304` dahil **CRC-16/CCITT-FALSE** ile biter.

> **BCB ASCII Normalizasyonu:** [Brezilya Merkez Bankası Pix kılavuzu](https://www.bcb.gov.br/estabilidadefinanceira/pix) uyarınca işletme adı (`<=25`) ve şehir (`<=15`) alanlarındaki aksanlı harfler iki haneli TLV uzunluğu hesaplanmadan önce saf ASCII’ye dönüştürülür; EVP anahtarları küçük harfli UUID olmalıdır.

```text
000201 26300014br.gov.bcb.pix010812345678 52040000 5303986 5802BR 5910LOJA TESTE 6009SAO PAULO 62070503*** 6304XXXX
```

## Bankacılık Uygulamalarının Reddettiği Kodlama Hataları

Bankacılık uygulamaları [ISO/IEC 18004](https://www.iso.org/standard/83389.html) ve ulusal takas kurallarına göre ödeme onay ekranını açmadan önce katı ikili denetimler yürütür. IBAN Mod-97 işleminde 53-bit taşması, BCD boş ara satırlarının silinmesi, çok baytlı harflerin tek bayt sayılması veya dinamik `010212` etiketi eklenmesi anında redde yol açar.

<div class="blog-flow-grid">
  <div class="blog-flow-card">
    <div class="blog-flow-header">
      <span class="blog-flow-step">1</span>
      <p class="blog-flow-title font-bold">BigInt IBAN Mod-97</p>
    </div>
    <p class="blog-flow-desc">34 haneye kadar IBAN numaralarını tarayıcıda tamsayı taşması olmadan doğrular.</p>
  </div>
  <div class="blog-flow-card">
    <div class="blog-flow-header">
      <span class="blog-flow-step">2</span>
      <p class="blog-flow-title font-bold">Mod-11 Vergi Anahtarı</p>
    </div>
    <p class="blog-flow-desc">Baskı öncesi hatalı yazılmış 11 haneli CPF veya 14 haneli CNPJ anahtarlarını yakalar.</p>
  </div>
  <div class="blog-flow-card highlight">
    <div class="blog-flow-header">
      <span class="blog-flow-step">3</span>
      <p class="blog-flow-title font-bold">CRC-16 Sağlaması</p>
    </div>
    <p class="blog-flow-desc"><code>6304</code> son eki dahil tüm UTF-8 baytları üzerinde <code>0x1021</code> polinomunu hesaplar.</p>
  </div>
</div>

## SEPA ve Pix Kodlarını Tarayıcıda Oluşturma ve Denetleme

Finans ekipleri doğrulanmış ödeme matrislerini doğrudan [GenerateCustomQR Stüdyosu](/tr/free-qr-code-generator/) içinde ücretsiz üretip indirilen PNG görsellerini hemen tarayıcı tabanlı yerel [QR Okuyucu aracı](/tr/qr-kod-okuyucu/) ile güvenle çözebilir. [WCAG 2.2 AA 4.5:1 kontrast](https://www.w3.org/TR/WCAG22/#contrast-minimum) ve [Denso Wave sessiz bölge kuralları](https://www.qrcode.com/en/about/standards.html) her baskılı ve mat faturada anında okuma sağlar.

> **Baskı Öncesi Çapraz Denetim:** Toplu fatura basımından önce dışa aktarılan PDF dosyalarını mutlaka iki ayrı bankacılık uygulamasıyla ve [yerel tarayıcı okuyucumuzla](/tr/qr-kod-okuyucu/) tarayarak tutar ve alıcı bilgisini doğrulayın.
