/**
 * Tipos compartilhados do domínio Aurora Bay Hotel & Spa.
 */

export type ReservationStatus = 'pending' | 'confirmed' | 'cancelled' | 'completed'

export type PaymentMethod = 'credit_card' | 'pix'

export type PaymentStatus = 'pending' | 'approved' | 'declined'

export type AdminRole = 'admin' | 'receptionist'

export type RoomCategory = 'standard' | 'superior' | 'deluxe' | 'suite' | 'premium'

export interface CreateRoomInput {
  slug?: string
  name?: string
  category?: RoomCategory
  shortDescription?: string
  description?: string
  pricePerNight?: number
  capacity?: number
  sizeM2?: number
  bedType?: string
  images?: string[]
  isActive?: boolean
}

export interface CreatedRoom {
  id: number
  slug: string
  name: string
  category: RoomCategory
  pricePerNight: number
  capacity: number
  isActive: boolean
}

export interface CreateAmenityInput {
  slug?: string
  name?: string
  description?: string
  icon?: string
}

export interface CreatedAmenity {
  id: number
  slug: string
  name: string
}

export interface CreateCustomerInput {
  name?: string
  email?: string
  phone?: string
  document?: string
}

export interface CreatedCustomer {
  id: number
  name: string
  email: string
}

export interface CreateReservationInput {
  roomId: number
  customerId: number
  checkIn: string
  checkOut: string
  guests?: number
  nights?: number
  pricePerNight?: number
  status?: ReservationStatus
  notes?: string
}

export interface CreatedReservation {
  id: number
  code: string
  roomId: number
  customerId: number
  status: ReservationStatus
}
