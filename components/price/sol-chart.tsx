import { useState } from 'react'
import { StyleSheet, Text, View } from 'react-native'
import Svg, { Path } from 'react-native-svg'
import { theme } from '@/constants/theme'

export function SolChart({ points }: { points: number[] }) {
  const [width, setWidth] = useState(0)
  const height = 120
  if (points.length < 2) {
    return <Text style={styles.empty}>7 day chart is loading.</Text>
  }
  const drawWidth = Math.max(width, 280)
  const min = Math.min(...points)
  const max = Math.max(...points)
  const span = max - min || 1
  const line = points
    .map((point, index) => {
      const x = (index / (points.length - 1)) * (drawWidth - 8) + 4
      const y = height - 10 - ((point - min) / span) * (height - 20)
      return `${index === 0 ? 'M' : 'L'}${x.toFixed(1)} ${y.toFixed(1)}`
    })
    .join(' ')

  return (
    <View onLayout={(event) => setWidth(event.nativeEvent.layout.width)}>
      <Text style={styles.caption}>7 day SOL price</Text>
      <Svg width="100%" height={height} viewBox={`0 0 ${drawWidth} ${height}`}>
        <Path d={line} stroke={theme.gold} strokeWidth={3} fill="none" strokeLinejoin="round" strokeLinecap="round" />
      </Svg>
    </View>
  )
}

const styles = StyleSheet.create({
  caption: { color: theme.muted, fontSize: 12, marginBottom: 4 },
  empty: { color: theme.muted, fontSize: 14 },
})
