import { PublicKey } from '@solana/web3.js'

type AccountLike = {
  address?: unknown
  publicKey?: unknown
} | null | undefined

function asPublicKey(value: unknown): PublicKey | null {
  if (value instanceof PublicKey) return value
  if (typeof value === 'string' && value.length > 0) {
    try {
      return new PublicKey(value)
    } catch {
      return null
    }
  }
  return null
}

// Wallet-ui persists the selected account as JSON. Its cache reviver restores
// `publicKey` into a PublicKey and leaves `address` as a base58 string.
// Calling `address.toBase58()` after a cold start throws.
export function accountPublicKey(account: AccountLike): PublicKey | null {
  return asPublicKey(account?.publicKey) ?? asPublicKey(account?.address)
}
