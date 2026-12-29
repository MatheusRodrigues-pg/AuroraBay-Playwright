# AuroraBay-Playwright

Suíte de automação de testes E2E com Playwright e TypeScript para o **Aurora Bay Hotel & Spa**.

## Pré-requisitos
- Node.js 18+
- Yarn 1.x (`yarn --version`)

## Instalação

```bash
yarn install
yarn playwright install
```

## Configuração de ambiente

Copie o arquivo de exemplo e preencha as variáveis do ambiente alvo:

```bash
cp .env.example .env
```

Consulte [.env.example](.env.example) para a lista completa de variáveis esperadas (`BASE_URL`, `API_BASE_URL`, `DATABASE_URL`, Supabase e configurações da aplicação). Nunca versionar o arquivo `.env`.

## Comandos

```bash
# Listar todos os testes descobertos
yarn test:list

# Executar toda a suíte
yarn test

# Abrir interface interativa do Playwright
yarn test:ui
```

## Documentação

- [Arquitetura da suíte](docs/arquitetura.md)
- [Especificações da Área Pública](docs/public/README.md)
- [Especificações da Área Administrativa](docs/admin/README.md)
