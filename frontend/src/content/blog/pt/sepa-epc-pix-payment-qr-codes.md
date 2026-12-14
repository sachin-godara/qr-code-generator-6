---
title: "SEPA EPC GiroCode e Pix BR Code: Guia Técnico de QR de Pagamento"
seoTitle: "SEPA EPC GiroCode e Pix BR Code (Guia QR)"
description: "Especificação técnica de QR codes estáticos de pagamento SEPA EPC BCD v002 (IBAN Mod-97) na Europa e Pix BR Code (EMVCo CRC-16) no Brasil."
pubDate: 2026-12-14
updatedDate: 2026-12-14
heroImage: "/blog/heroes/sepa-epc-pix-payment-qr-codes.webp"
heroImageAlt: "Comparação técnica entre QR codes de pagamento SEPA EPC BCD v002 europeu e Pix BR Code EMVCo brasileiro"
author: "Equipe GenerateCustomQR"
keywords: "qr code pix br code, gerador qr code pix estatico, sepa epc girocode, epc069-12, emvco pix crc16, validar cpf cnpj pix"
category: "guides"
image: "/og-blog.jpg"
imageAlt: "Especificações técnicas SEPA EPC GiroCode e Pix BR Code"
readingTime: 8
featured: false
faqs:
  - q: "Por que QR codes estáticos do Pix devem omitir a Tag 01?"
    a: "Na especificação EMVCo, a Tag 01 com valor 12 indica cobrança dinâmica de uso único. Diversos aplicativos bancários brasileiros recusam plaquinhas estáticas caso essa tag esteja presente."
  - q: "Qual é o limite máximo de bytes de um SEPA EPC GiroCode?"
    a: "Conforme o documento EPC069-12 do Conselho Europeu de Pagamentos, o texto completo BCD v002 não pode passar de 331 bytes UTF-8 e deve caber na Versão QR 13 com Nível M."
  - q: "QR codes estáticos Pix ou SEPA dependem de servidores pagos?"
    a: "Não. Os dados bancários ficam codificados diretamente na matriz ISO/IEC 18004, permitindo transferências imediatas sem taxas de intermediários ou assinaturas."
howToSteps:
  - name: "Selecione SEPA EPC ou Pix BR no Estúdio"
    text: "Acesse a aba Pagamentos dentro de Conteúdo no GenerateCustomQR e escolha SEPA EPC ou Pix BR."
  - name: "Valide dígitos verificadores automaticamente"
    text: "Digite a chave Pix (CPF/CNPJ Módulo 11, celular +55, e-mail ou EVP UUID) ou o IBAN europeu (ISO 13616 Mod-97)."
  - name: "Ajuste a correção de erro para Nível M ou H"
    text: "Mantenha Nível M (15%) ou eleve para Nível H (30%) quando inserir logotipo no centro do QR."
  - name: "Exporte em SVG vetorial ou PDF 300 DPI"
    text: "Baixe arquivos gráficos nítidos para boletos, notas, balcões de caixa e embalagens."
---

QR codes estáticos de pagamento eliminam erros de digitação em chaves Pix, CNPJs e números IBAN no varejo e em faturas comerciais. Seguir exatamente as regras binárias garante aprovação imediata pelos aplicativos bancários.

Dois padrões abertos dominam pagamentos bancários diretos: o **Pix BR Code** brasileiro e o **SEPA EPC GiroCode** europeu.

## Arquitetura Europeia SEPA EPC GiroCode (EPC069-12 v002)

Bancos europeus processam transferências SEPA instantâneas pelo padrão posicional **BCD v002** publicado em [EPC069-12 do European Payments Council](https://www.europeanpaymentscouncil.eu/document-library/guidance-documents/quick-response-code-guidelines-enable-data-capture-initiation). Todo código válido confere a conta via cálculo [ISO 13616 IBAN Mod-97](https://www.iso.org/standard/81090.html), preserva linhas em branco intermediárias obrigatórias e respeita o limite estrito de 331 bytes UTF-8.

> **Limite Físico EPC069-12:** Pelas [diretrizes oficiais EPC069-12](https://www.europeanpaymentscouncil.eu/document-library/guidance-documents/quick-response-code-guidelines-enable-data-capture-initiation), a carga deve caber até a Versão QR 13 no Nível de Correção M (15%) utilizando codificação UTF-8 na Linha 3 (`1`).

| Linha | Campo EPC | Regra de Formatação | Exemplo |
| :--- | :--- | :--- | :--- |
| **1–4** | Cabeçalho | `BCD` / `002` / `1` (UTF-8) / `SCT` | `BCD\n002\n1\nSCT` |
| **5** | BIC | Opcional no EEE (`8` ou `11` caracteres; manter linha vazia) | `CGDIPTPL` |
| **6–7** | Titular e IBAN | Máx. `70` caracteres + IBAN válido [ISO 13616](https://www.iso.org/standard/81090.html) | `PT50000201231234567890154` |
| **8–11** | EUR / Propósito / Ref | `EUR0.01..999999999.99`, ref RF OU texto (`<=140`) | `EUR42.50` |

## Padrão Brasileiro Pix Static BR Code (BCB EMVCo MPM)

Plaquinhas Pix seguem o formato TLV definido pela [especificação EMVCo Merchant-Presented](https://www.emvco.com/emv-technologies/qrcode/) junto ao [Manual de Iniciação Pix do Banco Central do Brasil](https://www.bcb.gov.br/estabilidadefinanceira/pix). Códigos estáticos reutilizáveis omitem a Tag `01`, inserem `br.gov.bcb.pix` na Tag `26`, validam CPF/CNPJ em Módulo 11 e encerram com **CRC-16/CCITT-FALSE** calculado até `6304`.

> **Normalização ASCII do Banco Central:** Conforme o [Manual BR Code do Banco Central](https://www.bcb.gov.br/estabilidadefinanceira/pix), nome comercial (`<=25` chars) e cidade (`<=15` chars) removem acentos para ASCII puro antes do cálculo TLV, e chaves EVP exigem UUID em letras minúsculas.

```text
000201 26300014br.gov.bcb.pix010812345678 52040000 5303986 5802BR 5910LOJA TESTE 6009SAO PAULO 62070503*** 6304XXXX
```

## Erros Binários Que Fazem Bancos Rejeitarem QR Codes

Aplicativos financeiros aplicam validações rigorosas alinhadas à norma [ISO/IEC 18004](https://www.iso.org/standard/83389.html) antes de autorizar transferências bancárias. Calcular IBAN Mod-97 sem BigInt, remover quebras de linha vazias no BCD, medir caracteres acentuados como um byte ou incluir Tag `01` dinâmica causa falha imediata no leitor.

<div class="blog-flow-grid">
  <div class="blog-flow-card">
    <div class="blog-flow-header">
      <span class="blog-flow-step">1</span>
      <p class="blog-flow-title font-bold">IBAN Mod-97 BigInt</p>
    </div>
    <p class="blog-flow-desc">Valida IBANs de 34 dígitos sem estourar inteiros padrão de 53 bits em JavaScript.</p>
  </div>
  <div class="blog-flow-card">
    <div class="blog-flow-header">
      <span class="blog-flow-step">2</span>
      <p class="blog-flow-title font-bold">Dígitos Módulo 11</p>
    </div>
    <p class="blog-flow-desc">Impede impressão de placas comerciais com CPF ou CNPJ digitados incorretamente.</p>
  </div>
  <div class="blog-flow-card highlight">
    <div class="blog-flow-header">
      <span class="blog-flow-step">3</span>
      <p class="blog-flow-title font-bold">Checksum CRC-16</p>
    </div>
    <p class="blog-flow-desc">Aplica o polinômio <code>0x1021</code> sobre bytes UTF-8 incluindo o campo final <code>6304</code>.</p>
  </div>
</div>

## Criando e Validando QR Codes SEPA e Pix no Navegador

Lojistas e departamentos financeiros geram códigos verificados dentro do [Estúdio GenerateCustomQR](/pt/free-qr-code-generator/) e validam imagens finais diretamente pelo [Leitor de QR Code no navegador](/pt/escanear-qr-code/). Seguir o [contraste WCAG 2.2 AA 4.5:1](https://www.w3.org/TR/WCAG22/#contrast-minimum) e a [margem tranquila Denso Wave](https://www.qrcode.com/en/about/standards.html) assegura leitura instantânea em balcões iluminados.

> **Checklist Pré-Impressão:** Antes de imprimir displays em acrílico ou notas em massa, leia o arquivo exportado com dois aplicativos bancários distintos e confirme chave, cidade e valor na tela de pagamento.
