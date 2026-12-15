import { Pressable, ScrollView, StyleSheet, Text } from 'react-native'
import { SUPPORTED_CURRENCIES } from '@/constants/currencies'
import { theme } from '@/constants/theme'
import { useCurrency } from '@/components/price/currency-provider'

export function CurrencyChips() {
  const { currency, setCurrency } = useCurrency()
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row}>
      {SUPPORTED_CURRENCIES.map((item) => {
        const selected = item.code === currency
        return (
          <Pressable
            key={item.code}
            accessibilityRole="button"
            onPress={() => setCurrency(item.code)}
            style={[styles.chip, selected && styles.chipOn]}
          >
            <Text style={[styles.chipText, selected && styles.chipTextOn]}>{item.label}</Text>
          </Pressable>
        )
      })}
    </ScrollView>
  )
}

const styles = StyleSheet.create({
  row: { gap: 8, paddingVertical: 2 },
  chip: {
    borderRadius: 999,
    backgroundColor: theme.chip,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: theme.cardBorder,
  },
  chipOn: { backgroundColor: theme.gold, borderColor: theme.gold },
  chipText: { color: theme.text, fontWeight: '700', fontSize: 13 },
  chipTextOn: { color: theme.goldInk },
})
