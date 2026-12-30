import { test, expect, bearer, login } from '../../support/api'
import { daysFromToday, uniqueId } from '../../support/helpers'

test.describe('API — Gestão de Clientes (/api/customers)', () => {
  test('Listar clientes com paginação e busca sem acentos', async ({ request, db }) => {
    const suffix = uniqueId()
    const customer = await db.createCustomer({
      name: `João Acento ${suffix}`,
      email: `joao.${suffix}@example.com`,
    })

    try {
      const token = await login(request, 'admin')

      const response = await request.get(`/api/customers?q=joao+acento+${suffix}&page=1&pageSize=10`, {
        headers: bearer(token),
      })

      expect(response.status()).toBe(200)

      const body = await response.json()
      expect(body.success).toBe(true)
      expect(body.data.some((c: { id: number }) => c.id === customer.id)).toBe(true)
      expect(body.meta).toMatchObject({
        page: 1,
        pageSize: 10,
      })
      expect(typeof body.meta.total).toBe('number')
      expect(typeof body.meta.totalPages).toBe('number')
    } finally {
      await db.deleteCustomer(customer.id)
    }
  })

  test('Consultar detalhes de um cliente existente com suas reservas vinculadas', async ({
    request,
    db,
  }) => {
    const room = await db.createRoom()
    const customer = await db.createCustomer()
    const reservation = await db.createReservation({
      roomId: room.id,
      customerId: customer.id,
      checkIn: daysFromToday(20),
      checkOut: daysFromToday(22),
      status: 'confirmed',
    })

    try {
      const token = await login(request, 'admin')

      const response = await request.get(`/api/customers/${customer.id}`, {
        headers: bearer(token),
      })

      expect(response.status()).toBe(200)

      const body = await response.json()
      expect(body.success).toBe(true)
      expect(body.data.id).toBe(customer.id)
      expect(body.data.reservations.some((r: { id: number }) => r.id === reservation.id)).toBe(true)
    } finally {
      await db.deleteReservation(reservation.id)
      await db.deleteCustomer(customer.id)
      await db.deleteRoom(room.id)
    }
  })

  test('Retornar 404 ao consultar, atualizar ou excluir cliente inexistente', async ({ request }) => {
    const token = await login(request, 'admin')
    const headers = bearer(token)

    const getRes = await request.get('/api/customers/999999', { headers })
    expect(getRes.status()).toBe(404)
    expect((await getRes.json()).success).toBe(false)

    const putRes = await request.put('/api/customers/999999', {
      headers,
      data: {
        name: 'Cliente Inexistente',
        email: `inexistente.${uniqueId()}@example.com`,
        phone: '11999998888',
        document: '52998224725',
      },
    })
    expect(putRes.status()).toBe(404)
    expect((await putRes.json()).success).toBe(false)

    const delRes = await request.delete('/api/customers/999999', { headers })
    expect(delRes.status()).toBe(404)
    expect((await delRes.json()).success).toBe(false)
  })

  test('Cadastrar e atualizar cliente com sucesso', async ({ request, db }) => {
    const token = await login(request, 'receptionist')
    const suffix = uniqueId()
    let createdId: number | null = null

    try {
      const createRes = await request.post('/api/customers', {
        headers: bearer(token),
        data: {
          name: `Cliente Novo ${suffix}`,
          email: `novo.${suffix}@example.com`,
          phone: '11988887777',
          document: '52998224725',
        },
      })

      expect(createRes.status()).toBe(201)
      const created = await createRes.json()
      expect(created.success).toBe(true)
      createdId = created.data.id

      const updateRes = await request.put(`/api/customers/${createdId}`, {
        headers: bearer(token),
        data: {
          name: `Cliente Atualizado ${suffix}`,
          email: `atualizado.${suffix}@example.com`,
          phone: '11977776666',
          document: '52998224725',
        },
      })

      expect(updateRes.status()).toBe(200)
      const updated = await updateRes.json()
      expect(updated.success).toBe(true)
      expect(updated.data.name).toBe(`Cliente Atualizado ${suffix}`)
      expect(updated.data.email).toBe(`atualizado.${suffix}@example.com`)
    } finally {
      if (createdId) await db.deleteCustomer(createdId)
    }
  })

  test('Impedir cadastro ou atualização de cliente com e-mail duplicado', async ({ request, db }) => {
    const existing = await db.createCustomer()
    const another = await db.createCustomer()

    try {
      const token = await login(request, 'admin')
      const headers = bearer(token)

      const postRes = await request.post('/api/customers', {
        headers,
        data: {
          name: 'Outro Cliente',
          email: existing.email,
          phone: '11999998888',
          document: '52998224725',
        },
      })

      expect(postRes.status()).toBe(409)
      expect((await postRes.json()).error.code).toBe('EMAIL_ALREADY_EXISTS')

      const putRes = await request.put(`/api/customers/${another.id}`, {
        headers,
        data: {
          name: another.name,
          email: existing.email,
          phone: '11999998888',
          document: '52998224725',
        },
      })

      expect(putRes.status()).toBe(409)
      expect((await putRes.json()).error.code).toBe('EMAIL_ALREADY_EXISTS')
    } finally {
      await db.deleteCustomer(another.id)
      await db.deleteCustomer(existing.id)
    }
  })

  test('Rejeitar cadastro de cliente com dados inválidos', async ({ request }) => {
    const token = await login(request, 'admin')

    const response = await request.post('/api/customers', {
      headers: bearer(token),
      data: {
        name: '',
        email: 'email-malformado',
      },
    })

    expect(response.status()).toBe(400)

    const body = await response.json()
    expect(body.success).toBe(false)
    expect(body.error.code).toBe('VALIDATION_ERROR')
    expect(Array.isArray(body.error.details)).toBe(true)
    expect(body.error.details.length).toBeGreaterThan(0)
  })

  test('Excluir cliente sem reservas como admin retornando 204 sem corpo', async ({
    request,
    db,
  }) => {
    const customer = await db.createCustomer()

    try {
      const token = await login(request, 'admin')

      const response = await request.delete(`/api/customers/${customer.id}`, {
        headers: bearer(token),
      })

      expect(response.status()).toBe(204)
      expect(await response.text()).toBe('')

      const checkRes = await request.get(`/api/customers/${customer.id}`, {
        headers: bearer(token),
      })
      expect(checkRes.status()).toBe(404)
    } finally {
      await db.deleteCustomer(customer.id)
    }
  })

  test('Impedir exclusão de cliente com reservas vinculadas como admin', async ({ request, db }) => {
    const room = await db.createRoom()
    const customer = await db.createCustomer()
    const reservation = await db.createReservation({
      roomId: room.id,
      customerId: customer.id,
      checkIn: daysFromToday(25),
      checkOut: daysFromToday(27),
      status: 'confirmed',
    })

    try {
      const token = await login(request, 'admin')

      const response = await request.delete(`/api/customers/${customer.id}`, {
        headers: bearer(token),
      })

      expect(response.status()).toBe(409)
      expect((await response.json()).error.code).toBe('CUSTOMER_HAS_RESERVATIONS')
    } finally {
      await db.deleteReservation(reservation.id)
      await db.deleteCustomer(customer.id)
      await db.deleteRoom(room.id)
    }
  })

  test('Impedir exclusão de cliente pelo perfil receptionist', async ({ request, db }) => {
    const customer = await db.createCustomer()

    try {
      const token = await login(request, 'receptionist')

      const response = await request.delete(`/api/customers/${customer.id}`, {
        headers: bearer(token),
      })

      expect(response.status()).toBe(403)
      expect((await response.json()).error.code).toBe('FORBIDDEN')
    } finally {
      await db.deleteCustomer(customer.id)
    }
  })
})
