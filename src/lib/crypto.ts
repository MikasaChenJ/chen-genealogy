import { gunzipSync } from 'fflate'
import type { GenealogyData } from '../types'

const STORAGE_KEY_B64 = 'chen_genealogy_rawkey_v1'
const STORAGE_ME_ID = 'chen_genealogy_me_v1'
const STORAGE_ELDER = 'chen_genealogy_elder_v1'

interface EncHeader {
  version: number
  iterations: number
  salt: Uint8Array
  iv: Uint8Array
  ciphertext: Uint8Array
}

function parseEncBuffer(buf: ArrayBuffer): EncHeader {
  const bytes = new Uint8Array(buf)
  if (bytes.byteLength < 56) {
    throw new Error('加密数据文件格式损坏')
  }
  const magic = String.fromCharCode(bytes[0], bytes[1], bytes[2], bytes[3])
  if (magic !== 'CHEN') {
    throw new Error('无效的族谱加密文件标识')
  }
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
  const version = view.getUint32(4, false)
  const iterations = view.getUint32(8, false)
  if (version !== 1) {
    throw new Error(`不支持的加密格式版本: ${version}`)
  }
  return {
    version,
    iterations,
    salt: bytes.slice(12, 28),
    iv: bytes.slice(28, 40),
    ciphertext: bytes.slice(40),
  }
}

export function toBase64Url(bytes: Uint8Array): string {
  let bin = ''
  for (let i = 0; i < bytes.length; i++) {
    bin += String.fromCharCode(bytes[i])
  }
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

export function fromBase64Url(b64u: string): Uint8Array {
  const b64 = b64u.replace(/-/g, '+').replace(/_/g, '/')
  const pad = b64.length % 4 === 0 ? '' : '='.repeat(4 - (b64.length % 4))
  const bin = atob(b64 + pad)
  const out = new Uint8Array(bin.length)
  for (let i = 0; i < bin.length; i++) {
    out[i] = bin.charCodeAt(i)
  }
  return out
}

export async function fetchEncryptedVault(): Promise<ArrayBuffer> {
  const res = await fetch('./data/genealogy.enc', { cache: 'no-cache' })
  if (!res.ok) {
    throw new Error(`无法加载族谱加密包 (${res.status})`)
  }
  return res.arrayBuffer()
}

export async function decryptWithRawKey(encBuf: ArrayBuffer, rawKeyBytes: Uint8Array): Promise<GenealogyData> {
  const parsed = parseEncBuffer(encBuf)
  const keyBuf = new Uint8Array(rawKeyBytes).buffer
  const aesKey = await window.crypto.subtle.importKey(
    'raw',
    keyBuf,
    { name: 'AES-GCM', length: 256 },
    false,
    ['decrypt']
  )
  const plainGz = await window.crypto.subtle.decrypt(
    { name: 'AES-GCM', iv: new Uint8Array(parsed.iv) },
    aesKey,
    new Uint8Array(parsed.ciphertext)
  )
  const jsonBytes = gunzipSync(new Uint8Array(plainGz))
  const jsonStr = new TextDecoder('utf-8').decode(jsonBytes)
  return JSON.parse(jsonStr) as GenealogyData
}

const imageUrlCache = new Map<string, string>()

function getKeyTag(rawKeyBytes: Uint8Array): string {
  return Array.from(rawKeyBytes.slice(0, 6), (b) => b.toString(16).padStart(2, '0')).join('')
}

export function clearImageCache(): void {
  for (const url of imageUrlCache.values()) {
    URL.revokeObjectURL(url)
  }
  imageUrlCache.clear()
}

export async function fetchAndDecryptImage(id: string, rawKeyBytes: Uint8Array): Promise<string> {
  const keyTag = getKeyTag(rawKeyBytes)
  const cacheKey = `${keyTag}:${id}`
  const cached = imageUrlCache.get(cacheKey)
  if (cached) return cached

  const res = await fetch(`./data/gallery/${id}.enc?v=${keyTag}`, { cache: 'no-cache' })
  if (!res.ok) {
    throw new Error(`无法加载图录图片 ${id} (${res.status})`)
  }
  const buf = new Uint8Array(await res.arrayBuffer())
  if (buf.byteLength < 29) {
    throw new Error('图片密文格式异常')
  }
  const iv = buf.slice(0, 12)
  const ct = buf.slice(12)

  const aesKey = await window.crypto.subtle.importKey(
    'raw',
    new Uint8Array(rawKeyBytes).buffer,
    { name: 'AES-GCM', length: 256 },
    false,
    ['decrypt']
  )
  const plainBuf = await window.crypto.subtle.decrypt(
    { name: 'AES-GCM', iv: new Uint8Array(iv) },
    aesKey,
    new Uint8Array(ct)
  )
  const blobUrl = URL.createObjectURL(new Blob([plainBuf], { type: 'image/jpeg' }))
  imageUrlCache.set(cacheKey, blobUrl)
  return blobUrl
}

export async function decryptWithPassword(
  encBuf: ArrayBuffer,
  password: string
): Promise<{ data: GenealogyData; rawKeyB64: string }> {
  const parsed = parseEncBuffer(encBuf)
  const baseKey = await window.crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(password),
    'PBKDF2',
    false,
    ['deriveBits']
  )
  const derivedBits = await window.crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt: new Uint8Array(parsed.salt),
      iterations: parsed.iterations,
      hash: 'SHA-256',
    },
    baseKey,
    256
  )
  const rawKeyBytes = new Uint8Array(derivedBits)
  const data = await decryptWithRawKey(encBuf, rawKeyBytes)
  return { data, rawKeyB64: toBase64Url(rawKeyBytes) }
}

export function getSavedKeyB64(): string | null {
  try {
    return localStorage.getItem(STORAGE_KEY_B64)
  } catch {
    return null
  }
}

export function saveKeyB64(keyB64: string): void {
  try {
    localStorage.setItem(STORAGE_KEY_B64, keyB64)
  } catch {
    // 忽略隐私模式写入失败
  }
}

export function clearSavedKey(): void {
  try {
    localStorage.removeItem(STORAGE_KEY_B64)
  } catch {
    // ignore
  }
}

export function getSavedMeId(): string | null {
  try {
    return localStorage.getItem(STORAGE_ME_ID)
  } catch {
    return null
  }
}

export function saveMeId(personId: string | null): void {
  try {
    if (personId) {
      localStorage.setItem(STORAGE_ME_ID, personId)
    } else {
      localStorage.removeItem(STORAGE_ME_ID)
    }
  } catch {
    // ignore
  }
}

export function getSavedElderMode(): boolean {
  try {
    return localStorage.getItem(STORAGE_ELDER) === '1'
  } catch {
    return false
  }
}

export function saveElderMode(on: boolean): void {
  try {
    localStorage.setItem(STORAGE_ELDER, on ? '1' : '0')
  } catch {
    // ignore
  }
}
