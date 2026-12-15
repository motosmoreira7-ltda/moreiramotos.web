---
name: Moreira Motos
description: Showroom escuro e gestão legível para uma marca de motocicletas.
colors:
  institutional-red: "#c91f24"
  primary-hover: "#aa171d"
  canvas-black: "#0a0a0a"
  graphite-panel: "#191919"
  graphite-card: "#171717"
  control-background: "#111"
  divider: "#303030"
  text-primary: "#f6f6f6"
  text-muted: "#b1b1b1"
  text-on-action: "#fff"
  focus-rose: "#f27c80"
  error-rose: "#ff969a"
typography:
  display:
    fontFamily: "'Barlow Condensed', sans-serif"
    fontSize: "clamp(42px,5vw,72px)"
    fontWeight: 600
    lineHeight: 1.02
    letterSpacing: "-.025em"
  headline:
    fontFamily: "'Barlow Condensed', sans-serif"
    fontSize: "36px"
    fontWeight: 600
    lineHeight: 1.12
    letterSpacing: "-.01em"
  title:
    fontFamily: "Barlow, sans-serif"
    fontSize: "22px"
    fontWeight: 600
    lineHeight: 1.2
  body:
    fontFamily: "Barlow, sans-serif"
    lineHeight: 1.65
  label:
    fontFamily: "Barlow, sans-serif"
    fontSize: "13px"
    fontWeight: 500
  button:
    fontFamily: "Barlow, sans-serif"
    fontSize: "15px"
    fontWeight: 600
rounded:
  control: "5px"
  badge: "4px"
  search: "8px"
  panel: "10px"
  card: "12px"
spacing:
  action-gap: "12px"
  form-gap: "22px"
  panel-gap: "24px"
components:
  button-primary:
    backgroundColor: "{colors.institutional-red}"
    textColor: "{colors.text-on-action}"
    typography: "{typography.button}"
    rounded: "{rounded.control}"
    padding: "15px 23px"
  button-primary-hover:
    backgroundColor: "{colors.primary-hover}"
  button-outline:
    backgroundColor: "transparent"
    textColor: "{colors.text-on-action}"
    typography: "{typography.button}"
    rounded: "{rounded.control}"
    padding: "15px 23px"
  button-outline-hover:
    backgroundColor: "#252525"
  input:
    backgroundColor: "{colors.control-background}"
    textColor: "#fafafa"
    rounded: "{rounded.control}"
    padding: "12px 13px"
  badge:
    backgroundColor: "#252525"
    textColor: "#ddd"
    rounded: "{rounded.badge}"
    padding: "6px 9px"
  bike-card:
    backgroundColor: "{colors.graphite-card}"
    rounded: "{rounded.card}"
  panel:
    backgroundColor: "{colors.graphite-panel}"
    rounded: "{rounded.panel}"
    padding: "25px"
  metric:
    backgroundColor: "{colors.graphite-panel}"
    rounded: "{rounded.panel}"
    padding: "24px 20px"
---
# Design System: Moreira Motos

## Overview
**Creative North Star: "Showroom em grafite"**

Um showroom digital escuro coloca as motocicletas em primeiro plano. Preto e grafite criam continuidade entre fotografia, apresentação e interface; o vermelho institucional destaca ações e orientação.

A apresentação pública usa manchetes condensadas e espaço amplo. A gestão mantém a mesma identidade com superfícies delimitadas, tipografia funcional e números alinhados. A direção evita linguagem de corrida e preserva o logo original quando fornecido.

**Key Characteristics:**
- Preto e grafite com vermelho institucional.
- Barlow Condensed nas manchetes; Barlow na interface.
- Bordas discretas, botões sólidos e fotografia como protagonista.
- Foco visível, layout responsivo e movimento reduzido.

## Colors
O vermelho institucional se destaca em uma base preta e grafite; tons claros sustentam a leitura.

### Primary
- **Vermelho institucional** (#c91f24): ações principais, seleção de texto e pequenos indicadores ativos; escurece para #aa171d no hover dos botões.
- **Rosa de foco** (#f27c80): contorno de teclado, distinto do vermelho da ação.
- **Rosa de erro** (#ff969a): mensagens de validação.

### Neutral
- **Preto de showroom** (#0a0a0a): fundo principal e navegação lateral.
- **Grafite de painel** (#191919): painéis de gestão, métricas e busca rápida.
- **Grafite de cartão** (#171717): cartões de motocicletas e formulários públicos.
- **Fundo de controle** (#111): campos e seletores.
- **Divisória** (#303030): separação discreta de linhas e painéis.
- **Texto principal** (#f6f6f6), **texto secundário** (#b1b1b1) e **texto sobre ação** (#fff): hierarquia de leitura.

O atalho flutuante do WhatsApp usa #226b45 como identificação de serviço. Banners de revisão e aviso têm cores contextuais próprias; não são novos acentos de marca.

## Typography
**Display:** Barlow Condensed, sans-serif. **Body / Label:** Barlow, sans-serif. A família condensada dá presença às manchetes; a família regular mantém a interface legível. Não há família monoespaçada. A escala é contextual, sem razão modular única.

### Hierarchy
- **Display:** peso 600, clamp(42px,5vw,72px), entrelinha 1.02, tracking -.025em. O hero usa clamp(48px,4.7vw,76px), entrelinha 1.01; passa a 84px acima de 1550px, 56px até 1150px e 52px até 760px.
- **Headline:** peso 600, 36px, entrelinha 1.12 e tracking -.01em. Na gestão, títulos de seção usam Barlow a 19px.
- **Title:** Barlow, peso 600, 22px e entrelinha 1.2. Modelos de motocicletas usam Barlow Condensed a 29px, chegando a 30px no mobile.
- **Body:** Barlow, entrelinha 1.65 e medida máxima de 70ch nos parágrafos. Textos da gestão usam 14px; texto do hero usa 17px e entrelinha 1.7.
- **Label:** Barlow, 13px, peso 500; botões principais usam 15px e peso 600.

Tabelas, resumos e métricas usam números tabulares. Fontes são carregadas localmente pela aplicação.

## Layout
A apresentação pública usa margens laterais de 5% e seções com 75px de padding vertical. Acima de 1550px, as principais seções centralizam o conteúdo em uma referência de 1400px. Até 760px, as seções usam 50px 20px.

A grade inicial de motocicletas tem três colunas e intervalo de 25px. O catálogo combina filtros de 240px e resultados em duas colunas, separados por 36px. No mobile, cartões e detalhes passam a uma coluna; os filtros e menus podem ser abertos por controles próprios.

A gestão usa navegação lateral fixa de 235px, cabeçalho de 78px e conteúdo de até 1600px com padding de 34px. Até 1150px, a lateral tem 210px, métricas passam de quatro para duas colunas e o painel de resumo se empilha. Até 760px, a lateral é recolhível, o cabeçalho tem 70px e o conteúdo usa 25px 16px. Formulários mantêm duas colunas nessa faixa; kanban passa a uma.

Espaçamentos recorrentes: 12px entre ações, 22px em formulários e 24px entre painéis. Os breakpoints existentes são 760px, 1150px e 1550px.

## Elevation & Depth
O sistema é predominantemente plano: superfícies grafite e bordas de 1px separam conteúdos sem sombras. A fotografia do hero recebe gradientes pretos para integrar a imagem ao fundo e preservar a leitura.

**Shadow Vocabulary**
- `0 5px 20px #0005`: atalho flutuante do WhatsApp.
- `0 8px 40px #0007`: aviso temporário (toast).

A transição dos botões dura .18s; a abertura da lateral mobile usa transform em .2s. `prefers-reduced-motion: reduce` desativa animações e transições e mantém rolagem automática.

## Shapes
Controles usam cantos de 5px; badges, 4px; busca rápida e colunas do kanban, 8px; painéis, 10px; cartões de motos e acesso, 12px. O botão de detalhes é circular, com 42px de diâmetro. O atalho do WhatsApp tem raio de 30px. As formas permanecem simples e as bordas discretas.

## Components
- **Botão principal — sólido e direto.** Vermelho institucional, texto branco, padding 15px 23px, altura mínima 48px e raio de 5px. Hover #aa171d. A variante compacta usa 11px 17px, 14px e mínimo de 44px.
- **Botão de contorno — ação complementar.** Fundo transparente, borda #4c4c4c e a mesma geometria do principal; hover #252525. Botões desabilitados usam opacity .5 e cursor not-allowed.
- **Campos — superfícies discretas.** Fundo #111, borda #3c3c3c, texto #fafafa, padding 12px 13px e altura mínima 45px. Rótulo acima com gap 9px. Placeholder #969696; erros em #ff969a. Textareas têm altura mínima 100px e redimensionamento vertical.
- **Badge — contexto compacto.** Fundo #252525, borda #3b3b3b, texto #ddd a 11px e padding 6px 9px. Não é um controle interativo.
- **Cartão de motocicleta — imagem, identificação, especificação e preço.** Fundo #171717, borda #2c2c2c, raio 12px e overflow oculto. Foto com proporção 1.65; conteúdo com padding 23px. Rodapé separado por linha #303030, preço a 23px e botão circular de detalhes. Ausência de foto tem apresentação explícita.
- **Navegação — orientação persistente.** Links públicos a 14px e #bcbcbc; item ativo branco com traço vermelho de 18px por 2px. A lateral usa padding 12px 14px e raio de 6px; hover #1c1c1c, ativo #331719 com texto #ffb6b9.
- **Painel e métrica — densidade operacional.** Fundo #191919, borda #303030 e raio 10px. Painéis usam padding 25px; métricas, 24px 20px, com valor condensado de 34px e entrelinha 1.
- **Toast — retorno temporário.** Fundo #f2f2f2 e texto #222, padding 17px 20px, raio 7px, posição fixa inferior e botão de fechar. Usa role=status.

Todos os controles de teclado recebem contorno de 3px em #f27c80 com afastamento de 4px. O CSS não define uma aparência adicional para o estado pressionado dos botões: eles conservam sua aparência normal ou hover. Erros são expressos por texto; não existe borda de erro global nos campos.

## Do's and Don'ts
### Do:
- **Do** usar #c91f24 como vermelho institucional e #0a0a0a como fundo principal.
- **Do** manter Barlow Condensed nas manchetes e Barlow nos controles.
- **Do** preservar o foco de 3px em #f27c80 com afastamento de 4px.
- **Do** respeitar prefers-reduced-motion e preservar o logo original.

### Don't:
- **Don't** substituir a direção preta e vermelha por uma estética de corrida.
- **Don't** aplicar sombras de elevação aos painéis que usam apenas bordas e contraste tonal.
- **Don't** remover rótulos, mensagens de erro ou indicadores de navegação ativa.
