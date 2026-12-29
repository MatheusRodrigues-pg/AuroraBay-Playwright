import type { Locator, Page } from '@playwright/test'

export class CatalogPage {
  readonly page: Page
  readonly searchInput: Locator
  readonly checkInInput: Locator
  readonly checkOutInput: Locator
  readonly onlyAvailableCheckbox: Locator
  readonly guestsSelect: Locator
  readonly minPriceInput: Locator
  readonly maxPriceInput: Locator
  readonly clearFiltersButton: Locator
  readonly clearEmptyFiltersButton: Locator
  readonly emptyState: Locator
  readonly errorAlert: Locator

  constructor(page: Page) {
    this.page = page
    this.searchInput = page.getByLabel('Buscar por nome')
    this.checkInInput = page.getByLabel('Check-in')
    this.checkOutInput = page.getByLabel('Check-out')
    this.onlyAvailableCheckbox = page.getByLabel('Somente disponíveis no período')
    this.guestsSelect = page.getByLabel('Hóspedes')
    this.minPriceInput = page.getByLabel('Preço mín. (R$)')
    this.maxPriceInput = page.getByLabel('Preço máx. (R$)')
    this.clearFiltersButton = page.getByRole('button', { name: 'Limpar', exact: true })
    this.clearEmptyFiltersButton = page.getByRole('button', { name: 'Limpar filtros' })
    this.emptyState = page.locator('[data-qa-id="catalog-empty"]')
    this.errorAlert = page.locator('[data-qa-id="catalog-error"]')
  }

  async goto(): Promise<void> {
    await this.page.goto('/rooms')
  }

  async searchByText(term: string): Promise<void> {
    await this.searchInput.fill(term)
  }

  async filterByPeriod(checkIn: string, checkOut: string, onlyAvailable = false): Promise<void> {
    await this.checkInInput.fill(checkIn)
    await this.checkOutInput.fill(checkOut)
    if (onlyAvailable) {
      await this.onlyAvailableCheckbox.check()
    }
  }

  async filterByGuests(guests: number): Promise<void> {
    await this.guestsSelect.selectOption(String(guests))
  }

  async filterByPriceRange(minPrice: number, maxPrice: number): Promise<void> {
    await this.minPriceInput.fill(String(minPrice))
    await this.maxPriceInput.fill(String(maxPrice))
  }

  async selectAmenity(amenityName: string): Promise<void> {
    await this.page.getByLabel(amenityName).check()
  }

  roomHeading(roomName: string): Locator {
    return this.page.getByRole('heading', { name: roomName, level: 3 })
  }
}
