# Arquitetura proposta para aprovação

## Fronteiras

- React/TypeScript e Vite: apresentação pública e comercial. Componentes acessíveis, Tailwind disponível, design em CSS com tokens.
- React Hook Form e Zod: cadastro de motocicleta; formulários adicionais com validação nativa e regras de domínio.
- Camada `domain.ts`: regras puras da revisão com testes. `store.tsx`: adaptador temporário em memória, substituível. TanStack Query instalado para a futura sincronização.
- Supabase após aprovação: PostgreSQL, Auth e Storage. Não há migrations nesta etapa, por orientação do usuário.

## Modelo relacional previsto

Entidades: profiles, motorcycles, motorcycle_private_details, motorcycle_images, acquisitions, inventory_movements, customers, negotiations, negotiation_events, sales, sale_payments, trade_ins, promotions, promotion_items, audit_events, company_settings e inventory_thresholds. IDs UUID; dinheiro em centavos inteiros; timestamps em UTC; datas comerciais e relatórios America/Fortaleza. Unidades individualizadas; exclusão lógica para registros históricos.

Catálogo deve acessar apenas uma projeção pública que omita custos, documentos, dados pessoais e IDs internos sensíveis. Publicação condicionada a status disponível. Tabelas financeiras só para equipe autorizada, com vendedor restrito às operações atribuídas. RLS negar por padrão; usuário desativado perde acesso mesmo com JWT ainda válido. Papéis nunca editáveis pelo próprio usuário.

## Transações previstas

`complete_sale`: validar perfil, idempotência, bloqueio da unidade FOR UPDATE, preço e pagamentos, criar venda e troca, entrada recebida e histórico numa transação. Restrição única impede duas vendas ativas por unidade. Recebimento integral é uma operação separada de gestor; faturamento não conta proposta, negociação nem recebimentos pendentes.

`reverse_sale`: gestor, motivo e chave idempotente obrigatórios; manter histórico, reverter efeitos e bloquear quando o bem recebido em troca já tiver sido comercializado. Descontos e valores de venda são snapshots imutáveis.

`set_promotion`: período e preço coerentes, evitar intervalos ativos sobrepostos por unidade. Campanhas não reescrevem vendas.

## Segurança e integrações

Auth com convites enviados por Edge Function ou backend autorizado, nunca chave privilegiada no browser. Primeiro owner criado por administrador. Storage com bucket público só para fotos de anúncios, validação de tamanho/MIME e RLS; documentos num bucket privado com links assinados de curta duração. Auditoria persistente por trigger/função, não escrita livre pelo cliente. Serviços operacionais só após testar RLS para anon, owner, seller e usuário desativado.

SQL prepara tabelas, índices, funções e políticas; URL, chave pública, configuração de Auth, buckets e envio de convites exigem também configuração do projeto. SQL sozinho não conecta o frontend nem fornece autenticação de e-mail.

## Decisões abertas para aprovação

Permissão do vendedor para editar estoque; confirmação parcial e parcelas; visibilidade de dados financeiros por vendedor; documentos necessários; regras por categoria/modelo; formatos de mensagens; dados reais da loja. A revisão adota gestor para editar estoque e confirmar receitas, vendedor para negociações e registro de vendas pendentes.
