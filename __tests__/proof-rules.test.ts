import { isDuplicateProofHash, proofMessage } from '@/lib/proof-rules'

const FIRST = 'aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa'
const SECOND = 'bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb'

describe('duplicate proof hash rejection', () => {
  it('rejects an exact repeat of an earlier proof hash', () => {
    expect(isDuplicateProofHash(FIRST, [SECOND, FIRST])).toBe(true)
    expect(isDuplicateProofHash(FIRST.toUpperCase(), [FIRST])).toBe(true)
  })

  it('accepts a new live photo hash', () => {
    expect(isDuplicateProofHash(SECOND, [FIRST])).toBe(false)
    expect(isDuplicateProofHash(FIRST, [])).toBe(false)
  })

  it('builds the attestation message the wallet signs', () => {
    const message = proofMessage({
      day: 2,
      goal: 'Morning | run',
      sha256: FIRST,
      ts: '2026-12-15T12:00:00.000Z',
    })
    expect(message).toBe(
      `uplift-pulse proof | day 2 | Morning / run | ${FIRST} | 2026-12-15T12:00:00.000Z`,
    )
  })
})
