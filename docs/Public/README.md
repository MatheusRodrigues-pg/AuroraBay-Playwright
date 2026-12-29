# Especificações de QA — Área Pública (Clientes)

## Funcionalidades
- [Página Inicial e Busca Rápida](pagina-inicial.md)
- [Catálogo de Quartos](catalogo-de-quartos.md)
- [Detalhes do Quarto e Verificação de Disponibilidade](detalhes-do-quarto.md)
- [Criação de Reserva](criacao-de-reserva.md)
- [Pagamento Simulado](pagamento-simulado.md)
- [Confirmação e Recibo](confirmacao-e-recibo.md)
- [Consulta Pública de Reserva](consulta-de-reserva.md)

## Lacunas e dúvidas abertas (Três Amigos)
- **P1:** Contradição sobre CPF obrigatório vs. opcional no fluxo principal de criação de reserva.
- **P2:** Política de sobrescrita de dados cadastrais ao reutilizar e-mail já existente em fluxo público.
- **P5:** Aceitação de cartão de crédito com validade exatamente no mês e ano atuais.
- **P6:** Status exibido para pagamento aprovado após cancelamento da reserva confirmada.
- **P7:** Aplicação do fuso horário do hotel (`America/Sao_Paulo`) na expiração de pagamento.
- **P9:** Confirmação se o cancelamento de reserva é exclusivamente administrativo.
- **P11:** Limite máximo de caracteres para observações da reserva.
- **P13:** Validação do comportamento observável do indicador de carregamento no catálogo.
