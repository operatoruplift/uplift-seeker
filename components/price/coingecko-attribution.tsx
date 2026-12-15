import { Linking, Pressable, StyleSheet, Text, View } from 'react-native'
import { COINGECKO_ATTRIBUTION_URL } from '@/constants/price-proxy'
import { theme } from '@/constants/theme'

export function CoinGeckoAttribution() {
  return (
    <Pressable
      accessibilityRole="link"
      onPress={() => {
        void Linking.openURL(COINGECKO_ATTRIBUTION_URL)
      }}
      style={styles.wrap}
    >
      <View style={styles.mark}>
        <Text style={styles.markText}>CG</Text>
      </View>
      <View style={styles.copy}>
        <Text style={styles.brand}>CoinGecko</Text>
        <Text style={styles.line}>Data provided by CoinGecko</Text>
      </View>
    </Pressable>
  )
}

const styles = StyleSheet.create({
  wrap: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  mark: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: '#8DC63F',
    alignItems: 'center',
    justifyContent: 'center',
  },
  markText: { color: '#10210A', fontWeight: '900', fontSize: 14 },
  copy: { flex: 1, gap: 1 },
  brand: { color: theme.text, fontWeight: '800', fontSize: 14 },
  line: { color: theme.muted, fontSize: 12 },
})
