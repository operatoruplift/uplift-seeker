import { PublicKey } from '@solana/web3.js'

/**
 * Fixed devnet address that receives commitment deposits.
 * This build does not ship an escrow program. A program that holds the
 * deposit and returns it to finishers is future work.
 */
export const COMMITMENT_VAULT = new PublicKey('D1nKgN6ai8BEaPELNaacPnJX8AdR828aAw97wKVr5Vnw')
