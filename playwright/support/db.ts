import { Kysely, PostgresDialect, type Generated } from 'kysely'
import { Pool } from 'pg'
import { uniqueId } from './helpers'
import type {
  AdminRole,
  CreateAmenityInput,
  CreateCustomerInput,
  CreatedAmenity,
  CreatedCustomer,
  CreatedReservation,
  CreatedRoom,
  CreateReservationInput,
  CreateRoomInput,
  PaymentMethod,
  PaymentStatus,
  ReservationStatus,
  RoomCategory,
} from './types'

export interface Database {
  rooms: {
    id: Generated<number>
    slug: string
    name: string
    category: RoomCategory
    short_description: string
    description: string
    price_per_night: number | string
    capacity: number
    size_m2: number
    bed_type: string
    images: string[]
    is_active: Generated<boolean>
    created_at: Generated<Date>
    updated_at: Generated<Date>
  }
  amenities: {
    id: Generated<number>
    slug: string
    name: string
    description: string | null
    icon: Generated<string>
    created_at: Generated<Date>
    updated_at: Generated<Date>
  }
  room_amenities: {
    room_id: number
    amenity_id: number
  }
  customers: {
    id: Generated<number>
    name: string
    email: string
    phone: string
    document: string | null
    created_at: Generated<Date>
    updated_at: Generated<Date>
  }
  reservations: {
    id: Generated<number>
    code: string
    room_id: number
    customer_id: number
    check_in: string
    check_out: string
    guests: number
    nights: number
    price_per_night: number | string
    total_amount: number | string
    status: Generated<ReservationStatus>
    notes: string | null
    created_at: Generated<Date>
    updated_at: Generated<Date>
  }
  payments: {
    id: Generated<number>
    reservation_id: number
    method: PaymentMethod
    status: Generated<PaymentStatus>
    amount: number | string
    transaction_id: string
    card_last4: string | null
    card_brand: string | null
    card_holder: string | null
    installments: Generated<number>
    failure_reason: string | null
    created_at: Generated<Date>
  }
  reservation_status_history: {
    id: Generated<number>
    reservation_id: number
    from_status: string | null
    to_status: string
    changed_by: Generated<string>
    reason: string | null
    created_at: Generated<Date>
  }
  admin_users: {
    id: Generated<number>
    name: string
    email: string
    password_hash: string
    role: Generated<AdminRole>
    is_active: Generated<boolean>
    created_at: Generated<Date>
  }
}

let kyselyInstance: Kysely<Database> | null = null

function getDb(): Kysely<Database> {
  if (!kyselyInstance) {
    const connectionString = process.env.DATABASE_URL
    if (!connectionString) {
      throw new Error('DATABASE_URL não definida no arquivo .env.')
    }

    const pool = new Pool({
      connectionString,
      ssl: process.env.DATABASE_SSL === 'true' ? { rejectUnauthorized: false } : undefined,
      max: 5,
    })

    kyselyInstance = new Kysely<Database>({
      dialect: new PostgresDialect({ pool }),
    })
  }
  return kyselyInstance
}

export class DatabaseHelper {
  get client(): Kysely<Database> {
    return getDb()
  }

  async createRoom(input: CreateRoomInput = {}): Promise<CreatedRoom> {
    const suffix = uniqueId()

    const row = await getDb()
      .insertInto('rooms')
      .values({
        slug: input.slug ?? `qa-room-${suffix}`,
        name: input.name ?? `Quarto QA ${suffix}`,
        category: input.category ?? 'deluxe',
        short_description: input.shortDescription ?? 'Quarto criado para teste automatizado.',
        description:
          input.description ?? 'Acomodação criada via banco de dados para teste E2E isolado.',
        price_per_night: input.pricePerNight ?? 500,
        capacity: input.capacity ?? 2,
        size_m2: input.sizeM2 ?? 35,
        bed_type: input.bedType ?? 'Cama King Size',
        images: input.images ?? [
          'https://images.unsplash.com/photo-1631049307264-da0ec9d70304?auto=format&fit=crop&w=1200&q=80',
        ],
        is_active: input.isActive ?? true,
      })
      .returning(['id', 'slug', 'name', 'category', 'price_per_night', 'capacity', 'is_active'])
      .executeTakeFirstOrThrow()

    return {
      id: row.id,
      slug: row.slug,
      name: row.name,
      category: row.category,
      pricePerNight: Number(row.price_per_night),
      capacity: row.capacity,
      isActive: row.is_active,
    }
  }

  async deleteRoom(roomId: number): Promise<void> {
    await getDb().deleteFrom('rooms').where('id', '=', roomId).execute()
  }

  async deleteRoomByName(name: string): Promise<void> {
    await getDb().deleteFrom('rooms').where('name', '=', name).execute()
  }

  async deactivateAllRooms(): Promise<number[]> {
    const rows = await getDb()
      .updateTable('rooms')
      .set({ is_active: false })
      .where('is_active', '=', true)
      .returning('id')
      .execute()

    return rows.map((row) => row.id)
  }

  async activateRooms(roomIds: number[]): Promise<void> {
    if (roomIds.length === 0) return

    await getDb()
      .updateTable('rooms')
      .set({ is_active: true })
      .where('id', 'in', roomIds)
      .execute()
  }

  async createAmenity(input: CreateAmenityInput = {}): Promise<CreatedAmenity> {
    const suffix = uniqueId()

    return getDb()
      .insertInto('amenities')
      .values({
        slug: input.slug ?? `qa-amenity-${suffix}`,
        name: input.name ?? `Comodidade QA ${suffix}`,
        description: input.description ?? 'Comodidade criada para teste automatizado.',
        icon: input.icon ?? '✨',
      })
      .returning(['id', 'slug', 'name'])
      .executeTakeFirstOrThrow()
  }

  async linkRoomAmenity(roomId: number, amenityId: number): Promise<void> {
    await getDb()
      .insertInto('room_amenities')
      .values({ room_id: roomId, amenity_id: amenityId })
      .execute()
  }

  async deleteAmenity(amenityId: number): Promise<void> {
    await getDb().deleteFrom('amenities').where('id', '=', amenityId).execute()
  }

  async deleteAmenityByName(name: string): Promise<void> {
    await getDb().deleteFrom('amenities').where('name', '=', name).execute()
  }

  async createCustomer(input: CreateCustomerInput = {}): Promise<CreatedCustomer> {
    const suffix = uniqueId()

    return getDb()
      .insertInto('customers')
      .values({
        name: input.name ?? `Hóspede QA ${suffix}`,
        email: input.email ?? `qa.${suffix}@example.com`,
        phone: input.phone ?? '11999998888',
        document: input.document ?? '52998224725',
      })
      .returning(['id', 'name', 'email'])
      .executeTakeFirstOrThrow()
  }

  async findCustomerByEmail(email: string) {
    return getDb()
      .selectFrom('customers')
      .selectAll()
      .where('email', '=', email)
      .executeTakeFirst()
  }

  async deleteCustomer(customerId: number): Promise<void> {
    await getDb().deleteFrom('customers').where('id', '=', customerId).execute()
  }

  async deleteCustomerByEmail(email: string): Promise<void> {
    await getDb().deleteFrom('customers').where('email', '=', email).execute()
  }

  async createReservation(input: CreateReservationInput): Promise<CreatedReservation> {
    const code = `AUR-${uniqueId().slice(0, 6).toUpperCase()}`
    const nights = input.nights ?? 2
    const pricePerNight = input.pricePerNight ?? 500

    const row = await getDb()
      .insertInto('reservations')
      .values({
        code,
        room_id: input.roomId,
        customer_id: input.customerId,
        check_in: input.checkIn,
        check_out: input.checkOut,
        guests: input.guests ?? 2,
        nights,
        price_per_night: pricePerNight,
        total_amount: pricePerNight * nights,
        status: input.status ?? 'confirmed',
        notes: input.notes ?? null,
      })
      .returning(['id', 'code', 'room_id', 'customer_id', 'status'])
      .executeTakeFirstOrThrow()

    return {
      id: row.id,
      code: row.code,
      roomId: row.room_id,
      customerId: row.customer_id,
      status: row.status,
    }
  }

  async findReservationByCode(code: string) {
    return getDb()
      .selectFrom('reservations')
      .selectAll()
      .where('code', '=', code.toUpperCase())
      .executeTakeFirst()
  }

  async deleteReservation(reservationId: number): Promise<void> {
    await getDb().deleteFrom('reservations').where('id', '=', reservationId).execute()
  }

  async deleteReservationByCode(code: string): Promise<void> {
    await getDb().deleteFrom('reservations').where('code', '=', code.toUpperCase()).execute()
  }

  async createPayment(input: {
    reservationId: number
    method?: PaymentMethod
    status?: PaymentStatus
    amount: number
    installments?: number
    failureReason?: string | null
  }) {
    const transactionId = `TXN-QA-${uniqueId().toUpperCase()}`

    return getDb()
      .insertInto('payments')
      .values({
        reservation_id: input.reservationId,
        method: input.method ?? 'credit_card',
        status: input.status ?? 'approved',
        amount: input.amount,
        transaction_id: transactionId,
        card_last4: input.method === 'pix' ? null : '1111',
        card_brand: input.method === 'pix' ? null : 'Visa',
        card_holder: input.method === 'pix' ? null : 'HOSPEDE QA',
        installments: input.installments ?? 1,
        failure_reason: input.failureReason ?? null,
      })
      .returning(['id', 'transaction_id', 'status', 'amount'])
      .executeTakeFirstOrThrow()
  }

  async findPaymentsByReservationId(reservationId: number) {
    return getDb()
      .selectFrom('payments')
      .selectAll()
      .where('reservation_id', '=', reservationId)
      .orderBy('id', 'asc')
      .execute()
  }

  async createStatusHistory(input: {
    reservationId: number
    fromStatus?: string | null
    toStatus: string
    changedBy?: string
    reason?: string | null
  }) {
    return getDb()
      .insertInto('reservation_status_history')
      .values({
        reservation_id: input.reservationId,
        from_status: input.fromStatus ?? null,
        to_status: input.toStatus,
        changed_by: input.changedBy ?? 'system',
        reason: input.reason ?? null,
      })
      .returning(['id'])
      .executeTakeFirstOrThrow()
  }

  async findHistoryByReservationId(reservationId: number) {
    return getDb()
      .selectFrom('reservation_status_history')
      .selectAll()
      .where('reservation_id', '=', reservationId)
      .orderBy('id', 'asc')
      .execute()
  }
}
