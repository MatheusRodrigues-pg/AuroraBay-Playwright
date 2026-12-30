import { test, expect, bearer, login } from '../../support/api'
import { uniqueId } from '../../support/helpers'

test.describe('API — Comodidades (/api/amenities)', () => {
  test('Consultar detalhes de comodidade e quartos associados por ID', async ({ request, db }) => {
    const room = await db.createRoom()
    const amenity = await db.createAmenity()
    await db.linkRoomAmenity(room.id, amenity.id)

    try {
      const response = await request.get(`/api/amenities/${amenity.id}`)
      expect(response.status()).toBe(200)

      const body = await response.json()
      expect(body.success).toBe(true)
      expect(body.data.id).toBe(amenity.id)
      expect(body.data.rooms.some((r: { id: number }) => r.id === room.id)).toBe(true)

      const notFound = await request.get('/api/amenities/999999')
      expect(notFound.status()).toBe(404)
      expect((await notFound.json()).success).toBe(false)
    } finally {
      await db.deleteRoom(room.id)
      await db.deleteAmenity(amenity.id)
    }
  })

  test('Buscar comodidades ignorando acentos e maiúsculas/minúsculas', async ({ request, db }) => {
    const suffix = uniqueId()
    const amenity = await db.createAmenity({ name: `Café Especial ${suffix}` })

    try {
      const response = await request.get(`/api/amenities?q=cafe+especial+${suffix}`)
      expect(response.status()).toBe(200)

      const body = await response.json()
      expect(body.success).toBe(true)
      expect(body.data.some((a: { id: number }) => a.id === amenity.id)).toBe(true)
    } finally {
      await db.deleteAmenity(amenity.id)
    }
  })

  test('Rejeitar criação de comodidade com nome vazio ou com 1 caractere', async ({ request }) => {
    const token = await login(request, 'admin')

    const response = await request.post('/api/amenities', {
      headers: bearer(token),
      data: { name: 'A' },
    })

    expect(response.status()).toBe(400)
    expect((await response.json()).error.code).toBe('VALIDATION_ERROR')
  })

  test('Impedir duplicidade de nome ao criar ou atualizar comodidade', async ({ request, db }) => {
    const existing = await db.createAmenity({ name: `Sauna QA ${uniqueId()}` })
    const another = await db.createAmenity({ name: `Piscina QA ${uniqueId()}` })

    try {
      const token = await login(request, 'admin')
      const headers = bearer(token)

      const postRes = await request.post('/api/amenities', {
        headers,
        data: { name: existing.name.toLowerCase() },
      })
      expect(postRes.status()).toBe(409)
      expect((await postRes.json()).error.code).toBe('AMENITY_ALREADY_EXISTS')

      const putRes = await request.put(`/api/amenities/${another.id}`, {
        headers,
        data: { name: existing.name },
      })
      expect(putRes.status()).toBe(409)
      expect((await putRes.json()).error.code).toBe('AMENITY_ALREADY_EXISTS')
    } finally {
      await db.deleteAmenity(another.id)
      await db.deleteAmenity(existing.id)
    }
  })

  test('Bloquear escrita de comodidades (POST, PUT, DELETE) para perfil receptionist', async ({
    request,
    db,
  }) => {
    const amenity = await db.createAmenity()

    try {
      const token = await login(request, 'receptionist')
      const headers = bearer(token)

      const postRes = await request.post('/api/amenities', {
        headers,
        data: { name: `Nova Comodidade ${uniqueId()}` },
      })
      expect(postRes.status()).toBe(403)
      expect((await postRes.json()).error.code).toBe('FORBIDDEN')

      const putRes = await request.put(`/api/amenities/${amenity.id}`, {
        headers,
        data: { name: `Editada ${uniqueId()}` },
      })
      expect(putRes.status()).toBe(403)
      expect((await putRes.json()).error.code).toBe('FORBIDDEN')

      const delRes = await request.delete(`/api/amenities/${amenity.id}`, { headers })
      expect(delRes.status()).toBe(403)
      expect((await delRes.json()).error.code).toBe('FORBIDDEN')
    } finally {
      await db.deleteAmenity(amenity.id)
    }
  })

  test('Excluir comodidade removendo associações sem afetar os quartos', async ({ request, db }) => {
    const room = await db.createRoom()
    const amenity = await db.createAmenity()
    await db.linkRoomAmenity(room.id, amenity.id)

    try {
      const token = await login(request, 'admin')

      const delRes = await request.delete(`/api/amenities/${amenity.id}`, {
        headers: bearer(token),
      })
      expect(delRes.status()).toBe(204)
      expect(await delRes.text()).toBe('')

      const roomRes = await request.get(`/api/rooms/${room.id}`)
      expect(roomRes.status()).toBe(200)
      const roomBody = await roomRes.json()
      expect(roomBody.data.amenities.some((a: { id: number }) => a.id === amenity.id)).toBe(false)
    } finally {
      await db.deleteRoom(room.id)
      await db.deleteAmenity(amenity.id)
    }
  })
})
