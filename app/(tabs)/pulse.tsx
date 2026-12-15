import { StyleSheet, Text } from 'react-native'
import { CoinGeckoAttribution } from '@/components/price/coingecko-attribution'
import { CurrencyChips } from '@/components/price/currency-chips'
import { useCurrency } from '@/components/price/currency-provider'
import { SolChart } from '@/components/price/sol-chart'
import { useSolChart, useSolMarket, useSolPrices } from '@/components/price/use-sol-price'
import { Card, Screen, ScreenHeader } from '@/components/ui/screen'
import { PulseButton } from '@/components/ui/pulse-button'
import { theme } from '@/constants/theme'
import { formatChange, formatCompactFiat, formatFiat, friendlyActionError } from '@/lib/format'

export default function PulseScreen() {
  const { currency } = useCurrency()
  const prices = useSolPrices()
  const chart = useSolChart(currency)
  const market = useSolMarket(currency)
  const price = prices.data?.prices[currency]
  const change = prices.data?.change[currency]

  return (
    <Screen>
      <ScreenHeader
        eyebrow="Solana, live"
        title="Pulse"
        subtitle="The price behind your commitment deposit, in the currency on this phone."
      />
      <Card>
        <Text style={styles.kicker}>SOL</Text>
        <Text style={styles.price}>{price != null ? formatFiat(price, currency) : 'Loading price'}</Text>
        {change != null ? (
          <Text style={[styles.change, change < 0 ? styles.down : styles.up]}>24h {formatChange(change)}</Text>
        ) : null}
        <CurrencyChips />
        {chart.data ? <SolChart points={chart.data} /> : <Text style={styles.meta}>7 day chart is loading.</Text>}
        {market.data ? (
          <Text style={styles.meta}>
            Market cap {formatCompactFiat(market.data.marketCap, currency)}
            {'  '}
            24h volume {formatCompactFiat(market.data.volume24h, currency)}
            {market.data.change7d != null ? `  7d ${formatChange(market.data.change7d)}` : ''}
          </Text>
        ) : null}
        {prices.isError ? <Text style={styles.error}>{friendlyActionError(prices.error)}</Text> : null}
        <PulseButton label="Refresh" tone="ghost" onPress={() => void prices.refetch()} />
        <CoinGeckoAttribution />
      </Card>
      <Card>
        <Text style={styles.meta}>
          Prices come from the CoinGecko proxy, cached for about a minute. No CoinGecko key is inside this app.
        </Text>
      </Card>
    </Screen>
  )
}

const styles = StyleSheet.create({
  kicker: { color: theme.gold, fontWeight: '800', letterSpacing: 0.6 },
  price: { color: theme.text, fontSize: 40, fontWeight: '800', fontFamily: 'SpaceMono' },
  change: { fontSize: 18, fontWeight: '800' },
  up: { color: theme.ok },
  down: { color: theme.danger },
  meta: { color: theme.muted, fontSize: 14, lineHeight: 20 },
  error: { color: theme.danger, fontSize: 15 },
})
