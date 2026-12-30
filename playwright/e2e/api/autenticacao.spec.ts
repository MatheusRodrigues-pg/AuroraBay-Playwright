import { test, expect, bearer, getCredentials } from '../../support/api'

test.describe('API — Autenticação JWT e Sessão (/api/auth/*)', () => {
  test('Autenticar com credenciais válidas e validar contrato do token JWT', async ({ request }) => {
    const admin = getCredentials('admin')

    const loginResponse = await request.post('/api/auth/login', {
      data: { email: admin.email, password: admin.password },
    })

    expect(loginResponse.status()).toBe(200)

    const loginBody = await loginResponse.json()
    expect(loginBody.success).toBe(true)
    expect(loginBody.data.token).toBeTruthy()
    expect(loginBody.data.user.email).toBe(admin.email)
    expect(loginBody.data.tokenType).toBeTruthy()
    expect(loginBody.data.expiresIn).toBeTruthy()

    const meResponse = await request.get('/api/auth/me', {
      headers: bearer(loginBody.data.token),
    })

    expect(meResponse.status()).toBe(200)

    const meBody = await meResponse.json()
    expect(meBody.success).toBe(true)
    expect(meBody.data.email).toBe(admin.email)
  })

  test('Rejeitar login com payload sem e-mail ou com formato inválido', async ({ request }) => {
    const response = await request.post('/api/auth/login', {
      data: { email: 'email-invalido', password: '123' },
    })

    expect(response.status()).toBe(400)

    const body = await response.json()
    expect(body.success).toBe(false)
    expect(body.error.code).toBe('VALIDATION_ERROR')
  })

  test('Rejeitar login com senha incorreta para usuário cadastrado', async ({ request }) => {
    const admin = getCredentials('admin')

    const response = await request.post('/api/auth/login', {
      data: { email: admin.email, password: 'SenhaIncorreta@999' },
    })

    expect(response.status()).toBe(401)

    const body = await response.json()
    expect(body.success).toBe(false)
    expect(body.error.code).toBe('INVALID_CREDENTIALS')
  })

  test('Rejeitar login com e-mail não cadastrado', async ({ request }) => {
    const response = await request.post('/api/auth/login', {
      data: { email: 'naoexiste@aurorabay.com', password: 'Qualquer@123' },
    })

    expect(response.status()).toBe(401)

    const body = await response.json()
    expect(body.success).toBe(false)
    expect(body.error.code).toBe('INVALID_CREDENTIALS')
  })

  test('Rejeitar login de usuário inativo', async ({ request }) => {
    const inactive = getCredentials('inactive')

    const response = await request.post('/api/auth/login', {
      data: { email: inactive.email, password: inactive.password },
    })

    expect(response.status()).toBe(403)

    const body = await response.json()
    expect(body.success).toBe(false)
    expect(body.error.code).toBe('USER_INACTIVE')
  })

  const rotasSemToken = [
    '/api/auth/me',
    '/api/admin/dashboard',
    '/api/customers',
    '/api/payments',
  ]

  for (const rota of rotasSemToken) {
    test(`Rejeitar acesso sem token em GET ${rota}`, async ({ request }) => {
      const response = await request.get(rota)

      expect(response.status()).toBe(401)

      const body = await response.json()
      expect(body.success).toBe(false)
      expect(body.error.code).toBe('UNAUTHORIZED')
    })
  }

  test('Rejeitar acesso com token JWT malformado em GET /api/reservations', async ({ request }) => {
    const response = await request.get('/api/reservations', {
      headers: bearer('token-malformado'),
    })

    expect(response.status()).toBe(401)

    const body = await response.json()
    expect(body.success).toBe(false)
    expect(body.error.code).toBe('INVALID_TOKEN')
  })

  test('Rejeitar acesso com token JWT de assinatura inválida em GET /api/auth/me', async ({
    request,
  }) => {
    const tokenInvalido =
      'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOjEsImV4cCI6OTk5OTk5OTk5OX0.assinatura-invalida'

    const response = await request.get('/api/auth/me', {
      headers: bearer(tokenInvalido),
    })

    expect(response.status()).toBe(401)

    const body = await response.json()
    expect(body.success).toBe(false)
    expect(body.error.code).toBe('INVALID_TOKEN')
  })

  test('Limpar cookie de sessão via endpoint de logout', async ({ request }) => {
    const response = await request.post('/api/auth/logout')

    expect(response.status()).toBe(200)

    const setCookie = response.headers()['set-cookie'] || ''
    expect(setCookie).toContain('aurora_admin_token=')
    expect(setCookie).toMatch(/Max-Age=0|Expires=Thu, 01 Jan 1970/i)
  })
})
