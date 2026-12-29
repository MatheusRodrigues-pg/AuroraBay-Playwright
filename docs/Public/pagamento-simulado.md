# Especificação: Pagamento Simulado

**Origem:** `especificacao_qa_aurora_bay.md` (`RN-PAY-01` a `RN-PAY-08`, `RN-DISP-02`, `BUG-01`)

## Regras consideradas

| # | Regra ou informação | Classe | Observação |
|---|---|---|---|
| R2 | Na disputa entre duas reservas pendentes para o mesmo período, a primeira com pagamento aprovado é confirmada e a segunda é impedida por indisponibilidade. | Explícita | |
| R21 | A aprovação do pagamento registra entrada no histórico da reserva. | Explícita | |
| R23 | Um pagamento simulado pode resultar em `aprovado`, `recusado` ou `pendente`. | Explícita | |
| R24 | A reserva só muda de `pendente` para `confirmada` com pagamento aprovado; pagamentos recusados ou pendentes mantêm a reserva `pendente`, permitindo novas tentativas. | Explícita | |
| R25 | Cartões válidos (Luhn, titular >= 3 caracteres, CVV de 3 ou 4 dígitos, validade futura e 1 a 12 parcelas) são aprovados, exceto cartões de teste de recusa pela operadora ou saldo insuficiente. | Explícita | |
| R26 | Cartões com validade expirada são rejeitados. | Explícita | Fronteira do mês atual a confirmar (ver P5). |
| R27 | No PIX simulado, o cliente escolhe o resultado entre aprovado, recusado ou pendente. | Explícita | |
| R28 | Elegibilidade: reservas confirmadas já estão pagas; canceladas ou concluídas não são pagáveis; pendentes com check-in no passado estão expiradas. | Explícita | |
| R29 | À vista (1x cartão ou PIX) mantém valor original; parcelado (2x a 12x cartão) aplica acréscimo fixo de 10% sobre o valor original, exibindo acréscimo, valor da parcela e total atualizado antes da confirmação. | Explícita | **Defeito conhecido (`BUG-01`):** em 11x, o backend subtrai R$ 100,00 após aplicar +10%. |

---

**Funcionalidade:** Pagamento simulado de reserva  
**Como** cliente com uma reserva pendente, **eu quero** pagar via cartão de crédito ou PIX, **para que** minha reserva seja confirmada.

## Caminho principal

**Esquema do Cenário:** Confirmar reserva após pagamento aprovado  
*Regra de origem: R21, R24, R25, R27*  
**Dado** que possuo uma reserva pendente no valor de R$ 1.000 com check-in futuro  
**Quando** eu realizo o pagamento usando <forma_pagamento>  
**Então** o pagamento deve ser aprovado  
**E** o status da minha reserva deve mudar para confirmada  
**E** o histórico da reserva deve registrar a mudança para confirmada  
**E** eu devo ser direcionado ao comprovante da reserva

**Exemplos:**

| forma_pagamento |
|---|
| cartão de crédito válido em 1x |
| PIX com resultado aprovado |

**Esquema do Cenário:** Calcular corretamente o valor à vista e parcelado com acréscimo de 10%  
*Regra de origem: R29 (linha de 11x é ponto de detecção do BUG-01)*  
**Dado** que possuo uma reserva pendente no valor original de R$ 1.000 com check-in futuro  
**Quando** eu concluo o pagamento com <forma_e_parcelas>  
**Então** o valor exibido antes da confirmação deve ser <valor_total>  
**E** o valor efetivamente processado e registrado no pagamento deve ser <valor_total>

**Exemplos:**

| forma_e_parcelas | valor_total |
|---|---|
| PIX | R$ 1.000,00 |
| cartão de crédito válido em 1x | R$ 1.000,00 |
| cartão de crédito válido em 2x | R$ 1.100,00 |
| cartão de crédito válido em 11x | R$ 1.100,00 |
| cartão de crédito válido em 12x | R$ 1.100,00 |

## Fluxos alternativos e exceções

**Cenário:** Manter reserva pendente após recusa de pagamento e permitir nova tentativa aprovada  
*Regra de origem: R23, R24, R25*  
**Dado** que possuo uma reserva pendente com check-in futuro  
**Quando** eu tento pagar com um cartão recusado pela operadora  
**Então** o pagamento deve ser registrado como recusado com o motivo informado  
**E** minha reserva deve permanecer com status pendente  
**E** eu devo poder realizar uma nova tentativa de pagamento com cartão válido para confirmá-la

**Cenário:** Manter reserva pendente quando o pagamento via PIX ficar pendente  
*Regra de origem: R23, R24, R27*  
**Dado** que possuo uma reserva pendente com check-in futuro  
**Quando** eu realizo o pagamento via PIX com resultado pendente  
**Então** o pagamento deve ser registrado como pendente  
**E** minha reserva deve permanecer com status pendente

**Esquema do Cenário:** Rejeitar pagamento com dados de cartão inválidos ou expirados  
*Regra de origem: R25, R26*  
**Dado** que possuo uma reserva pendente com check-in futuro  
**Quando** eu tento pagar com cartão apresentando <problema_cartao>  
**Então** o pagamento deve ser rejeitado com o motivo correspondente  
**E** minha reserva deve permanecer com status pendente

**Exemplos:**

| problema_cartao |
|---|
| cartão com saldo insuficiente |
| validade expirada |
| número inválido pelo algoritmo de Luhn |
| titular com menos de 3 caracteres |

**Cenário:** Impedir pagamento da segunda reserva pendente em disputa pelo mesmo período  
*Regra de origem: R2*  
**Dado** que o Cliente A e o Cliente B possuem reservas pendentes para o mesmo quarto e mesmo período  
**E** o Cliente A teve o pagamento aprovado primeiro, confirmando sua reserva  
**Quando** o Cliente B tenta pagar sua reserva pendente  
**Então** o pagamento do Cliente B deve ser impedido por indisponibilidade do quarto  
**E** a reserva do Cliente B deve permanecer sem confirmação

**Esquema do Cenário:** Impedir pagamento de reserva inelegível  
*Regra de origem: R28*  
**Dado** que existe uma reserva na condição <condicao_reserva>  
**Quando** eu tento efetuar o pagamento dessa reserva  
**Então** o pagamento deve ser rejeitado informando <motivo>

**Exemplos:**

| condicao_reserva | motivo |
|---|---|
| já confirmada | que a reserva já foi paga |
| cancelada | que a reserva não é pagável |
| concluída | que a reserva não é pagável |
| pendente com check-in no passado | que a reserva expirou |

## Rastreabilidade

| Regra | Cenários |
|---|---|
| R2 | Impedir pagamento da segunda reserva pendente em disputa pelo mesmo período |
| R21, R24 | Confirmar reserva após pagamento aprovado; Manter reserva pendente após recusa de pagamento e permitir nova tentativa aprovada |
| R23, R27 | Confirmar reserva após pagamento aprovado; Manter reserva pendente quando o pagamento via PIX ficar pendente |
| R25, R26 | Confirmar reserva após pagamento aprovado; Rejeitar pagamento com dados de cartão inválidos ou expirados |
| R28 | Impedir pagamento de reserva inelegível |
| R29 | Calcular corretamente o valor à vista e parcelado com acréscimo de 10% |

## Perguntas para os Três Amigos

| # | Pergunta ou hipótese | Por que importa | Relacionado | Quem decide |
|---|---|---|---|---|
| P5 | **Dúvida:** Um cartão de crédito com validade exatamente no mês e ano atuais deve ser aceito como válido até o último dia do mês? | Define o comportamento exato na fronteira de validade do cartão (`RN-PAY-05`). | R26 | Produto e DEV |
| P7 | **Dúvida:** O fuso horário do hotel (`America/Sao_Paulo`) também governa a expiração de pagamento (`check_in` no passado)? | Evita divergências próximas à meia-noite ou em servidores UTC. | R28 | DEV e Produto |
