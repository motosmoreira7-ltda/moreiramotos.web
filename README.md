# Moreira Motos

Aplicação de revisão do projeto comercial. **Não está integrada a banco, autenticação ou estoque real.** Conforme orientação do responsável, migrations SQL e integração com Supabase serão elaboradas após aprovação dos fluxos e da interface.

## Executar

Node 22.12+ (testado com 24), npm.

```sh
npm ci
npm run dev -- --port 3000
```

Catálogo em `/`, estoque em `/motos`, entrada de revisão em `/acesso`, painel em `/painel`. Servidor interno em porta 3000; publicação ou acesso externo depende das conexões do ambiente.

```sh
npm run build
npm run lint
npm test
```

## Natureza desta entrega

Os veículos e operações ainda não migrados são exemplos identificados. O adaptador de domínio continua em memória em `src/store.tsx`, mas o acesso ao painel e as condições de pagamento usam a integração real do Supabase. Não use dados pessoais reais fora das contas administrativas provisionadas pela empresa.

Cadastros, fotos, estoque, negociações, venda, confirmação financeira, troca, reversão, promoções, relatórios PDF, equipe e configurações podem ser exercitados na sessão. Operações de revisão alimentam indicadores e histórico. A venda tem valor final já negociado; o faturamento conta valor integral somente com confirmação financeira, e a troca registra separadamente o custo recebido. Reversões preservam histórico.

O logo enviado está apenas na conversa. Importe seu arquivo original em Configurações; ele também aparece no PDF. O nome tipográfico é um marcador provisório, não uma reprodução do logo. `public/images/showroom.png` é uma imagem gerada e rotulada como ilustrativa. Cards não atribuem essa imagem a modelos reais. Foto, endereço e horário reais devem ser cadastrados pela loja.

## Etapa posterior à aprovação

Consultar `docs/ARQUITETURA.md` e `docs/APROVACAO.md`. A integração usa Supabase Auth e RLS com as variáveis `VITE_SUPABASE_URL` e `VITE_SUPABASE_PUBLISHABLE_KEY`. O cliente não usa `service_role` ou secret key. O catálogo, estoque, vendas, negociações, compras, promoções, relatórios e auditoria ainda serão migrados em etapas posteriores.

Após aprovação: criar projeto Supabase, preparar e revisar migrations SQL, aplicar em ambiente de homologação, configurar variáveis públicas, configurar Auth e storage, criar primeiro gestor por processo administrativo seguro, substituir adaptador de revisão, testar permissões com usuários reais, então publicar. Nada foi executado em banco externo.

O servidor de produção deve devolver `index.html` para rotas SPA desconhecidas. Não publicar esta revisão como sistema comercial em funcionamento. WhatsApp e Instagram usam contatos fornecidos e abrem serviços externos. Sem envio de e-mail, pagamento, emissão fiscal ou aprovação de crédito.
