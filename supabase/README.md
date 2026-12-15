# Supabase — contrato inicial

As migrations desta pasta são uma preparação local para revisão. Elas não foram aplicadas a banco remoto.

Ordem de execução:

1. `20261215000100_identity_and_catalog.sql` — identidade, perfis, clientes, catálogo, imagens e configurações públicas.
2. `20261215000200_inventory_and_settings.sql` — movimentos de estoque, condições de pagamento, regras de cartão, compras e promoções.
3. `20261215000300_commercial_operations.sql` — negociações, eventos, vendas, pagamentos, trocas e simulações internas.
4. `20261215000400_audit_and_security.sql` — auditoria, helpers de autorização, views públicas, RLS e grants da Data API.

O frontend ainda usa `src/store.tsx` em memória. A integração dos componentes e a persistência definitiva ficam para uma etapa posterior. O papel inicial criado pelo trigger de Auth é `seller`; a promoção controlada de um usuário a `owner` deve ser feita por procedimento administrativo revisado, nunca por `user_metadata`.

O Supabase CLI não está instalado neste ambiente; `supabase --help`, `supabase init --help`, `supabase migration --help` e `supabase db --help` foram consultados e retornaram `command not found`. Nenhum comando de conexão ou aplicação de migration foi executado.
