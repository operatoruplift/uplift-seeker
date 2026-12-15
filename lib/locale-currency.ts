import { getLocales } from 'expo-localization'
import { isCurrencyCode, type CurrencyCode } from '@/constants/currencies'

const REGION_CURRENCY: Record<string, CurrencyCode> = {
  US: 'usd',
  VN: 'vnd',
  MY: 'myr',
  TH: 'thb',
  PH: 'php',
  ID: 'idr',
  SG: 'sgd',
  IN: 'inr',
  DE: 'eur',
  FR: 'eur',
  ES: 'eur',
  IT: 'eur',
  NL: 'eur',
  IE: 'eur',
  PT: 'eur',
  AT: 'eur',
  BE: 'eur',
  FI: 'eur',
  KR: 'krw',
  JP: 'jpy',
}

export function currencyFromLocale(): CurrencyCode {
  const locale = getLocales()[0]
  const fromCurrency = locale?.currencyCode?.toLowerCase() ?? ''
  if (isCurrencyCode(fromCurrency)) return fromCurrency
  const region = locale?.regionCode?.toUpperCase() ?? ''
  const mapped = REGION_CURRENCY[region]
  if (mapped) return mapped
  return 'usd'
}
