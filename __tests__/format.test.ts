import { fiatValue, formatChange, formatClock, formatFiat, formatSol, friendlyActionError } from '@/lib/format'

describe('price formatting', () => {
  it('turns a SOL deposit into whole local currency units', () => {
    expect(fiatValue(0.05, 28_860_000, 'vnd')).toBe(1_443_000)
    expect(fiatValue(0.05, 55.05, 'usd')).toBe(2.75)
  })

  it('formats the live amount and the 24 hour change', () => {
    const vnd = formatFiat(1_443_000, 'vnd')
    expect(vnd.replace(/[^\d,]/g, '')).toContain('1,443,000')
    expect(formatFiat(2.75, 'usd')).toMatch(/2\.75/)
    expect(formatChange(-4.64)).toBe('-4.64%')
    expect(formatChange(1.2)).toBe('+1.20%')
    expect(formatSol(0.05)).toContain('0.05')
    expect(formatClock(21, 0)).toBe('21:00')
  })

  it('explains a closed or rate limited devnet faucet', () => {
    expect(friendlyActionError(new Error('429 Too Many Requests'))).toMatch(/rate limited/i)
    expect(friendlyActionError(new Error('410 Gone: The RPC faucet is closed'))).toMatch(/faucet on this RPC is closed/i)
  })
})
