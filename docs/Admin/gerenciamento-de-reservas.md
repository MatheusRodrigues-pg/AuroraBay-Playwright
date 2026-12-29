# Especificação: Gerenciamento de Reservas

**Origem:** `especificacao_qa_aurora_bay.md` (`RN-DISP-03`, `RN-RES-08` a `RN-RES-11`, `RN-ADM-01`, `RN-ADM-02`)

## Regras consideradas

| # | Regra ou informação | Classe | Observação |
|---|---|---|---|
| R3 | Cancelar uma reserva confirmada libera imediatamente a disponibilidade do quarto para o período. | Explícita | |
| R6 | Pesquisas por texto ignoram acentos e diferenças entre maiúsculas e minúsculas. | Explícita | |
| R18 | Máquina de estados: `pendente` → `confirmada` (exige pagamento aprovado) ou `cancelada`; `confirmada` → `cancelada` ou `concluída` (exige check-in <= hoje); `cancelada` e `concluída` são estados finais. | Explícita | |
| R19 | Apenas reservas com status `pendente` podem ter quarto, datas ou hóspedes alterados. | Explícita | Ver dúvidas P8 e P12. |
| R20 | Apenas reservas `pendente` ou `cancelada` podem ser excluídas (exclusivo do Administrador). | Explícita | |
| R21 | Toda alteração de status registra entrada no histórico com origem, destino, autor, motivo (quando informado) e data/hora. | Explícita | |
| R31 | Recepcionista pode consultar e alterar status de reservas, mas não pode excluir reservas nem clientes. | Explícita | |

---

**Funcionalidade:** Gestão administrativa de reservas  
**Como** membro da equipe administrativa, **eu quero** consultar, filtrar, alterar status e gerenciar reservas conforme a máquina de estados, **para que** a operação mantenha histórico auditável e disponibilidade correta.

## Caminho principal

**Cenário:** Pesquisar e filtrar reservas por status e dados do hóspede  
*Regra de origem: R6, R31*  
**Dado** que estou autenticado como membro da equipe administrativa  
**E** existem reservas em diferentes status e para diferentes hóspedes  
**Quando** eu filtro por status pendente e pesquiso pelo e-mail de um cliente  
**Então** apenas as reservas pendentes daquele cliente devem ser exibidas

**Cenário:** Cancelar reserva confirmada liberando disponibilidade e registrando histórico  
*Regra de origem: R3, R18, R21*  
**Dado** que o Recepcionista está autenticado  
**E** existe uma reserva confirmada para um quarto em período futuro  
**Quando** o Recepcionista cancela essa reserva informando o motivo "Solicitação do hóspede"  
**Então** o status da reserva deve mudar para cancelada  
**E** o histórico deve registrar a transição com o autor e o motivo informado  
**E** o quarto deve voltar a ficar disponível para o período

**Cenário:** Concluir reserva confirmada cuja data de check-in já foi atingida  
*Regra de origem: R18, R21*  
**Dado** que estou autenticado como membro da equipe administrativa  
**E** existe uma reserva confirmada com data de check-in igual ou anterior à data atual  
**Quando** eu altero o status da reserva para concluída  
**Então** o status da reserva deve mudar para concluída  
**E** o histórico deve registrar a conclusão com o autor

## Exceções e casos limite

**Esquema do Cenário:** Impedir transições de status proibidas na máquina de estados  
*Regra de origem: R18*  
**Dado** que estou autenticado como membro da equipe administrativa  
**E** existe uma reserva na condição <estado_inicial>  
**Quando** eu tento alterar o status dessa reserva para <estado_destino>  
**Então** a transição deve ser rejeitada informando <motivo>  
**E** o status da reserva deve permanecer inalterado

**Exemplos:**

| estado_inicial | estado_destino | motivo |
|---|---|---|
| pendente sem pagamento aprovado | confirmada | exigência de pagamento aprovado |
| confirmada com check-in futuro | concluída | que a data de check-in ainda não foi atingida |
| cancelada | confirmada | transição de status inválida |
| concluída | cancelada | transição de status inválida |

**Esquema do Cenário:** Controlar exclusão de reservas por status e perfil  
*Regra de origem: R20, R31*  
**Dado** que o usuário <perfil> está autenticado  
**E** existe uma reserva com status <status>  
**Quando** o usuário <perfil> tenta excluir essa reserva  
**Então** o resultado deve ser <resultado>

**Exemplos:**

| perfil | status | resultado |
|---|---|---|
| Administrador | pendente | reserva excluída permanentemente |
| Administrador | cancelada | reserva excluída permanentemente |
| Administrador | confirmada | exclusão impedida por status não excluível |
| Administrador | concluída | exclusão impedida por status não excluível |
| Recepcionista | pendente | operação negada por falta de permissão |

**Esquema do Cenário:** Permitir edição de dados da hospedagem apenas em reservas pendentes  
*Regra de origem: R19*  
**Dado** que estou autenticado como membro da equipe administrativa  
**E** existe uma reserva com status <status>  
**Quando** eu tento alterar o quarto, as datas ou a quantidade de hóspedes dessa reserva  
**Então** o resultado deve ser <resultado>

**Exemplos:**

| status | resultado |
|---|---|
| pendente | reserva atualizada com sucesso |
| confirmada | edição impedida por status não editável |
| cancelada | edição impedida por status não editável |
| concluída | edição impedida por status não editável |

## Rastreabilidade

| Regra | Cenários |
|---|---|
| R3 | Cancelar reserva confirmada liberando disponibilidade e registrando histórico |
| R6 | Pesquisar e filtrar reservas por status e dados do hóspede |
| R18 | Cancelar reserva confirmada liberando disponibilidade e registrando histórico; Concluir reserva confirmada cuja data de check-in já foi atingida; Impedir transições de status proibidas na máquina de estados |
| R19 | Permitir edição de dados da hospedagem apenas em reservas pendentes |
| R20 | Controlar exclusão de reservas por status e perfil |
| R21 | Cancelar reserva confirmada liberando disponibilidade e registrando histórico; Concluir reserva confirmada cuja data de check-in já foi atingida |
| R31 | Pesquisar e filtrar reservas por status e dados do hóspede; Controlar exclusão de reservas por status e perfil |

## Perguntas para os Três Amigos

| # | Pergunta ou hipótese | Por que importa | Relacionado | Quem decide |
|---|---|---|---|---|
| P6 | **Dúvida:** Quando uma reserva confirmada é cancelada, o pagamento aprovado permanece com status `aprovado` no histórico ou muda para estornado/cancelado? | Impacta o histórico exibido e os relatórios financeiros. | R3, R18 | Produto |
| P7 | **Dúvida:** O fuso horário do hotel (`America/Sao_Paulo`) também governa a elegibilidade de conclusão (`check_in <= hoje`)? | Evita divergências próximas à meia-noite ou em servidores UTC. | R18 | DEV e Produto |
| P8 | **Dúvida:** Se a diária de um quarto mudar após a criação de uma reserva pendente, editar apenas as observações dessa reserva mantém o valor congelado ou recalcula o total com a nova diária? | Define o limite do congelamento de preço (`RN-RES-05`). | R19 | Produto e DEV |
| P12 | **Dúvida:** A edição de reserva pendente e o cadastro/edição/exclusão de clientes terão interface na área administrativa ou são operados apenas via API? | Define escopo de testes E2E de interface vs. testes de contrato/API. | R19, R31 | Produto e DEV |
