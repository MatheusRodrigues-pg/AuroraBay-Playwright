# Especificação: Criação de Reserva

**Origem:** `especificacao_qa_aurora_bay.md` (`RN-DISP-01`, `RN-DISP-04`, `RN-DISP-05`, `RN-RES-01` a `RN-RES-07`, `RN-RES-11`)

## Regras consideradas

| # | Regra ou informação | Classe | Observação |
|---|---|---|---|
| R1 | Um quarto não pode receber nova reserva em período já confirmado. | Explícita | |
| R10 | A data de check-in deve ser igual ou posterior à data atual do hotel (fuso horário do hotel, padrão `America/Sao_Paulo`). | Explícita | |
| R11 | A data de check-out deve ser posterior à data de check-in (mínimo 1 noite). | Explícita | |
| R12 | A estadia máxima por reserva é de 30 noites. | Explícita | |
| R13 | A antecedência máxima permitida para o check-in é de 365 dias a partir da data atual. | Explícita | |
| R14 | O valor total da reserva é calculado como `preço da diária × noites`, congelando o valor vigente no momento da criação. | Explícita | |
| R15 | Dados obrigatórios do responsável: nome (3 a 120 caracteres), e-mail válido, telefone (10 dígitos fixo ou 11 dígitos celular) e CPF válido. | Explícita | Ver contradição em P1. |
| R16 | Se o e-mail informado já pertencer a um cliente cadastrado, os dados do cliente são atualizados e a nova reserva é vinculada a ele. | Explícita | Ver dúvida em P2. |
| R17 | Toda reserva recebe código único `AUR-XXXXXX` e status inicial `pendente`. | Explícita | |
| R21 | A criação da reserva registra entrada inicial no histórico. | Explícita | |

---

**Funcionalidade:** Criação de reserva de hospedagem  
**Como** cliente, **eu quero** informar meus dados e o período da hospedagem, **para que** minha reserva seja registrada com valor calculado e código único para pagamento.

**Contexto:**  
**Dado** que o quarto "Deluxe King Vista Mar" está ativo, tem diária de R$ 500 e capacidade para 2 hóspedes

## Caminho principal

**Cenário:** Criar reserva válida com cálculo automático e status inicial pendente  
*Regra de origem: R14, R15, R17, R21*  
**Quando** eu solicito uma reserva para 2 noites futuras, 2 hóspedes e informo nome, e-mail, telefone e CPF válidos  
**Então** minha reserva deve ser criada com status pendente  
**E** deve receber um código único no formato AUR-XXXXXX  
**E** o valor total deve ser R$ 1.000  
**E** o histórico da reserva deve registrar a criação  
**E** eu devo ser direcionado para a etapa de pagamento

## Cenários baseados em hipótese

**Cenário:** Vincular nova reserva ao cliente existente pelo mesmo e-mail  
*Regra de origem: R16*  
*Hipótese a validar: ver pergunta P2 sobre política de atualização de dados quando o e-mail já existe*  
**Dado** que já existe um cliente cadastrado com o e-mail "ana.souza@example.com"  
**Quando** eu crio uma nova reserva válida utilizando o e-mail "ana.souza@example.com"  
**Então** a nova reserva deve ser vinculada ao cadastro existente de "ana.souza@example.com"  
**E** os dados cadastrais do cliente devem refletir as informações atualizadas

## Exceções e casos limite

**Esquema do Cenário:** Validar fronteiras de datas na criação da reserva  
*Regra de origem: R10, R11, R12, R13*  
**Quando** eu solicito uma reserva com check-in <check_in> e check-out <check_out> e dados pessoais válidos  
**Então** o resultado da criação deve ser <resultado>

**Exemplos:**

| check_in | check_out | resultado |
|---|---|---|
| hoje | amanhã (1 noite) | reserva criada com status pendente |
| ontem | amanhã | rejeitada por check-in no passado |
| daqui a 10 dias | daqui a 10 dias (0 noites) | rejeitada por período inválido |
| daqui a 10 dias | daqui a 40 dias (30 noites) | reserva criada com status pendente |
| daqui a 10 dias | daqui a 41 dias (31 noites) | rejeitada por exceder o máximo de 30 noites |
| daqui a 365 dias | daqui a 366 dias | reserva criada com status pendente |
| daqui a 366 dias | daqui a 367 dias | rejeitada por exceder a antecedência máxima de 365 dias |

**Esquema do Cenário:** Validar dados obrigatórios do responsável pela reserva  
*Regra de origem: R15*  
**Quando** eu tento criar uma reserva para período válido informando <campo_invalido>  
**Então** a reserva não deve ser criada  
**E** eu devo ser informado do erro de validação correspondente

**Exemplos:**

| campo_invalido |
|---|
| nome com menos de 3 caracteres |
| e-mail em formato inválido |
| telefone com menos de 10 dígitos |
| CPF não informado |
| CPF com dígitos verificadores inválidos |

**Cenário:** Impedir criação de reserva em período já confirmado para o quarto  
*Regra de origem: R1*  
**Dado** que o quarto já possui uma reserva confirmada para o período desejado  
**Quando** eu tento criar uma nova reserva para esse mesmo período  
**Então** a reserva não deve ser criada  
**E** eu devo ser informado de que o quarto está indisponível para o período

## Rastreabilidade

| Regra | Cenários |
|---|---|
| R1 | Impedir criação de reserva em período já confirmado para o quarto |
| R10–R13 | Validar fronteiras de datas na criação da reserva |
| R14 | Criar reserva válida com cálculo automático e status inicial pendente |
| R15 | Criar reserva válida com cálculo automático e status inicial pendente; Validar dados obrigatórios do responsável pela reserva |
| R16 | Vincular nova reserva ao cliente existente pelo mesmo e-mail (hipótese) |
| R17, R21 | Criar reserva válida com cálculo automático e status inicial pendente |

## Perguntas para os Três Amigos

| # | Pergunta ou hipótese | Por que importa | Relacionado | Quem decide |
|---|---|---|---|---|
| P1 | **Contradição:** No Fluxo Principal da documentação original o CPF aparece como "opcional", mas nas regras de negócio e validações é obrigatório. Confirmar que a obrigatoriedade do CPF é a regra definitiva. | Elimina ambiguidade de requisito. | R15 | Produto |
| P2 | **Dúvida:** Ao criar uma reserva com e-mail de cliente já existente, devemos atualizar automaticamente nome, telefone e CPF mesmo que divirjam do cadastro atual? | Fluxo público sem autenticação pode permitir sobrescrita indevida de dados de outro cliente. | R16 | Produto e DEV |
| P11 | **Dúvida:** Existe limite máximo de caracteres para observações da reserva? | Define valor-limite para esse campo opcional. | R15 | Produto e DEV |
