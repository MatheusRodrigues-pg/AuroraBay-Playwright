import { test, expect, bearer, login } from '../../support/api'
import { daysFromToday, uniqueId } from '../../support/helpers'

test.describe('API — Reservas (/api/reservations)', () => {
  test('Listar reservas com filtros combinados e paginação', async ({ request, db }) => {
    const room = await db.createRoom()
    const customer = await db.createCustomer()
    const checkIn = daysFromToday(40)
    const checkOut = daysFromToday(42)
    const reservation = await db.createReservation({
      roomId: room.id,
      customerId: customer.id,
      checkIn,
      checkOut,
      status: 'confirmed',
    })

    try {
      const token = await login(request, 'receptionist')

      const response = await request.get(
        `/api/reservations?status=confirmed&roomId=${room.id}&checkInFrom=${daysFromToday(39)}&checkInTo=${daysFromToday(45)}&page=1&pageSize=10`,
        { headers: bearer(token) }
      )

      expect(response.status()).toBe(200)

      const body = await response.json()
      expect(body.success).toBe(true)
      expect(body.data.some((r: { id: number }) => r.id === reservation.id)).toBe(true)
      expect(body.meta).toMatchObject({ page: 1, pageSize: 10 })
    } finally {
      await db.deleteReservation(reservation.id)
      await db.deleteCustomer(customer.id)
      await db.deleteRoom(room.id)
    }
  })

  test('Consultar detalhes completos e histórico de uma reserva', async ({ request, db }) => {
    const room = await db.createRoom()
    const customer = await db.createCustomer()
    const reservation = await db.createReservation({
      roomId: room.id,
      customerId: customer.id,
      checkIn: daysFromToday(20),
      checkOut: daysFromToday(22),
      status: 'pending',
    })
    await db.createStatusHistory({
      reservationId: reservation.id,
      fromStatus: null,
      toStatus: 'pending',
      changedBy: 'customer',
      reason: 'Reserva criada',
    })

    try {
      const token = await login(request, 'admin')
      const headers = bearer(token)

      const detailRes = await request.get(`/api/reservations/${reservation.id}`, { headers })
      expect(detailRes.status()).toBe(200)
      const detail = await detailRes.json()
      expect(detail.data.customer.id).toBe(customer.id)
      expect(detail.data.room.id).toBe(room.id)
      expect(Array.isArray(detail.data.payments)).toBe(true)
      expect(Array.isArray(detail.data.history)).toBe(true)

      const historyRes = await request.get(`/api/reservations/${reservation.id}/history`, {
        headers,
      })
      expect(historyRes.status()).toBe(200)
      const history = await historyRes.json()
      expect(history.data.length).toBeGreaterThan(0)
      expect(history.data[0]).toMatchObject({
        fromStatus: null,
        toStatus: 'pending',
        changedBy: 'customer',
        reason: 'Reserva criada',
      })
      expect(history.data[0].createdAt).toBeTruthy()

      const notFoundDetail = await request.get('/api/reservations/999999', { headers })
      expect(notFoundDetail.status()).toBe(404)

      const notFoundHistory = await request.get('/api/reservations/999999/history', { headers })
      expect(notFoundHistory.status()).toBe(404)
    } finally {
      await db.deleteReservation(reservation.id)
      await db.deleteCustomer(customer.id)
      await db.deleteRoom(room.id)
    }
  })

  test('Consultar reserva pública por código de forma case-insensitive', async ({ request, db }) => {
    const room = await db.createRoom()
    const customer = await db.createCustomer()
    const reservation = await db.createReservation({
      roomId: room.id,
      customerId: customer.id,
      checkIn: daysFromToday(15),
      checkOut: daysFromToday(17),
      status: 'confirmed',
    })

    try {
      const response = await request.get(`/api/reservations/code/${reservation.code.toLowerCase()}`)
      expect(response.status()).toBe(200)
      expect((await response.json()).data.code).toBe(reservation.code)

      const notFound = await request.get('/api/reservations/code/AUR-000000')
      expect(notFound.status()).toBe(404)
    } finally {
      await db.deleteReservation(reservation.id)
      await db.deleteCustomer(customer.id)
      await db.deleteRoom(room.id)
    }
  })

  test('Validar regras de negócio em POST /api/reservations (bypass de UI)', async ({
    request,
    db,
  }) => {
    const activeRoom = await db.createRoom({ capacity: 2, isActive: true })
    const inactiveRoom = await db.createRoom({ capacity: 2, isActive: false })
    const customer = await db.createCustomer()
    const confirmedRes = await db.createReservation({
      roomId: activeRoom.id,
      customerId: customer.id,
      checkIn: daysFromToday(50),
      checkOut: daysFromToday(53),
      status: 'confirmed',
    })

    const validCustomer = {
      name: 'Hóspede API',
      email: `api.${uniqueId()}@example.com`,
      phone: '11999998888',
      document: '52998224725',
    }

    try {
      // CPF inválido -> 400 VALIDATION_ERROR
      const badCpf = await request.post('/api/reservations', {
        data: {
          roomId: activeRoom.id,
          checkIn: daysFromToday(10),
          checkOut: daysFromToday(12),
          guests: 2,
          customer: { ...validCustomer, document: '11111111111' },
        },
      })
      expect(badCpf.status()).toBe(400)
      expect((await badCpf.json()).error.code).toBe('VALIDATION_ERROR')

      // roomId inexistente -> 404 ROOM_NOT_FOUND
      const missingRoom = await request.post('/api/reservations', {
        data: {
          roomId: 999999,
          checkIn: daysFromToday(10),
          checkOut: daysFromToday(12),
          guests: 2,
          customer: validCustomer,
        },
      })
      expect(missingRoom.status()).toBe(404)
      expect((await missingRoom.json()).error.code).toBe('ROOM_NOT_FOUND')

      // Quarto inativo -> 422 ROOM_INACTIVE
      const inactive = await request.post('/api/reservations', {
        data: {
          roomId: inactiveRoom.id,
          checkIn: daysFromToday(10),
          checkOut: daysFromToday(12),
          guests: 2,
          customer: validCustomer,
        },
      })
      expect(inactive.status()).toBe(422)
      expect((await inactive.json()).error.code).toBe('ROOM_INACTIVE')

      // Check-in no passado -> 422 CHECKIN_IN_PAST
      const past = await request.post('/api/reservations', {
        data: {
          roomId: activeRoom.id,
          checkIn: daysFromToday(-2),
          checkOut: daysFromToday(2),
          guests: 2,
          customer: validCustomer,
        },
      })
      expect(past.status()).toBe(422)
      expect((await past.json()).error.code).toBe('CHECKIN_IN_PAST')

      // Check-out igual ao check-in -> 422 INVALID_DATE_RANGE
      const invalidRange = await request.post('/api/reservations', {
        data: {
          roomId: activeRoom.id,
          checkIn: daysFromToday(10),
          checkOut: daysFromToday(10),
          guests: 2,
          customer: validCustomer,
        },
      })
      expect(invalidRange.status()).toBe(422)
      expect((await invalidRange.json()).error.code).toBe('INVALID_DATE_RANGE')

      // 31 noites -> 422 MAX_STAY_EXCEEDED
      const maxStay = await request.post('/api/reservations', {
        data: {
          roomId: activeRoom.id,
          checkIn: daysFromToday(10),
          checkOut: daysFromToday(41),
          guests: 2,
          customer: validCustomer,
        },
      })
      expect(maxStay.status()).toBe(422)
      expect((await maxStay.json()).error.code).toBe('MAX_STAY_EXCEEDED')

      // 366 dias de antecedência -> 422 BOOKING_TOO_FAR_AHEAD
      const tooFar = await request.post('/api/reservations', {
        data: {
          roomId: activeRoom.id,
          checkIn: daysFromToday(366),
          checkOut: daysFromToday(368),
          guests: 2,
          customer: validCustomer,
        },
      })
      expect(tooFar.status()).toBe(422)
      expect((await tooFar.json()).error.code).toBe('BOOKING_TOO_FAR_AHEAD')

      // Acima da capacidade -> 422 CAPACITY_EXCEEDED
      const overCapacity = await request.post('/api/reservations', {
        data: {
          roomId: activeRoom.id,
          checkIn: daysFromToday(10),
          checkOut: daysFromToday(12),
          guests: 3,
          customer: validCustomer,
        },
      })
      expect(overCapacity.status()).toBe(422)
      expect((await overCapacity.json()).error.code).toBe('CAPACITY_EXCEEDED')

      // Período ocupado por reserva confirmada -> 409 ROOM_UNAVAILABLE
      const unavailable = await request.post('/api/reservations', {
        data: {
          roomId: activeRoom.id,
          checkIn: daysFromToday(51),
          checkOut: daysFromToday(54),
          guests: 2,
          customer: validCustomer,
        },
      })
      expect(unavailable.status()).toBe(409)
      expect((await unavailable.json()).error.code).toBe('ROOM_UNAVAILABLE')
    } finally {
      await db.deleteReservation(confirmedRes.id)
      await db.deleteCustomer(customer.id)
      await db.deleteRoom(activeRoom.id)
      await db.deleteRoom(inactiveRoom.id)
    }
  })

  test('Detectar defeito conhecido BUG-02 na criação de reserva via API', async ({
    request,
    db,
  }) => {
    const roomRes = await request.get('/api/rooms/suite-romantica-hidro')
    const roomId = (await roomRes.json()).data.id as number
    const email = `bug02.${uniqueId()}@example.com`
    let createdCode: string | null = null

    try {
      const response = await request.post('/api/reservations', {
        data: {
          roomId,
          checkIn: daysFromToday(70),
          checkOut: daysFromToday(72),
          guests: 2,
          customer: {
            name: 'Hóspede BUG-02',
            email,
            phone: '11999998888',
            document: '52998224725',
          },
        },
      })

      if (response.status() === 201) {
        createdCode = (await response.json()).data.code
      }

      expect(response.status()).toBe(201)
    } finally {
      if (createdCode) await db.deleteReservationByCode(createdCode)
      await db.deleteCustomerByEmail(email)
    }
  })

  test('Atualizar reserva pending via PUT /api/reservations/:id recalculando valores', async ({
    request,
    db,
  }) => {
    const room = await db.createRoom({ pricePerNight: 400, capacity: 4 })
    const customer = await db.createCustomer()
    const reservation = await db.createReservation({
      roomId: room.id,
      customerId: customer.id,
      checkIn: daysFromToday(20),
      checkOut: daysFromToday(22),
      nights: 2,
      pricePerNight: 400,
      status: 'pending',
    })

    try {
      const token = await login(request, 'admin')

      const response = await request.put(`/api/reservations/${reservation.id}`, {
        headers: bearer(token),
        data: {
          roomId: room.id,
          checkIn: daysFromToday(25),
          checkOut: daysFromToday(28),
          guests: 3,
          notes: 'Atualizado via API',
        },
      })

      expect(response.status()).toBe(200)
      const body = await response.json()
      expect(body.data.nights).toBe(3)
      expect(body.data.totalAmount).toBe(1200)
      expect(body.data.guests).toBe(3)
      expect(body.data.notes).toBe('Atualizado via API')
    } finally {
      await db.deleteReservation(reservation.id)
      await db.deleteCustomer(customer.id)
      await db.deleteRoom(room.id)
    }
  })

  test('Impedir edição via PUT em reservas não pendentes ou com conflitos', async ({
    request,
    db,
  }) => {
    const room = await db.createRoom({ capacity: 2 })
    const customer = await db.createCustomer()
    const confirmed = await db.createReservation({
      roomId: room.id,
      customerId: customer.id,
      checkIn: daysFromToday(30),
      checkOut: daysFromToday(33),
      status: 'confirmed',
    })
    const cancelled = await db.createReservation({
      roomId: room.id,
      customerId: customer.id,
      checkIn: daysFromToday(35),
      checkOut: daysFromToday(37),
      status: 'cancelled',
    })
    const completed = await db.createReservation({
      roomId: room.id,
      customerId: customer.id,
      checkIn: daysFromToday(-5),
      checkOut: daysFromToday(-3),
      status: 'completed',
    })
    const pending = await db.createReservation({
      roomId: room.id,
      customerId: customer.id,
      checkIn: daysFromToday(40),
      checkOut: daysFromToday(42),
      status: 'pending',
    })

    try {
      const token = await login(request, 'admin')
      const headers = bearer(token)

      for (const nonEditable of [confirmed, cancelled, completed]) {
        const res = await request.put(`/api/reservations/${nonEditable.id}`, {
          headers,
          data: {
            roomId: room.id,
            checkIn: daysFromToday(45),
            checkOut: daysFromToday(47),
            guests: 2,
          },
        })
        expect(res.status()).toBe(422)
        expect((await res.json()).error.code).toBe('RESERVATION_NOT_EDITABLE')
      }

      const conflict = await request.put(`/api/reservations/${pending.id}`, {
        headers,
        data: {
          roomId: room.id,
          checkIn: daysFromToday(31),
          checkOut: daysFromToday(34),
          guests: 2,
        },
      })
      expect(conflict.status()).toBe(409)
      expect((await conflict.json()).error.code).toBe('ROOM_UNAVAILABLE')

      const overCapacity = await request.put(`/api/reservations/${pending.id}`, {
        headers,
        data: {
          roomId: room.id,
          checkIn: daysFromToday(40),
          checkOut: daysFromToday(42),
          guests: 3,
        },
      })
      expect(overCapacity.status()).toBe(422)
      expect((await overCapacity.json()).error.code).toBe('CAPACITY_EXCEEDED')
    } finally {
      await db.deleteReservation(pending.id)
      await db.deleteReservation(completed.id)
      await db.deleteReservation(cancelled.id)
      await db.deleteReservation(confirmed.id)
      await db.deleteCustomer(customer.id)
      await db.deleteRoom(room.id)
    }
  })

  test('Validar transições inválidas de status via PATCH /api/reservations/:id', async ({
    request,
    db,
  }) => {
    const room = await db.createRoom()
    const customer = await db.createCustomer()
    const pending = await db.createReservation({
      roomId: room.id,
      customerId: customer.id,
      checkIn: daysFromToday(20),
      checkOut: daysFromToday(22),
      status: 'pending',
    })
    const confirmedFuture = await db.createReservation({
      roomId: room.id,
      customerId: customer.id,
      checkIn: daysFromToday(25),
      checkOut: daysFromToday(27),
      status: 'confirmed',
    })
    const cancelled = await db.createReservation({
      roomId: room.id,
      customerId: customer.id,
      checkIn: daysFromToday(30),
      checkOut: daysFromToday(32),
      status: 'cancelled',
    })
    const completed = await db.createReservation({
      roomId: room.id,
      customerId: customer.id,
      checkIn: daysFromToday(-5),
      checkOut: daysFromToday(-3),
      status: 'completed',
    })

    try {
      const token = await login(request, 'admin')
      const headers = bearer(token)

      const res1 = await request.patch(`/api/reservations/${pending.id}`, {
        headers,
        data: { status: 'confirmed' },
      })
      expect(res1.status()).toBe(422)
      expect((await res1.json()).error.code).toBe('PAYMENT_REQUIRED')

      const res2 = await request.patch(`/api/reservations/${confirmedFuture.id}`, {
        headers,
        data: { status: 'completed' },
      })
      expect(res2.status()).toBe(422)
      expect((await res2.json()).error.code).toBe('CHECKIN_NOT_REACHED')

      const res3 = await request.patch(`/api/reservations/${cancelled.id}`, {
        headers,
        data: { status: 'confirmed' },
      })
      expect(res3.status()).toBe(422)
      expect((await res3.json()).error.code).toBe('INVALID_STATUS_TRANSITION')

      const res4 = await request.patch(`/api/reservations/${completed.id}`, {
        headers,
        data: { status: 'cancelled' },
      })
      expect(res4.status()).toBe(422)
      expect((await res4.json()).error.code).toBe('INVALID_STATUS_TRANSITION')
    } finally {
      await db.deleteReservation(completed.id)
      await db.deleteReservation(cancelled.id)
      await db.deleteReservation(confirmedFuture.id)
      await db.deleteReservation(pending.id)
      await db.deleteCustomer(customer.id)
      await db.deleteRoom(room.id)
    }
  })

  test('Validar exclusão de reserva via DELETE por status e RBAC', async ({ request, db }) => {
    const room = await db.createRoom()
    const customer = await db.createCustomer()
    const pending = await db.createReservation({
      roomId: room.id,
      customerId: customer.id,
      checkIn: daysFromToday(15),
      checkOut: daysFromToday(17),
      status: 'pending',
    })
    const cancelled = await db.createReservation({
      roomId: room.id,
      customerId: customer.id,
      checkIn: daysFromToday(20),
      checkOut: daysFromToday(22),
      status: 'cancelled',
    })
    const confirmed = await db.createReservation({
      roomId: room.id,
      customerId: customer.id,
      checkIn: daysFromToday(25),
      checkOut: daysFromToday(27),
      status: 'confirmed',
    })
    const completed = await db.createReservation({
      roomId: room.id,
      customerId: customer.id,
      checkIn: daysFromToday(-5),
      checkOut: daysFromToday(-3),
      status: 'completed',
    })

    try {
      const receptionistToken = await login(request, 'receptionist')
      const forbidden = await request.delete(`/api/reservations/${pending.id}`, {
        headers: bearer(receptionistToken),
      })
      expect(forbidden.status()).toBe(403)
      expect((await forbidden.json()).error.code).toBe('FORBIDDEN')

      const adminToken = await login(request, 'admin')
      const headers = bearer(adminToken)

      const delConfirmed = await request.delete(`/api/reservations/${confirmed.id}`, { headers })
      expect(delConfirmed.status()).toBe(409)
      expect((await delConfirmed.json()).error.code).toBe('RESERVATION_NOT_DELETABLE')

      const delCompleted = await request.delete(`/api/reservations/${completed.id}`, { headers })
      expect(delCompleted.status()).toBe(409)
      expect((await delCompleted.json()).error.code).toBe('RESERVATION_NOT_DELETABLE')

      const delPending = await request.delete(`/api/reservations/${pending.id}`, { headers })
      expect(delPending.status()).toBe(204)
      expect(await delPending.text()).toBe('')

      const delCancelled = await request.delete(`/api/reservations/${cancelled.id}`, { headers })
      expect(delCancelled.status()).toBe(204)
      expect(await delCancelled.text()).toBe('')
    } finally {
      await db.deleteReservation(completed.id)
      await db.deleteReservation(confirmed.id)
      await db.deleteReservation(cancelled.id)
      await db.deleteReservation(pending.id)
      await db.deleteCustomer(customer.id)
      await db.deleteRoom(room.id)
    }
  })
})
