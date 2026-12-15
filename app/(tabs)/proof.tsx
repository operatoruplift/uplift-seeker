import { useCallback, useRef, useState } from 'react'
import { StyleSheet, Text, View } from 'react-native'
import { CameraView, useCameraPermissions } from 'expo-camera'
import { Image } from 'expo-image'
import { useFocusEffect } from 'expo-router'
import { useMobileWallet } from '@wallet-ui/react-native-web3js'
import { base58FromUint8Array } from '@solana-mobile/mobile-wallet-adapter-protocol/encoding'
import { CoinGeckoAttribution } from '@/components/price/coingecko-attribution'
import { useSolPrices } from '@/components/price/use-sol-price'
import { Card, Screen, ScreenHeader } from '@/components/ui/screen'
import { PulseButton } from '@/components/ui/pulse-button'
import { theme } from '@/constants/theme'
import { addProof, isKnownProofHash, loadCommitments, type CommitmentRecord } from '@/lib/commitments'
import { fiatValue, formatClock, formatFiat, friendlyActionError } from '@/lib/format'
import { proofMessage, sha256OfUri } from '@/lib/proof'
import { reminderBody, sendTestReminder } from '@/lib/reminders'
import { ellipsify } from '@/utils/ellipsify'

export default function ProofScreen() {
  const { signMessages } = useMobileWallet()
  const prices = useSolPrices()
  const cameraRef = useRef<CameraView>(null)
  const [permission, requestPermission] = useCameraPermissions()
  const [commitment, setCommitment] = useState<CommitmentRecord | null>(null)
  const [mode, setMode] = useState<'idle' | 'camera' | 'preview'>('idle')
  const [cameraReady, setCameraReady] = useState(false)
  const [photoUri, setPhotoUri] = useState<string | null>(null)
  const [photoHash, setPhotoHash] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [note, setNote] = useState<string | null>(null)

  const reload = useCallback(async () => {
    const [row] = await loadCommitments()
    setCommitment(row ?? null)
  }, [])

  useFocusEffect(
    useCallback(() => {
      void reload()
    }, [reload]),
  )

  const code = commitment?.fiat.toLowerCase() ?? 'usd'
  const livePrice = prices.data?.prices[code]
  const liveText =
    commitment && livePrice != null ? formatFiat(fiatValue(commitment.depositSol, livePrice, code), code) : null

  async function openCamera() {
    setError(null)
    if (!permission?.granted) {
      const next = await requestPermission()
      if (!next.granted) {
        setError('Camera permission is required. Gallery photos are not accepted.')
        return
      }
    }
    setCameraReady(false)
    setMode('camera')
  }

  async function capture() {
    if (!cameraRef.current || !cameraReady) return
    setBusy(true)
    setError(null)
    try {
      // skipProcessing avoids a second JPEG encode. On a software-rendered emulator that encode
      // can stall long enough that the capture looks frozen.
      const picture = await Promise.race([
        cameraRef.current.takePictureAsync({ quality: 0.4, shutterSound: false, skipProcessing: true }),
        new Promise<never>((_, reject) => {
          setTimeout(() => reject(new Error('The camera took too long. Close it and try again.')), 20_000)
        }),
      ])
      if (!picture?.uri) throw new Error('The camera did not return a photo.')
      const hash = await sha256OfUri(picture.uri)
      if (await isKnownProofHash(hash)) {
        setError('This photo matches an earlier proof. Take a new live photo.')
        setPhotoUri(null)
        setPhotoHash(null)
        setMode('idle')
        return
      }
      setPhotoUri(picture.uri)
      setPhotoHash(hash)
      setMode('preview')
    } catch (captureError) {
      setError(friendlyActionError(captureError))
    } finally {
      setBusy(false)
    }
  }

  async function signProof() {
    if (!commitment || !photoHash) return
    if (commitment.proofs.length >= commitment.days) {
      setError('This commitment is already complete.')
      return
    }
    setBusy(true)
    setError(null)
    try {
      const day = commitment.proofs.length + 1
      const ts = new Date().toISOString()
      const message = proofMessage({ day, goal: commitment.goal, sha256: photoHash, ts })
      const signed = await signMessages(new TextEncoder().encode(message))
      if (!(signed instanceof Uint8Array)) throw new Error('Wallet did not return a signature')
      const signature = base58FromUint8Array(signed)
      const next = await addProof(commitment.id, { day, sha256: photoHash, signature, ts })
      setCommitment(next)
      setMode('idle')
      setPhotoUri(null)
      setPhotoHash(null)
      setNote(`Day ${day} signed. ${Math.max(next.days - next.proofs.length, 0)} days left.`)
    } catch (signError) {
      setError(friendlyActionError(signError))
    } finally {
      setBusy(false)
    }
  }

  async function testReminder() {
    setError(null)
    try {
      const body = liveText
        ? reminderBody(liveText, commitment?.proofHour ?? 21, commitment?.proofMinute ?? 0)
        : 'Your commitment deposit is on the line. prove it by 21:00'
      await sendTestReminder(body)
      setNote('Test reminder arrives in a couple of seconds.')
    } catch (reminderError) {
      setError(friendlyActionError(reminderError))
    }
  }

  if (mode === 'camera') {
    return (
      <View style={styles.cameraWrap}>
        <CameraView
          ref={cameraRef}
          style={styles.camera}
          facing="back"
          mode="picture"
          onCameraReady={() => setCameraReady(true)}
        />
        <View style={styles.cameraBar}>
          <PulseButton
            label={busy ? 'Capturing' : 'Take live photo'}
            disabled={!cameraReady || busy}
            onPress={() => void capture()}
          />
          <PulseButton label="Close" tone="ghost" onPress={() => setMode('idle')} />
          {error ? <Text style={styles.error}>{error}</Text> : null}
        </View>
      </View>
    )
  }

  const proofs = commitment?.proofs.length ?? 0
  const total = commitment?.days ?? 0
  const progress = total > 0 ? Math.min(1, proofs / total) : 0

  return (
    <Screen>
      <ScreenHeader
        eyebrow="Camera only"
        title="Proof"
        subtitle="A live photo, hashed on this phone. An exact duplicate of an earlier proof is rejected."
      />

      {!commitment ? (
        <Card>
          <Text style={styles.body}>Lock a commitment deposit first. Then come back for the daily live photo.</Text>
        </Card>
      ) : (
        <Card>
          <Text style={styles.goal}>{commitment.goal}</Text>
          <Text style={styles.hero}>
            {liveText
              ? `${liveText} on the line. prove it by ${formatClock(commitment.proofHour, commitment.proofMinute)}`
              : 'Live amount is loading.'}
          </Text>
          <View style={styles.track}>
            <View style={[styles.fill, { width: `${progress * 100}%` }]} />
          </View>
          <View style={styles.stats}>
            <Stat label="Streak" value={String(proofs)} />
            <Stat label="Days left" value={String(Math.max(total - proofs, 0))} />
            <Stat label="Day" value={`${Math.min(proofs + 1, total)} of ${total}`} />
          </View>
          {liveText ? <CoinGeckoAttribution /> : null}
          {proofs >= total ? (
            <Text style={styles.body}>You finished this commitment. Finishers get rewarded.</Text>
          ) : (
            <PulseButton label="Open camera" onPress={() => void openCamera()} />
          )}
          <PulseButton label="Send test reminder now" tone="ghost" onPress={() => void testReminder()} />
        </Card>
      )}

      {mode === 'preview' && photoUri ? (
        <Card>
          <Image source={{ uri: photoUri }} style={styles.preview} contentFit="cover" />
          <Text style={styles.meta}>SHA-256 {photoHash ? ellipsify(photoHash, 8) : ''}</Text>
          <PulseButton
            label={busy ? 'Waiting for wallet' : 'Sign proof'}
            disabled={busy}
            onPress={() => void signProof()}
          />
          <PulseButton
            label="Retake"
            tone="ghost"
            onPress={() => {
              setPhotoUri(null)
              setPhotoHash(null)
              setMode('camera')
            }}
          />
        </Card>
      ) : null}

      {commitment && commitment.proofs.length > 0 ? (
        <Card>
          <Text style={styles.label}>Signed proofs</Text>
          {commitment.proofs.map((proof) => (
            <View key={proof.sha256} style={styles.proofRow}>
              <Text style={styles.body}>Day {proof.day}</Text>
              <Text style={styles.meta}>{ellipsify(proof.signature, 6)}</Text>
            </View>
          ))}
        </Card>
      ) : null}

      {error ? <Text style={styles.error}>{error}</Text> : null}
      {note ? <Text style={styles.meta}>{note}</Text> : null}
    </Screen>
  )
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.stat}>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.meta}>{label}</Text>
    </View>
  )
}

const styles = StyleSheet.create({
  goal: { color: theme.text, fontSize: 24, fontWeight: '800' },
  hero: { color: theme.text, fontSize: 20, fontWeight: '700', lineHeight: 26 },
  body: { color: theme.text, fontSize: 16, lineHeight: 22 },
  label: { color: theme.muted, fontSize: 13, fontWeight: '700' },
  meta: { color: theme.muted, fontSize: 13, lineHeight: 18 },
  error: { color: theme.danger, fontSize: 15, lineHeight: 21 },
  track: { height: 10, borderRadius: 999, backgroundColor: theme.bg, overflow: 'hidden' },
  fill: { height: '100%', backgroundColor: theme.gold },
  stats: { flexDirection: 'row', justifyContent: 'space-between', gap: 8 },
  stat: { flex: 1, gap: 2 },
  statValue: { color: theme.gold, fontSize: 22, fontWeight: '800' },
  preview: { height: 320, borderRadius: 16, backgroundColor: theme.bg },
  proofRow: { gap: 2, paddingVertical: 6, borderTopWidth: 1, borderTopColor: theme.line },
  cameraWrap: { flex: 1, backgroundColor: theme.bg },
  camera: { flex: 1 },
  cameraBar: { padding: 16, gap: 10, backgroundColor: theme.bg },
})
