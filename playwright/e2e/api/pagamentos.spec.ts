import { test, expect, bearer, login } from '../../support/api'
import { daysFromToday } from '../../support/helpers'

test.describe('API — Pagamentos Simulados (/api/payments)', () => {
  test('Consultar lista de cartões de teste sem autenticação', async ({ request }) => {
    const response = await request.get('/api/payments/test-cards')

    expect(response.status()).toBe(200)
    const body = await response.json()
    expect(body.success).toBe(true)
    expect(Array.isArray(body.data.cards)).toBe(true)
    expect(body.data.cards.some((c: { result: string }) => c.result === 'approved')).toBe(true)
    expect(body.data.cards.some((c: { result: string }) => c.result === 'declined')).toBe(true)
  })

  test('Listar pagamentos com filtros e paginação', async ({ request, db }) => {
    const room = await db.createRoom()
    const customer = await db.createCustomer()
    const reservation = await db.createReservation({
      roomId: room.id,
      customerId: customer.id,
      checkIn: daysFromToday(15),
      checkOut: daysFromToday(17),
      status: 'confirmed',
    })
    const payment = await db.createPayment({
      reservationId: reservation.id,
      method: 'credit_card',
      status: 'approved',
      amount: 1000,
    })

    try {
      const token = await login(request, 'receptionist')

      const response = await request.get(
        '/api/payments?status=approved&method=credit_card&page=1&pageSize=10',
        { headers: bearer(token) }
      )

      expect(response.status()).toBe(200)
      const body = await response.json()
      expect(body.success).toBe(true)
      expect(body.meta).toMatchObject({ page: 1, pageSize: 10 })
      expect(
        body.data.every(
          (p: { status: string; method: string }) =>
            p.status === 'approved' && p.method === 'credit_card'
        )
      ).toBe(true)
      expect(payment.id).toBeTruthy()
    } finally {
      await db.deleteReservation(reservation.id)
      await db.deleteCustomer(customer.id)
      await db.deleteRoom(room.id)
    }
  })

  test('Consultar detalhes de um pagamento específico por ID', async ({ request, db }) => {
    const room = await db.createRoom()
    const customer = await db.createCustomer()
    const reservation = await db.createReservation({
      roomId: room.id,
      customerId: customer.id,
      checkIn: daysFromToday(18),
      checkOut: daysFromToday(20),
      status: 'confirmed',
    })
    const payment = await db.createPayment({
      reservationId: reservation.id,
      method: 'credit_card',
      status: 'approved',
      amount: 1000,
      installments: 1,
    })

    try {
      const token = await login(request, 'admin')
      const headers = bearer(token)

      const response = await request.get(`/api/payments/${payment.id}`, { headers })
      expect(response.status()).toBe(200)

      const body = await response.json()
      expect(body.data).toMatchObject({
        id: payment.id,
        method: 'credit_card',
        status: 'approved',
        amount: 1000,
        installments: 1,
        cardLast4: '1111',
        cardBrand: 'Visa',
      })
      expect(body.data.transactionId).toBeTruthy()

      const notFound = await request.get('/api/payments/999999', { headers })
      expect(notFound.status()).toBe(404)
    } finally {
      await db.deleteReservation(reservation.id)
      await db.deleteCustomer(customer.id)
      await db.deleteRoom(room.id)
    }
  })

  test('Validar erros de elegibilidade, concorrência e payload em POST /api/payments', async ({
    request,
    db,
  }) => {
    const room = await db.createRoom()
    const customer = await db.createCustomer()
    const confirmed = await db.createReservation({
      roomId: room.id,
      customerId: customer.id,
      checkIn: daysFromToday(30),
      checkOut: daysFromToday(32),
      status: 'confirmed',
    })
    const cancelled = await db.createReservation({
      roomId: room.id,
      customerId: customer.id,
      checkIn: daysFromToday(35),
      checkOut: daysFromToday(37),
      status: 'cancelled',
    })
    const expired = await db.createReservation({
      roomId: room.id,
      customerId: customer.id,
      checkIn: daysFromToday(-3),
      checkOut: daysFromToday(-1),
      status: 'pending',
    })
    const competingPending = await db.createReservation({
      roomId: room.id,
      customerId: customer.id,
      checkIn: daysFromToday(30),
      checkOut: daysFromToday(32),
      status: 'pending',
    })
    const validPending = await db.createReservation({
      roomId: room.id,
      customerId: customer.id,
      checkIn: daysFromToday(40),
      checkOut: daysFromToday(42),
      status: 'pending',
    })

    try {
      // Código inexistente -> 404 RESERVATION_NOT_FOUND
      const notFound = await request.post('/api/payments', {
        data: { reservationCode: 'AUR-000000', method: 'pix', simulatedOutcome: 'approved' },
      })
      expect(notFound.status()).toBe(404)
      expect((await notFound.json()).error.code).toBe('RESERVATION_NOT_FOUND')

      // Reserva já confirmada -> 409 RESERVATION_ALREADY_PAID
      const alreadyPaid = await request.post('/api/payments', {
        data: { reservationCode: confirmed.code, method: 'pix', simulatedOutcome: 'approved' },
      })
      expect(alreadyPaid.status()).toBe(409)
      expect((await alreadyPaid.json()).error.code).toBe('RESERVATION_ALREADY_PAID')

      // Reserva cancelada -> 422 RESERVATION_NOT_PAYABLE
      const notPayable = await request.post('/api/payments', {
        data: { reservationCode: cancelled.code, method: 'pix', simulatedOutcome: 'approved' },
      })
      expect(notPayable.status()).toBe(422)
      expect((await notPayable.json()).error.code).toBe('RESERVATION_NOT_PAYABLE')

      // Reserva pendente com check-in no passado -> 422 RESERVATION_EXPIRED
      const expiredRes = await request.post('/api/payments', {
        data: { reservationCode: expired.code, method: 'pix', simulatedOutcome: 'approved' },
      })
      expect(expiredRes.status()).toBe(422)
      expect((await expiredRes.json()).error.code).toBe('RESERVATION_EXPIRED')

      // Segunda reserva pendente disputando período já confirmado -> 409 ROOM_UNAVAILABLE
      const conflict = await request.post('/api/payments', {
        data: {
          reservationCode: competingPending.code,
          method: 'pix',
          simulatedOutcome: 'approved',
        },
      })
      expect(conflict.status()).toBe(409)
      expect((await conflict.json()).error.code).toBe('ROOM_UNAVAILABLE')

      // Cartão expirado -> 422 CARD_EXPIRED
      const expiredCard = await request.post('/api/payments', {
        data: {
          reservationCode: validPending.code,
          method: 'credit_card',
          card: {
            number: '4111111111111111',
            holderName: 'HOSPEDE QA',
            expiry: '01/20',
            cvv: '123',
            installments: 1,
          },
        },
      })
      expect(expiredCard.status()).toBe(422)
      expect((await expiredCard.json()).error.code).toBe('CARD_EXPIRED')

      // Cartão fora do Luhn ou parcelas = 13 -> 400 VALIDATION_ERROR
      const badCard = await request.post('/api/payments', {
        data: {
          reservationCode: validPending.code,
          method: 'credit_card',
          card: {
            number: '4111111111111112',
            holderName: 'HOSPEDE QA',
            expiry: '12/29',
            cvv: '123',
            installments: 13,
          },
        },
      })
      expect(badCard.status()).toBe(400)
      expect((await badCard.json()).error.code).toBe('VALIDATION_ERROR')

      // PIX com simulatedOutcome inválido -> 400 VALIDATION_ERROR
      const badPix = await request.post('/api/payments', {
        data: {
          reservationCode: validPending.code,
          method: 'pix',
          simulatedOutcome: 'invalido',
        },
      })
      expect(badPix.status()).toBe(400)
      expect((await badPix.json()).error.code).toBe('VALIDATION_ERROR')
    } finally {
      await db.deleteReservation(validPending.id)
      await db.deleteReservation(competingPending.id)
      await db.deleteReservation(expired.id)
      await db.deleteReservation(cancelled.id)
      await db.deleteReservation(confirmed.id)
      await db.deleteCustomer(customer.id)
      await db.deleteRoom(room.id)
    }
  })

  const cenariosParcelamento = [
    { parcelas: 1, valorEsperado: 1000, descricao: '1x à vista' },
    { parcelas: 2, valorEsperado: 1100, descricao: '2x (+10%)' },
    { parcelas: 10, valorEsperado: 1100, descricao: '10x (+10%)' },
    { parcelas: 11, valorEsperado: 1100, descricao: '11x (+10% — detecta BUG-01)' },
    { parcelas: 12, valorEsperado: 1100, descricao: '12x (+10%)' },
  ]

  for (const { parcelas, valorEsperado, descricao } of cenariosParcelamento) {
    test(`Validar cálculo de pagamento parcelado — ${descricao}`, async ({ request, db }) => {
      const room = await db.createRoom({ pricePerNight: 500 })
      const customer = await db.createCustomer()
      const reservation = await db.createReservation({
        roomId: room.id,
        customerId: customer.id,
        checkIn: daysFromToday(45),
        checkOut: daysFromToday(47),
        nights: 2,
        pricePerNight: 500,
        status: 'pending',
      })

      try {
        const payRes = await request.post('/api/payments', {
          data: {
            reservationCode: reservation.code,
            method: 'credit_card',
            card: {
              number: '4111111111111111',
              holderName: 'HOSPEDE QA',
              expiry: '12/29',
              cvv: '123',
              installments: parcelas,
            },
          },
        })

        expect(payRes.status()).toBe(201)
        const payBody = await payRes.json()
        expect(payBody.data.amount).toBe(valorEsperado)

        const token = await login(request, 'admin')
        const detailRes = await request.get(`/api/payments/${payBody.data.id}`, {
          headers: bearer(token),
        })
        expect(detailRes.status()).toBe(200)
        expect((await detailRes.json()).data.amount).toBe(valorEsperado)
      } finally {
        await db.deleteReservation(reservation.id)
        await db.deleteCustomer(customer.id)
        await db.deleteRoom(room.id)
      }
    })
  }
})
