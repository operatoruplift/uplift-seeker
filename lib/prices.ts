import { SUPPORTED_CURRENCIES } from '@/constants/currencies'
import { PRICE_PROXY_URL } from '@/constants/price-proxy'

export type SolPriceBook = {
  prices: Record<string, number>
  change: Record<string, number>
  updatedAt?: number
}

export type SolMarket = {
  marketCap: number
  volume24h: number
  change7d: number | null
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

export async function proxyGet(params: Record<string, string>): Promise<unknown> {
  const url = new URL(PRICE_PROXY_URL)
  for (const [key, value] of Object.entries(params)) {
    url.searchParams.set(key, value)
  }
  const response = await fetch(url.toString(), { headers: { accept: 'application/json' } })
  const text = await response.text()
  let body: unknown = null
  try {
    body = JSON.parse(text) as unknown
  } catch {
    body = null
  }
  if (!response.ok) {
    const message =
      isRecord(body) && typeof body.error === 'string' ? body.error : `Price request failed (${response.status})`
    throw new Error(message)
  }
  if (body == null) throw new Error('Price response was empty')
  return body
}

export async function fetchSolPrices(): Promise<SolPriceBook> {
  const data = await proxyGet({
    path: 'simple/price',
    ids: 'solana',
    vs_currencies: SUPPORTED_CURRENCIES.map((item) => item.code).join(','),
    include_24hr_change: 'true',
    include_last_updated_at: 'true',
  })
  if (!isRecord(data) || !isRecord(data.solana)) {
    throw new Error('Price data was not in the expected shape')
  }
  const solana = data.solana
  const prices: Record<string, number> = {}
  const change: Record<string, number> = {}
  for (const item of SUPPORTED_CURRENCIES) {
    const price = solana[item.code]
    const delta = solana[`${item.code}_24h_change`]
    if (typeof price === 'number') prices[item.code] = price
    if (typeof delta === 'number') change[item.code] = delta
  }
  if (Object.keys(prices).length === 0) throw new Error('Price data did not include SOL')
  const updatedAt = typeof solana.last_updated_at === 'number' ? solana.last_updated_at : undefined
  return { prices, change, updatedAt }
}

export function downsample(points: number[], max: number): number[] {
  if (points.length <= max) return points
  const out: number[] = []
  const step = (points.length - 1) / (max - 1)
  for (let index = 0; index < max; index += 1) {
    out.push(points[Math.round(index * step)] ?? points[points.length - 1])
  }
  return out
}

export async function fetchSolChart(vs: string): Promise<number[]> {
  const data = await proxyGet({
    path: 'coins/solana/market_chart',
    vs_currency: vs,
    days: '7',
  })
  if (!isRecord(data) || !Array.isArray(data.prices)) {
    throw new Error('Chart data was not in the expected shape')
  }
  const points: number[] = []
  for (const row of data.prices) {
    if (Array.isArray(row) && typeof row[1] === 'number') points.push(row[1])
  }
  if (points.length < 2) throw new Error('Chart data was too short')
  return downsample(points, 48)
}

export async function fetchSolMarket(vs: string): Promise<SolMarket> {
  const data = await proxyGet({
    path: 'coins/markets',
    vs_currency: vs,
    ids: 'solana',
    per_page: '1',
    page: '1',
    price_change_percentage: '7d',
    sparkline: 'false',
    order: 'market_cap_desc',
  })
  if (!Array.isArray(data) || !isRecord(data[0])) {
    throw new Error('Market data was not in the expected shape')
  }
  const row = data[0]
  const marketCap = typeof row.market_cap === 'number' ? row.market_cap : 0
  const volume24h = typeof row.total_volume === 'number' ? row.total_volume : 0
  const change7d =
    typeof row.price_change_percentage_7d_in_currency === 'number' ? row.price_change_percentage_7d_in_currency : null
  return { marketCap, volume24h, change7d }
}
