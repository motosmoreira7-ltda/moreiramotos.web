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

Os seis veículos e integrantes iniciais são exemplos identificados. Todas as alterações ficam em memória e são descartadas ao recarregar. O adaptador é `src/store.tsx`, os exemplos são `src/demo.ts` e as regras estão em `src/domain.ts`. Não use dados pessoais reais. A alternância gestor/vendedor serve à avaliação de interface, **não é autenticação nem controle de acesso seguro**.

Cadastros, fotos, estoque, negociações, venda, confirmação financeira, troca, reversão, promoções, relatórios PDF, equipe e configurações podem ser exercitados na sessão. Operações de revisão alimentam indicadores e histórico. A venda tem valor final já negociado; o faturamento conta valor integral somente com confirmação financeira, e a troca registra separadamente o custo recebido. Reversões preservam histórico.

O logo enviado está apenas na conversa. Importe seu arquivo original em Configurações; ele também aparece no PDF. O nome tipográfico é um marcador provisório, não uma reprodução do logo. `public/images/showroom.png` é uma imagem gerada e rotulada como ilustrativa. Cards não atribuem essa imagem a modelos reais. Foto, endereço e horário reais devem ser cadastrados pela loja.

## Etapa posterior à aprovação

Consultar `docs/ARQUITETURA.md` e `docs/APROVACAO.md`. A integração usará PostgreSQL/Supabase Auth/Storage com RLS; regras comerciais críticas devem executar em funções transacionais, nunca depender do frontend. `.env.example` registra nomes previstos, mas eles ainda não ativam integração. Não exponha service_role no cliente.

Após aprovação: criar projeto Supabase, preparar e revisar migrations SQL, aplicar em ambiente de homologação, configurar variáveis públicas, configurar Auth e storage, criar primeiro gestor por processo administrativo seguro, substituir adaptador de revisão, testar permissões com usuários reais, então publicar. Nada foi executado em banco externo.

O servidor de produção deve devolver `index.html` para rotas SPA desconhecidas. Não publicar esta revisão como sistema comercial em funcionamento. WhatsApp e Instagram usam contatos fornecidos e abrem serviços externos. Sem envio de e-mail, pagamento, emissão fiscal ou aprovação de crédito.
