# Aurora Bay Hotel & Spa — Suíte de Testes E2E e API com Playwright

Repositório de automação de testes **End-to-End (E2E)**, **API REST** e **Testes Contínuos (CI/CT)** para a aplicação **Aurora Bay Hotel & Spa**, estruturado com foco em legibilidade, isolamento de dados em execução paralela, rastreabilidade de requisitos e boas práticas de engenharia de qualidade.

---

## Sobre o Objeto de Teste

O **Aurora Bay Hotel & Spa** é uma plataforma web de reservas hoteleiras (Next.js + PostgreSQL/Supabase) dividida em dois grandes módulos:

- **Área Pública (Hóspedes):** página inicial com busca rápida por período e hóspedes, catálogo com filtros combinados e busca sem acentos, detalhes do quarto com cálculo automático e verificação de disponibilidade em tempo real, formulário de reserva com validações de CPF/telefone/datas, pagamento simulado (Cartão de Crédito com regra de parcelamento +10% e PIX), emissão de comprovante/recibo e consulta pública por código único (`AUR-XXXXXX`).
- **Área Administrativa (Equipe do Hotel):** autenticação com controle de acesso baseado em perfis (**Administrador** e **Recepcionista**) e bloqueio de usuários inativos, dashboard com indicadores operacionais (reservas, receita simulada e ocupação), gerenciamento de quartos, gerenciamento de comodidades e gestão de reservas seguindo máquina de estados auditável (`pending`, `confirmed`, `cancelled`, `completed`).
- **API REST (`/api/*`):** validação direta de contratos HTTP (envelopes `{ success, data, meta }` / `{ success: false, error }`, status semânticos e `204 No Content`), autenticação stateless via `Authorization: Bearer <token>`, controle de acesso RBAC, bypass de validações de front-end e endpoints sem interface gráfica (`/api/health`, `/api/test/reset`, CRUD de `/api/customers`, listagem/detalhe de `/api/payments`, `/api/payments/test-cards`, `PUT /api/reservations/:id` e `/api/reservations/:id/history`).

### Defeitos reais capturados pela suíte

A aplicação possui **2 defeitos conhecidos propositais** entre a regra de negócio especificada e a implementação atual. Os cenários correspondentes são mantidos **falhando legitimamente** na suíte e destacados no resumo do CI para demonstrar a detecção real de bugs:

| Bug | Regra de Negócio | Cenários que capturam a falha (E2E e API) | Comportamento observado |
|---|---|---|---|
| **BUG-01** | `RN-PAY-08` (Parcelamento +10%) | E2E: `pagamento-simulado.spec.ts` (`cartão em 11x`)<br>API: `api/pagamentos.spec.ts` (`11x (+10% — detecta BUG-01)`) | A interface exibe R$ 1.100,00 (+10% sobre R$ 1.000,00), mas o backend subtrai R$ 100,00 e retorna/persiste R$ 1.000,00. |
| **BUG-02** | `RN-DISP-04` (Capacidade do quarto) | E2E: `detalhes-do-quarto.spec.ts` (`Suíte Romântica com Hidromassagem`)<br>API: `api/quartos.spec.ts` (disponibilidade) e `api/reservas.spec.ts` (criação) | O quarto é anunciado com capacidade para 2 hóspedes, mas a validação rejeita 2 hóspedes (desabilitando a reserva na UI e retornando indisponível/`422` na API). |

---

## Documentação e Especificação

Toda a suíte nasce a partir de especificações em **Gherkin declarativo** (no nível de negócio, sem acoplamento a detalhes de tela), organizadas por módulo e com tabela de rastreabilidade de regras e dúvidas abertas para refinamento (*Três Amigos*):

- **Arquitetura e padrões da suíte:** [docs/arquitetura.md](docs/arquitetura.md)
- **Índice geral da documentação:** [docs/README.md](docs/README.md)
- **Especificações da Área Pública (7 funcionalidades):** [docs/public/README.md](docs/public/README.md)
  - Página Inicial, Catálogo de Quartos, Detalhes do Quarto, Criação de Reserva, Pagamento Simulado, Confirmação e Recibo, Consulta Pública de Reserva
- **Especificações da Área Administrativa (5 funcionalidades):** [docs/admin/README.md](docs/admin/README.md)
  - Autenticação, Dashboard Administrativo, Gerenciamento de Quartos, Gerenciamento de Comodidades, Gerenciamento de Reservas
- **Especificação Exclusiva de API REST (8 módulos):** [docs/cenarios-api.md](docs/cenarios-api.md)
  - Saúde e Utilitários, Autenticação JWT/RBAC, Clientes, Quartos e Disponibilidade, Comodidades, Reservas, Pagamentos Simulados e Dashboard Administrativo

---

## Técnicas de QA e Arquitetura de Automação

### Técnicas de Design de Testes aplicadas
- **Classes de Equivalência:** validações de dados de hóspede (nome, e-mail, telefone, CPF), cartões de teste (aprovado, recusado pela operadora, saldo insuficiente, Luhn inválido), busca sem diferenciação de acentos/caixa e duplicidade de cadastros.
- **Análise de Valores-Limite:** fronteiras de datas (`hoje`, `ontem`, `0 noites`, `1 noite`, `30/31 noites`, `365/366 dias`), intervalo semiaberto `[check-in, check-out)` no mesmo dia, capacidade exata do quarto e parcelas (`1x`, `2x`, `11x`, `12x`).
- **Tabela de Decisão:** disponibilidade por status da reserva, elegibilidade de pagamento (`confirmada`, `cancelada`, `concluída`, expirada) e matriz de permissões por perfil (`Administrador` × `Recepcionista` × `Inativo`).
- **Transição de Estados:** ciclo completo da reserva (`pendente → confirmada → concluída / cancelada`), incluindo validação de transições proibidas e registro de trilha de histórico.
- **Concorrência e Fluxos de Exceção:** disputa entre duas reservas pendentes pelo mesmo quarto/período, bloqueio de exclusão de quartos com reservas vinculadas e estados vazios.

### Padrões de Engenharia da Suíte
- **Fixture Unificada (`{ app }`):** toda a camada de suporte E2E (`page`, 12 Page Objects e helper de banco `db`) é centralizada em [playwright/support/index.ts](playwright/support/index.ts). Cada spec recebe apenas `{ app }` e não declara funções auxiliares internas, mantendo os testes diretos e fáceis de ler.
- **Testes de API REST leves e sem navegador:** os specs em `playwright/e2e/api/` usam diretamente o `request` nativo do Playwright e o helper enxuto [playwright/support/api.ts](playwright/support/api.ts) (`login`, `bearer` e fixture `db`), executando em segundos sem abrir browser e mantendo código simples e legível. O teste destrutivo `POST /api/test/reset` fica protegido por `RUN_RESET_TEST=true` para não interferir na execução paralela.
- **Page Object Model (POM):** locators priorizam acessibilidade (`getByRole`, `getByLabel`) e `data-qa-id`, sem URLs absolutas e sem `waitForTimeout`.
- **Massa isolada no Banco de Dados (Kysely):** cada teste cria seus próprios registros (quartos, comodidades, clientes, reservas e pagamentos) diretamente no PostgreSQL com identificadores únicos via [playwright/support/db.ts](playwright/support/db.ts) e realiza a limpeza explícita em `try / finally`, garantindo **execução paralela segura** sem interferência entre workers.

---

## Ferramentas e Stack

| Tecnologia | Papel no projeto |
|---|---|
| **[Playwright](https://playwright.dev/)** (`@playwright/test`) | Motor de testes E2E, asserções *auto-waiting*, requests de API e coleta de traces/screenshots |
| **TypeScript** | Tipagem estrita (`strict: true`) em specs, Page Objects e schema do banco |
| **[Kysely](https://kysely.dev/) + `pg`** | Query builder SQL tipado para criação e limpeza isolada de massa no PostgreSQL/Supabase |
| **`dotenv`** | Carregamento local de variáveis de ambiente no `playwright.config.ts` |
| **Yarn** | Gerenciador de pacotes com lockfile congelado (`yarn.lock`) no CI |
| **GitHub Actions + `@estruyf/github-actions-reporter`** | Pipeline de Testes Contínuos com resumo interativo no *Job Summary*, HTML, JUnit e artefatos |

---

## Tratamento de Credenciais Sensíveis

O projeto segue práticas rigorosas para impedir exposição de segredos no código ou nos logs de CI:

1. **Zero credenciais hardcoded:** `BASE_URL`, `DATABASE_URL` e todas as credenciais administrativas (`ADMIN_*`, `RECEPTIONIST_*`, `INACTIVE_USER_*`) são lidas exclusivamente de `process.env`.
2. **Falha antecipada (*fail-fast*):** se alguma variável obrigatória estiver ausente, a suíte falha imediatamente com mensagem explícita antes de executar ações na tela.
3. **`.env` fora do versionamento:** o arquivo `.env` local está listado no [.gitignore](.gitignore). Apenas o modelo [.env.example](.env.example) (com valores fictícios) é versionado.
4. **Segregação no GitHub Actions:**
   - **Variables** (não sensíveis): `BASE_URL`, `DATABASE_SSL`, `HOTEL_TIMEZONE`.
   - **Secrets** (sensíveis): `DATABASE_URL` e credenciais de login administrativo.
5. **Validação sem vazamento no CI:** o job `check-env` valida a presença das variáveis obrigatórias com `test -n` (nunca imprime valores com `echo`/`env`/`printenv`) e recusa conexões diretas IPv6 do Supabase (`@db.*.supabase.co`), exigindo a string do **Session Pooler** compatível com GitHub Actions.

---

## Pipeline de Testes Contínuos (CI/CT)

O workflow [.github/workflows/tests.yml](.github/workflows/tests.yml) executa 3 jobs especializados:

| Job | Gatilho | Responsabilidade |
|---|---|---|
| `validate` | `push` (`main`) e `pull_request` | Instala dependências (`yarn install --frozen-lockfile`) e executa `npx playwright test --list` para validar imports e configuração sem abrir navegador nem consumir segredos. |
| `check-env` | `workflow_dispatch` (manual no GitHub) | Verifica variáveis/segredos obrigatórios, valida uso do pooler do Supabase e confirma que `BASE_URL` está acessível via `curl`. |
| `regression` | `workflow_dispatch` (manual no GitHub) | Restaura cache do Yarn e dos browsers do Playwright, escreve a nota de bugs conhecidos no *Job Summary*, executa os 128 testes (65 E2E + 63 API) e publica `reports/html`, `reports/junit.xml` e `test-results/` (`if: always()`, retenção de 30 dias). |

As evidências de falha são coletadas com `trace: 'retain-on-failure'`, `screenshot: 'only-on-failure'` e `video: 'off'`.

---

## Estrutura do Repositório

```text
AuroraBay-Playwright/
├── .github/workflows/
│   └── tests.yml                # Pipeline de CI/CT no GitHub Actions
├── docs/
│   ├── README.md                # Índice geral da documentação
│   ├── arquitetura.md           # Decisões técnicas e convenções da suíte
│   ├── cenarios-api.md          # Especificação Gherkin exclusiva de API REST (8 módulos)
│   ├── public/                  # Especificações Gherkin da Área Pública (7 arquivos)
│   └── admin/                   # Especificações Gherkin da Área Administrativa (5 arquivos)
├── output/                      # Saída local de execuções exploratórias (ignorado no Git)
├── playwright/
│   ├── e2e/
│   │   ├── public/              # 7 specs E2E da Área Pública
│   │   ├── admin/               # 5 specs E2E da Área Administrativa
│   │   └── api/                 # 8 specs de API REST (63 testes)
│   └── support/
│       ├── pages/               # 12 Page Objects (Área Pública + Área Admin)
│       ├── index.ts             # Fixture unificada { app } para E2E
│       ├── api.ts               # Helper leve (login, bearer e fixture db) para API
│       ├── db.ts                # Helper de banco de dados tipado com Kysely
│       ├── helpers.ts           # Helpers de datas (fuso do hotel) e IDs únicos
│       └── types.ts             # Tipos compartilhados do domínio
├── .env.example                 # Modelo de variáveis de ambiente (sem segredos)
├── playwright.config.ts         # Configuração Playwright, reporters e evidências
├── tsconfig.json                # Configuração TypeScript
└── package.json                 # Dependências e scripts
```

---

## Como Executar Localmente

### Pré-requisitos
- **Node.js 20+** (recomendado Node 24)
- **Yarn 1.x**

### 1. Instalar dependências e navegador

```bash
yarn install
yarn playwright install chromium
```

### 2. Configurar variáveis de ambiente

Copie o arquivo de exemplo e preencha os valores do ambiente alvo e banco de dados:

```bash
cp .env.example .env
```

Consulte [.env.example](.env.example) para a lista completa de variáveis.

### 3. Executar os testes

```bash
# Validar descoberta dos testes (128 testes em 20 arquivos: 65 E2E + 63 API)
yarn test:list

# Executar toda a suíte (E2E + API)
yarn test

# Executar apenas os testes de API REST (sem abrir navegador)
npx playwright test playwright/e2e/api

# Executar apenas um módulo ou arquivo específico
npx playwright test playwright/e2e/public/catalogo-de-quartos.spec.ts
npx playwright test playwright/e2e/api/pagamentos.spec.ts

# Executar isoladamente o cenário destrutivo de reset de massa (POST /api/test/reset)
RUN_RESET_TEST=true npx playwright test playwright/e2e/api/saude-e-utilitarios.spec.ts

# Abrir modo interativo (UI Mode)
yarn test:ui
```

Após a execução, o relatório HTML é gerado em `reports/html/index.html` e o XML em `reports/junit.xml`.
