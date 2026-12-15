import { Pressable, StyleSheet, Text } from 'react-native'
import { theme } from '@/constants/theme'

export function PulseButton({
  label,
  onPress,
  disabled,
  tone = 'gold',
}: {
  label: string
  onPress: () => void
  disabled?: boolean
  tone?: 'gold' | 'ghost'
}) {
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        tone === 'gold' ? styles.gold : styles.ghost,
        disabled && styles.disabled,
        pressed && !disabled && styles.pressed,
      ]}
    >
      <Text style={[styles.label, tone === 'ghost' && styles.ghostLabel]}>{label}</Text>
    </Pressable>
  )
}

const styles = StyleSheet.create({
  button: {
    borderRadius: 16,
    minHeight: 52,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 18,
    paddingVertical: 14,
  },
  gold: { backgroundColor: theme.gold },
  ghost: { backgroundColor: 'transparent', borderWidth: 1, borderColor: theme.cardBorder },
  disabled: { opacity: 0.45 },
  pressed: { opacity: 0.8 },
  label: { color: theme.goldInk, fontSize: 16, fontWeight: '800', textAlign: 'center' },
  ghostLabel: { color: theme.text },
})
