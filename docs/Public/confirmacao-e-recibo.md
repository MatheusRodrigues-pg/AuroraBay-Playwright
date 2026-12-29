# Especificação: Confirmação e Recibo

**Origem:** `especificacao_qa_aurora_bay.md` (`RN-RES-06`, `RN-RES-07`, `RN-PAY-02`)

## Regras consideradas

| # | Regra ou informação | Classe | Observação |
|---|---|---|---|
| R17 | Toda reserva possui código único no formato `AUR-XXXXXX`. | Explícita | |
| R22 | O comprovante funciona sem login, aceita o código sem diferenciar maiúsculas/minúsculas e exibe opção de pagamento quando a reserva estiver pendente. | Explícita | |
| R24 | Reserva confirmada exibe status confirmada e dados do pagamento aprovado. | Explícita | |
| R39 | Ao tentar acessar comprovante de código inexistente, o usuário é informado de que a reserva não foi encontrada. | Explícita | |

---

**Funcionalidade:** Visualização do comprovante da reserva  
**Como** cliente, **eu quero** visualizar o comprovante completo da minha reserva, **para que** eu tenha o código único e a confirmação do pagamento.

## Caminho principal

**Cenário:** Exibir comprovante completo para reserva confirmada  
*Regra de origem: R17, R22, R24*  
**Dado** que possuo uma reserva confirmada com pagamento aprovado  
**Quando** eu acesso o comprovante da minha reserva  
**Então** eu devo ver o código único da reserva, os dados da hospedagem, os dados do hóspede, o status confirmada e os dados da transação aprovada

## Fluxos alternativos e exceções

**Cenário:** Exibir opção de pagamento no comprovante de reserva pendente  
*Regra de origem: R22*  
**Dado** que possuo uma reserva com status pendente e sem pagamento aprovado  
**Quando** eu acesso o comprovante da minha reserva  
**Então** eu devo ver o resumo da reserva com status pendente  
**E** devo ter a opção de concluir o pagamento agora

**Cenário:** Informar quando o código do comprovante não existir  
*Regra de origem: R39*  
**Quando** eu tento acessar o comprovante de um código de reserva inexistente  
**Então** eu devo ser informado de que a reserva não foi encontrada

## Rastreabilidade

| Regra | Cenários |
|---|---|
| R17, R24 | Exibir comprovante completo para reserva confirmada |
| R22 | Exibir comprovante completo para reserva confirmada; Exibir opção de pagamento no comprovante de reserva pendente |
| R39 | Informar quando o código do comprovante não existir |
