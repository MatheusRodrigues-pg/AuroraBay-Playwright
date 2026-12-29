import type { Locator, Page } from '@playwright/test'

export class ConfirmationPage {
  readonly page: Page
  readonly reservationCode: Locator
  readonly reservationStatus: Locator
  readonly paymentStatus: Locator
  readonly roomName: Locator
  readonly customerName: Locator
  readonly transactionId: Locator
  readonly payNowButton: Locator

  constructor(page: Page) {
    this.page = page
    this.reservationCode = page.locator('[data-qa-id="booking-confirmation-code"]')
    this.reservationStatus = page.locator('[data-qa-id="confirmation-reservation-status"]')
    this.paymentStatus = page.locator('[data-qa-id="confirmation-payment-status"]')
    this.roomName = page.locator('[data-qa-id="confirmation-room-name"]')
    this.customerName = page.locator('[data-qa-id="confirmation-customer-name"]')
    this.transactionId = page.locator('[data-qa-id="confirmation-transaction-id"]')
    this.payNowButton = page.locator('[data-qa-id="confirmation-pay-now"]')
  }

  async goto(code: string): Promise<void> {
    await this.page.goto(`/confirmation/${code}`)
  }
}
