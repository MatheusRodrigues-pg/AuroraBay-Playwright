import { test, expect, bearer, login } from '../../support/api'
import { daysFromToday, uniqueId } from '../../support/helpers'

test.describe('API — Dashboard Administrativo (/api/admin/dashboard)', () => {
  for (const role of ['admin', 'receptionist'] as const) {
    test(`Permitir consulta ao dashboard para perfil ${role}`, async ({ request }) => {
      const token = await login(request, role)

      const response = await request.get('/api/admin/dashboard', {
        headers: bearer(token),
      })

      expect(response.status()).toBe(200)

      const body = await response.json()
      expect(body.success).toBe(true)
      expect(typeof body.data.totalReservations).toBe('number')
      expect(typeof body.data.revenue).toBe('number')
      expect(typeof body.data.pendingRevenue).toBe('number')
      expect(typeof body.data.averageTicket).toBe('number')
      expect(typeof body.data.activeRooms).toBe('number')
      expect(typeof body.data.inactiveRooms).toBe('number')
      expect(Array.isArray(body.data.upcomingCheckIns)).toBe(true)
      expect(Array.isArray(body.data.recentReservations)).toBe(true)
    })
  }

  test('Refletir aprovação e cancelamento de reserva nos indicadores do dashboard', async ({
    request,
    db,
  }) => {
    const room = await db.createRoom({ pricePerNight: 500, capacity: 2 })
    const email = `dash.${uniqueId()}@example.com`
    let reservationId: number | null = null

    try {
      const token = await login(request, 'admin')
      const headers = bearer(token)

      const before = (await (await request.get('/api/admin/dashboard', { headers })).json()).data

      const createRes = await request.post('/api/reservations', {
        data: {
          roomId: room.id,
          checkIn: daysFromToday(55),
          checkOut: daysFromToday(57),
          guests: 2,
          customer: {
            name: 'Hóspede Dashboard',
            email,
            phone: '11999998888',
            document: '52998224725',
          },
        },
      })
      expect(createRes.status()).toBe(201)
      const created = (await createRes.json()).data
      reservationId = created.id

      const payRes = await request.post('/api/payments', {
        data: {
          reservationCode: created.code,
          method: 'pix',
          simulatedOutcome: 'approved',
        },
      })
      expect(payRes.status()).toBe(201)

      const afterApprove = (await (await request.get('/api/admin/dashboard', { headers })).json())
        .data
      expect(afterApprove.byStatus.confirmed).toBeGreaterThanOrEqual(before.byStatus.confirmed + 1)
      expect(afterApprove.revenue).toBeGreaterThanOrEqual(before.revenue + 1000)

      const cancelRes = await request.patch(`/api/reservations/${reservationId}`, {
        headers,
        data: { status: 'cancelled', reason: 'Cancelamento de teste no dashboard' },
      })
      expect(cancelRes.status()).toBe(200)

      const afterCancel = (await (await request.get('/api/admin/dashboard', { headers })).json())
        .data
      expect(afterCancel.byStatus.cancelled).toBeGreaterThanOrEqual(before.byStatus.cancelled + 1)
      expect(afterCancel.byStatus.confirmed).toBeLessThan(afterApprove.byStatus.confirmed)
    } finally {
      if (reservationId) await db.deleteReservation(reservationId)
      await db.deleteCustomerByEmail(email)
      await db.deleteRoom(room.id)
    }
  })
})
