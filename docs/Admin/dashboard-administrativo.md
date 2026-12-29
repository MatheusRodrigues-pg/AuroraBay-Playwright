# Especificação: Dashboard Administrativo

**Origem:** `especificacao_qa_aurora_bay.md` (`RN-DISP-03`, `RN-ADM-01`, `RN-ADM-02`)

## Regras consideradas

| # | Regra ou informação | Classe | Observação |
|---|---|---|---|
| R3 | Cancelar uma reserva confirmada libera a disponibilidade do quarto e impacta a ocupação e a receita simulada. | Explícita | |
| R34 | O dashboard consolida contagens de reservas por status (incluindo concluídas), receita simulada (pagamentos aprovados de reservas confirmadas ou concluídas), receita pendente, ticket médio, ocupação hoje e nos próximos 30 dias, contagem de quartos ativos/inativos, próximos check-ins (7 dias) e reservas recentes. | Explícita | |

---

**Funcionalidade:** Indicadores operacionais no dashboard administrativo  
**Como** membro da equipe administrativa, **eu quero** acompanhar indicadores consolidados de reservas, receita e ocupação, **para que** eu monitore a operação do hotel em tempo real.

**Contexto:**  
**Dado** que estou autenticado como membro da equipe administrativa

## Caminho principal

**Cenário:** Atualizar indicadores após confirmação de nova reserva  
*Regra de origem: R34*  
**Dado** que o dashboard exibe os totais atuais de reservas confirmadas e receita simulada  
**Quando** uma reserva pendente de R$ 1.000 tem pagamento aprovado e eu consulto novamente o dashboard  
**Então** a contagem de reservas confirmadas deve aumentar em 1  
**E** a receita simulada deve aumentar em R$ 1.000

**Cenário:** Recalcular indicadores após cancelamento de reserva confirmada  
*Regra de origem: R3, R34*  
**Dado** que existe uma reserva confirmada contabilizada na receita simulada e na ocupação  
**Quando** essa reserva é cancelada e eu consulto novamente o dashboard  
**Então** a contagem de reservas canceladas deve aumentar em 1  
**E** a receita simulada e a taxa de ocupação devem ser recalculadas sem essa reserva

## Exceções e casos limite

**Cenário:** Exibir painel sem erro quando não houver check-ins nos próximos 7 dias  
*Regra de origem: R34*  
**Dado** que não há reservas com check-in previsto para os próximos 7 dias  
**Quando** eu acesso o dashboard administrativo  
**Então** a área de próximos check-ins deve informar a ausência de registros sem prejudicar os demais indicadores

## Rastreabilidade

| Regra | Cenários |
|---|---|
| R3 | Recalcular indicadores após cancelamento de reserva confirmada |
| R34 | Atualizar indicadores após confirmação de nova reserva; Recalcular indicadores após cancelamento de reserva confirmada; Exibir painel sem erro quando não houver check-ins nos próximos 7 dias |

## Perguntas para os Três Amigos

| # | Pergunta ou hipótese | Por que importa | Relacionado | Quem decide |
|---|---|---|---|---|
| P7 | **Dúvida:** O fuso horário do hotel (`America/Sao_Paulo`) também governa o cálculo da ocupação "hoje" e dos próximos 7 dias no dashboard? | Evita divergências próximas à meia-noite ou em servidores UTC. | R34 | DEV e Produto |
