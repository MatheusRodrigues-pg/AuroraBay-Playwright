import { test as base, expect, type Page } from '@playwright/test'
import { DatabaseHelper } from './db'
import { AdminAmenitiesPage } from './pages/admin-amenities.page'
import { AdminDashboardPage } from './pages/admin-dashboard.page'
import { AdminLoginPage } from './pages/admin-login.page'
import { AdminReservationsPage } from './pages/admin-reservations.page'
import { AdminRoomsPage } from './pages/admin-rooms.page'
import { BookingPage } from './pages/booking.page'
import { CatalogPage } from './pages/catalog.page'
import { ConfirmationPage } from './pages/confirmation.page'
import { HomePage } from './pages/home.page'
import { PaymentPage } from './pages/payment.page'
import { ReservationSearchPage } from './pages/reservation-search.page'
import { RoomDetailsPage } from './pages/room-details.page'

export interface App {
  page: Page
  db: DatabaseHelper
  home: HomePage
  catalog: CatalogPage
  roomDetails: RoomDetailsPage
  booking: BookingPage
  payment: PaymentPage
  confirmation: ConfirmationPage
  reservationSearch: ReservationSearchPage
  adminLogin: AdminLoginPage
  adminDashboard: AdminDashboardPage
  adminRooms: AdminRoomsPage
  adminAmenities: AdminAmenitiesPage
  adminReservations: AdminReservationsPage
}

export const test = base.extend<{ app: App }>({
  app: async ({ page }, use) => {
    await use({
      page,
      db: new DatabaseHelper(),
      home: new HomePage(page),
      catalog: new CatalogPage(page),
      roomDetails: new RoomDetailsPage(page),
      booking: new BookingPage(page),
      payment: new PaymentPage(page),
      confirmation: new ConfirmationPage(page),
      reservationSearch: new ReservationSearchPage(page),
      adminLogin: new AdminLoginPage(page),
      adminDashboard: new AdminDashboardPage(page),
      adminRooms: new AdminRoomsPage(page),
      adminAmenities: new AdminAmenitiesPage(page),
      adminReservations: new AdminReservationsPage(page),
    })
  },
})

export { expect }
