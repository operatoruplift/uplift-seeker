import { router } from 'expo-router'
import { useState } from 'react'
import { StyleSheet, Text, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { Image } from 'expo-image'
import { useAuth } from '@/components/auth/auth-provider'
import { CoinGeckoAttribution } from '@/components/price/coingecko-attribution'
import { PulseButton } from '@/components/ui/pulse-button'
import { theme } from '@/constants/theme'
import { showError } from '@/utils/show-error'

export default function SignIn() {
  const { signIn } = useAuth()
  const [isSigningIn, setIsSigningIn] = useState(false)

  async function handleConnect() {
    if (isSigningIn) return
    setIsSigningIn(true)
    try {
      await signIn()
      router.replace('/')
    } catch (error) {
      showError('Could not connect wallet', error)
    } finally {
      setIsSigningIn(false)
    }
  }

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.center}>
        <Text style={styles.eyebrow}>OPERATOR UPLIFT</Text>
        <Text style={styles.title}>Uplift Pulse</Text>
        <Image source={require('../assets/images/icon.png')} style={styles.icon} />
        <Text style={styles.subtitle}>Your commitment deposit, live in your currency.</Text>
        <Text style={styles.body}>7,150 accounts. Connect with Mobile Wallet Adapter on Solana devnet.</Text>
      </View>
      <View style={styles.bottom}>
        <CoinGeckoAttribution />
        <PulseButton
          label={isSigningIn ? 'Connecting' : 'Connect wallet'}
          disabled={isSigningIn}
          onPress={() => void handleConnect()}
        />
      </View>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: theme.bg, paddingHorizontal: 24, justifyContent: 'space-between' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12 },
  eyebrow: { color: theme.gold, fontWeight: '800', letterSpacing: 1.2, fontSize: 13 },
  title: { color: theme.text, fontSize: 42, fontWeight: '800' },
  icon: { width: 112, height: 112, borderRadius: 28 },
  subtitle: { color: theme.text, fontSize: 20, fontWeight: '700', textAlign: 'center', lineHeight: 26 },
  body: { color: theme.muted, fontSize: 16, textAlign: 'center', lineHeight: 22 },
  bottom: { gap: 16, paddingBottom: 12 },
})
