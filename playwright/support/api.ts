import { test as base, expect, type APIRequestContext } from '@playwright/test'
import { DatabaseHelper } from './db'

export type UserRole = 'admin' | 'receptionist' | 'inactive'

export function getCredentials(role: UserRole) {
  const map = {
    admin: {
      email: process.env.ADMIN_EMAIL || 'admin@aurorabay.com',
      password: process.env.ADMIN_PASSWORD || '',
    },
    receptionist: {
      email: process.env.RECEPTIONIST_EMAIL || 'recepcao@aurorabay.com',
      password: process.env.RECEPTIONIST_PASSWORD || '',
    },
    inactive: {
      email: process.env.INACTIVE_USER_EMAIL || 'inativo@aurorabay.com',
      password: process.env.INACTIVE_USER_PASSWORD || '',
    },
  }

  return map[role]
}

export async function login(request: APIRequestContext, role: 'admin' | 'receptionist' = 'admin') {
  const { email, password } = getCredentials(role)
  const response = await request.post('/api/auth/login', {
    data: { email, password },
  })

  expect(response.status()).toBe(200)
  const body = await response.json()
  return body.data.token as string
}

export function bearer(token: string) {
  return { Authorization: `Bearer ${token}` }
}

export const test = base.extend<{ db: DatabaseHelper }>({
  db: async ({}, use) => {
    await use(new DatabaseHelper())
  },
})

export { expect }
