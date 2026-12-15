export function proofMessage(input: { day: number; goal: string; sha256: string; ts: string }): string {
  const goal = input.goal.replace(/\|/g, '/').trim()
  return `uplift-pulse proof | day ${input.day} | ${goal} | ${input.sha256} | ${input.ts}`
}

export function isDuplicateProofHash(hash: string, knownHashes: readonly string[]): boolean {
  const next = hash.trim().toLowerCase()
  return knownHashes.some((known) => known.trim().toLowerCase() === next)
}
