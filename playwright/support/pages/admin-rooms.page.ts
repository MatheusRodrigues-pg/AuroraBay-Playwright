import type { Locator, Page } from '@playwright/test'

export interface AdminRoomFormData {
  name: string
  category?: string
  pricePerNight: number
  capacity: number
  sizeM2: number
  bedType: string
  shortDescription: string
  description: string
  imageUrl?: string
}

export class AdminRoomsPage {
  readonly page: Page
  readonly newRoomButton: Locator
  readonly searchInput: Locator
  readonly feedbackAlert: Locator

  constructor(page: Page) {
    this.page = page
    this.newRoomButton = page.locator('[data-qa-id="admin-room-new"]')
    this.searchInput = page.locator('[data-qa-id="admin-rooms-search"]')
    this.feedbackAlert = page.locator('[data-qa-id="admin-rooms-feedback"]')
  }

  async goto(): Promise<void> {
    await this.page.goto('/admin/rooms')
  }

  roomRow(slug: string): Locator {
    return this.page.locator(`[data-qa-id="admin-room-row-${slug}"]`)
  }

  roomStatus(slug: string): Locator {
    return this.page.locator(`[data-qa-id="admin-room-status-${slug}"]`)
  }

  toggleButton(slug: string): Locator {
    return this.page.locator(`[data-qa-id="admin-room-toggle-${slug}"]`)
  }

  deleteButton(slug: string): Locator {
    return this.page.locator(`[data-qa-id="admin-room-delete-${slug}"]`)
  }

  async createRoomViaModal(data: AdminRoomFormData): Promise<void> {
    await this.newRoomButton.click()

    const modalForm = this.page
      .locator('form')
      .filter({ has: this.page.getByRole('button', { name: 'Salvar quarto' }) })

    await modalForm.getByRole('textbox').nth(0).fill(data.name)
    if (data.category) {
      await modalForm.getByRole('combobox').selectOption(data.category)
    }
    await modalForm.getByRole('spinbutton').nth(0).fill(String(data.pricePerNight))
    await modalForm.getByRole('spinbutton').nth(1).fill(String(data.capacity))
    await modalForm.getByRole('spinbutton').nth(2).fill(String(data.sizeM2))
    await modalForm.getByRole('textbox').nth(1).fill(data.bedType)
    await modalForm.getByRole('textbox').nth(2).fill(data.shortDescription)
    await modalForm.getByRole('textbox').nth(3).fill(data.description)
    if (data.imageUrl) {
      await modalForm.getByRole('textbox').nth(4).fill(data.imageUrl)
    }
    await modalForm.getByRole('button', { name: 'Salvar quarto' }).click()
  }

  async deleteRoomConfirmingDialog(slug: string): Promise<void> {
    this.page.once('dialog', (dialog) => dialog.accept())
    await this.deleteButton(slug).click()
  }
}
