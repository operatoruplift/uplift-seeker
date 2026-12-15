import { Keypair, SystemInstruction, SystemProgram, VersionedTransaction } from '@solana/web3.js'
import { COMMITMENT_VAULT } from '@/constants/vault'
import {
  MEMO_PROGRAM_ID,
  buildLockMemo,
  compileLockTransaction,
  createLockInstructions,
  solToLamports,
} from '@/lib/lock-transaction'

const PAYER = new Keypair().publicKey
const BLOCKHASH = Keypair.generate().publicKey.toBase58()

function sampleMemo() {
  return buildLockMemo({
    goal: '  Morning   run  ',
    days: 7,
    deposit_sol: 0.05,
    fiat: 'VND',
    fiat_value_at_lock: 1443000,
    cg_price: 28860000,
    ts: 1765750000,
  })
}

describe('lock transaction', () => {
  it('converts SOL to lamports with rounding', () => {
    expect(solToLamports(0.05)).toBe(50_000_000)
    expect(solToLamports(1)).toBe(1_000_000_000)
  })

  it('builds a transfer to the vault and a memo with the lock metadata', () => {
    const memo = sampleMemo()
    const lamports = solToLamports(0.05)
    const instructions = createLockInstructions({ address: PAYER, lamports, memo })

    expect(instructions).toHaveLength(2)
    expect(memo.app).toBe('uplift-pulse')
    expect(memo.goal).toBe('Morning run')

    const transfer = instructions[0]
    expect(transfer.programId.equals(SystemProgram.programId)).toBe(true)
    const decoded = SystemInstruction.decodeTransfer(transfer)
    expect(decoded.fromPubkey.equals(PAYER)).toBe(true)
    expect(decoded.toPubkey.equals(COMMITMENT_VAULT)).toBe(true)
    expect(Number(decoded.lamports)).toBe(lamports)

    const memoIx = instructions[1]
    expect(memoIx.programId.equals(MEMO_PROGRAM_ID)).toBe(true)
    expect(memoIx.keys).toEqual([{ pubkey: PAYER, isSigner: true, isWritable: false }])
    expect(JSON.parse(memoIx.data.toString('utf8'))).toEqual(memo)
  })

  it('serializes a legacy versioned transaction that deserializes to the same instructions', () => {
    const memo = sampleMemo()
    const lamports = solToLamports(0.05)
    const transaction = compileLockTransaction({
      address: PAYER,
      lamports,
      memo,
      recentBlockhash: BLOCKHASH,
    })

    const raw = transaction.serialize()
    expect(raw).toBeInstanceOf(Uint8Array)
    expect(raw.byteLength).toBeGreaterThan(100)

    const restored = VersionedTransaction.deserialize(raw)
    expect(restored.message.recentBlockhash).toBe(BLOCKHASH)
    const compiled = restored.message.compiledInstructions
    expect(compiled).toHaveLength(2)

    const programIds = restored.message.compiledInstructions.map((ix) => restored.message.staticAccountKeys[ix.programIdIndex])
    expect(programIds[0].equals(SystemProgram.programId)).toBe(true)
    expect(programIds[1].equals(MEMO_PROGRAM_ID)).toBe(true)

    const memoData = Buffer.from(compiled[1].data).toString('utf8')
    expect(JSON.parse(memoData).deposit_sol).toBe(0.05)
    expect(JSON.parse(memoData).fiat).toBe('VND')
  })
})
