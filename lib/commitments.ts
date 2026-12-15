import AsyncStorage from '@react-native-async-storage/async-storage'
import type { DayCount } from '@/constants/commitment'
import { isDuplicateProofHash } from '@/lib/proof-rules'

const STORAGE_KEY = 'uplift-pulse.commitments.v1'

export type ProofRecord = {
  day: number
  sha256: string
  signature: string
  ts: string
}

export type CommitmentRecord = {
  id: string
  goal: string
  depositSol: number
  days: DayCount
  proofHour: number
  proofMinute: number
  fiat: string
  fiatValueAtLock: number
  cgPrice: number
  ts: number
  signature: string
  vault: string
  proofs: ProofRecord[]
}

export async function loadCommitments(): Promise<CommitmentRecord[]> {
  const raw = await AsyncStorage.getItem(STORAGE_KEY)
  if (!raw) return []
  try {
    const parsed = JSON.parse(raw) as unknown
    if (!Array.isArray(parsed)) return []
    return parsed.filter(isCommitment)
  } catch {
    return []
  }
}

export async function saveCommitment(record: CommitmentRecord): Promise<void> {
  const all = await loadCommitments()
  const next = [record, ...all.filter((item) => item.id !== record.id)]
  await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(next))
}

export async function addProof(id: string, proof: ProofRecord): Promise<CommitmentRecord> {
  const all = await loadCommitments()
  const index = all.findIndex((item) => item.id === id)
  if (index < 0) throw new Error('Commitment not found on this phone')
  const current = all[index]
  if (!current) throw new Error('Commitment not found on this phone')
  const next: CommitmentRecord = { ...current, proofs: [...current.proofs, proof] }
  all[index] = next
  await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(all))
  return next
}

export async function isKnownProofHash(hash: string): Promise<boolean> {
  const all = await loadCommitments()
  const known = all.flatMap((item) => item.proofs.map((proof) => proof.sha256))
  return isDuplicateProofHash(hash, known)
}

function isCommitment(value: unknown): value is CommitmentRecord {
  if (typeof value !== 'object' || value === null) return false
  const row = value as Partial<CommitmentRecord>
  return typeof row.id === 'string' && typeof row.goal === 'string' && Array.isArray(row.proofs)
}
