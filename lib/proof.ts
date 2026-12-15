import * as Crypto from 'expo-crypto'
import { File } from 'expo-file-system'

export function proofMessage(input: { day: number; goal: string; sha256: string; ts: string }): string {
  const goal = input.goal.replace(/\|/g, '/').trim()
  return `uplift-pulse proof | day ${input.day} | ${goal} | ${input.sha256} | ${input.ts}`
}

function toHex(bytes: Uint8Array): string {
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('')
}

export async function sha256OfUri(uri: string): Promise<string> {
  let bytes: Uint8Array
  try {
    bytes = await new File(uri).bytes()
  } catch {
    const response = await fetch(uri)
    bytes = new Uint8Array(await response.arrayBuffer())
  }
  if (bytes.byteLength === 0) throw new Error('The photo was empty. Take another live photo.')
  const digest = await Crypto.digest(Crypto.CryptoDigestAlgorithm.SHA256, Uint8Array.from(bytes))
  return toHex(new Uint8Array(digest))
}
