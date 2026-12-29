import type { Locator, Page } from '@playwright/test'

export interface BookingFormData {
  checkIn?: string
  checkOut?: string
  guests?: number
  name: string
  email: string
  phone: string
  document: string
  notes?: string
}

export class BookingPage {
  readonly page: Page
  readonly checkInInput: Locator
  readonly checkOutInput: Locator
  readonly guestsSelect: Locator
  readonly nameInput: Locator
  readonly emailInput: Locator
  readonly phoneInput: Locator
  readonly documentInput: Locator
  readonly notesInput: Locator
  readonly submitButton: Locator
  readonly summaryTotal: Locator
  readonly errorAlert: Locator

  constructor(page: Page) {
    this.page = page
    this.checkInInput = page.getByLabel('Check-in *')
    this.checkOutInput = page.getByLabel('Check-out *')
    this.guestsSelect = page.getByLabel('Hóspedes *')
    this.nameInput = page.getByLabel('Nome completo *')
    this.emailInput = page.getByLabel('E-mail *')
    this.phoneInput = page.getByLabel('Telefone (com DDD) *')
    this.documentInput = page.getByLabel('CPF *')
    this.notesInput = page.getByLabel('Observações (opcional)')
    this.submitButton = page.getByRole('button', { name: 'Continuar para pagamento' })
    this.summaryTotal = page.locator('[data-qa-id="booking-summary-total"]')
    this.errorAlert = page.locator('[data-qa-id="booking-error"]')
  }

  async goto(roomId: number, checkIn: string, checkOut: string, guests = 2): Promise<void> {
    await this.page.goto(
      `/booking?roomId=${roomId}&checkIn=${checkIn}&checkOut=${checkOut}&guests=${guests}`,
    )
  }

  async submitBooking(data: BookingFormData): Promise<void> {
    if (data.checkIn) await this.checkInInput.fill(data.checkIn)
    if (data.checkOut) await this.checkOutInput.fill(data.checkOut)
    if (data.guests) await this.guestsSelect.selectOption(String(data.guests))

    await this.nameInput.fill(data.name)
    await this.emailInput.fill(data.email)
    await this.phoneInput.fill(data.phone)
    await this.documentInput.fill(data.document)

    if (data.notes) {
      await this.notesInput.fill(data.notes)
    }

    await this.submitButton.click()
  }

  async getInputValidationMessage(locator: Locator): Promise<string> {
    return locator.evaluate((el) => (el as HTMLInputElement).validationMessage)
  }
}
