import { useState } from 'react'
import { StyleSheet, Text } from 'react-native'
import Clipboard from '@react-native-clipboard/clipboard'
import { useMobileWallet } from '@wallet-ui/react-native-web3js'
import { useAuth } from '@/components/auth/auth-provider'
import { CoinGeckoAttribution } from '@/components/price/coingecko-attribution'
import { CurrencyChips } from '@/components/price/currency-chips'
import { useCurrency } from '@/components/price/currency-provider'
import { useSolPrices } from '@/components/price/use-sol-price'
import { Card, Screen, ScreenHeader } from '@/components/ui/screen'
import { PulseButton } from '@/components/ui/pulse-button'
import { COMMITMENT_VAULT } from '@/constants/vault'
import { theme } from '@/constants/theme'
import { accountPublicKey } from '@/lib/account-key'
import { loadCommitments } from '@/lib/commitments'
import { fiatValue, formatFiat, friendlyActionError } from '@/lib/format'
import { reminderBody, sendTestReminder } from '@/lib/reminders'
import { ellipsify } from '@/utils/ellipsify'

export default function SettingsScreen() {
  const { account } = useMobileWallet()
  const { signOut } = useAuth()
  const { currency } = useCurrency()
  const prices = useSolPrices()
  const [note, setNote] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const address = accountPublicKey(account)?.toBase58()

  async function testReminder() {
    setError(null)
    try {
      const [latest] = await loadCommitments()
      const code = (latest?.fiat ?? currency).toLowerCase()
      const price = prices.data?.prices[code]
      const deposit = latest?.depositSol ?? 0.05
      const hour = latest?.proofHour ?? 21
      const minute = latest?.proofMinute ?? 0
      const body =
        price != null
          ? reminderBody(formatFiat(fiatValue(deposit, price, code), code), hour, minute)
          : 'Your commitment deposit is on the line. prove it by 21:00'
      await sendTestReminder(body)
      setNote(`Test reminder: ${body}`)
    } catch (reminderError) {
      setError(friendlyActionError(reminderError))
    }
  }

  return (
    <Screen>
      <ScreenHeader
        eyebrow="Operator Uplift"
        title="Settings"
        subtitle="Devnet only. Wallet signing stays on this phone through Mobile Wallet Adapter."
      />
      <Card>
        <Text style={styles.label}>Connected address</Text>
        <Text style={styles.address}>{address ? ellipsify(address, 8) : 'Not connected'}</Text>
        {address ? (
          <PulseButton
            label="Copy address"
            tone="ghost"
            onPress={() => {
              Clipboard.setString(address)
              setNote('Address copied.')
            }}
          />
        ) : null}
        <PulseButton
          label="Disconnect"
          tone="ghost"
          onPress={() => {
            void signOut()
          }}
        />
      </Card>
      <Card>
        <Text style={styles.label}>Local currency</Text>
        <Text style={styles.body}>Picked from this phone, and you can switch it.</Text>
        <CurrencyChips />
      </Card>
      <Card>
        <Text style={styles.label}>Daily reminder</Text>
        <Text style={styles.body}>The reminder includes the live fiat amount of the commitment deposit.</Text>
        <PulseButton label="Send test reminder now" onPress={() => void testReminder()} />
        {note ? <Text style={styles.body}>{note}</Text> : null}
        {prices.data ? <CoinGeckoAttribution /> : null}
      </Card>
      <Card>
        <Text style={styles.label}>Devnet vault</Text>
        <Text style={styles.body}>{ellipsify(COMMITMENT_VAULT.toBase58(), 8)}</Text>
        <Text style={styles.body}>
          The commitment deposit is a System Program transfer to this fixed devnet address, plus a memo. A program that
          returns deposits to finishers is future work.
        </Text>
      </Card>
      <Card>
        <Text style={styles.label}>About</Text>
        <Text style={styles.body}>
          Uplift Pulse is a new Seeker app for Operator Uplift. Matt Sim (@RVAClassic). Project @OperatorUplift. 7,150
          accounts.
        </Text>
        <Text style={styles.body}>Network: Solana devnet.</Text>
        <CoinGeckoAttribution />
      </Card>
      {error ? <Text style={styles.error}>{error}</Text> : null}
    </Screen>
  )
}

const styles = StyleSheet.create({
  label: { color: theme.muted, fontSize: 13, fontWeight: '700' },
  address: { color: theme.text, fontSize: 18, fontFamily: 'SpaceMono' },
  body: { color: theme.text, fontSize: 16, lineHeight: 22 },
  error: { color: theme.danger, fontSize: 15 },
})
