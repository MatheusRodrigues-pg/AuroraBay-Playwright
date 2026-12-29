# Especificação: Consulta Pública de Reserva

**Origem:** `especificacao_qa_aurora_bay.md` (`RN-RES-06`, `RN-RES-11`)

## Regras consideradas

| # | Regra ou informação | Classe | Observação |
|---|---|---|---|
| R21 | O histórico de criação e alterações de status é exibido em linha do tempo. | Explícita | |
| R22 | A consulta pública funciona sem login, exige código informado, aceita o código sem diferenciar maiúsculas/minúsculas e exibe opção de pagamento quando a reserva estiver pendente. | Explícita | |
| R39 | Código inexistente informa que nenhuma reserva foi encontrada. | Explícita | |

---

**Funcionalidade:** Consulta pública de reserva por código  
**Como** cliente, **eu quero** consultar minha reserva usando apenas o código único, **para que** eu acompanhe o status, os pagamentos e o histórico sem precisar criar conta.

## Caminho principal

**Cenário:** Consultar reserva existente sem diferenciar maiúsculas e minúsculas  
*Regra de origem: R21, R22*  
**Dado** que existe uma reserva cadastrada com o código "AUR-CONF01"  
**Quando** eu consulto a reserva informando "aur-conf01"  
**Então** eu devo ver os detalhes da hospedagem, do hóspede, os pagamentos registrados e a linha do tempo do histórico de status

**Cenário:** Oferecer acesso ao pagamento ao consultar reserva pendente  
*Regra de origem: R22*  
**Dado** que existe uma reserva pendente com tentativa de pagamento recusado  
**Quando** eu consulto essa reserva pelo código  
**Então** eu devo ver o status pendente, o registro do pagamento recusado e a opção para efetuar o pagamento

## Exceções e casos limite

**Cenário:** Informar quando o código consultado não corresponder a nenhuma reserva  
*Regra de origem: R39*  
**Quando** eu consulto a reserva pelo código inexistente "AUR-000000"  
**Então** eu devo ser informado de que nenhuma reserva foi encontrada para o código informado

**Cenário:** Impedir consulta sem informar o código  
*Regra de origem: R22*  
**Quando** eu tento consultar uma reserva sem informar o código  
**Então** eu devo ser informado de que o código da reserva é obrigatório

## Rastreabilidade

| Regra | Cenários |
|---|---|
| R21 | Consultar reserva existente sem diferenciar maiúsculas e minúsculas |
| R22 | Consultar reserva existente sem diferenciar maiúsculas e minúsculas; Oferecer acesso ao pagamento ao consultar reserva pendente; Impedir consulta sem informar o código |
| R39 | Informar quando o código consultado não corresponder a nenhuma reserva |

## Perguntas para os Três Amigos

| # | Pergunta ou hipótese | Por que importa | Relacionado | Quem decide |
|---|---|---|---|---|
| P6 | **Dúvida:** Quando uma reserva confirmada é cancelada, o pagamento aprovado permanece com status `aprovado` na consulta pública ou muda para estornado/cancelado? | Impacta o que o cliente visualiza ao consultar sua reserva cancelada. | R21, R22 | Produto |
| P9 | **Dúvida:** O cancelamento de reserva é exclusivamente administrativo ou o cliente também deveria poder cancelar pela consulta pública? | Confirma se há requisito ausente na área pública. | R22 | Produto |
