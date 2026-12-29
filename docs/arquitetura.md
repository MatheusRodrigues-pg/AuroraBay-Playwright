# Arquitetura da Suíte de Automação — Aurora Bay Hotel & Spa

Este documento registra as decisões e padrões da suíte E2E com Playwright e TypeScript.

## Estrutura de pastas

- `docs/public/` e `docs/admin/`: especificações em Gherkin declarativo por funcionalidade (etapa 1).
- `output/`: relatórios e evidências de execuções exploratórias/funcionais (etapa 2 — ignorado pelo Git, exceto `.gitkeep`).
- `playwright/e2e/`: arquivos de teste (`*.spec.ts`), agrupados por módulo (`public/`, `admin/`) conforme a suíte crescer.
- `playwright/support/`:
  - `pages/`: Page Objects encapsulando locators e ações de tela.
  - `index.ts`: fixture unificada `app` estendendo `@playwright/test` (expõe `app.page`, `app.db` com teardown automático e todos os Page Objects; os specs recebem apenas `{ app }` e não declaram funções auxiliares).
  - `db.ts`: utilitários de conexão/consulta ao PostgreSQL (Supabase).
  - `helpers.ts`: funções auxiliares de datas, formatação e massa de dados.
  - `types.ts`: tipos TypeScript do domínio.
- `.github/workflows/`: espaço reservado para o pipeline de Testes Contínuos (CI/CT).

## Convenções

1. **Locators:** priorizar seletores semânticos (`getByRole`, `getByLabel`, `getByText`) e atributos de teste (`data-qa-id` quando presentes na aplicação), evitando seletores frágeis de CSS/XPath.
2. **Isolamento:** cada teste deve preparar ou resetar sua própria massa sem depender da ordem de execução de outros testes.
3. **Configuração por ambiente:** URLs e credenciais são lidas via `.env` (carregado automaticamente pelo `playwright.config.ts` via `dotenv`). Nunca versionar segredos.
4. **Tipagem:** `tsconfig.json` habilita `"types": ["node"]` e `strict: true` para validação consistente em todo o projeto.

## Comandos principais

- Listar testes descobertos: `yarn test:list` (ou `npx playwright test --list`)
- Executar toda a suíte: `yarn test`
- Abrir modo interativo (UI): `yarn test:ui`
