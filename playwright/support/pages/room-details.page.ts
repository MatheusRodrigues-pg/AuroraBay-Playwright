import type { Locator, Page } from '@playwright/test'

export class RoomDetailsPage {
  readonly page: Page
  readonly roomName: Locator
  readonly checkInInput: Locator
  readonly checkOutInput: Locator
  readonly guestsSelect: Locator
  readonly availabilityStatus: Locator
  readonly totalAmount: Locator
  readonly reserveButton: Locator

  constructor(page: Page) {
    this.page = page
    this.roomName = page.locator('[data-qa-id="room-detail-name"]')
    this.checkInInput = page.getByLabel('Check-in')
    this.checkOutInput = page.getByLabel('Check-out')
    this.guestsSelect = page.getByLabel('Hóspedes')
    this.availabilityStatus = page.locator('[data-qa-id="availability-status"]')
    this.totalAmount = page.locator('[data-qa-id="detail-total-amount"]')
    this.reserveButton = page.getByRole('button', { name: 'Reservar este quarto' })
  }

  async goto(slug: string): Promise<void> {
    await this.page.goto(`/rooms/${slug}`)
  }

  async checkAvailability(checkIn: string, checkOut: string, guests: number): Promise<void> {
    await this.checkInInput.fill(checkIn)
    await this.checkOutInput.fill(checkOut)
    await this.guestsSelect.selectOption(String(guests))
  }
}
