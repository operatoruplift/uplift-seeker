# Uplift Pulse

Demo video: https://github.com/operatoruplift/uplift-seeker/releases/download/v1.0.0/demo.mp4

Uplift Pulse is a native Android app for Operator Uplift on Solana Seeker. You set a goal, lock a commitment deposit on devnet, and see that deposit live in your local currency. Daily proof is a camera photo on the phone. A reminder names the live amount. Wallet connect and signing use Mobile Wallet Adapter.

Operator Uplift has 7,150 accounts. Finish the commitment and get rewarded.

This repository was scaffolded with:

```bash
npx solana-mobile@latest create uplift-pulse --template expo-web3js-wallet --package-manager npm
```

The template is the official Expo and React Native Web3.js wallet example. Its Mobile Wallet Adapter provider, authorize session, and `signAndSendTransactions` / `signMessages` wiring are what the app uses.

Package id: `com.operatoruplift.pulse`

Display name: Uplift Pulse

Network: Solana devnet

## Setup

1. Install Node.js 22, JDK 17, and the Android SDK (command line tools, platform-tools, platform 36, build-tools 36).

```bash
export JAVA_HOME=/usr/lib/jvm/java-17-openjdk-amd64
export ANDROID_HOME=$HOME/android-sdk
export PATH="$JAVA_HOME/bin:$ANDROID_HOME/cmdline-tools/latest/bin:$ANDROID_HOME/platform-tools:$PATH"
```

2. Install dependencies.

```bash
npm install
```

3. Copy the environment example. It holds a public proxy URL only. Do not put a CoinGecko API key in this file or anywhere in the app.

```bash
cp .env.example .env
```

`.env.example`:

```bash
EXPO_PUBLIC_PRICE_PROXY_URL=https://fisknfgjfhepqtxznbxl.supabase.co/functions/v1/coingecko-proxy
```

If the variable is missing, the app uses that same URL as the default.

4. Run a development build on a device or emulator that has a Mobile Wallet Adapter wallet (Seeker wallet, or the Solana Mobile Fake Wallet):

```bash
npm run android
```

5. Run the unit tests. They cover the lock transaction shape, price formatting, and duplicate proof rejection.

```bash
npm test
```

`scripts/send-devnet-lock.ts` builds that same lock transaction with a throwaway key, signs it, and sends it to devnet.

## Build a signed release APK

The `android` directory is generated and gitignored, matching the Expo template. Generate a release keystore on your machine and do not commit it.

```bash
mkdir -p "$HOME/.uplift-pulse"
keytool -genkeypair -v \
  -storetype PKCS12 \
  -keystore "$HOME/.uplift-pulse/uplift-pulse-release.keystore" \
  -alias uplift-pulse \
  -keyalg RSA \
  -keysize 2048 \
  -validity 10000 \
  -storepass "$UPLIFT_KEYSTORE_PASSWORD" \
  -keypass "$UPLIFT_KEY_PASSWORD" \
  -dname "CN=Uplift Pulse, OU=Operator Uplift, O=Operator Uplift, C=US"
```

Then:

```bash
npx expo prebuild -p android --no-install
```

Point the release build type at your keystore. In `android/app/build.gradle`, add a `release` signing config and use it for the release build type (replace the debug signing config Expo uses for local release builds):

```gradle
signingConfigs {
    release {
        storeFile file(System.getenv("UPLIFT_KEYSTORE") ?: "${System.getProperty("user.home")}/.uplift-pulse/uplift-pulse-release.keystore")
        storePassword System.getenv("UPLIFT_KEYSTORE_PASSWORD")
        keyAlias System.getenv("UPLIFT_KEY_ALIAS") ?: "uplift-pulse"
        keyPassword System.getenv("UPLIFT_KEY_PASSWORD")
    }
}
```

Inside `buildTypes.release`, set `signingConfig signingConfigs.release`.

`scripts/apply-release-signing.py` does that edit after prebuild.

`react-native-snackbar` still points Gradle at `proguard-android.txt`, which current Android Gradle Plugin refuses. After `npm install`, and again if you reinstall dependencies, run:

```bash
python3 scripts/patch-android-deps.py
```

Then:

```bash
export UPLIFT_KEYSTORE="$HOME/.uplift-pulse/uplift-pulse-release.keystore"
export UPLIFT_KEYSTORE_PASSWORD="your-store-password"
export UPLIFT_KEY_ALIAS="uplift-pulse"
export UPLIFT_KEY_PASSWORD="your-key-password"
python3 scripts/apply-release-signing.py
cd android && ./gradlew assembleRelease
```

The APK is written to `android/app/build/outputs/apk/release/app-release.apk`. Copy it to `uplift-pulse.apk` if you want that filename. Seeker needs `arm64-v8a`. To also install on an x86_64 emulator, set `reactNativeArchitectures=arm64-v8a,x86_64` in `android/gradle.properties` before the Gradle build. The shipped release APK was built with those two ABIs.

Install:

```bash
adb install -r uplift-pulse.apk
```

Seeker is arm64-v8a. The release APK includes the ABIs the React Native template packages, so it also installs on an x86_64 emulator.

## Download the APK

https://github.com/operatoruplift/uplift-seeker/releases/latest

## How CoinGecko API is used

CoinGecko is the price source for the commitment deposit. The phone never calls CoinGecko directly and never ships an API key.

The app calls a small allowlisted proxy:

`https://fisknfgjfhepqtxznbxl.supabase.co/functions/v1/coingecko-proxy`

The URL is `EXPO_PUBLIC_PRICE_PROXY_URL`, with that address as the default. The proxy source is in `proxy/coingecko-proxy/index.ts`. It is a Supabase Edge Function (Deno). It only forwards a fixed set of CoinGecko paths, caches successful responses for 60 seconds, and reads `COINGECKO_API_KEY` from the server environment if one is configured. That key is not in this repository and not in the APK.

Endpoints the app uses:

- `simple/price` for SOL in USD, VND, MYR, THB, PHP, IDR, SGD, INR, EUR, KRW, and JPY, with the 24 hour change. This is the live line on Commit: "your commitment deposit is worth … right now".
- `coins/solana/market_chart` with `days=7` for the mini chart drawn with `react-native-svg`.
- `coins/markets` on the Pulse tab for market cap, 24 hour volume, and the 7 day change.

The phone locale picks the currency. You can switch it in the app. The daily reminder is scheduled with the live fiat amount at that moment, and refreshed when the app opens.

Every price on screen sits next to a CoinGecko text mark and the line "Data provided by CoinGecko", which links to https://www.coingecko.com/en/api.

## How Solana Mobile is used

The app is a native Expo / React Native project, not a web view and not a PWA. It keeps the template `MobileWalletProvider` from `@wallet-ui/react-native-web3js`, which talks to `@solana-mobile/mobile-wallet-adapter-protocol` and the Web3.js helper.

On Solana devnet the app:

1. Connects with `connect()`, which authorizes a Mobile Wallet Adapter session for chain `solana:devnet`.
2. Reads the authorized address and the devnet SOL balance over RPC.
3. Requests devnet SOL with `connection.requestAirdrop`. The public devnet RPC faucet currently answers HTTP 410. The screen says to fund the address from a devnet faucet, then check the balance again.
4. Locks a commitment with `signAndSendTransactions`. The transaction is a System Program transfer of the deposit to a fixed devnet vault address, plus a Memo program instruction. The memo is compact JSON: `{app, goal, days, deposit_sol, fiat, fiat_value_at_lock, cg_price, ts}`.
5. Signs the daily proof with `signMessages`. The message is `uplift-pulse proof | day N | goal | sha256 | timestamp`.

The vault address is `D1nKgN6ai8BEaPELNaacPnJX8AdR828aAw97wKVr5Vnw`. This build does not deploy an escrow program. A program that holds the deposit and returns it to finishers is future work. The transfer and memo are the on-chain record for this hackathon build.

Identity shown to the wallet: name `Uplift Pulse`, uri `https://operatoruplift.com`.

## What was built from Dec 1, 2026

Uplift Pulse is a new, separate feature and a new native app for Operator Uplift. It was built from Dec 1, 2026 for the Long Tail: Seeker Mobile Apps with CoinGecko Data hackathon (Superteam Earn, CoinGecko, and Solana Mobile).

The Operator Uplift web app at operatoruplift.com is a different product and is already listed in the Solana dApp Store. This repository does not wrap that site. The phone features here are the live local-currency commitment deposit, camera-only proof, the reminder with the amount on the line, and Mobile Wallet Adapter signing.

## Devnet signatures

`getSignatureStatuses` on `https://api.devnet.solana.com` reports both locks finalized, with `err` null.

On-device Mobile Wallet Adapter lock. Fake Wallet signed it with `signAndSendTransactions` and sent it to devnet. Memo: Morning run, 0.05 SOL, USD 2.75, CoinGecko price 55.07.

https://explorer.solana.com/tx/5gBJLPKVDS9Pa7aPAK87WKNmQEVqUmKgFMXgwnxkEL7TSQ1FJnxYEQXYyXSpP1je83sNzixAEAey4cgPjTP5ZEMp?cluster=devnet

The same builder, run by `scripts/send-devnet-lock.ts` with a throwaway key on this machine. Memo: Morning run, 0.05 SOL, VND 71537, CoinGecko price 1430745.

https://explorer.solana.com/tx/3Geih6dUG47kDAMhJLBbFeQW4vnqaMmLijnqg83BCBqrQrg6XQUN25ZfTR6rReC4MTQeFkxRomo4BgJjrqytzBqf?cluster=devnet

The public `requestAirdrop` RPC is closed on this cluster (HTTP 410). Both addresses were funded from a devnet faucet before the lock. The in-app button does not claim a successful airdrop from that closed RPC.

## Screenshots

Captured on an Android 12 emulator at 720x1280. Connect, the live CoinGecko amount, the devnet lock, and the signed daily proof (streak 1, 6 days left).

![Connect wallet](docs/screenshots/01-connect.png)

![Live commitment deposit](docs/screenshots/02-price.png)

![Locked commitment on devnet](docs/screenshots/03-locked.png)

![Signed daily proof](docs/screenshots/04-proof.png)

## App map

- Commit: wallet, devnet balance, airdrop, goal, deposit, days, proof time, live fiat amount, 7 day chart, lock.
- Proof: camera capture, SHA-256 duplicate check, message signing, streak and days left.
- Pulse: SOL price, 24 hour change, 7 day chart, market figures.
- Settings: currency, disconnect, test reminder, vault note, attribution.

Commitments and proofs are stored on the phone with AsyncStorage.
