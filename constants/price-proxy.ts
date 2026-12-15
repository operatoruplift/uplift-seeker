const DEFAULT_PRICE_PROXY_URL = 'https://fisknfgjfhepqtxznbxl.supabase.co/functions/v1/coingecko-proxy'

export const PRICE_PROXY_URL = process.env.EXPO_PUBLIC_PRICE_PROXY_URL?.trim() || DEFAULT_PRICE_PROXY_URL

export const COINGECKO_ATTRIBUTION_URL = 'https://www.coingecko.com/en/api'
