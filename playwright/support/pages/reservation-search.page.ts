import type { Locator, Page } from '@playwright/test'

export class ReservationSearchPage {
  readonly page: Page
  readonly codeInput: Locator
  readonly submitButton: Locator
  readonly resultSection: Locator
  readonly errorAlert: Locator

  constructor(page: Page) {
    this.page = page
    this.codeInput = page.getByLabel('Código da reserva')
    this.submitButton = page.getByRole('button', { name: 'Consultar' })
    this.resultSection = page.locator('[data-qa-id="reservation-search-result"]')
    this.errorAlert = page.locator('[data-qa-id="reservation-search-error"]')
  }

  async goto(): Promise<void> {
    await this.page.goto('/reservations/search')
  }

  async searchByCode(code: string): Promise<void> {
    await this.codeInput.fill(code)
    await this.submitButton.click()
  }
}
