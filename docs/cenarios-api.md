# Especificação: Cenários Exclusivos de API REST

**Origem:** Documentação técnica e funcional do projeto (`api-reference.md`, `business-rules.md`, `database.md`, `authentication.md`, `booking.md`, `payment.md`, `reservation-management.md`, `room-management.md`, `amenities-management.md`, `admin-dashboard.md`, `environment-setup.md`)

**Base URL local:** `http://localhost:3000/api`

---

## Objetivo e Escopo Exclusivo de API

Este documento reúne os cenários de teste que **não possuem cobertura de interface gráfica (UI)** ou que exigem **validação direta no contrato REST** (status HTTP, códigos de erro padronizados, headers `Authorization: Bearer <token>`, paginação `meta`, métodos `PUT`/`PATCH`/`DELETE`, bypass de validações de front-end e controle de acesso RBAC).

### O que torna estes cenários exclusivos de API
- **Endpoints sem tela na aplicação:** `/api/health`, `/api/test/reset`, CRUD completo de `/api/customers`, listagem/detalhe de `/api/payments`, `/api/payments/test-cards`, edição de reserva via `PUT /api/reservations/:id` e consulta dedicada `/api/reservations/:id/history`.
- **Contratos HTTP e segurança:** envelope padronizado (`success`, `data`, `meta`, `error.code`, `error.details`), respostas `204 No Content` sem corpo, autenticação stateless via header `Authorization: Bearer <token>`, rejeição de tokens malformados/expirados (`401 INVALID_TOKEN`) e isolamento de permissões entre `admin` e `receptionist` (`403 FORBIDDEN`).
- **Validações de backend (bypass de UI):** regras de negócio que a UI bloqueia preventivamente no formulário, mas que precisam ser garantidas pelo backend contra requisições diretas (CPF inválido, quarto inativo, datas fora da janela, capacidade excedida, transições inválidas da máquina de estados e concorrência de pagamento).
- **Inspeção direta de defeitos conhecidos:** validação exata dos valores persistidos no payload JSON para `BUG-01` (11 parcelas) e `BUG-02` (`suite-romantica-hidro`).

---

## Regras e Contratos Considerados

| # | Regra / Contrato | Referência |
|---|---|---|
| C1 | Respostas de sucesso seguem `{ success: true, data, meta? }` (`meta` presente em listagens paginadas); `DELETE` bem-sucedido retorna `204 No Content` sem corpo. | `api-reference.md` |
| C2 | Respostas de erro seguem `{ success: false, error: { code, message, details? } }` com status HTTP semântico (`400`, `401`, `403`, `404`, `409`, `422`). | `api-reference.md` |
| C3 | Endpoints protegidos aceitam JWT via header `Authorization: Bearer <token>`; ausência retorna `401 UNAUTHORIZED` e token malformado/expirado retorna `401 INVALID_TOKEN`. | `RN-ADM-01`, `authentication.md` |
| C4 | Perfil `admin` tem acesso total; `receptionist` pode acessar dashboard e gerenciar reservas/clientes (exceto excluir), mas recebe `403 FORBIDDEN` em escrita de quartos/comodidades e exclusão de reservas/clientes. | `RN-ADM-02` |
| C5 | Usuário com `is_active = false` recebe `403 USER_INACTIVE` no login. | `RN-ADM-03` |
| C6 | Quartos e clientes com reservas vinculadas não podem ser excluídos (`409 ROOM_HAS_RESERVATIONS` / `409 CUSTOMER_HAS_RESERVATIONS`). | `RN-ADM-04` |
| C7 | Disponibilidade usa intervalo `[check_in, check_out)` apenas para reservas `confirmed`; reservas `pending` não bloqueiam até pagamento aprovado (`409 ROOM_UNAVAILABLE` na disputa). | `RN-DISP-01`, `RN-DISP-02`, `RN-DISP-03` |
| C8 | Capacidade máxima (`422 CAPACITY_EXCEEDED`) e quarto inativo (`422 ROOM_INACTIVE`) são validados na API; **BUG-02** faz `suite-romantica-hidro` rejeitar `guests >= 2`. | `RN-DISP-04`, `RN-DISP-05`, `BUG-02` |
| C9 | Regras de reserva: check-in >= hoje (`422 CHECKIN_IN_PAST`), check-out > check-in (`422 INVALID_DATE_RANGE`), máx. 30 noites (`422 MAX_STAY_EXCEEDED`), máx. 365 dias (`422 BOOKING_TOO_FAR_AHEAD`), CPF válido obrigatório (`400 VALIDATION_ERROR`), preço congelado (`price_per_night * nights`) e busca sem acentos/case-insensitive. | `RN-RES-01` a `RN-RES-07` |
| C10 | Máquina de estados (`PATCH`), edição apenas de `pending` (`PUT`, `422 RESERVATION_NOT_EDITABLE`), exclusão apenas de `pending`/`cancelled` (`DELETE`, `409 RESERVATION_NOT_DELETABLE`) e trilha em `reservation_status_history`. | `RN-RES-08` a `RN-RES-11` |
| C11 | Pagamentos: elegibilidade (`409 RESERVATION_ALREADY_PAID`, `422 RESERVATION_NOT_PAYABLE`, `422 RESERVATION_EXPIRED`), validade do cartão (`422 CARD_EXPIRED`), Luhn/campos (`400 VALIDATION_ERROR`) e +10% em 2x–12x; **BUG-01** subtrai R$ 100,00 em 11x no backend. | `RN-PAY-01` a `RN-PAY-08`, `BUG-01` |

---

## 1. Utilitários e Saúde da API (`/api/health`, `/api/test/reset`)

**Funcionalidade:** Verificação de saúde da API e reset de massa de testes  
**Como** consumidor ou suíte automatizada, **eu quero** verificar a conectividade da API com o banco e resetar a massa quando permitido, **para que** o ambiente seja validado e mantido determinístico.

**Cenário:** Verificar saúde da API e conexão com o PostgreSQL  
*Regra de origem: C1*  
**Quando** eu envio uma requisição `GET /api/health` sem autenticação  
**Então** a resposta deve retornar status `200`  
**E** o corpo deve seguir o padrão `{ success: true, data: ... }` indicando `"database": "connected"`

**Cenário:** Recarregar massa de testes quando `ALLOW_TEST_RESET=true`  
*Regra de origem: C1*  
**Dado** que a aplicação está executando com `ALLOW_TEST_RESET=true`  
**Quando** eu envio uma requisição `POST /api/test/reset`  
**Então** a resposta deve retornar status `200`  
**E** os dados iniciais do seed devem estar restaurados no banco de dados

**Cenário:** Bloquear reset de massa quando `ALLOW_TEST_RESET=false`  
*Regra de origem: C2*  
**Dado** que a aplicação está executando com `ALLOW_TEST_RESET=false`  
**Quando** eu envio uma requisição `POST /api/test/reset`  
**Então** a resposta deve retornar status `403` no formato padrão de erro  
**E** os dados atuais do banco não devem ser alterados

---

## 2. Autenticação JWT, Contrato de Sessão e RBAC (`/api/auth/*`)

**Funcionalidade:** Autenticação via Bearer Token e proteção de endpoints  
**Como** cliente da API REST, **eu quero** obter e utilizar um token JWT válido no header `Authorization`, **para que** apenas usuários autenticados e autorizados acessem endpoints protegidos.

**Cenário:** Autenticar com credenciais válidas e validar contrato do token JWT  
*Regra de origem: C1, C3*  
**Quando** eu envio `POST /api/auth/login` com e-mail e senha válidos de um usuário ativo  
**Então** a resposta deve retornar status `200`  
**E** o objeto `data` deve conter `token`, `user`, `tokenType` e `expiresIn`  
**E** ao enviar `GET /api/auth/me` com o header `Authorization: Bearer <token>`, a resposta deve retornar status `200` com os dados do usuário autenticado

**Esquema do Cenário:** Rejeitar login com payload inválido, credenciais incorretas ou usuário inativo  
*Regra de origem: C2, C5*  
**Quando** eu envio `POST /api/auth/login` com <cenario_login>  
**Então** a resposta deve retornar status <status>  
**E** o campo `error.code` deve ser `<codigo_erro>`

**Exemplos:**

| cenario_login | status | codigo_erro |
|---|---|---|
| payload sem e-mail ou com formato inválido | 400 | VALIDATION_ERROR |
| senha incorreta para usuário cadastrado | 401 | INVALID_CREDENTIALS |
| e-mail não cadastrado | 401 | INVALID_CREDENTIALS |
| credenciais válidas de usuário inativo (`inativo@aurorabay.com`) | 403 | USER_INACTIVE |

**Esquema do Cenário:** Rejeitar acesso a endpoints protegidos sem token ou com token inválido  
*Regra de origem: C2, C3*  
**Quando** eu envio `<metodo> <rota>` utilizando <estado_token>  
**Então** a resposta deve retornar status `401`  
**E** o campo `error.code` deve ser `<codigo_erro>`

**Exemplos:**

| metodo | rota | estado_token | codigo_erro |
|---|---|---|---|
| GET | /api/auth/me | nenhum header Authorization | UNAUTHORIZED |
| GET | /api/admin/dashboard | nenhum header Authorization | UNAUTHORIZED |
| GET | /api/customers | nenhum header Authorization | UNAUTHORIZED |
| GET | /api/payments | nenhum header Authorization | UNAUTHORIZED |
| GET | /api/reservations | token JWT malformado | INVALID_TOKEN |
| GET | /api/auth/me | token JWT com assinatura inválida ou expirado | INVALID_TOKEN |

**Cenário:** Limpar cookie de sessão via endpoint de logout  
*Regra de origem: C1*  
**Quando** eu envio `POST /api/auth/logout`  
**Então** a resposta deve retornar status `200`  
**E** o cookie `aurora_admin_token` deve ser limpo nos headers de resposta

---

## 3. Gestão de Clientes (`/api/customers`) — Exclusivo de API

**Funcionalidade:** CRUD e consultas de clientes via API REST  
**Como** sistema administrativo autenticado, **eu quero** listar, consultar, cadastrar, atualizar e excluir clientes via API, **para que** o cadastro de hóspedes seja gerenciado com integridade referencial e controle de permissões.

**Cenário:** Listar clientes com paginação e busca sem acentos  
*Regra de origem: C1, C9*  
**Dado** que estou autenticado com token Bearer válido (`admin` ou `receptionist`)  
**Quando** eu envio `GET /api/customers?q=joao&page=1&pageSize=10`  
**Então** a resposta deve retornar status `200`  
**E** deve retornar os clientes correspondentes ignorando acentos e maiúsculas/minúsculas  
**E** deve incluir o objeto `meta` com `page`, `pageSize`, `total` e `totalPages`

**Cenário:** Consultar detalhes de um cliente existente com suas reservas vinculadas  
*Regra de origem: C1*  
**Dado** que existe um cliente cadastrado com reservas vinculadas  
**Quando** eu envio `GET /api/customers/:id` autenticado  
**Então** a resposta deve retornar status `200` com os dados do cliente e a lista de suas reservas

**Cenário:** Retornar `404` ao consultar, atualizar ou excluir cliente inexistente  
*Regra de origem: C2*  
**Dado** que estou autenticado como `admin`  
**Quando** eu envio `GET`, `PUT` ou `DELETE` para `/api/customers/999999`  
**Então** a resposta deve retornar status `404` no formato padrão de erro

**Cenário:** Cadastrar e atualizar cliente com sucesso  
*Regra de origem: C1, C4*  
**Dado** que estou autenticado como `admin` ou `receptionist`  
**Quando** eu envio `POST /api/customers` com nome, e-mail único, telefone e CPF válidos  
**Então** a resposta deve retornar status `201` com o cliente criado  
**E** ao enviar `PUT /api/customers/:id` com dados atualizados válidos, a resposta deve retornar status `200` refletindo as alterações

**Cenário:** Impedir cadastro ou atualização de cliente com e-mail duplicado  
*Regra de origem: C2*  
**Dado** que já existe um cliente cadastrado com o e-mail `ana.souza@example.com`  
**Quando** eu envio `POST /api/customers` (ou `PUT /api/customers/:id` de outro cliente) utilizando o mesmo e-mail  
**Então** a resposta deve retornar status `409`  
**E** o campo `error.code` deve ser `EMAIL_ALREADY_EXISTS`

**Cenário:** Rejeitar cadastro de cliente com dados inválidos  
*Regra de origem: C2*  
**Dado** que estou autenticado  
**Quando** eu envio `POST /api/customers` com campos obrigatórios ausentes ou e-mail malformado  
**Então** a resposta deve retornar status `400`  
**E** o campo `error.code` deve ser `VALIDATION_ERROR` com os campos inválidos listados em `error.details`

**Esquema do Cenário:** Controlar exclusão de clientes por vínculo de reservas e perfil  
*Regra de origem: C1, C4, C6*  
**Dado** que estou autenticado com o perfil `<perfil>`  
**E** existe um cliente na condição `<condicao_cliente>`  
**Quando** eu envio `DELETE /api/customers/:id`  
**Então** a resposta deve retornar status `<status>`  
**E** o comportamento esperado deve ser `<resultado>`

**Exemplos:**

| perfil | condicao_cliente | status | resultado |
|---|---|---|---|
| admin | sem reservas vinculadas | 204 | corpo vazio e registro removido do banco |
| admin | com reservas vinculadas | 409 | `error.code = CUSTOMER_HAS_RESERVATIONS` |
| receptionist | sem reservas vinculadas | 403 | `error.code = FORBIDDEN` |

---

## 4. Quartos e Disponibilidade (`/api/rooms`)

**Funcionalidade:** Contrato de listagem, busca, disponibilidade e manutenção de quartos  
**Como** consumidor da API, **eu quero** consultar quartos por ID ou slug, validar disponibilidade e gerenciá-los via `POST`/`PUT`/`PATCH`/`DELETE`, **para que** regras de visibilidade, capacidade e permissões sejam garantidas no backend.

**Cenário:** Exigir autenticação para incluir quartos inativos na listagem  
*Regra de origem: C3, C8*  
**Quando** eu envio `GET /api/rooms?includeInactive=true` sem token de autenticação  
**Então** quartos inativos não devem ser expostos publicamente (retornando `401 UNAUTHORIZED` ou restringindo apenas aos ativos conforme contrato)  
**Quando** eu envio a mesma requisição autenticado com Bearer token válido  
**Então** a resposta deve retornar status `200` incluindo quartos com `isActive: false`

**Cenário:** Consultar quarto por ID numérico e por slug  
*Regra de origem: C1, C2*  
**Quando** eu envio `GET /api/rooms/1` e `GET /api/rooms/suite-romantica-hidro`  
**Então** ambas as requisições devem retornar status `200` com os dados completos do respectivo quarto  
**E** ao enviar `GET /api/rooms/inexistente-999` a resposta deve retornar status `404`

**Esquema do Cenário:** Validar filtros inválidos na listagem de quartos  
*Regra de origem: C2, C9*  
**Quando** eu envio `GET /api/rooms` com `<parametros>`  
**Então** a resposta deve retornar status `<status>` no formato padrão de erro

**Exemplos:**

| parametros | status |
|---|---|
| `?minPrice=1000&maxPrice=500` | 400 |
| `?checkIn=2027-05-10&checkOut=2027-05-10` | 422 |
| `?checkIn=2020-01-01&checkOut=2020-01-05` | 422 |

**Cenário:** Validar contrato de `GET /api/rooms/:id/availability` e fronteira `[check_in, check_out)`  
*Regra de origem: C1, C7*  
**Dado** que um quarto ativo possui uma reserva `confirmed` de `D+10` a `D+13`  
**Quando** eu consulto `GET /api/rooms/:id/availability?checkIn=D+13&checkOut=D+15&guests=2`  
**Então** a resposta deve retornar status `200`  
**E** `data` deve conter `available: true`, `nights: 2`, `totalAmount` igual a `2 * pricePerNight`, `reasons: []` e `bookedPeriods` listando o período ocupado  
**E** ao consultar `checkIn=D+11&checkOut=D+14`, deve retornar `available: false` com o motivo em `reasons`

**Cenário:** Detectar defeito conhecido `BUG-02` na verificação de disponibilidade via API  
*Regra de origem: C8 (`BUG-02`)*  
**Dado** que o quarto `suite-romantica-hidro` possui `capacity = 2` no cadastro  
**Quando** eu envio `GET /api/rooms/suite-romantica-hidro/availability?checkIn=D+20&checkOut=D+22&guests=2`  
**Então** pela especificação (`RN-DISP-04`) a API deveria retornar status `200` com `available: true`  
*(Nota: devido ao `BUG-02`, o backend retorna `422 CAPACITY_EXCEEDED` para `guests >= 2`)*

**Cenário:** Diferenciar atualização completa (`PUT`) e atualização parcial (`PATCH`) de quarto  
*Regra de origem: C1, C4*  
**Dado** que estou autenticado como `admin` e existe um quarto ativo  
**Quando** eu envio `PATCH /api/rooms/:id` contendo apenas `{ "isActive": false }`  
**Então** a resposta deve retornar status `200` alterando somente `isActive` e preservando todos os demais campos  
**Quando** eu envio `PUT /api/rooms/:id` com o payload completo atualizado  
**Então** a resposta deve retornar status `200` substituindo todos os atributos e associações `amenityIds`

**Esquema do Cenário:** Validar RBAC e conflitos nas operações de escrita de quartos  
*Regra de origem: C2, C4, C6*  
**Dado** que estou autenticado com o perfil `<perfil>`  
**Quando** eu envio `<metodo> <rota>` na condição `<condicao>`  
**Então** a resposta deve retornar status `<status>` e `error.code` igual a `<codigo_erro>`

**Exemplos:**

| perfil | metodo | rota | condicao | status | codigo_erro |
|---|---|---|---|---|---|
| receptionist | POST | /api/rooms | payload válido | 403 | FORBIDDEN |
| receptionist | PUT | /api/rooms/:id | payload válido | 403 | FORBIDDEN |
| receptionist | PATCH | /api/rooms/:id | `{ "isActive": false }` | 403 | FORBIDDEN |
| receptionist | DELETE | /api/rooms/:id | quarto sem reservas | 403 | FORBIDDEN |
| admin | POST | /api/rooms | nome/slug já existente | 409 | ROOM_SLUG_EXISTS |
| admin | DELETE | /api/rooms/:id | quarto com reservas vinculadas | 409 | ROOM_HAS_RESERVATIONS |

**Cenário:** Excluir quarto sem reservas retornando `204 No Content` sem corpo  
*Regra de origem: C1, C4*  
**Dado** que estou autenticado como `admin` e existe um quarto sem reservas vinculadas  
**Quando** eu envio `DELETE /api/rooms/:id`  
**Então** a resposta deve retornar status `204` com corpo vazio  
**E** uma consulta subsequente `GET /api/rooms/:id` deve retornar `404`

---

## 5. Comodidades (`/api/amenities`)

**Funcionalidade:** Consulta detalhada e manutenção de comodidades via API  
**Como** consumidor da API, **eu quero** consultar comodidades com seus quartos associados e gerenciá-las respeitando unicidade e RBAC, **para que** o catálogo e as associações `room_amenities` permaneçam consistentes.

**Cenário:** Consultar detalhes de comodidade e quartos associados por ID  
*Regra de origem: C1, C2*  
**Quando** eu envio `GET /api/amenities/:id` para uma comodidade existente  
**Então** a resposta deve retornar status `200` contendo os dados da comodidade e os quartos associados  
**E** para um ID inexistente deve retornar status `404`

**Cenário:** Buscar comodidades ignorando acentos e maiúsculas/minúsculas  
*Regra de origem: C1, C9*  
**Quando** eu envio `GET /api/amenities?q=hidromassagem` ou `GET /api/amenities?q=cafe`  
**Então** a resposta deve retornar status `200` filtrando corretamente as comodidades correspondentes

**Esquema do Cenário:** Validar unicidade, payload e RBAC em `/api/amenities`  
*Regra de origem: C2, C4*  
**Dado** que estou autenticado com o perfil `<perfil>`  
**Quando** eu envio `<metodo> <rota>` na condição `<condicao>`  
**Então** a resposta deve retornar status `<status>` e `error.code` igual a `<codigo_erro>`

**Exemplos:**

| perfil | metodo | rota | condicao | status | codigo_erro |
|---|---|---|---|---|---|
| admin | POST | /api/amenities | nome vazio ou com 1 caractere | 400 | VALIDATION_ERROR |
| admin | POST | /api/amenities | nome já existente (case-insensitive) | 409 | AMENITY_ALREADY_EXISTS |
| admin | PUT | /api/amenities/:id | nome já usado por outra comodidade | 409 | AMENITY_ALREADY_EXISTS |
| receptionist | POST | /api/amenities | payload válido | 403 | FORBIDDEN |
| receptionist | PUT | /api/amenities/:id | payload válido | 403 | FORBIDDEN |
| receptionist | DELETE | /api/amenities/:id | comodidade existente | 403 | FORBIDDEN |

**Cenário:** Excluir comodidade via API removendo associações sem afetar os quartos  
*Regra de origem: C1, C4*  
**Dado** que estou autenticado como `admin` e existe uma comodidade associada a quartos  
**Quando** eu envio `DELETE /api/amenities/:id`  
**Então** a resposta deve retornar status `204` sem corpo  
**E** os quartos anteriormente associados devem continuar existindo sem essa comodidade

---

## 6. Reservas (`/api/reservations`)

**Funcionalidade:** Operações diretas de criação, edição (`PUT`), transição (`PATCH`), histórico e exclusão de reservas  
**Como** consumidor da API, **eu quero** operar o ciclo completo de reservas diretamente via HTTP, **para que** todas as regras de validação, máquina de estados e auditoria sejam garantidas mesmo fora da interface.

**Cenário:** Listar reservas com filtros combinados e paginação  
*Regra de origem: C1, C9*  
**Dado** que estou autenticado (`admin` ou `receptionist`)  
**Quando** eu envio `GET /api/reservations?status=confirmed&roomId=1&checkInFrom=2026-01-01&checkInTo=2027-12-31&page=1&pageSize=10`  
**Então** a resposta deve retornar status `200` com `data` filtrado conforme os parâmetros e `meta` preenchido

**Cenário:** Consultar detalhes completos e endpoint dedicado de histórico de uma reserva  
*Regra de origem: C1, C10*  
**Dado** que estou autenticado e existe uma reserva com transições registradas  
**Quando** eu envio `GET /api/reservations/:id` e `GET /api/reservations/:id/history`  
**Então** `GET /api/reservations/:id` deve retornar status `200` incluindo dados do cliente, quarto, pagamentos e histórico  
**E** `GET /api/reservations/:id/history` deve retornar status `200` com a trilha ordenada de transições (`from_status`, `to_status`, `changed_by`, `reason`, `created_at`)  
**E** para um ID inexistente ambos os endpoints devem retornar `404`

**Cenário:** Consultar reserva pública por código de forma case-insensitive  
*Regra de origem: C1, C2*  
**Quando** eu envio `GET /api/reservations/code/aur-conf01` sem autenticação  
**Então** a resposta deve retornar status `200` com os dados da reserva `AUR-CONF01`  
**E** ao consultar `GET /api/reservations/code/AUR-000000` a resposta deve retornar `404`

**Esquema do Cenário:** Validar regras de negócio em `POST /api/reservations` diretamente na API (bypass de UI)  
*Regra de origem: C2, C7, C8, C9*  
**Quando** eu envio `POST /api/reservations` na condição `<condicao>`  
**Então** a resposta deve retornar status `<status>` e `error.code` igual a `<codigo_erro>`

**Exemplos:**

| condicao | status | codigo_erro |
|---|---|---|
| `customer.document` ausente ou com dígitos verificadores inválidos | 400 | VALIDATION_ERROR |
| `roomId` inexistente | 404 | NOT_FOUND |
| `roomId` apontando para quarto inativo (`is_active = false`) | 422 | ROOM_INACTIVE |
| `checkIn` anterior à data atual (`HOTEL_TIMEZONE`) | 422 | CHECKIN_IN_PAST |
| `checkOut` igual ou anterior a `checkIn` | 422 | INVALID_DATE_RANGE |
| estadia com 31 noites (acima do limite de 30) | 422 | MAX_STAY_EXCEEDED |
| `checkIn` com 366 dias de antecedência (acima de 365) | 422 | BOOKING_TOO_FAR_AHEAD |
| `guests` acima da capacidade do quarto | 422 | CAPACITY_EXCEEDED |
| período sobreposto a uma reserva `confirmed` no mesmo quarto | 409 | ROOM_UNAVAILABLE |

**Cenário:** Detectar defeito conhecido `BUG-02` na criação de reserva via API  
*Regra de origem: C8 (`BUG-02`)*  
**Dado** que o quarto `suite-romantica-hidro` possui `capacity = 2`  
**Quando** eu envio `POST /api/reservations` para esse quarto com `guests = 2` e período válido disponível  
**Então** pela especificação (`RN-DISP-04`) a reserva deveria ser criada com status `201`  
*(Nota: devido ao `BUG-02`, o backend retorna `422 CAPACITY_EXCEEDED`)*

**Cenário:** Atualizar dados de hospedagem de reserva `pending` via `PUT /api/reservations/:id` (Exclusivo de API)  
*Regra de origem: C1, C9, C10*  
**Dado** que estou autenticado e existe uma reserva com status `pending`  
**Quando** eu envio `PUT /api/reservations/:id` alterando datas, quantidade de hóspedes e observações para valores válidos e disponíveis  
**Então** a resposta deve retornar status `200`  
**E** `nights` e `totalAmount` devem ser recalculados automaticamente conforme o preço atual do quarto

**Esquema do Cenário:** Impedir edição via `PUT /api/reservations/:id` em reservas não pendentes ou com conflitos  
*Regra de origem: C2, C7, C8, C10*  
**Dado** que estou autenticado  
**Quando** eu envio `PUT /api/reservations/:id` na condição `<condicao>`  
**Então** a resposta deve retornar status `<status>` e `error.code` igual a `<codigo_erro>`

**Exemplos:**

| condicao | status | codigo_erro |
|---|---|---|
| reserva com status `confirmed` | 422 | RESERVATION_NOT_EDITABLE |
| reserva com status `cancelled` | 422 | RESERVATION_NOT_EDITABLE |
| reserva com status `completed` | 422 | RESERVATION_NOT_EDITABLE |
| reserva `pending` alterada para período ocupado por `confirmed` | 409 | ROOM_UNAVAILABLE |
| reserva `pending` alterada para `guests` acima da capacidade (inclui `BUG-02`) | 422 | CAPACITY_EXCEEDED |

**Esquema do Cenário:** Validar transições de status e notas via `PATCH /api/reservations/:id`  
*Regra de origem: C2, C10*  
**Dado** que estou autenticado  
**Quando** eu envio `PATCH /api/reservations/:id` para uma reserva `<estado_inicial>` solicitando `<payload>`  
**Então** a resposta deve retornar status `<status>` e `error.code` igual a `<codigo_erro>`

**Exemplos:**

| estado_inicial | payload | status | codigo_erro |
|---|---|---|---|
| `pending` sem pagamento aprovado | `{ "status": "confirmed" }` | 422 | PAYMENT_REQUIRED |
| `confirmed` com `check_in` futuro | `{ "status": "completed" }` | 422 | CHECKIN_NOT_REACHED |
| `cancelled` | `{ "status": "confirmed" }` | 422 | INVALID_STATUS_TRANSITION |
| `completed` | `{ "status": "cancelled" }` | 422 | INVALID_STATUS_TRANSITION |

**Esquema do Cenário:** Validar exclusão de reserva via `DELETE /api/reservations/:id` por status e RBAC  
*Regra de origem: C1, C4, C10*  
**Dado** que estou autenticado com o perfil `<perfil>`  
**Quando** eu envio `DELETE /api/reservations/:id` para uma reserva `<status_reserva>`  
**Então** a resposta deve retornar status `<status_http>` com resultado `<resultado>`

**Exemplos:**

| perfil | status_reserva | status_http | resultado |
|---|---|---|---|
| admin | `pending` | 204 | corpo vazio e registro removido |
| admin | `cancelled` | 204 | corpo vazio e registro removido |
| admin | `confirmed` | 409 | `error.code = RESERVATION_NOT_DELETABLE` |
| admin | `completed` | 409 | `error.code = RESERVATION_NOT_DELETABLE` |
| receptionist | `pending` | 403 | `error.code = FORBIDDEN` |

---

## 7. Pagamentos Simulados (`/api/payments`)

**Funcionalidade:** Consultas de pagamentos, cartões de teste e contratos de processamento via API  
**Como** consumidor da API, **eu quero** listar e consultar pagamentos, obter os cartões de teste e validar todas as regras de processamento no backend, **para que** o fluxo financeiro simulado seja auditável e livre de regressões.

**Cenário:** Consultar lista de cartões de teste e regras de simulação (público)  
*Regra de origem: C1, C11*  
**Quando** eu envio `GET /api/payments/test-cards` sem autenticação  
**Então** a resposta deve retornar status `200` listando os cartões de aprovação e recusa suportados pelo simulador

**Cenário:** Listar pagamentos com filtros e paginação (Exclusivo de API)  
*Regra de origem: C1, C3*  
**Dado** que estou autenticado (`admin` ou `receptionist`)  
**Quando** eu envio `GET /api/payments?status=approved&method=credit_card&page=1&pageSize=10`  
**Então** a resposta deve retornar status `200` contendo apenas pagamentos aprovados em cartão de crédito e o objeto `meta`

**Cenário:** Consultar detalhes de um pagamento específico por ID (Exclusivo de API)  
*Regra de origem: C1, C2*  
**Dado** que estou autenticado e existe um pagamento registrado  
**Quando** eu envio `GET /api/payments/:id`  
**Então** a resposta deve retornar status `200` com `method`, `status`, `amount`, `transactionId`, `installments` e dados mascarados do cartão (`cardLast4`, `cardBrand`)  
**E** para um ID inexistente deve retornar `404`

**Esquema do Cenário:** Validar erros de elegibilidade, concorrência e payload em `POST /api/payments`  
*Regra de origem: C2, C7, C11*  
**Quando** eu envio `POST /api/payments` na condição `<condicao>`  
**Então** a resposta deve retornar status `<status>` e `error.code` igual a `<codigo_erro>`

**Exemplos:**

| condicao | status | codigo_erro |
|---|---|---|
| `reservationCode` inexistente | 404 | NOT_FOUND |
| reserva já `confirmed` | 409 | RESERVATION_ALREADY_PAID |
| reserva `cancelled` ou `completed` | 422 | RESERVATION_NOT_PAYABLE |
| reserva `pending` com `check_in` no passado | 422 | RESERVATION_EXPIRED |
| segunda reserva `pending` disputando período já confirmado | 409 | ROOM_UNAVAILABLE |
| cartão com validade expirada (`01/20`) | 422 | CARD_EXPIRED |
| cartão fora do algoritmo de Luhn ou `installments` = 13 | 400 | VALIDATION_ERROR |
| PIX com `simulatedOutcome` inválido (fora de `approved`/`declined`/`pending`) | 400 | VALIDATION_ERROR |

**Esquema do Cenário:** Validar cálculo do valor processado em `POST /api/payments` (detecção direta do `BUG-01`)  
*Regra de origem: C11 (`RN-PAY-08`, `BUG-01`)*  
**Dado** que existe uma reserva `pending` com `totalAmount = 1000.00` e check-in futuro  
**Quando** eu envio `POST /api/payments` com `method = "credit_card"`, cartão aprovado `4111111111111111` e `installments = <parcelas>`  
**Então** a resposta deve retornar status `201`  
**E** o campo `data.amount` retornado e persistido em `GET /api/payments/:id` deve ser `<valor_esperado>`

**Exemplos:**

| parcelas | valor_esperado | observacao |
|---|---|---|
| 1 | 1000.00 | À vista (sem acréscimo) |
| 2 | 1100.00 | Parcelado (+10%) |
| 10 | 1100.00 | Parcelado (+10%) |
| 11 | 1100.00 | **BUG-01:** backend processa incorretamente `1000.00` (subtrai R$ 100,00) |
| 12 | 1100.00 | Parcelado (+10%) |

---

## 8. Dashboard Administrativo (`/api/admin/dashboard`)

**Funcionalidade:** Indicadores operacionais via API  
**Como** sistema administrativo autenticado, **eu quero** consultar os indicadores consolidados do hotel via API, **para que** métricas de receita, ocupação e reservas reflitam imediatamente as mutações de estado.

**Esquema do Cenário:** Permitir consulta ao dashboard para perfis autenticados  
*Regra de origem: C1, C3, C4*  
**Dado** que estou autenticado via Bearer token com perfil `<perfil>`  
**Quando** eu envio `GET /api/admin/dashboard`  
**Então** a resposta deve retornar status `200` contendo contadores de reservas, receita simulada, receita pendente, ticket médio, taxas de ocupação, contagem de quartos ativos/inativos, próximos check-ins e reservas recentes

**Exemplos:**

| perfil |
|---|
| admin |
| receptionist |

**Cenário:** Refletir aprovação e cancelamento de reserva nos indicadores do dashboard via API  
*Regra de origem: C1, C7, C11*  
**Dado** que consultei os indicadores atuais em `GET /api/admin/dashboard`  
**Quando** crio uma reserva via `POST /api/reservations` e aprovo seu pagamento via `POST /api/payments`  
**Então** uma nova chamada a `GET /api/admin/dashboard` deve incrementar a contagem de reservas confirmadas e somar o valor aprovado à receita simulada  
**E** após cancelar a mesma reserva via `PATCH /api/reservations/:id`, a contagem de canceladas deve aumentar e a receita/ocupação deve ser recalculada

---

## Rastreabilidade (Endpoints × Regras × Módulos)

| Endpoint | Regras | Seção |
|---|---|---|
| `GET /api/health`, `POST /api/test/reset` | C1, C2 | 1. Utilitários e Saúde da API |
| `POST /api/auth/login`, `GET /api/auth/me`, `POST /api/auth/logout` | C1–C3, C5 | 2. Autenticação JWT e RBAC |
| `GET/POST/PUT/DELETE /api/customers` | C1–C4, C6, C9 | 3. Gestão de Clientes |
| `GET/POST/PUT/PATCH/DELETE /api/rooms`, `GET /api/rooms/:id/availability` | C1–C4, C6–C9, `BUG-02` | 4. Quartos e Disponibilidade |
| `GET/POST/PUT/DELETE /api/amenities` | C1–C4, C9 | 5. Comodidades |
| `GET/POST/PUT/PATCH/DELETE /api/reservations`, `/code/:code`, `/:id/history` | C1–C4, C7–C10, `BUG-02` | 6. Reservas |
| `GET/POST /api/payments`, `GET /api/payments/:id`, `/test-cards` | C1–C3, C7, C11, `BUG-01` | 7. Pagamentos Simulados |
| `GET /api/admin/dashboard` | C1, C3, C4, C7, C11 | 8. Dashboard Administrativo |

---

## Pontos de Atenção (Três Amigos — API)

| # | Dúvida / Hipótese de Contrato | Impacto nos Testes de API |
|---|---|---|
| A1 | Em `GET /api/rooms?includeInactive=true` sem token, a API retorna `401 UNAUTHORIZED` ou ignora o parâmetro retornando `200` apenas com quartos ativos? | Define a asserção exata de status HTTP no cenário de visibilidade de inativos. |
| A2 | `POST /api/auth/logout` apenas limpa o cookie `aurora_admin_token` ou também invalida o JWT Bearer em blacklist no servidor? | Define se um token Bearer continua aceito após logout até expirar (`JWT_EXPIRES_IN`). |
| A3 | Em `PUT /api/reservations/:id` alterando apenas `notes` de uma reserva `pending` após reajuste da diária do quarto, o `totalAmount` permanece congelado ou é recalculado? | Define a asserção de `totalAmount` na atualização parcial/completa de reservas pendentes (`RN-RES-05`). |
| A4 | Ao reutilizar um e-mail existente em `POST /api/reservations`, o registro em `customers` é atualizado automaticamente (conforme `booking.md`) mesmo se o CPF ou nome enviado for diferente? | Define o contrato de efeitos colaterais em `GET /api/customers/:id` após criação de reserva pública. |
