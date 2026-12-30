import { test, expect } from '../../support/api'

test.describe('API — Utilitários e Saúde (/api/health, /api/test/reset)', () => {
  test('Verificar saúde da API e conexão com o PostgreSQL', async ({ request }) => {
    const response = await request.get('/api/health')

    expect(response.status()).toBe(200)

    const body = await response.json()
    expect(body.success).toBe(true)
    expect(body.data.database).toBe('connected')
  })

  test('Recarregar massa de testes quando ALLOW_TEST_RESET=true', async ({ request }) => {
    test.skip(
      process.env.ALLOW_TEST_RESET !== 'true' || process.env.RUN_RESET_TEST !== 'true',
      'Evita resetar o banco em paralelo com outros testes. Defina RUN_RESET_TEST=true para executar isoladamente.'
    )

    const response = await request.post('/api/test/reset')

    expect(response.status()).toBe(200)

    const body = await response.json()
    expect(body.success).toBe(true)
  })

  test('Bloquear reset de massa quando ALLOW_TEST_RESET=false', async ({ request }) => {
    test.skip(
      process.env.ALLOW_TEST_RESET !== 'false',
      'Cenário aplicável apenas quando a aplicação executa com ALLOW_TEST_RESET=false.'
    )

    const response = await request.post('/api/test/reset')

    expect(response.status()).toBe(403)

    const body = await response.json()
    expect(body.success).toBe(false)
    expect(body.error?.code).toBeTruthy()
  })
})
