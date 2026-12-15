# Simulação comercial

O módulo de simulação está disponível no catálogo público e em `/painel/simulador`.
As condições são dirigidas por configuração: enquanto uma modalidade estiver
desabilitada ou sem regra válida, a interface informa que a condição ainda não
está disponível. Nenhuma taxa, desconto ou parcela é inventada no cliente.

## Estado atual

Este projeto ainda não possui um projeto Supabase conectado. Por isso, a
configuração permanece no estado demonstrativo local e as simulações internas
são mantidas apenas durante a sessão. A tela de Configurações usa cards visuais
para ativar Pix, Dinheiro, Cartão e Financiamento, editar percentuais, limites
de entrada, taxa mensal e quantidade de parcelas. O gestor não precisa editar
JSON ou valores em centavos. O botão **Testar condições** usa a configuração
em edição; **Salvar condições** aplica o mesmo objeto ao motor compartilhado
durante a sessão.

## Modelo para ativação do backend

Quando o Supabase for provisionado, aplique a migration
[`docs/sql/001_simulacoes_comerciais.sql`](sql/001_simulacoes_comerciais.sql),
configure as regras aprovadas e conecte o adaptador de persistência. A migration
não define percentuais ou valores comerciais: todas as modalidades começam
desabilitadas e sem regras.

As simulações persistidas devem registrar apenas os dados necessários para
auditoria (usuário, veículo, entrada, método, prazo, resultado e timestamp).
Políticas RLS restringem leitura e escrita de simulações internas a usuários
autenticados com perfil autorizado; o cálculo público continua sem exigir
login e não deve persistir dados pessoais.

## Precisão do cálculo

Valores são recebidos e calculados em centavos inteiros. Em operações
parceladas, o motor mantém a entrada fora do saldo, aplica o ajuste configurado
e coloca eventual diferença de arredondamento na última parcela. Assim, a soma
da entrada e das parcelas permanece exatamente igual ao total estimado.

O estado de revisão guarda um snapshot da configuração utilizada em cada
simulação interna para permitir conferência da sessão. Isso não substitui a
auditoria persistente que deverá ser implementada no backend.
