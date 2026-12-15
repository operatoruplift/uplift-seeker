import { Buffer } from 'buffer'
import {
  Connection,
  LAMPORTS_PER_SOL,
  PublicKey,
  SystemProgram,
  TransactionInstruction,
  TransactionMessage,
  VersionedTransaction,
} from '@solana/web3.js'
import { COMMITMENT_VAULT } from '@/constants/vault'

export const MEMO_PROGRAM_ID = new PublicKey('MemoSq4gqABAXKb96qnH8TysNcWxMyWCqXgDLGmfcHr')

export type LockMemo = {
  app: 'uplift-pulse'
  goal: string
  days: number
  deposit_sol: number
  fiat: string
  fiat_value_at_lock: number
  cg_price: number
  ts: number
}

export function solToLamports(sol: number): number {
  return Math.round(sol * LAMPORTS_PER_SOL)
}

export function nowUnixSeconds(): number {
  return Math.floor(Date.now() / 1000)
}

export function buildLockMemo(input: Omit<LockMemo, 'app'>): LockMemo {
  return {
    app: 'uplift-pulse',
    goal: input.goal.replace(/\s+/g, ' ').trim().slice(0, 80),
    days: input.days,
    deposit_sol: input.deposit_sol,
    fiat: input.fiat,
    fiat_value_at_lock: input.fiat_value_at_lock,
    cg_price: input.cg_price,
    ts: input.ts,
  }
}

export async function buildLockTransaction({
  address,
  connection,
  lamports,
  memo,
}: {
  address: PublicKey
  connection: Connection
  lamports: number
  memo: LockMemo
}): Promise<{
  transaction: VersionedTransaction
  latestBlockhash: { blockhash: string; lastValidBlockHeight: number }
  minContextSlot: number
}> {
  const {
    context: { slot: minContextSlot },
    value: latestBlockhash,
  } = await connection.getLatestBlockhashAndContext()

  const instructions = [
    SystemProgram.transfer({
      fromPubkey: address,
      toPubkey: COMMITMENT_VAULT,
      lamports,
    }),
    new TransactionInstruction({
      programId: MEMO_PROGRAM_ID,
      keys: [{ pubkey: address, isSigner: true, isWritable: false }],
      data: Buffer.from(JSON.stringify(memo), 'utf8'),
    }),
  ]

  const message = new TransactionMessage({
    payerKey: address,
    recentBlockhash: latestBlockhash.blockhash,
    instructions,
  }).compileToLegacyMessage()

  return {
    transaction: new VersionedTransaction(message),
    latestBlockhash,
    minContextSlot,
  }
}
