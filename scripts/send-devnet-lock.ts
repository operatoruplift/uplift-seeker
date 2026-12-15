import { Connection, Keypair, LAMPORTS_PER_SOL } from '@solana/web3.js'
import { COMMITMENT_VAULT } from '@/constants/vault'
import { buildLockMemo, buildLockTransaction, solToLamports } from '@/lib/lock-transaction'

const ENDPOINTS = [
  'https://api.devnet.solana.com',
  'https://rpc.ankr.com/solana_devnet',
]

const DEPOSIT_SOL = 0.05

async function sleep(ms: number): Promise<void> {
  await new Promise((resolve) => setTimeout(resolve, ms))
}

async function fundFromDrip(address: string): Promise<string> {
  const response = await fetch('https://0tx.io/drip/v1/sol', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ devnet_address: address }),
  })
  const text = await response.text()
  if (!response.ok) throw new Error(`drip ${response.status}: ${text.slice(0, 400)}`)
  const body = JSON.parse(text) as { devnet_tx?: string }
  if (!body.devnet_tx) throw new Error(`drip response missing signature: ${text.slice(0, 400)}`)
  return body.devnet_tx
}

async function fund(connection: Connection, pubkey: Keypair['publicKey']): Promise<string> {
  try {
    const signature = await connection.requestAirdrop(pubkey, LAMPORTS_PER_SOL)
    const latest = await connection.getLatestBlockhash()
    await connection.confirmTransaction({ signature, ...latest }, 'confirmed')
    return signature
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error)
    console.error(`requestAirdrop unavailable: ${message.slice(0, 240)}`)
  }

  const signature = await fundFromDrip(pubkey.toBase58())
  for (let attempt = 1; attempt <= 20; attempt += 1) {
    const balance = await connection.getBalance(pubkey, 'confirmed')
    if (balance >= solToLamports(DEPOSIT_SOL) + 10_000) return signature
    await sleep(2000)
  }
  throw new Error('devnet funding did not arrive')
}

async function main(): Promise<void> {
  const payer = Keypair.generate()
  let connection = new Connection(ENDPOINTS[0], 'confirmed')
  let airdropSignature = ''
  let funded = false
  for (const endpoint of ENDPOINTS) {
    connection = new Connection(endpoint, 'confirmed')
    try {
      console.log(`funding ${payer.publicKey.toBase58()} via ${endpoint}`)
      airdropSignature = await fund(connection, payer.publicKey)
      funded = true
      break
    } catch (error) {
      console.error(`endpoint ${endpoint} could not fund: ${error instanceof Error ? error.message : String(error)}`)
    }
  }
  if (!funded) throw new Error('devnet airdrop failed on every endpoint')

  const priceResponse = await fetch(
    'https://fisknfgjfhepqtxznbxl.supabase.co/functions/v1/coingecko-proxy?path=simple/price&ids=solana&vs_currencies=usd,vnd&include_24hr_change=true',
  )
  const priceBody = (await priceResponse.json()) as { solana?: { usd?: number; vnd?: number } }
  const cgPrice = priceBody.solana?.vnd ?? priceBody.solana?.usd ?? 0
  const fiat = priceBody.solana?.vnd != null ? 'VND' : 'USD'
  const fiatValue = fiat === 'VND' ? Math.round(DEPOSIT_SOL * cgPrice) : Math.round(DEPOSIT_SOL * cgPrice * 100) / 100

  const memo = buildLockMemo({
    goal: 'Morning run',
    days: 7,
    deposit_sol: DEPOSIT_SOL,
    fiat,
    fiat_value_at_lock: fiatValue,
    cg_price: cgPrice,
    ts: Math.floor(Date.now() / 1000),
  })
  const built = await buildLockTransaction({
    address: payer.publicKey,
    connection,
    lamports: solToLamports(DEPOSIT_SOL),
    memo,
  })
  built.transaction.sign([payer])
  const signature = await connection.sendRawTransaction(built.transaction.serialize(), {
    skipPreflight: false,
    maxRetries: 3,
    minContextSlot: built.minContextSlot,
  })
  const confirmation = await connection.confirmTransaction(
    { signature, ...built.latestBlockhash },
    'confirmed',
  )
  const statuses = await connection.getSignatureStatuses([signature])
  const status = statuses.value[0]
  const result = {
    signature,
    airdropSignature,
    payer: payer.publicKey.toBase58(),
    vault: COMMITMENT_VAULT.toBase58(),
    endpoint: connection.rpcEndpoint,
    err: confirmation.value.err,
    confirmationStatus: status?.confirmationStatus ?? null,
    slot: status?.slot ?? null,
    memo,
  }
  console.log(JSON.stringify(result, null, 2))
  if (confirmation.value.err || !status || status.err) {
    throw new Error(`transaction did not confirm: ${JSON.stringify(result)}`)
  }
}

main().catch((error) => {
  console.error(error)
  process.exit(1)
})
