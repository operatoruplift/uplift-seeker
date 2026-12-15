# Superteam Earn submission draft

Hackathon: Long Tail: Seeker Mobile Apps with CoinGecko Data (Superteam Earn, CoinGecko, Solana Mobile).

## Project name

Uplift Pulse

## One-line pitch

Uplift Pulse shows your Operator Uplift commitment deposit live in your local currency, then lets you lock it, prove it with the camera, and get a reminder, all signed with Mobile Wallet Adapter on Seeker.

## What role does CoinGecko API play in your project?

CoinGecko is the price source that makes the commitment deposit feel real in local money. The app reads SOL prices, the 24 hour change, a 7 day chart, and market figures through an allowlisted proxy so no CoinGecko key is in the APK. The phone turns the devnet deposit (for example 0.05 SOL) into the user's currency, chosen from the device locale or switched by hand (USD, VND, MYR, THB, PHP, IDR, SGD, INR, EUR, KRW, JPY). The lock memo stores the fiat value and the CoinGecko price at that moment. The daily reminder repeats the live amount, such as "₫1,443,000 on the line. prove it by 21:00". Every price on screen is labeled "Data provided by CoinGecko" and links to https://www.coingecko.com/en/api.

## How does your app use Solana (Mobile Wallet Adapter or Seeker Connect)?

Uplift Pulse is a native Expo React Native app scaffolded from the official Solana Mobile Expo Web3.js wallet template. It uses Mobile Wallet Adapter on Solana devnet. Connect authorizes a session and shows the address and devnet SOL balance, with a devnet airdrop button. Lock builds a devnet transaction (a System Program transfer of the commitment deposit to a fixed vault address, plus a Memo of the goal and the CoinGecko price) and the user signs and sends it with `signAndSendTransactions`. The daily live photo is hashed on the phone, and the user signs an attestation with `signMessages`. The explorer link opens the devnet signature.

## Team

- Matt Sim, @RVAClassic
- Project, @OperatorUplift

## What was built from Dec 1, 2026

Uplift Pulse is a new, separate native Android app for Operator Uplift, built from Dec 1, 2026 for this hackathon. It is not a change to the existing operatoruplift.com web app and it is not a web view of that site. The new feature is the Seeker flow: a commitment deposit shown live in local currency with CoinGecko, camera-only daily proof, a reminder that names the amount, and Mobile Wallet Adapter connect and sign on devnet. Operator Uplift has 7,150 accounts. Finishers get rewarded.

## Devnet lock signatures

On-device Mobile Wallet Adapter (`signAndSendTransactions`), finalized on devnet:

https://explorer.solana.com/tx/5gBJLPKVDS9Pa7aPAK87WKNmQEVqUmKgFMXgwnxkEL7TSQ1FJnxYEQXYyXSpP1je83sNzixAEAey4cgPjTP5ZEMp?cluster=devnet

The same transaction builder, signed by a throwaway key in `scripts/send-devnet-lock.ts` and sent to devnet, finalized:

https://explorer.solana.com/tx/3Geih6dUG47kDAMhJLBbFeQW4vnqaMmLijnqg83BCBqrQrg6XQUN25ZfTR6rReC4MTQeFkxRomo4BgJjrqytzBqf?cluster=devnet

A live camera photo was hashed on the phone and signed with `signMessages`. A test reminder then posted "$2.74 on the line. prove it by 21:00". The public devnet RPC faucet answers HTTP 410, so the wallets were funded from a devnet faucet before the lock. The app says so on screen.

## Links

- App repository: https://github.com/operatoruplift/uplift-seeker
- APK: https://github.com/operatoruplift/uplift-seeker/releases/latest
- Web app (separate, already in the Solana dApp Store): https://operatoruplift.com
