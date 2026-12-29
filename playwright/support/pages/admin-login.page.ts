import type { Locator, Page } from '@playwright/test'

function requireEnv(name: string): string {
  const value = process.env[name]
  if (!value) {
    throw new Error(`Variável de ambiente ${name} não definida no arquivo .env.`)
  }
  return value
}

export class AdminLoginPage {
  readonly page: Page
  readonly emailInput: Locator
  readonly passwordInput: Locator
  readonly submitButton: Locator
  readonly errorAlert: Locator

  constructor(page: Page) {
    this.page = page
    this.emailInput = page.getByLabel('E-mail')
    this.passwordInput = page.getByLabel('Senha')
    this.submitButton = page.getByRole('button', { name: 'Entrar' })
    this.errorAlert = page.locator('[data-qa-id="login-error"]')
  }

  get credentials() {
    return {
      admin: {
        email: requireEnv('ADMIN_EMAIL'),
        password: requireEnv('ADMIN_PASSWORD'),
      },
      receptionist: {
        email: requireEnv('RECEPTIONIST_EMAIL'),
        password: requireEnv('RECEPTIONIST_PASSWORD'),
      },
      inactive: {
        email: requireEnv('INACTIVE_USER_EMAIL'),
        password: requireEnv('INACTIVE_USER_PASSWORD'),
      },
    }
  }

  async goto(): Promise<void> {
    await this.page.goto('/admin/login')
  }

  async login(email: string, password: string): Promise<void> {
    await this.emailInput.fill(email)
    await this.passwordInput.fill(password)
    await this.submitButton.click()
  }

  async loginAsAdmin(): Promise<void> {
    const { email, password } = this.credentials.admin
    await this.goto()
    await this.login(email, password)
    await this.page.waitForURL(/\/admin$/)
  }

  async loginAsReceptionist(): Promise<void> {
    const { email, password } = this.credentials.receptionist
    await this.goto()
    await this.login(email, password)
    await this.page.waitForURL(/\/admin$/)
  }
}
