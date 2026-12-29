import type { Locator, Page } from '@playwright/test'

export interface CreditCardData {
  number: string
  holderName: string
  expiry: string
  cvv: string
  installments?: number
}

export class PaymentPage {
  readonly page: Page
  readonly creditCardTab: Locator
  readonly pixTab: Locator
  readonly cardNumberInput: Locator
  readonly cardHolderInput: Locator
  readonly cardExpiryInput: Locator
  readonly cardCvvInput: Locator
  readonly installmentsSelect: Locator
  readonly submitButton: Locator
  readonly totalAmount: Locator
  readonly declinedAlert: Locator
  readonly pendingAlert: Locator
  readonly notPayableAlert: Locator
  readonly errorAlert: Locator

  constructor(page: Page) {
    this.page = page
    this.creditCardTab = page.locator('[data-qa-id="payment-method-credit-card"]')
    this.pixTab = page.locator('[data-qa-id="payment-method-pix"]')
    this.cardNumberInput = page.getByLabel('Número do cartão *')
    this.cardHolderInput = page.getByLabel('Nome impresso no cartão *')
    this.cardExpiryInput = page.getByLabel('Validade (MM/AA) *')
    this.cardCvvInput = page.getByLabel('CVV *')
    this.installmentsSelect = page.getByLabel('Parcelas')
    this.submitButton = page.locator('[data-qa-id="payment-submit"]')
    this.totalAmount = page.locator('[data-qa-id="payment-total-amount"]')
    this.declinedAlert = page.locator('[data-qa-id="payment-declined-alert"]')
    this.pendingAlert = page.locator('[data-qa-id="payment-pending-alert"]')
    this.notPayableAlert = page.locator('[data-qa-id="payment-not-payable"]')
    this.errorAlert = page.locator('[data-qa-id="payment-error"]')
  }

  async goto(reservationCode: string): Promise<void> {
    await this.page.goto(`/payment/${reservationCode}`)
  }

  async fillCreditCard(card: CreditCardData): Promise<void> {
    await this.creditCardTab.click()
    await this.cardNumberInput.fill(card.number)
    await this.cardHolderInput.fill(card.holderName)
    await this.cardExpiryInput.fill(card.expiry)
    await this.cardCvvInput.fill(card.cvv)
    if (card.installments) {
      await this.installmentsSelect.selectOption(String(card.installments))
    }
  }

  async payWithCreditCard(card: CreditCardData): Promise<void> {
    await this.fillCreditCard(card)
    await this.submitButton.click()
  }

  async payWithPix(outcome: 'approved' | 'declined' | 'pending'): Promise<void> {
    await this.pixTab.click()
    await this.page.locator('[data-qa-id="payment-pix-outcome"]').selectOption(outcome)
    await this.submitButton.click()
  }
}
