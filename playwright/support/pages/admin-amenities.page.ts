import type { Locator, Page } from '@playwright/test'

export class AdminAmenitiesPage {
  readonly page: Page
  readonly newAmenityButton: Locator
  readonly nameInput: Locator
  readonly iconInput: Locator
  readonly descriptionInput: Locator
  readonly submitButton: Locator

  constructor(page: Page) {
    this.page = page
    this.newAmenityButton = page.locator('[data-qa-id="admin-amenity-new"]')
    this.nameInput = page.locator('[data-qa-id="amenity-form-name"]')
    this.iconInput = page.locator('[data-qa-id="amenity-form-icon"]')
    this.descriptionInput = page.locator('[data-qa-id="amenity-form-description"]')
    this.submitButton = page.locator('[data-qa-id="amenity-form-submit"]')
  }

  async goto(): Promise<void> {
    await this.page.goto('/admin/amenities')
  }

  amenityRow(slug: string): Locator {
    return this.page.locator(`[data-qa-id="admin-amenity-row-${slug}"]`)
  }

  deleteButton(slug: string): Locator {
    return this.page.locator(`[data-qa-id="admin-amenity-delete-${slug}"]`)
  }

  async createAmenity(name: string, roomSlugs: string[] = []): Promise<void> {
    await this.newAmenityButton.click()
    await this.nameInput.fill(name)
    for (const slug of roomSlugs) {
      await this.page.locator(`[data-qa-id="amenity-form-room-${slug}"]`).check()
    }
    await this.submitButton.click()
  }

  async deleteAmenityConfirmingDialog(slug: string): Promise<void> {
    this.page.once('dialog', (dialog) => dialog.accept())
    await this.deleteButton(slug).click()
  }
}
