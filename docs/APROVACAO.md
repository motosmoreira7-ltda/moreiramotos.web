# Roteiro de aprovação

1. Revisar início, catálogo, filtros, detalhes, financiamento, troca e contatos em celular e desktop.
2. Entrar em `/acesso` e abrir revisão como gestor. Cadastrar unidade, adicionar foto e confirmar presença no catálogo; arquivar e verificar remoção.
3. Registrar negociação, avançar situação e cancelar com motivo.
4. Registrar venda pendente. Conferir retirada do catálogo e faturamento zerado. Confirmar recebimento e conferir dashboard e PDF.
5. Testar troca com unidade recebida, preço atribuído e diferença financeira. Revisar política de reversão.
6. Criar promoção, validar preço e período e conferir catálogo.
7. Alterar perfil de revisão para vendedor e revisar as telas disponíveis. Isso não comprova segurança; RLS e Auth serão implementados e testados depois.
8. Inserir logo original e dados institucionais nas configurações. Conferir aplicação no site e PDF.
9. Aprovar comportamento, visual e regras antes de preparar migrations SQL.

## Limites desta etapa

Sem persistência, autenticação, envio real de convites, relatórios de produção, storage remoto ou auditoria inviolável. Não há cálculo de juros nem cobrança. Importar imagem guarda somente na sessão. Desempenho, receita e equipe são simulações identificadas. Relatório PDF contém vendas filtradas e indicadores; histórico e estoque são consultas separadas. Relatórios adicionais, parâmetros por modelo, permissões detalhadas, parcelas, documentos e workflows completos de compras serão refinados na integração aprovada.
