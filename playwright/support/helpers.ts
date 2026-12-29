import crypto from 'crypto'

const HOTEL_TIMEZONE = process.env.HOTEL_TIMEZONE || 'America/Sao_Paulo'

export function daysFromToday(days: number): string {
  const target = new Date(Date.now() + days * 24 * 60 * 60 * 1000)
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: HOTEL_TIMEZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(target)
}

export function uniqueId(): string {
  return crypto.randomUUID().slice(0, 8)
}
