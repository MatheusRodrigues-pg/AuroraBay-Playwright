import { test, expect, bearer, login } from '../../support/api'
import { daysFromToday, uniqueId } from '../../support/helpers'

test.describe('API — Quartos e Disponibilidade (/api/rooms)', () => {
  test('Exigir autenticação para incluir quartos inativos na listagem', async ({ request, db }) => {
    const inactiveRoom = await db.createRoom({ isActive: false })

    try {
      const unauthRes = await request.get('/api/rooms?includeInactive=true')
      expect(unauthRes.status()).toBe(401)
      expect((await unauthRes.json()).error.code).toBe('UNAUTHORIZED')

      const token = await login(request, 'admin')
      const authRes = await request.get('/api/rooms?includeInactive=true', {
        headers: bearer(token),
      })

      expect(authRes.status()).toBe(200)
      const body = await authRes.json()
      expect(body.success).toBe(true)
      expect(
        body.data.some(
          (room: { id: number; isActive: boolean }) =>
            room.id === inactiveRoom.id && room.isActive === false
        )
      ).toBe(true)
    } finally {
      await db.deleteRoom(inactiveRoom.id)
    }
  })

  test('Consultar quarto por ID numérico e por slug', async ({ request, db }) => {
    const room = await db.createRoom()

    try {
      const byId = await request.get(`/api/rooms/${room.id}`)
      expect(byId.status()).toBe(200)
      expect((await byId.json()).data.id).toBe(room.id)

      const bySlug = await request.get(`/api/rooms/${room.slug}`)
      expect(bySlug.status()).toBe(200)
      expect((await bySlug.json()).data.slug).toBe(room.slug)

      const notFound = await request.get('/api/rooms/inexistente-999')
      expect(notFound.status()).toBe(404)
      expect((await notFound.json()).success).toBe(false)
    } finally {
      await db.deleteRoom(room.id)
    }
  })

  test('Rejeitar filtro minPrice maior que maxPrice na listagem de quartos', async ({ request }) => {
    const response = await request.get('/api/rooms?minPrice=1000&maxPrice=500')

    expect(response.status()).toBe(400)
    expect((await response.json()).success).toBe(false)
  })

  test('Rejeitar filtro com check-in e check-out no mesmo dia na listagem de quartos', async ({
    request,
  }) => {
    const sameDay = daysFromToday(30)
    const response = await request.get(`/api/rooms?checkIn=${sameDay}&checkOut=${sameDay}`)

    expect(response.status()).toBe(422)
    expect((await response.json()).success).toBe(false)
  })

  test('Rejeitar filtro com datas no passado na listagem de quartos', async ({ request }) => {
    const response = await request.get('/api/rooms?checkIn=2020-01-01&checkOut=2020-01-05')

    expect(response.status()).toBe(422)
    expect((await response.json()).success).toBe(false)
  })

  test('Validar contrato de disponibilidade e fronteira [check_in, check_out)', async ({
    request,
    db,
  }) => {
    const room = await db.createRoom({ pricePerNight: 500, capacity: 2 })
    const customer = await db.createCustomer()
    const reservation = await db.createReservation({
      roomId: room.id,
      customerId: customer.id,
      checkIn: daysFromToday(10),
      checkOut: daysFromToday(13),
      nights: 3,
      status: 'confirmed',
    })

    try {
      const freeRes = await request.get(
        `/api/rooms/${room.id}/availability?checkIn=${daysFromToday(13)}&checkOut=${daysFromToday(15)}&guests=2`
      )

      expect(freeRes.status()).toBe(200)
      const freeBody = await freeRes.json()
      expect(freeBody.data.available).toBe(true)
      expect(freeBody.data.nights).toBe(2)
      expect(freeBody.data.totalAmount).toBe(1000)
      expect(freeBody.data.reasons).toEqual([])
      expect(freeBody.data.bookedPeriods.length).toBeGreaterThan(0)

      const conflictRes = await request.get(
        `/api/rooms/${room.id}/availability?checkIn=${daysFromToday(11)}&checkOut=${daysFromToday(14)}&guests=2`
      )

      expect(conflictRes.status()).toBe(200)
      const conflictBody = await conflictRes.json()
      expect(conflictBody.data.available).toBe(false)
      expect(conflictBody.data.reasons.length).toBeGreaterThan(0)
    } finally {
      await db.deleteReservation(reservation.id)
      await db.deleteCustomer(customer.id)
      await db.deleteRoom(room.id)
    }
  })

  test('Detectar defeito conhecido BUG-02 na verificação de disponibilidade via API', async ({
    request,
  }) => {
    const response = await request.get(
      `/api/rooms/suite-romantica-hidro/availability?checkIn=${daysFromToday(60)}&checkOut=${daysFromToday(62)}&guests=2`
    )

    expect(response.status()).toBe(200)
    const body = await response.json()
    expect(body.data.available).toBe(true)
  })

  test('Diferenciar atualização parcial (PATCH) e completa (PUT) de quarto', async ({
    request,
    db,
  }) => {
    const room = await db.createRoom({ pricePerNight: 400, capacity: 2, isActive: true })
    const amenity = await db.createAmenity()

    try {
      const token = await login(request, 'admin')
      const headers = bearer(token)

      const patchRes = await request.patch(`/api/rooms/${room.id}`, {
        headers,
        data: { isActive: false },
      })

      expect(patchRes.status()).toBe(200)
      const patched = await patchRes.json()
      expect(patched.data.isActive).toBe(false)
      expect(patched.data.name).toBe(room.name)
      expect(patched.data.pricePerNight).toBe(400)

      const putRes = await request.put(`/api/rooms/${room.id}`, {
        headers,
        data: {
          name: `${room.name} Atualizado`,
          category: 'suite',
          shortDescription: 'Descrição curta atualizada',
          description: 'Descrição completa atualizada via PUT.',
          pricePerNight: 650,
          capacity: 4,
          sizeM2: 55,
          bedType: '2 Camas Queen',
          isActive: true,
          amenityIds: [amenity.id],
        },
      })

      expect(putRes.status()).toBe(200)
      const updated = await putRes.json()
      expect(updated.data.name).toBe(`${room.name} Atualizado`)
      expect(updated.data.pricePerNight).toBe(650)
      expect(updated.data.capacity).toBe(4)
      expect(updated.data.isActive).toBe(true)
      expect(updated.data.amenities.some((a: { id: number }) => a.id === amenity.id)).toBe(true)
    } finally {
      await db.deleteRoom(room.id)
      await db.deleteAmenity(amenity.id)
    }
  })

  test('Bloquear escrita de quartos (POST, PUT, PATCH, DELETE) para perfil receptionist', async ({
    request,
    db,
  }) => {
    const room = await db.createRoom()

    try {
      const token = await login(request, 'receptionist')
      const headers = bearer(token)

      const payload = {
        name: `Quarto Recepcao ${uniqueId()}`,
        category: 'standard',
        shortDescription: 'Teste RBAC',
        description: 'Teste RBAC em quartos.',
        pricePerNight: 300,
        capacity: 2,
        sizeM2: 28,
        bedType: 'Cama Casal',
      }

      const postRes = await request.post('/api/rooms', { headers, data: payload })
      expect(postRes.status()).toBe(403)
      expect((await postRes.json()).error.code).toBe('FORBIDDEN')

      const putRes = await request.put(`/api/rooms/${room.id}`, { headers, data: payload })
      expect(putRes.status()).toBe(403)
      expect((await putRes.json()).error.code).toBe('FORBIDDEN')

      const patchRes = await request.patch(`/api/rooms/${room.id}`, {
        headers,
        data: { isActive: false },
      })
      expect(patchRes.status()).toBe(403)
      expect((await patchRes.json()).error.code).toBe('FORBIDDEN')

      const delRes = await request.delete(`/api/rooms/${room.id}`, { headers })
      expect(delRes.status()).toBe(403)
      expect((await delRes.json()).error.code).toBe('FORBIDDEN')
    } finally {
      await db.deleteRoom(room.id)
    }
  })

  test('Impedir criação de quarto com nome/slug já existente', async ({ request, db }) => {
    const room = await db.createRoom()

    try {
      const token = await login(request, 'admin')

      const response = await request.post('/api/rooms', {
        headers: bearer(token),
        data: {
          name: room.name,
          slug: room.slug,
          category: 'deluxe',
          shortDescription: 'Descrição curta de quarto duplicado',
          description: 'Tentativa de criar quarto duplicado.',
          pricePerNight: 450,
          capacity: 2,
          sizeM2: 32,
          bedType: 'Cama King',
        },
      })

      expect(response.status()).toBe(409)
      expect((await response.json()).error.code).toBe('ROOM_SLUG_EXISTS')
    } finally {
      await db.deleteRoom(room.id)
    }
  })

  test('Impedir exclusão de quarto com reservas vinculadas', async ({ request, db }) => {
    const room = await db.createRoom()
    const customer = await db.createCustomer()
    const reservation = await db.createReservation({
      roomId: room.id,
      customerId: customer.id,
      checkIn: daysFromToday(30),
      checkOut: daysFromToday(32),
      status: 'confirmed',
    })

    try {
      const token = await login(request, 'admin')

      const response = await request.delete(`/api/rooms/${room.id}`, {
        headers: bearer(token),
      })

      expect(response.status()).toBe(409)
      expect((await response.json()).error.code).toBe('ROOM_HAS_RESERVATIONS')
    } finally {
      await db.deleteReservation(reservation.id)
      await db.deleteCustomer(customer.id)
      await db.deleteRoom(room.id)
    }
  })

  test('Excluir quarto sem reservas retornando 204 No Content sem corpo', async ({
    request,
    db,
  }) => {
    const room = await db.createRoom()

    try {
      const token = await login(request, 'admin')

      const delRes = await request.delete(`/api/rooms/${room.id}`, {
        headers: bearer(token),
      })

      expect(delRes.status()).toBe(204)
      expect(await delRes.text()).toBe('')

      const getRes = await request.get(`/api/rooms/${room.id}`)
      expect(getRes.status()).toBe(404)
    } finally {
      await db.deleteRoom(room.id)
    }
  })
})
