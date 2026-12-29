import type { Locator, Page } from '@playwright/test'

export class HomePage {
  readonly page: Page
  readonly heroHeading: Locator
  readonly checkInInput: Locator
  readonly checkOutInput: Locator
  readonly guestsSelect: Locator
  readonly searchButton: Locator
  readonly featuredSection: Locator
  readonly featuredRoomCards: Locator

  constructor(page: Page) {
    this.page = page
    this.heroHeading = page.getByRole('heading', {
      name: 'Descanse onde o horizonte encontra o mar.',
    })
    this.checkInInput = page.getByLabel('Check-in')
    this.checkOutInput = page.getByLabel('Check-out')
    this.guestsSelect = page.getByLabel('Hóspedes')
    this.searchButton = page.getByRole('button', { name: 'Buscar quartos' })
    this.featuredSection = page.locator('[data-qa-id="home-featured-section"]')
    this.featuredRoomCards = this.featuredSection.getByRole('article')
  }

  async goto(): Promise<void> {
    await this.page.goto('/')
  }

  async searchRooms(checkIn: string, checkOut: string, guests = 2): Promise<void> {
    await this.checkInInput.fill(checkIn)
    await this.checkOutInput.fill(checkOut)
    await this.guestsSelect.selectOption(String(guests))
    await this.searchButton.click()
  }

  async getFieldValidationMessage(field: 'checkIn' | 'checkOut'): Promise<string> {
    const locator = field === 'checkIn' ? this.checkInInput : this.checkOutInput
    return locator.evaluate((el) => (el as HTMLInputElement).validationMessage)
  }
}
