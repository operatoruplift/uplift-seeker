export type CurrencyCode = 'usd' | 'vnd' | 'myr' | 'thb' | 'php' | 'idr' | 'sgd' | 'inr' | 'eur' | 'krw' | 'jpy'

export type CurrencyInfo = {
  code: CurrencyCode
  label: string
  zeroDecimals: boolean
}

export const SUPPORTED_CURRENCIES: CurrencyInfo[] = [
  { code: 'usd', label: 'USD', zeroDecimals: false },
  { code: 'vnd', label: 'VND', zeroDecimals: true },
  { code: 'myr', label: 'MYR', zeroDecimals: false },
  { code: 'thb', label: 'THB', zeroDecimals: false },
  { code: 'php', label: 'PHP', zeroDecimals: false },
  { code: 'idr', label: 'IDR', zeroDecimals: true },
  { code: 'sgd', label: 'SGD', zeroDecimals: false },
  { code: 'inr', label: 'INR', zeroDecimals: false },
  { code: 'eur', label: 'EUR', zeroDecimals: false },
  { code: 'krw', label: 'KRW', zeroDecimals: true },
  { code: 'jpy', label: 'JPY', zeroDecimals: true },
]

const BY_CODE = new Map(SUPPORTED_CURRENCIES.map((item) => [item.code, item]))

export function isCurrencyCode(value: string): value is CurrencyCode {
  return BY_CODE.has(value as CurrencyCode)
}

export function currencyInfo(code: string): CurrencyInfo {
  return BY_CODE.get(code as CurrencyCode) ?? SUPPORTED_CURRENCIES[0]
}
