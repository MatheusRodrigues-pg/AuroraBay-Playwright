import type { Locator, Page } from '@playwright/test'

export class AdminReservationsPage {
  readonly page: Page
  readonly searchInput: Locator
  readonly statusFilter: Locator
  readonly modalReasonInput: Locator
  readonly modalHistory: Locator

  constructor(page: Page) {
    this.page = page
    this.searchInput = page.locator('[data-qa-id="admin-reservations-search"]')
    this.statusFilter = page.locator('[data-qa-id="admin-reservations-status-filter"]')
    this.modalReasonInput = page.locator('[data-qa-id="modal-status-reason"]')
    this.modalHistory = page.locator('[data-qa-id="modal-res-history"]')
  }

  async goto(): Promise<void> {
    await this.page.goto('/admin/reservations')
  }

  reservationRow(code: string): Locator {
    return this.page.locator(`[data-qa-id="admin-reservation-row-${code}"]`)
  }

  reservationStatus(code: string): Locator {
    return this.page.locator(`[data-qa-id="admin-res-status-${code}"]`)
  }

  async openDetails(code: string): Promise<void> {
    await this.page.locator(`[data-qa-id="admin-res-details-${code}"]`).click()
  }

  async changeStatusInModal(
    status: 'confirmed' | 'cancelled' | 'completed',
    reason?: string,
  ): Promise<void> {
    if (reason) {
      await this.modalReasonInput.fill(reason)
    }
    await this.page.locator(`[data-qa-id="modal-status-action-${status}"]`).click()
  }

  async filterBy(status: string, searchText: string): Promise<void> {
    await this.statusFilter.selectOption(status)
    await this.searchInput.fill(searchText)
  }
}
