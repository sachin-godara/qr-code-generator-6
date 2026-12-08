---
title: "O que é Quishing? Como Identificar e Evitar Golpes com QR Code (Guia 2026)"
seoTitle: "O que é Quishing? Guia de Proteção contra Golpes"
description: "Guia completo 2026 sobre Quishing (phishing via QR code). Saiba como criminosos burlam filtros de e-mail, roubam tokens MFA e como proteger sua empresa."
pubDate: 2026-08-25
author: "Equipe de Pesquisa em Segurança GenerateCustomQR"
keywords: "o que e quishing, golpe do qr code, seguranca qr code, como evitar quishing, protecao quishing empresas"
category: "industry"
readingTime: 10
featured: true
faqs:
  - q: "O que é quishing?"
    a: "Quishing (união de 'QR' e 'Phishing') é um ataque cibernético de engenharia social no qual códigos de barras 2D substituem links de texto convencionais para burlar filtros de segurança de e-mail (SEGs) e capturar credenciais corporativas."
  - q: "Por que o quishing é mais perigoso que o phishing tradicional?"
    a: "Porque força o usuário a migrar de um computador corporativo protegido para um smartphone pessoal sem antivírus. Além disso, sistemas de e-mail não conseguem inspecionar links embutidos dentro de imagens ópticas."
  - q: "Um QR code pode invadir meu celular apenas ao ser escaneado?"
    a: "O escaneamento em si apenas lê o texto ou URL. No entanto, ao abrir a página, o navegador pode executar vulnerabilidades, baixar malwares ou solicitar senhas em páginas falsas."
  - q: "Como saber se um QR code é seguro antes de abrir?"
    a: "Examine o suporte físico para verificar se não há adesivos colados por cima. Na tela da câmera, confirme o domínio antes de clicar."
  - q: "Como empresas devem se defender do quishing?"
    a: "Adotando filtros de e-mail com visão computacional e OCR, exigindo chaves físicas FIDO2 (YubiKeys) e implementando proteção DNS em celulares."
  - q: "QR codes estáticos são mais seguros que dinâmicos?"
    a: "Sim. QR codes estáticos gravam os dados diretamente no desenho sem servidores intermediários. Códigos dinâmicos passam por servidores de terceiros que podem ser hackeados."
howToSteps:
  - name: "Analise o suporte físico"
    text: "Verifique se o QR code é um adesivo colado sobre a placa original em parquímetros ou cardápios."
  - name: "Confira o link antes de clicar"
    text: "Não clique sem olhar. Certifique-se de que o domínio pertence à empresa oficial e usa HTTPS."
  - name: "Adote chaves FIDO2"
    text: "Utilize chaves físicas como YubiKeys para impedir o roubo de senhas corporativas."
  - name: "Escaneie com ferramentas privadas"
    text: "Use o leitor do GenerateCustomQR para inspecionar os links sem executar códigos maliciosos."
---

Com a presença maciça dos códigos QR no comércio, hotelaria e escritórios, os cibercriminosos transformaram essa tecnologia em uma das principais ameaças digitais da década: o **Quishing** (phishing via QR code).

Ao contrário do phishing clássico por e-mail, o quishing mascara os links criminosos dentro de imagens de códigos 2D. Essa técnica burla os filtros de segurança corporativos convencionais e facilita invasões a redes empresariais.

---

## Por Que o Quishing Contorna Defesas Tradicionais

Quatro fatores técnicos explicam por que golpes com QR codes superam filtros comuns de e-mail:

| Fator de Risco | Phishing Clássico por Link | Ataque Quishing Óptico | Defesa Técnica |
|---|---|---|---|
| **Inspeção de E-mail** | Gateways analisam texto de URLs e links HTML | O link vai embutido em imagens PNG ou PDFs | Decodificação óptica e OCR nos filtros de e-mail |
| **Dispositivo Alvo** | Computador corporativo protegido com EDR | Celular pessoal sem controle de segurança da empresa | Filtragem DNS via MDM e chaves físicas FIDO2 |
| **Verificação Visual** | Usuário confere o link ao passar o mouse | O olho humano não consegue decifrar módulos QR | Validar sempre o domínio exibido pela câmera antes de tocar |
| **Persistência Física** | Campanhas digitais passageiras | Adesivos falsos colados em parquímetros ou placas | Conferir fisicamente sinais de adesivo sobreposto |

A força psicológica do quishing está na combinação de confiança visual e troca para o celular pessoal fora da rede corporativa.

---

## Anatomia do Quishing: A Cadeia de Ataque em 4 Fases

O quishing aproveita a transição do computador corporativo seguro para o celular pessoal desprotegido:

<div class="blog-threat-container">
  <div class="blog-threat-header">
    <span class="material-symbols-outlined text-[18px]">security_update_warning</span>
    Cadeia de Ataque do Quishing em 4 Fases
  </div>
  <div class="blog-threat-flow">
    <div class="blog-threat-card">
      <span class="blog-threat-tag">Fase 1: Envio</span>
      <p class="blog-threat-title">Anexo com Imagem QR</p>
      <p class="blog-threat-desc">O criminoso envia PDF ou imagem fingindo ser do RH ou aviso de 'Atualização de MFA no Microsoft 365'.</p>
    </div>
    <div class="blog-threat-card">
      <span class="blog-threat-tag">Fase 2: Migração</span>
      <p class="blog-threat-title">Leitura no Celular</p>
      <p class="blog-threat-desc">O funcionário escaneia com o smartphone pessoal, saindo da VPN e da proteção corporativa.</p>
    </div>
    <div class="blog-threat-card">
      <span class="blog-threat-tag">Fase 3: Engano</span>
      <p class="blog-threat-title">Página Clonada</p>
      <p class="blog-threat-desc">O celular carrega uma réplica exata do Microsoft Entra ID, Okta ou Google Workspace.</p>
    </div>
    <div class="blog-threat-card">
      <span class="blog-threat-tag">Fase 4: Invasão</span>
      <p class="blog-threat-title">Sequestro de Sessão</p>
      <p class="blog-threat-desc">O invasor rouba usuário, senha e tokens de MFA em tempo real para acessar os sistemas internos.</p>
    </div>
  </div>
</div>

---

## Por Que Firewalls e Filtros de E-mail (SEGs) Falham

Filtros de e-mail tradicionais analisam textos e links. Ao encontrar um link comum, verificam a reputação do domínio em listas de bloqueio.

O quishing anula essa proteção:

1. **Zero Links de Texto:** A mensagem contém apenas texto simples e uma imagem. Para o filtro, não há link para analisar.
2. **Redirecionamentos Posteriores:** A página inicial fica hospedada em serviços conhecidos (como SharePoint ou Google Docs) e só redireciona para o golpe horas depois.
3. **Evasão de OCR:** Pequenos gradientes visuais confundem filtros automáticos, mas são lidos perfeitamente pelas câmeras dos celulares.

---

## Os 4 Principais Vetores de Quishing

### 1. E-mails Falsos de Recadastramento de Autenticação (MFA)
Mensagens simulando o suporte de TI exigindo atualização de segurança sob pena de bloqueio da conta em 24 horas.

### 2. Adesivos em Totens Públicos e Parquímetros
Golpistas colam adesivos próprios por cima dos códigos de pagamento oficiais em estacionamentos e totens de recarga elétrica.

### 3. Cardápios Manipulados em Bares e Restaurantes
Substituição de códigos de mesa por adesivos que solicitam dados bancários ou download de aplicativos com vírus.

### 4. Redes Wi-Fi Falsas via QR Code
Códigos espalhados em eventos promovendo "Wi-Fi Grátis" que conectam a roteadores configurados para interceptar dados.

---

## Cenários Típicos e Mecânica do Golpe

### Cenário 1: Alertas Urgentes de RH ou Autenticação em Anexo PDF
Golpistas enviam PDFs com QR codes simulando expiração de MFA ou avisos internos. Ao escanear no celular, o usuário cai em um proxy reverso (AiTM) idêntico ao portal corporativo, capturando senha e cookie de sessão caso chaves FIDO2/WebAuthn não sejam exigidas.

### Cenário 2: Adesivos Falsos em Parquímetros e Placas de Pagamento
Criminosos aplicam adesivos maliciosos diretamente sobre QR codes legítimos em estacionamentos ou pontos de venda. O motorista é redirecionado a páginas falsas solicitando dados de cartão fora do domínio oficial do serviço.

---

## Estrutura de Links Fraudulentos

<div class="blog-endpoint-box">
  <span class="blog-endpoint-tag">Domínio Falso (Typosquatting)</span>
  <span class="blog-endpoint-url">https://login.micros0ft-online-security.com/mfa/auth-session</span>
</div>

<div class="blog-endpoint-box">
  <span class="blog-endpoint-tag">Redirecionamento Aberto</span>
  <span class="blog-endpoint-url">https://www.google.com/url?q=https://portal-phishing-interno.ru</span>
</div>

<div class="blog-endpoint-box">
  <span class="blog-endpoint-tag">Payload Data URI</span>
  <span class="blog-endpoint-url">data:text/html;base64,PHNjcmlwdD53aW5kb3cubG9jYXRpb249...</span>
</div>

---

## Plano de Defesa Corporativa: 4 Camadas de Proteção

<div class="blog-flow-grid">
  <div class="blog-flow-card">
    <div class="blog-flow-header">
      <span class="blog-flow-step">1</span>
      <p class="blog-flow-title font-bold">Visão Computacional</p>
    </div>
    <p class="blog-flow-desc">Filtros de e-mail com IA que extraem códigos QR e analisam os links em ambientes isolados.</p>
  </div>
  <div class="blog-flow-card">
    <div class="blog-flow-header">
      <span class="blog-flow-step">2</span>
      <p class="blog-flow-title font-bold">Chaves FIDO2</p>
    </div>
    <p class="blog-flow-desc">Chaves físicas YubiKey vinculam o login ao domínio real, impedindo roubo de credenciais.</p>
  </div>
  <div class="blog-flow-card">
    <div class="blog-flow-header">
      <span class="blog-flow-step">3</span>
      <p class="blog-flow-title font-bold">Proteção Mobile (MDM)</p>
    </div>
    <p class="blog-flow-desc">Gerenciamento com filtragem DNS ativa em todos os celulares corporativos.</p>
  </div>
  <div class="blog-flow-card highlight">
    <div class="blog-flow-header">
      <span class="blog-flow-step">4</span>
      <p class="blog-flow-title font-bold">Treinamentos Práticos</p>
    </div>
    <p class="blog-flow-desc">Simulações periódicas de ataques de quishing com os colaboradores da empresa.</p>
  </div>
</div>

---

## Checklist de Segurança para Usuários e Colaboradores

<div class="blog-checklist-grid">
  <div class="blog-checklist-card do">
    <div class="blog-checklist-header">
      <span class="material-symbols-outlined icon-check">verified_user</span>
      Hábitos Obrigatórios (Fazer)
    </div>
    <ul class="blog-checklist-list">
      <li class="blog-checklist-item">
        <span class="material-symbols-outlined icon-check text-[18px]">check</span>
        Sempre confirme o domínio completo na tela da câmera antes de abrir o link
      </li>
      <li class="blog-checklist-item">
        <span class="material-symbols-outlined icon-check text-[18px]">check</span>
        Toque fisicamente nas placas para checar se há adesivos sobrepostos
      </li>
      <li class="blog-checklist-item">
        <span class="material-symbols-outlined icon-check text-[18px]">check</span>
        Acesse bancos e sistemas de trabalho diretamente pelos favoritos
      </li>
      <li class="blog-checklist-item">
        <span class="material-symbols-outlined icon-check text-[18px]">check</span>
        Verifique códigos suspeitos com um leitor privado local antes de abrir links
      </li>
    </ul>
  </div>

  <div class="blog-checklist-card dont">
    <div class="blog-checklist-header">
      <span class="material-symbols-outlined icon-cross">dangerous</span>
      Erros Críticos (Don't)
    </div>
    <ul class="blog-checklist-list">
      <li class="blog-checklist-item">
        <span class="material-symbols-outlined icon-cross text-[18px]">close</span>
        Nunca digite senhas de trabalho em páginas abertas por QR code de e-mail
      </li>
      <li class="blog-checklist-item">
        <span class="material-symbols-outlined icon-cross text-[18px]">close</span>
        Não aprove notificações de autenticador que você não solicitou
      </li>
      <li class="blog-checklist-item">
        <span class="material-symbols-outlined icon-cross text-[18px]">close</span>
        Evite aplicativos de scanner não oficiais repletos de anúncios
      </li>
      <li class="blog-checklist-item">
        <span class="material-symbols-outlined icon-cross text-[18px]">close</span>
        Não utilize redirecionadores dinâmicos vulneráveis a sequestro
      </li>
    </ul>
  </div>
</div>

---

## Por Que QR Codes Estáticos Diretos são Mais Seguros

Riscos corporativos também surgem quando empresas dependem de redirecionadores dinâmicos de terceiros. Se a plataforma intermediária for invadida ou desativada, todos os códigos impressos podem ser desviados para destinos maliciosos.

No **[GenerateCustomQR](/pt/)**, os códigos estáticos gravam o destino diretamente na matriz sem servidores proxy de redirecionamento na leitura (e a pré-visualização e exportação PNG rodam localmente no seu navegador):

- **Destino Direto ao Seu Domínio:** Os dados apontam diretamente para o endereço oficial, sem redirecionadores de rastreamento.
- **Sem Logs de Escaneamento:** Nenhuma informação de data, IP ou localização de leitura é gravada no momento do scan.
- **Imune a Sequestro de Redirecionamento:** Como os dados ficam gravados no desenho, não podem ser alterados remotamente por invasões em contas terceiras.

---

## Conclusão e Recomendações

1. **Treinamento:** Conscientize os funcionários a checar o domínio real ao abrir links via QR code.
2. **Proteção FIDO2:** Adote chaves físicas vinculadas ao domínio para bloquear proxies de phishing.
3. **Códigos Estáticos Diretos:** Crie QR codes permanentes no **[GenerateCustomQR](/pt/)** sem servidores intermediários de redirecionamento.
4. **Inspeção Segura:** Utilize nosso **[Scanner de QR Code](/pt/escanear-qr-code/)** (com opção *Somente Local*) para conferir o conteúdo bruto antes de abrir links desconhecidos.
