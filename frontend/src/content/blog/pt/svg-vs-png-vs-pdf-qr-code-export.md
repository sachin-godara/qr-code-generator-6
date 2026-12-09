---
title: "SVG vs PNG vs PDF para QR Codes — Guia de Exportação para Gráfica e Web (2026)"
description: "Descubra quando exportar códigos QR em SVG, PNG ou PDF. Entenda a escala vetorial, os 300 DPI para impressão e como evitar imagens borradas."
pubDate: 2026-08-25
updatedDate: 2026-12-08
heroImage: "/blog/heroes/svg-vs-png-vs-pdf-qr-code-export.webp"
heroImageAlt: "Diagrama comparativo dos formatos de exportação de QR code SVG vetorial, PNG raster e PDF para impressão em 300 DPI"
author: "Equipe GenerateCustomQR"
keywords: "svg vs png qr code, formatos exportar qr code, baixar qr code vetor, qr code pdf grafica, qr code alta resolucao"
category: "comparisons"
readingTime: 6
featured: false
faqs:
  - q: "Qual o melhor formato para imprimir um QR code?"
    a: "Formatos vetoriais como SVG e PDF são os melhores para impressão. Diferente de imagens em PNG ou JPG, arquivos vetoriais não perdem qualidade ao serem ampliados e garantem nitidez perfeita a mais de 300 DPI."
  - q: "Quando devo usar PNG para um QR code?"
    a: "PNG é ideal para telas digitais, sites, assinaturas de e-mail e redes sociais, onde o tamanho do arquivo precisa ser leve e as dimensões são fixas."
  - q: "O formato SVG funciona no Illustrator e Canva?"
    a: "Sim. O padrão SVG é aceito nativamente no Adobe Illustrator, Photoshop, InDesign, Canva e Figma, permitindo editar cores e incorporar em qualquer layout."
howToSteps:
  - name: "Defina o meio de aplicação"
    text: "Decida se o QR code será impresso fisicamente (embalagens, cartões, placas) ou exibido em telas digitais."
  - name: "Escolha SVG ou PDF para impressão"
    text: "Exporte em formato vetorial para manter traços perfeitos e compatibilidade gráfica."
  - name: "Escolha PNG para uso digital"
    text: "Baixe em PNG de alta resolução com fundo transparente para páginas web e apresentações."
---

Escolher o formato de exportação errado pode arruinar uma tiragem gráfica inteira. Se você enviar uma imagem rasterizada de baixa resolução (como um JPG de 72 DPI) para uma gráfica comercial, os módulos sairão embaçados e as câmeras não conseguirão escanear o código.

Neste guia comparamos **SVG, PNG e PDF** para que você sempre escolha o formato ideal para cada aplicação.

---

## Comparativo Rápido: SVG vs PNG vs PDF

Os formatos de exportação de QR code diferem em escala matemática, resolução gráfica e renderização digital sob a norma [ISO/IEC 18004](https://www.iso.org/standard/83389.html). Formatos vetoriais como [W3C SVG 2](https://www.w3.org/TR/SVG2/) e [PDF ISO 32000-2](https://www.iso.org/standard/75839.html) mantêm bordas nítidas acima de 300 DPI em qualquer dimensão, enquanto bitmaps [W3C PNG](https://www.w3.org/TR/png-3/) atendem telas com pixels fixos.

| Recurso | SVG (Vetor) | PNG (Pixels) | PDF (Vetor) |
| :--- | :--- | :--- | :--- |
| **Tipo de Arquivo** | Vetor Matemático | Imagem Raster | Documento Vetorial |
| **Escalabilidade** | Infinita (Sem perda) | Perde qualidade ao ampliar | Infinita (Sem perda) |
| **Ideal Para** | Design Gráfico, Embalagens | Web, E-mails, Redes Sociais | Impressão Profissional |
| **Fundo Transparente** | Sim | Sim | Sim |
| **Resolução Gráfica** | Perfeita (300+ DPI) | Limitada por pixels | Perfeita (300+ DPI) |

> "A norma ISO/IEC 18004 exige uma zona de silêncio com largura mínima de quatro módulos em todos os quatro lados do símbolo QR para evitar interferências gráficas na leitura." — [Padrões QR da Denso Wave](https://www.qrcode.com/en/about/standards.html)

---

## 1. SVG (Scalable Vector Graphics) — A Escolha dos Designers

Arquivos [W3C SVG 2](https://www.w3.org/TR/SVG2/) definem módulos de QR code por coordenadas vetoriais XML matemáticas em vez de pixels estáticos. Designers ampliam traçados SVG desde etiquetas de 10 mm até outdoors de 10 metros sem pixelização, mantendo arquivos leves abaixo de 10 KB para carregamento imediato.

<div class="blog-flow-grid">
  <div class="blog-flow-card highlight">
    <div class="blog-flow-header">
      <span class="blog-flow-step">1</span>
      <p class="blog-flow-title font-bold">Escala Infinita</p>
    </div>
    <p class="blog-flow-desc">Amplie desde um adesivo de 1 cm até um outdoor de 10 metros sem qualquer perda de nitidez.</p>
  </div>
  <div class="blog-flow-card">
    <div class="blog-flow-header">
      <span class="blog-flow-step">2</span>
      <p class="blog-flow-title font-bold">Edição Profissional</p>
    </div>
    <p class="blog-flow-desc">Abra e edite traçados diretamente no Illustrator, InDesign, Canva e Figma.</p>
  </div>
  <div class="blog-flow-card">
    <div class="blog-flow-header">
      <span class="blog-flow-step">3</span>
      <p class="blog-flow-title font-bold">Super Leve</p>
    </div>
    <p class="blog-flow-desc">Arquivos com menos de 10 KB para carregamento imediato em qualquer sistema.</p>
  </div>
</div>

> "O padrão SVG define gráficos vetoriais em XML para que formas, caminhos e contornos escalem perfeitamente em qualquer resolução sem perda por amostragem." — [Especificação W3C SVG 2](https://www.w3.org/TR/SVG2/)

---

## 2. PNG (Portable Network Graphics) — O Padrão para Telas e Web

O formato [W3C PNG](https://www.w3.org/TR/png-3/) salva imagens rasterizadas sem perdas como uma matriz exata de pixels com suporte completo a transparência alfa. Exportar QR codes em 1024×1024 pixels ou superior garante nitidez absoluta em banners web, apresentações de slides e assinaturas de e-mail sem borrões.

- **Melhor Aplicação:** Banners de sites, apresentações de slides, assinaturas de e-mail e aplicativos móveis.
- **Limitação:** Não pode ser ampliado além das dimensões originais sem perder nitidez.

---

## 3. PDF (Portable Document Format) — O Padrão para Gráficas

O formato [PDF ISO 32000-2](https://www.iso.org/standard/75839.html) encapsula geometria vetorial limpa dentro de um arquivo padronizado pronto para impressão. Gráficas comerciais e fabricantes de embalagens utilizam arquivos PDF para preservar dimensões exatas em milímetros, limites precisos de módulos e perfis de cor consistentes sem alterações acidentais na pré-impressão.

- **Melhor Aplicação:** Envio direto para gráficas, estúdios de comunicação visual e fabricantes de embalagens.
- **Vantagem:** Mantém as dimensões exatas em milímetros, eliminando erros de proporção na pré-impressão.

> "A norma ISO 32000-2 especifica o formato PDF para preservar a geometria exata da página e a fidelidade visual independentemente do software ou impressora." — [Visão Geral ISO 32000-2](https://www.iso.org/standard/75839.html)

---

## 4. Vetores Puros vs. Containers de Alta Resolução a 300 DPI

O estilo visual do QR code define se o arquivo exportado contém caminhos XML editáveis ou artes incorporadas em 300 DPI. Códigos quadrados clássicos geram elementos `<path>` matemáticos puros, enquanto gradientes, sombras e logotipos renderizam camadas suavizadas em 300 DPI dentro de SVG e PDF conforme a [Denso Wave](https://www.qrcode.com/en/about/standards.html).

- **QR Codes Padrão (Vetores Puros `<path>`):** Na geração de QR codes clássicos monocromáticos com pontos quadrados, o SVG gera caminhos matemáticos puros em XML (`<path>`). Eles podem ser ampliados infinitamente até o tamanho de outdoors sem perda de nitidez e permitem edição direta de nós no Illustrator ou Figma.
- **QR Codes Personalizados (Containers a 300 DPI de Alta Fidelidade):** Ao utilizar opções visuais avançadas (como pontos arredondados, olhos estilizados, gradientes de cor, sombras ou logotipos centrais), os motores de renderização criam artes com suavização a **300 DPI de alta resolução** dentro de containers SVG (`<image>`) e PDF. Isso garante que efeitos de degradê e curvas orgânicas sejam impressos com máxima fidelidade e leitura óptica perfeita em smartphones.

---

## Matriz de Decisão: Qual Formato Escolher?

Equipes de produção escolhem formatos de exportação equilibrando fluxos de impressão física contra telas de pixels fixos e o contraste mínimo de 4.5:1 da [W3C WCAG 2.2](https://www.w3.org/TR/WCAG22/#contrast-minimum). Selecionar SVG para ferramentas vetoriais, PDF para gráficas comerciais e PNG de 1024 px para web evita reimpressões caras.

<div class="blog-checklist-grid">
  <div class="blog-checklist-card do">
    <div class="blog-checklist-header">
      <svg class="blog-icon icon-check" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="m9 12 2 2 4-4"/></svg>
      Escolhas Recomendadas (Fazer)
    </div>
    <ul class="blog-checklist-list">
      <li class="blog-checklist-item">
        <svg class="blog-icon icon-check" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>
        Use <strong>SVG</strong> para layouts no Figma, Illustrator ou Canva
      </li>
      <li class="blog-checklist-item">
        <svg class="blog-icon icon-check" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>
        Use <strong>PDF</strong> para enviar a arte diretamente à gráfica
      </li>
      <li class="blog-checklist-item">
        <svg class="blog-icon icon-check" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>
        Use <strong>PNG</strong> (1024×1024px ou mais) para sites e apresentações
      </li>
    </ul>
  </div>

  <div class="blog-checklist-card dont">
    <div class="blog-checklist-header">
      <svg class="blog-icon icon-cross" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="m15 9-6 6"/><path d="m9 9 6 6"/></svg>
      Erros Comuns (Don't)
    </div>
    <ul class="blog-checklist-list">
      <li class="blog-checklist-item">
        <svg class="blog-icon icon-cross" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>
        Nunca envie imagens JPG de 72 DPI para impressão gráfica
      </li>
      <li class="blog-checklist-item">
        <svg class="blog-icon icon-cross" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>
        Não estique imagens PNG pequenas em cartazes grandes
      </li>
      <li class="blog-checklist-item">
        <svg class="blog-icon icon-cross" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>
        Não corte a margem de segurança branca (quiet zone) ao exportar
      </li>
    </ul>
  </div>
</div>

---

## Baixe seu QR Code Vetorial Grátis

GenerateCustomQR exporta códigos QR prontos para gráfica em SVG, PDF e PNG de alta resolução com zona de silêncio obrigatória de 4 módulos ([ISO/IEC 18004](https://www.qrcode.com/en/about/standards.html)) e contraste 4.5:1 ([W3C WCAG 2.2](https://www.w3.org/TR/WCAG22/#contrast-minimum)). Acesse o [gerador de QR Code grátis](/pt/free-qr-code-generator/) no **[GenerateCustomQR](/pt/)** e confira nosso [guia de design para impressão](/pt/blog/qr-code-design-best-practices-for-print/) e [guia de tamanhos](/pt/blog/qr-code-size-guide/).
