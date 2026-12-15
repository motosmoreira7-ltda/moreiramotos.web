# Entrega para revisão — 15/12/2026

## Escopo acordado

O responsável solicitou elaborar primeiro o projeto para aprovação e preparar migrations e integração SQL depois. Esta entrega cobre a interface navegável e a demonstração dos fluxos. Não constitui sistema comercial em produção.

## Implementado na revisão

- Home, catálogo com busca/filtros/ordenação, detalhes, galeria, ofertas, financiamento, troca, institucional e privacidade.
- WhatsApp contextual e Instagram com contatos informados.
- Painel com indicadores derivados da sessão, estoque individualizado, edição e fotos, negociações, compras, vendas, confirmação de recebimento, trocas e reversões com motivo.
- Promoções com validade e prevenção de sobreposição; relatórios por período/vendedor/origem/pagamento/status, gráfico por origem, desempenho e modelos.
- PDF com dados filtrados, totais, paginação e logomarca quando fornecida.
- Equipe de exemplo, ativação/desativação, configurações e histórico da sessão.
- Perfis de revisão gestor/vendedor. Não são mecanismos de segurança de produção.

## Verificação

12 testes unitários de regras comerciais. Fluxo automatizado em Chromium: filtros com resultado e vazio, venda pendente, confirmação, PDF, reversão, navegação por perfil, cadastro de unidade e atualização do catálogo. Capturas desktop e celular, incluindo painel. Sem overflow horizontal de página nos tamanhos testados. PDF extraído e conferido com receita de teste de R$ 18.000,00. Revisão visual independente: apto para apresentação e aprovação da interface, sem bloqueios materiais nos quatro screenshots.

Build de produção, TypeScript e lint verificados. O build informa avisos de anotações de uma dependência Zod e um chunk do painel próximo de 500 kB; não são falhas de compilação. Catálogo, gestão e PDF são carregados separadamente. Imagem ilustrativa servida em WebP.

## Pendências intencionais

SQL, Auth, RLS, banco, storage remoto, convites, auditoria persistente e testes de autorização real aguardam aprovação. Valores e motocicletas são fictícios, sem validade comercial. Recarregar descarta os dados de revisão. As limitações de módulos e decisões para detalhamento estão em APROVACAO.md e ARQUITETURA.md.

Arquivo original do logo e fotografias reais ainda devem ser fornecidos/cadastrados. Site de referência retornou bloqueio de acesso HTTP 403 e não pôde ser inspecionado. Nenhuma marca, fotografia ou código do site foi copiado. Não houve alteração em banco externo, push ou publicação.
