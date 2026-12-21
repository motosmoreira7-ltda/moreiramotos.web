# 🏍️ Moreira Motos

Aplicação web oficial da **Moreira Motos**, desenvolvida para integrar catálogo digital, atendimento comercial e gestão interna em uma única plataforma.

A solução oferece uma experiência pública moderna e responsiva para apresentação das motocicletas disponíveis, além de um **Painel Comercial protegido** para gerenciamento das principais operações da empresa.

> **Moreira Motos — Nosso sucesso é acelerar o seu sonho.**

---

## 📌 Sobre o projeto

A Moreira Motos atua no segmento de compra, venda e troca de motocicletas, construindo uma história que remonta a **1950**.

Este projeto foi desenvolvido para modernizar a presença digital da empresa e centralizar informações comerciais em uma aplicação web responsiva, segura e integrada.

A arquitetura separa claramente:

- experiência pública do cliente;
- catálogo de motocicletas;
- simulações comerciais;
- atendimento via WhatsApp;
- operações internas;
- gestão de estoque;
- registro de vendas;
- indicadores;
- relatórios;
- configurações administrativas.

---

## ✨ Principais funcionalidades

### 🌐 Experiência pública

O visitante pode acessar a plataforma sem autenticação para:

- visualizar motocicletas disponíveis;
- pesquisar por modelo e marca;
- consultar detalhes de cada motocicleta;
- visualizar fotos e características;
- identificar motos em destaque e ofertas;
- consultar possibilidades de financiamento;
- realizar simulações;
- solicitar avaliação de motocicleta para troca;
- entrar em contato diretamente pelo WhatsApp;
- acessar o Instagram da empresa.

---

## 🎬 Hero interativo

A Home possui uma experiência visual cinematográfica desenvolvida especialmente para a identidade da Moreira Motos.

O Hero utiliza animação sincronizada com o scroll:

- aproximação progressiva da identidade visual;
- interação bidirecional;
- fita LED percorrendo progressivamente o contorno da placa;
- retorno da animação ao subir a página;
- resposta direta ao scroll no desktop;
- resposta ao gesto de rolagem em smartphones e tablets;
- áreas de contraste para preservar a legibilidade;
- tratamento específico para usuários com preferência por movimento reduzido.

A animação foi projetada para permanecer responsiva e integrada ao conteúdo, sem interceptar o comportamento natural de rolagem do navegador.

---

## 🏍️ Catálogo de motocicletas

O catálogo apresenta os veículos disponíveis com informações como:

- modelo;
- marca;
- ano;
- quilometragem;
- preço;
- combustível;
- documentação;
- características;
- imagens;
- disponibilidade;
- destaque;
- oferta.

As informações públicas são separadas dos dados comerciais internos.

---

## 🔎 Detalhes da motocicleta

Cada motocicleta possui uma página própria com:

- galeria de imagens;
- informações técnicas;
- preço;
- características;
- disponibilidade;
- condições comerciais aplicáveis;
- simulação;
- contato pelo WhatsApp;
- possibilidade de avaliação de troca.

As páginas podem ser acessadas diretamente por URL e compartilhadas com clientes.

---

## 💰 Simulador

A aplicação possui sistema de simulação baseado nas configurações comerciais cadastradas no painel.

São suportadas modalidades como:

- Pix;
- Dinheiro;
- Cartão de crédito;
- Financiamento.

As condições podem ser configuradas administrativamente sem necessidade de novo deploy.

O financiamento utiliza cálculo de parcelas baseado em taxa mensal e quantidade de parcelas configuradas.

As simulações possuem caráter informativo e não representam aprovação automática de crédito.

---

## 🔄 Avaliação para troca

Clientes podem informar os dados de sua motocicleta para solicitar uma avaliação.

A plataforma organiza as informações e gera uma mensagem estruturada para atendimento via WhatsApp.

O processo facilita o primeiro contato para negociações envolvendo troca de motocicletas.

---

# 🔐 Painel Comercial

A aplicação possui uma área interna protegida destinada à equipe da Moreira Motos.

A autenticação é realizada através do **Supabase Auth**.

O acesso depende de:

- sessão autenticada;
- perfil existente;
- usuário ativo;
- função autorizada;
- políticas de segurança no banco de dados.

Os principais perfis internos são:

- `owner`
- `seller`

---

## 📊 Dashboard

O painel apresenta indicadores comerciais para acompanhamento da operação, incluindo informações como:

- estoque;
- vendas;
- faturamento;
- ticket médio;
- lucro bruto;
- desempenho comercial.

Os indicadores são derivados dos registros reais armazenados no banco.

---

## 📦 Estoque

O módulo de estoque permite administrar as motocicletas disponíveis e acompanhar suas movimentações.

São registrados eventos relacionados à entrada, venda e alterações relevantes no estoque.

---

## 💵 Vendas

O sistema permite registrar e confirmar vendas de motocicletas.

O fluxo contempla:

- motocicleta;
- cliente;
- vendedor;
- origem da venda;
- forma de pagamento;
- valor;
- confirmação;
- situação da venda.

A confirmação de uma venda atualiza de forma consistente os registros comerciais e o status da motocicleta.

---

## 📈 Lucro bruto

O sistema possui indicadores internos de lucro bruto.

No momento da confirmação da venda, o custo da motocicleta é preservado como **snapshot histórico**, evitando que futuras alterações no custo do estoque modifiquem artificialmente os resultados de vendas anteriores.

Conceitualmente:

```text
Lucro bruto = Valor da venda - Custo histórico
```

Quando não existe custo histórico disponível, a aplicação não presume custo zero.

---

## 📑 Relatórios

O painel possui relatórios comerciais com informações como:

- faturamento;
- lucro bruto;
- vendas confirmadas;
- ticket médio;
- vendedor;
- origem;
- pagamento;
- custo;
- margem;
- situação.

Também é possível gerar relatório comercial em **PDF A4 horizontal**, adequado para impressão e compartilhamento.

---

## ⚙️ Configurações

As configurações administrativas permitem gerenciar informações institucionais e comerciais, incluindo:

- dados da empresa;
- WhatsApp;
- Instagram;
- endereço;
- horários;
- texto institucional;
- logotipo;
- condições de pagamento;
- descontos;
- parcelamento;
- financiamento.

As configurações persistidas no banco são utilizadas dinamicamente pela aplicação.

---

# 🧱 Arquitetura

A aplicação utiliza uma arquitetura web baseada em:

```text
Cliente
   │
   ▼
Aplicação Web
   │
   ├── Área pública
   │     ├── Home
   │     ├── Catálogo
   │     ├── Detalhes
   │     ├── Simulação
   │     └── Troca / WhatsApp
   │
   └── Painel Comercial
         ├── Dashboard
         ├── Simulador
         ├── Estoque
         ├── Vendas
         ├── Relatórios
         ├── Configurações
         └── Histórico
                │
                ▼
             Supabase
        ┌────────┴────────┐
        │                 │
   PostgreSQL           Auth
        │
      Storage
```

---

# 🛠️ Tecnologias

Entre as principais tecnologias utilizadas no projeto estão:

- React
- TypeScript
- Vite
- Supabase
- PostgreSQL
- Supabase Auth
- Supabase Storage
- Row Level Security — RLS
- Vercel
- Git / GitHub

---

# 🔒 Segurança

O projeto utiliza diferentes camadas de proteção.

### Autenticação

A área administrativa exige sessão válida no Supabase Auth.

### Autorização

O acesso interno considera:

- perfil;
- função;
- status ativo;
- capacidades autorizadas.

### Row Level Security

As tabelas protegidas utilizam políticas de **Row Level Security (RLS)** no PostgreSQL.

A autorização não depende apenas da interface do frontend.

### Dados públicos

O catálogo público utiliza estruturas específicas para disponibilizar somente informações apropriadas para visitantes.

Informações internas, como custos comerciais, não devem ser expostas pelo catálogo público.

### Credenciais

Chaves privadas, credenciais administrativas e segredos nunca devem ser adicionados ao repositório.

---

# 🌎 Rotas principais

```text
/                 → Home pública
/motos            → Catálogo
/acesso           → Login comercial
/painel           → Painel protegido
/painel/*         → Módulos internos
```

Rotas públicas podem ser acessadas sem autenticação.

As rotas do painel exigem autorização.

---

# ⚙️ Configuração local

Clone o repositório:

```bash
git clone https://github.com/motosmoreira7-ltda/moreiramotos.web.git
```

Entre no diretório:

```bash
cd moreiramotos.web
```

Instale as dependências:

```bash
npm install
```

Crie o arquivo:

```text
.env.local
```

Configure as variáveis públicas necessárias para conexão com o Supabase:

```env
VITE_SUPABASE_URL=SEU_SUPABASE_URL
VITE_SUPABASE_PUBLISHABLE_KEY=SUA_PUBLISHABLE_KEY
```

> Nunca adicione credenciais privilegiadas, `service_role` ou outros segredos ao frontend.

Execute o projeto:

```bash
npm run dev
```

---

# 🧪 Validação

Antes da publicação de alterações, recomenda-se executar as rotinas disponíveis no projeto para:

```bash
npm test
npm run build
npm run lint
```

Também é recomendada a validação do diff:

```bash
git diff --check
```

Alterações visuais responsivas devem ser verificadas em:

- desktop;
- tablet;
- smartphone.

---

# 🚀 Deploy

A aplicação é publicada através da **Vercel**.

Fluxo principal:

```text
Desenvolvimento
      ↓
Validação
      ↓
Commit
      ↓
GitHub / main
      ↓
Vercel
      ↓
Produção
```

As variáveis de ambiente necessárias devem ser configuradas diretamente no ambiente de deploy.

---

# 📱 Responsividade

A interface foi projetada para funcionar em diferentes tamanhos de tela:

- smartphones;
- tablets;
- notebooks;
- desktops;
- telas de alta resolução.

Os componentes públicos e administrativos possuem tratamentos responsivos específicos conforme a necessidade da interface.

---

# ♿ Acessibilidade

A aplicação considera recursos como:

- navegação responsiva;
- contraste visual;
- elementos interativos identificáveis;
- suporte a `prefers-reduced-motion`;
- fallback estático para experiências animadas quando necessário.

---

# 🏢 Moreira Motos

Uma história construída sobre motocicletas, negócios e confiança.

**Desde 1950.**

> **Nosso sucesso é acelerar o seu sonho.**

---

## 📄 Licença e uso

Este projeto foi desenvolvido para uso da **Moreira Motos**.

O código-fonte, identidade visual, materiais institucionais, imagens, logotipos e demais ativos do projeto não devem ser reutilizados, distribuídos ou comercializados sem autorização dos respectivos responsáveis.

---

<p align="center">
  <strong>MOREIRA MOTOS</strong><br>
  Nosso sucesso é acelerar o seu sonho. 🏍️
</p>
