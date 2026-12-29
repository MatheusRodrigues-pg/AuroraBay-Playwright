import type { Locator, Page } from '@playwright/test'

export class AdminDashboardPage {
  readonly page: Page
  readonly userName: Locator
  readonly userRole: Locator
  readonly logoutButton: Locator
  readonly kpiConfirmed: Locator
  readonly kpiCancelled: Locator
  readonly kpiRevenue: Locator
  readonly upcomingTable: Locator
  readonly recentTable: Locator

  constructor(page: Page) {
    this.page = page
    this.userName = page.locator('[data-qa-id="admin-user-name"]')
    this.userRole = page.locator('[data-qa-id="admin-user-role"]')
    this.logoutButton = page.locator('[data-qa-id="admin-logout"]')
    this.kpiConfirmed = page.locator('[data-qa-id="kpi-confirmed"]')
    this.kpiCancelled = page.locator('[data-qa-id="kpi-cancelled"]')
    this.kpiRevenue = page.locator('[data-qa-id="kpi-revenue"]')
    this.upcomingTable = page.locator('[data-qa-id="dashboard-upcoming-table"]')
    this.recentTable = page.locator('[data-qa-id="dashboard-recent-table"]')
  }

  async goto(): Promise<void> {
    await this.page.goto('/admin')
  }

  async logout(): Promise<void> {
    await this.logoutButton.click()
  }

  recentRow(code: string): Locator {
    return this.recentTable.getByRole('row', { name: code })
  }

  async getConfirmedCount(): Promise<number> {
    const text = (await this.kpiConfirmed.innerText()).match(/Confirmadas\s*(\d+)/i)
    return Number(text?.[1] ?? 0)
  }

  async getCancelledCount(): Promise<number> {
    const text = (await this.kpiCancelled.innerText()).match(/Canceladas\s*(\d+)/i)
    return Number(text?.[1] ?? 0)
  }
}
