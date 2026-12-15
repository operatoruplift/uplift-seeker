import { currencyInfo } from '@/constants/currencies'

export function formatFiat(amount: number, code: string): string {
  const info = currencyInfo(code)
  try {
    return new Intl.NumberFormat(undefined, {
      style: 'currency',
      currency: info.label,
      maximumFractionDigits: info.zeroDecimals ? 0 : 2,
      minimumFractionDigits: info.zeroDecimals ? 0 : 2,
    }).format(amount)
  } catch {
    const digits = info.zeroDecimals ? 0 : 2
    return `${amount.toFixed(digits)} ${info.label}`
  }
}

export function formatCompactFiat(amount: number, code: string): string {
  const info = currencyInfo(code)
  try {
    return new Intl.NumberFormat(undefined, {
      style: 'currency',
      currency: info.label,
      notation: 'compact',
      maximumFractionDigits: 2,
    }).format(amount)
  } catch {
    return formatFiat(amount, code)
  }
}

export function formatChange(value: number): string {
  const sign = value > 0 ? '+' : ''
  return `${sign}${value.toFixed(2)}%`
}

export function formatSol(amount: number): string {
  return `${amount.toLocaleString(undefined, { maximumFractionDigits: 4 })} SOL`
}

export function fiatValue(sol: number, price: number, code: string): number {
  const raw = sol * price
  if (currencyInfo(code).zeroDecimals) return Math.round(raw)
  return Math.round(raw * 100) / 100
}

export function formatClock(hour: number, minute: number): string {
  return `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`
}

export function friendlyActionError(error: unknown): string {
  const message = error instanceof Error ? error.message : typeof error === 'string' ? error : 'Something went wrong'
  if (/410|faucet is closed|faucet\.solana\.com/i.test(message)) {
    return 'The public devnet faucet on this RPC is closed. Fund the address from a devnet faucet, then check the balance again.'
  }
  if (/429|rate limit|too many requests|airdrop limit/i.test(message)) {
    return 'Devnet airdrop is rate limited right now. Wait a minute and try a smaller amount.'
  }
  if (/declin|reject|cancel|closed|user denied/i.test(message)) {
    return 'The wallet closed before signing. Try again when you are ready.'
  }
  if (/insufficient|not enough|0x1/.test(message)) {
    return 'Not enough devnet SOL for this commitment deposit. Get devnet SOL and try again.'
  }
  return message
}
