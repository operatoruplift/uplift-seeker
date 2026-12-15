import { useCallback, useMemo, useState } from 'react'
import { Linking, Pressable, StyleSheet, Text, TextInput, View } from 'react-native'
import { useFocusEffect } from 'expo-router'
import * as Haptics from 'expo-haptics'
import { LAMPORTS_PER_SOL, PublicKey } from '@solana/web3.js'
import { useMobileWallet } from '@wallet-ui/react-native-web3js'
import { balanceQueryKey } from '@/components/account/use-get-balance'
import { useRequestAirdrop } from '@/components/account/use-request-airdrop'
import { useCluster } from '@/components/cluster/cluster-provider'
import { CoinGeckoAttribution } from '@/components/price/coingecko-attribution'
import { CurrencyChips } from '@/components/price/currency-chips'
import { useCurrency } from '@/components/price/currency-provider'
import { SolChart } from '@/components/price/sol-chart'
import { useSolChart, useSolPrices } from '@/components/price/use-sol-price'
import { Card, Screen, ScreenHeader } from '@/components/ui/screen'
import { PulseButton } from '@/components/ui/pulse-button'
import { DAY_OPTIONS, DEPOSIT_PRESETS, PROOF_TIMES, type DayCount } from '@/constants/commitment'
import { COMMITMENT_VAULT } from '@/constants/vault'
import { theme } from '@/constants/theme'
import { accountPublicKey } from '@/lib/account-key'
import { loadCommitments, saveCommitment, type CommitmentRecord } from '@/lib/commitments'
import { fiatValue, formatChange, formatClock, formatFiat, formatSol, friendlyActionError } from '@/lib/format'
import { buildLockMemo, buildLockTransaction, nowUnixSeconds, solToLamports } from '@/lib/lock-transaction'
import { reminderBody, scheduleDailyReminder } from '@/lib/reminders'
import { ellipsify } from '@/utils/ellipsify'
import { useQuery } from '@tanstack/react-query'

const PLACEHOLDER = new PublicKey('11111111111111111111111111111111')

function parseDeposit(input: string): number | null {
  const trimmed = input.trim()
  if (!/^\d+(\.\d{1,9})?$/.test(trimmed)) return null
  const value = Number(trimmed)
  if (!Number.isFinite(value) || value < 0.01 || value > 2) return null
  return value
}

export default function CommitScreen() {
  const { account, connection, signAndSendTransactions } = useMobileWallet()
  const address = accountPublicKey(account)
  const { getExplorerUrl } = useCluster()
  const { currency } = useCurrency()
  const prices = useSolPrices()
  const chart = useSolChart(currency)
  const airdrop = useRequestAirdrop({ address: address ?? PLACEHOLDER })
  const balance = useQuery({
    queryKey: address ? balanceQueryKey({ address, endpoint: connection.rpcEndpoint }) : ['get-balance', 'none'],
    enabled: Boolean(address),
    queryFn: () => connection.getBalance(address as PublicKey),
    refetchInterval: 8_000,
  })

  const [goal, setGoal] = useState('')
  const [depositInput, setDepositInput] = useState('0.05')
  const [days, setDays] = useState<DayCount>(7)
  const [proofHour, setProofHour] = useState(21)
  const [proofMinute, setProofMinute] = useState(0)
  const [busy, setBusy] = useState<'airdrop' | 'lock' | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [note, setNote] = useState<string | null>(null)
  const [latest, setLatest] = useState<CommitmentRecord | null>(null)
  const [showForm, setShowForm] = useState(true)

  const reload = useCallback(async () => {
    const [row] = await loadCommitments()
    setLatest(row ?? null)
    setShowForm(!row)
  }, [])

  useFocusEffect(
    useCallback(() => {
      void reload()
    }, [reload]),
  )

  const depositSol = parseDeposit(depositInput)
  const solPrice = prices.data?.prices[currency]
  const change = prices.data?.change[currency]
  const liveValue = depositSol != null && solPrice != null ? fiatValue(depositSol, solPrice, currency) : null
  const balanceSol = balance.data != null ? balance.data / LAMPORTS_PER_SOL : null

  const lockLabel = useMemo(() => {
    if (busy === 'lock') return 'Waiting for wallet'
    return 'Lock commitment deposit'
  }, [busy])

  async function onAirdrop(amount: number) {
    if (!address) return
    setBusy('airdrop')
    setError(null)
    setNote(null)
    try {
      await airdrop.mutateAsync(amount)
      setNote(`${formatSol(amount)} requested on devnet. Balance updates after the network confirms.`)
      await balance.refetch()
    } catch (airdropError) {
      setError(friendlyActionError(airdropError))
    } finally {
      setBusy(null)
    }
  }

  async function onLock() {
    if (!address || depositSol == null || solPrice == null || liveValue == null) return
    const lamports = solToLamports(depositSol)
    const currentBalance = balance.data ?? 0
    if (currentBalance < lamports + 5_000) {
      setError('Not enough devnet SOL for this commitment deposit. Get devnet SOL and try again.')
      return
    }
    const trimmedGoal = goal.trim()
    if (trimmedGoal.length < 2) {
      setError('Write a goal first.')
      return
    }
    setBusy('lock')
    setError(null)
    setNote(null)
    try {
      const ts = nowUnixSeconds()
      const memo = buildLockMemo({
        goal: trimmedGoal,
        days,
        deposit_sol: depositSol,
        fiat: currency.toUpperCase(),
        fiat_value_at_lock: liveValue,
        cg_price: solPrice,
        ts,
      })
      const built = await buildLockTransaction({
        address,
        connection,
        lamports,
        memo,
      })
      const signature = await signAndSendTransactions(built.transaction, built.minContextSlot)
      if (typeof signature !== 'string' || signature.length === 0) {
        throw new Error('Wallet did not return a transaction signature')
      }
      try {
        await connection.confirmTransaction({ signature, ...built.latestBlockhash }, 'confirmed')
      } catch {
        setNote('Submitted. Confirmation can take a moment. The signature below is the one the wallet returned.')
      }
      const record: CommitmentRecord = {
        id: `${ts}`,
        goal: memo.goal,
        depositSol,
        days,
        proofHour,
        proofMinute,
        fiat: currency.toUpperCase(),
        fiatValueAtLock: liveValue,
        cgPrice: solPrice,
        ts,
        signature,
        vault: COMMITMENT_VAULT.toBase58(),
        proofs: [],
      }
      await saveCommitment(record)
      setLatest(record)
      setShowForm(false)
      try {
        await scheduleDailyReminder({
          body: reminderBody(formatFiat(liveValue, currency), proofHour, proofMinute),
          hour: proofHour,
          minute: proofMinute,
        })
      } catch (reminderError) {
        setNote(friendlyActionError(reminderError))
      }
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)
      await balance.refetch()
    } catch (lockError) {
      setError(friendlyActionError(lockError))
    } finally {
      setBusy(null)
    }
  }

  return (
    <Screen>
      <ScreenHeader
        eyebrow="7,150 accounts"
        title="Commit"
        subtitle="Put a commitment deposit on a goal. Finish the daily proof and get rewarded."
      />

      <Card>
        <Text style={styles.label}>Devnet wallet</Text>
        <Text style={styles.address}>{address ? ellipsify(address.toBase58(), 6) : 'Connecting'}</Text>
        <Text style={styles.balance}>{balanceSol == null ? 'Balance loading' : formatSol(balanceSol)}</Text>
        <PulseButton
          label={busy === 'airdrop' ? 'Requesting devnet SOL' : 'Get devnet SOL'}
          disabled={!address || busy != null}
          onPress={() => void onAirdrop(1)}
        />
        <PulseButton
          label="Request 0.2 SOL"
          tone="ghost"
          disabled={!address || busy != null}
          onPress={() => void onAirdrop(0.2)}
        />
      </Card>

      {latest && !showForm ? (
        <Card>
          <Text style={styles.label}>Locked commitment</Text>
          <Text style={styles.goal}>{latest.goal}</Text>
          <Text style={styles.heroLine}>
            your commitment deposit is worth {formatFiat(latest.fiatValueAtLock, latest.fiat)} at lock
          </Text>
          <Text style={styles.meta}>
            {formatSol(latest.depositSol)} for {latest.days} days. Prove it by{' '}
            {formatClock(latest.proofHour, latest.proofMinute)}.
          </Text>
          <Text style={styles.meta}>Signature {ellipsify(latest.signature, 8)}</Text>
          <Text style={styles.meta}>Vault {ellipsify(latest.vault, 6)}</Text>
          <PulseButton
            label="View on Solana Explorer"
            onPress={() => void Linking.openURL(getExplorerUrl(`tx/${latest.signature}`))}
          />
          <PulseButton label="Start another commitment" tone="ghost" onPress={() => setShowForm(true)} />
          <CoinGeckoAttribution />
        </Card>
      ) : null}

      {showForm ? (
        <Card>
          <Text style={styles.label}>Goal</Text>
          <TextInput
            value={goal}
            onChangeText={setGoal}
            placeholder="Morning run"
            placeholderTextColor={theme.muted}
            selectionColor={theme.gold}
            maxLength={80}
            style={styles.input}
          />
          <Text style={styles.label}>Commitment deposit in SOL</Text>
          <TextInput
            value={depositInput}
            onChangeText={setDepositInput}
            keyboardType="decimal-pad"
            placeholder="0.05"
            placeholderTextColor={theme.muted}
            selectionColor={theme.gold}
            style={styles.input}
          />
          <View style={styles.row}>
            {DEPOSIT_PRESETS.map((preset) => (
              <Pressable key={preset} onPress={() => setDepositInput(preset)} style={styles.miniChip}>
                <Text style={styles.miniChipText}>{preset}</Text>
              </Pressable>
            ))}
          </View>
          <Text style={styles.label}>Days</Text>
          <View style={styles.row}>
            {DAY_OPTIONS.map((option) => (
              <Pressable
                key={option}
                onPress={() => setDays(option)}
                style={[styles.miniChip, days === option && styles.miniChipOn]}
              >
                <Text style={[styles.miniChipText, days === option && styles.miniChipTextOn]}>{option}</Text>
              </Pressable>
            ))}
          </View>
          <Text style={styles.label}>Daily proof time</Text>
          <View style={styles.row}>
            {PROOF_TIMES.map((time) => {
              const selected = time.hour === proofHour && time.minute === proofMinute
              return (
                <Pressable
                  key={time.label}
                  onPress={() => {
                    setProofHour(time.hour)
                    setProofMinute(time.minute)
                  }}
                  style={[styles.miniChip, selected && styles.miniChipOn]}
                >
                  <Text style={[styles.miniChipText, selected && styles.miniChipTextOn]}>{time.label}</Text>
                </Pressable>
              )
            })}
          </View>

          <Text style={styles.heroLine}>
            {liveValue != null
              ? `your commitment deposit is worth ${formatFiat(liveValue, currency)} right now`
              : 'Live price is loading.'}
          </Text>
          {solPrice != null ? (
            <Text style={[styles.change, change != null && change < 0 ? styles.down : styles.up]}>
              1 SOL is {formatFiat(solPrice, currency)}
              {change != null ? `  24h ${formatChange(change)}` : ''}
            </Text>
          ) : null}
          <CurrencyChips />
          {chart.data ? <SolChart points={chart.data} /> : <Text style={styles.meta}>7 day chart is loading.</Text>}
          {prices.isError ? <Text style={styles.error}>{friendlyActionError(prices.error)}</Text> : null}
          <PulseButton label="Retry price" tone="ghost" onPress={() => void prices.refetch()} />
          <CoinGeckoAttribution />
          <PulseButton
            label={lockLabel}
            disabled={busy != null || liveValue == null || depositSol == null}
            onPress={() => void onLock()}
          />
          <Text style={styles.meta}>
            Lock sends the deposit to a fixed devnet vault and writes a memo. An escrow program that returns deposits to
            finishers is future work.
          </Text>
        </Card>
      ) : null}

      {error ? <Text style={styles.error}>{error}</Text> : null}
      {note ? <Text style={styles.meta}>{note}</Text> : null}
    </Screen>
  )
}

const styles = StyleSheet.create({
  label: { color: theme.muted, fontSize: 13, fontWeight: '700' },
  address: { color: theme.text, fontSize: 20, fontFamily: 'SpaceMono' },
  balance: { color: theme.gold, fontSize: 28, fontWeight: '800' },
  goal: { color: theme.text, fontSize: 24, fontWeight: '800' },
  heroLine: { color: theme.text, fontSize: 22, fontWeight: '700', lineHeight: 28 },
  meta: { color: theme.muted, fontSize: 14, lineHeight: 20 },
  change: { fontSize: 15, fontWeight: '700' },
  up: { color: theme.ok },
  down: { color: theme.danger },
  error: { color: theme.danger, fontSize: 15, lineHeight: 21 },
  input: {
    backgroundColor: theme.bg,
    color: theme.text,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: theme.cardBorder,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 18,
  },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  miniChip: {
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 8,
    backgroundColor: theme.chip,
    borderWidth: 1,
    borderColor: theme.cardBorder,
  },
  miniChipOn: { backgroundColor: theme.gold, borderColor: theme.gold },
  miniChipText: { color: theme.text, fontWeight: '700' },
  miniChipTextOn: { color: theme.goldInk },
})
