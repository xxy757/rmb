const STORAGE_KEY_PREFIX = 'rmb_crypto_key'

function arrayBufferToHex(buffer: ArrayBuffer): string {
  return Array.from(new Uint8Array(buffer))
    .map(b => b.toString(16).padStart(2, '0'))
    .join('')
}

function hexToArrayBuffer(hex: string): ArrayBuffer {
  const bytes = new Uint8Array(hex.length / 2)
  for (let i = 0; i < hex.length; i += 2) {
    bytes[i / 2] = parseInt(hex.substr(i, 2), 16)
  }
  return bytes.buffer
}

async function getEncryptionKey(): Promise<string> {
  try {
    const stored = wx.getStorageSync(STORAGE_KEY_PREFIX)
    if (stored) return stored
  } catch (e) {
    // ignore
  }

  const bytes = crypto.getRandomValues(new Uint8Array(32))
  const key = arrayBufferToHex(bytes.buffer)

  try {
    wx.setStorageSync(STORAGE_KEY_PREFIX, key)
  } catch (e) {
    // ignore
  }

  return key
}

export async function encryptAES(plainText: string, key?: string): Promise<string> {
  const secretKey = key || await getEncryptionKey()
  const encoder = new TextEncoder()
  const data = encoder.encode(plainText)
  const keyData = encoder.encode(secretKey.padEnd(32, '0').substring(0, 32))

  const cryptoKey = await crypto.subtle.importKey(
    'raw',
    keyData,
    { name: 'AES-GCM' },
    false,
    ['encrypt']
  )

  const iv = crypto.getRandomValues(new Uint8Array(12))
  const encrypted = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv },
    cryptoKey,
    data
  )

  const combined = new Uint8Array(iv.length + encrypted.byteLength)
  combined.set(iv)
  combined.set(new Uint8Array(encrypted), iv.length)

  return arrayBufferToHex(combined.buffer)
}

export async function decryptAES(cipherText: string, key?: string): Promise<string> {
  const secretKey = key || await getEncryptionKey()
  const encoder = new TextEncoder()
  const keyData = encoder.encode(secretKey.padEnd(32, '0').substring(0, 32))

  const combined = hexToArrayBuffer(cipherText)
  const combinedArray = new Uint8Array(combined)

  const iv = combinedArray.slice(0, 12)
  const data = combinedArray.slice(12)

  const cryptoKey = await crypto.subtle.importKey(
    'raw',
    keyData,
    { name: 'AES-GCM' },
    false,
    ['decrypt']
  )

  const decrypted = await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv },
    cryptoKey,
    data
  )

  const decoder = new TextDecoder()
  return decoder.decode(decrypted)
}

export function simpleHash(str: string): string {
  let hash = 0
  for (let i = 0; i < str.length; i++) {
    const char = str.charCodeAt(i)
    hash = ((hash << 5) - hash) + char
    hash = hash & hash
  }
  return Math.abs(hash).toString(16).padStart(8, '0')
}
