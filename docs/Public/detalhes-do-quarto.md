# Especificação: Detalhes do Quarto e Verificação de Disponibilidade

**Origem:** `especificacao_qa_aurora_bay.md` (`RN-DISP-01` a `RN-DISP-05`, `RN-RES-01` a `RN-RES-05`, `BUG-02`)

## Regras consideradas

| # | Regra ou informação | Classe | Observação |
|---|---|---|---|
| R1 | Um quarto não pode ter duas reservas confirmadas com períodos sobrepostos; o intervalo `[check-in, check-out)` permite que o check-out de uma reserva coincida com o check-in de outra no mesmo dia. | Explícita | |
| R2 | Reservas pendentes não bloqueiam a disponibilidade do quarto. | Explícita | |
| R4 | A quantidade de hóspedes não pode ultrapassar a capacidade máxima do quarto (mínimo 1 hóspede). | Explícita | **Defeito conhecido (`BUG-02`):** na Suíte Romântica com Hidromassagem (anunciada para 2 hóspedes), a validação rejeita 2 ou mais hóspedes. |
| R5 | Quartos inativos não podem receber novas reservas e sinalizam que estão inativos quando acessados diretamente. | Explícita | |
| R14 | O valor total estimado é calculado automaticamente como `preço da diária × quantidade de noites`. | Explícita | |
| R39 | Ao consultar um quarto inexistente, o usuário é informado de que o item não foi encontrado. | Explícita | |

---

**Funcionalidade:** Consulta de detalhes e disponibilidade do quarto  
**Como** cliente, **eu quero** simular datas e quantidade de hóspedes nos detalhes de um quarto, **para que** eu confirme o valor total e a disponibilidade antes de reservar.

## Caminho principal

**Cenário:** Calcular valor total e confirmar disponibilidade em período livre  
*Regra de origem: R14*  
**Dado** que o quarto "Deluxe King Vista Mar" está ativo, tem diária de R$ 500 e comporta 2 hóspedes  
**E** não possui reservas confirmadas para o período desejado  
**Quando** eu consulto a disponibilidade para 3 noites e 2 hóspedes  
**Então** o quarto deve ser apresentado como disponível  
**E** o valor total estimado deve ser R$ 1.500  
**E** a opção de iniciar a reserva deve ficar habilitada

**Cenário:** Permitir reserva quando o check-in coincide com o check-out de outra reserva confirmada  
*Regra de origem: R1*  
**Dado** que um quarto ativo possui uma reserva confirmada com check-in no dia 10 e check-out no dia 13  
**Quando** eu consulto a disponibilidade desse quarto com check-in no dia 13 e check-out no dia 15  
**Então** o quarto deve ser apresentado como disponível para o período

**Cenário:** Manter quarto disponível quando existir apenas reserva pendente no mesmo período  
*Regra de origem: R2*  
**Dado** que um quarto ativo possui apenas uma reserva com status pendente para o período de 10 a 13  
**Quando** eu consulto a disponibilidade desse quarto para o mesmo período  
**Então** o quarto deve ser apresentado como disponível

**Cenário:** Aceitar quantidade de hóspedes no limite da capacidade anunciada da Suíte Romântica com Hidromassagem  
*Regra de origem: R4 (ponto de detecção do BUG-02)*  
**Dado** que o quarto "Suíte Romântica com Hidromassagem" está ativo e anunciado com capacidade para 2 hóspedes  
**E** está livre para o período desejado  
**Quando** eu consulto a disponibilidade desse quarto para 2 hóspedes  
**Então** o quarto deve ser apresentado como disponível  
**E** a opção de iniciar a reserva deve ficar habilitada

## Exceções e casos limite

**Cenário:** Impedir reserva quando o período se sobrepõe a uma reserva confirmada  
*Regra de origem: R1*  
**Dado** que um quarto ativo possui uma reserva confirmada de 10 a 13  
**Quando** eu consulto a disponibilidade desse quarto de 12 a 15  
**Então** eu devo ser informado de que o quarto está indisponível no período  
**E** a opção de iniciar a reserva deve permanecer indisponível

**Cenário:** Impedir reserva quando a quantidade de hóspedes ultrapassa a capacidade do quarto  
*Regra de origem: R4*  
**Dado** que um quarto ativo possui capacidade máxima para 2 hóspedes  
**Quando** eu consulto a disponibilidade desse quarto para 3 hóspedes  
**Então** eu devo ser informado de que a quantidade de hóspedes excede a capacidade do quarto  
**E** a opção de iniciar a reserva deve permanecer indisponível

**Cenário:** Impedir reserva ao acessar detalhes de um quarto inativo  
*Regra de origem: R5*  
**Dado** que um quarto está desativado  
**Quando** eu acesso os detalhes desse quarto  
**Então** eu devo ser informado de que o quarto está inativo  
**E** não devo conseguir iniciar uma reserva para ele

**Cenário:** Informar quando o quarto consultado não existir  
*Regra de origem: R39*  
**Quando** eu tento acessar os detalhes de um quarto inexistente  
**Então** eu devo ser informado de que o quarto não foi encontrado

## Rastreabilidade

| Regra | Cenários |
|---|---|
| R1 | Permitir reserva quando o check-in coincide com o check-out de outra reserva confirmada; Impedir reserva quando o período se sobrepõe a uma reserva confirmada |
| R2 | Manter quarto disponível quando existir apenas reserva pendente no mesmo período |
| R4 | Aceitar quantidade de hóspedes no limite da capacidade anunciada da Suíte Romântica com Hidromassagem; Impedir reserva quando a quantidade de hóspedes ultrapassa a capacidade do quarto |
| R5 | Impedir reserva ao acessar detalhes de um quarto inativo |
| R14 | Calcular valor total e confirmar disponibilidade em período livre |
| R39 | Informar quando o quarto consultado não existir |
