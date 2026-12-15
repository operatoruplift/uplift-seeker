import { Keypair, PublicKey } from '@solana/web3.js'
import { accountPublicKey } from '@/lib/account-key'

describe('account public key', () => {
  const key = Keypair.generate().publicKey

  it('reads a live PublicKey', () => {
    expect(accountPublicKey({ address: key, publicKey: key })?.toBase58()).toBe(key.toBase58())
  })

  it('reads the base58 string left behind by the wallet cache', () => {
    const restored = accountPublicKey({ address: key.toBase58(), publicKey: key })
    expect(restored).toBeInstanceOf(PublicKey)
    expect(restored?.toBase58()).toBe(key.toBase58())
  })

  it('returns null when nothing is connected', () => {
    expect(accountPublicKey(null)).toBeNull()
    expect(accountPublicKey({ address: 'not-a-key' })).toBeNull()
  })
})