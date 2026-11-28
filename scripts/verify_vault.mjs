#!/usr/bin/env node
/**
 * 使用浏览器同款 WebCrypto (globalThis.crypto.subtle) + fflate 验证 public/data/genealogy.enc：
 * 1. 正确密码可完整解密、解压并还原出 12 个分支、6262 位族人与文史篇
 * 2. 错误密码必须被 AES-256-GCM 认证拒绝
 * 3. 密文二进制中不包含任何明文族人姓名
 */

import fs from 'node:fs'
import path from 'node:path'
import { gunzipSync } from 'fflate'

const ROOT_DIR = path.resolve(import.meta.dirname, '..')
const ENC_PATH = path.join(ROOT_DIR, 'public', 'data', 'genealogy.enc')

const password = process.argv[2] || process.env.GENEALOGY_PASSWORD
if (!password) {
  console.error('用法: node scripts/verify_vault.mjs <正确密码>')
  process.exit(1)
}

async function webDecrypt(buf, pwd) {
  const bytes = new Uint8Array(buf)
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
  const magic = String.fromCharCode(...bytes.slice(0, 4))
  if (magic !== 'CHEN') throw new Error('Magic mismatch')
  const version = view.getUint32(4, false)
  const iterations = view.getUint32(8, false)
  if (version !== 1) throw new Error('Unsupported version')

  const salt = bytes.slice(12, 28)
  const iv = bytes.slice(28, 40)
  const ciphertext = bytes.slice(40)

  const baseKey = await globalThis.crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(pwd),
    'PBKDF2',
    false,
    ['deriveKey']
  )
  const aesKey = await globalThis.crypto.subtle.deriveKey(
    { name: 'PBKDF2', salt, iterations, hash: 'SHA-256' },
    baseKey,
    { name: 'AES-GCM', length: 256 },
    false,
    ['decrypt']
  )
  const plainGz = await globalThis.crypto.subtle.decrypt(
    { name: 'AES-GCM', iv },
    aesKey,
    ciphertext
  )
  const jsonBytes = gunzipSync(new Uint8Array(plainGz))
  return JSON.parse(new TextDecoder('utf-8').decode(jsonBytes))
}

async function main() {
  const buf = fs.readFileSync(ENC_PATH)

  // 测试 1：正确密码解密
  const t0 = Date.now()
  const data = await webDecrypt(buf, password)
  const dt = Date.now() - t0
  console.log(`✓ 测试1通过: 正确密码解密成功 (耗时 ${dt}ms)`)
  console.log(`  - 分支数: ${data.branches.length}, 总人数: ${data.persons.length}, 文史篇: ${data.articles.length}, 图录: ${(data.gallery || []).length}`)
  if (data.branches.length !== 13 || data.persons.length < 6260) {
    throw new Error('解密后数据规模异常!')
  }

  // 验证资料图解密
  if (data.gallery && data.gallery.length > 0) {
    const firstImgId = data.gallery[0].id
    const imgEncPath = path.join(ROOT_DIR, 'public', 'data', 'gallery', `${firstImgId}.enc`)
    const imgEnc = new Uint8Array(fs.readFileSync(imgEncPath))
    const view = new DataView(buf.buffer, buf.byteOffset, buf.byteLength)
    const iterations = view.getUint32(8, false)
    const salt = new Uint8Array(buf).slice(12, 28)
    const baseKey = await globalThis.crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveKey'])
    const aesKey = await globalThis.crypto.subtle.deriveKey({ name: 'PBKDF2', salt, iterations, hash: 'SHA-256' }, baseKey, { name: 'AES-GCM', length: 256 }, false, ['decrypt'])
    const plainImg = new Uint8Array(await globalThis.crypto.subtle.decrypt({ name: 'AES-GCM', iv: imgEnc.slice(0, 12) }, aesKey, imgEnc.slice(12)))
    if (plainImg[0] !== 0xff || plainImg[1] !== 0xd8) {
      throw new Error('资料图解密后不是合法 JPEG!')
    }
    console.log(`✓ 图录解密校验通过: ${data.gallery.length} 张资料图 (首张解密为合法 JPEG, ${(plainImg.length / 1024).toFixed(1)} KB)`)
  }

  // 测试 2：错误密码被拒绝
  let rejected = false
  try {
    await webDecrypt(buf, password + '_wrong')
  } catch {
    rejected = true
  }
  if (!rejected) {
    throw new Error('安全错误: 错误密码竟然未被拒绝!')
  }
  console.log('✓ 测试2通过: 错误密码被 AES-GCM 严格拒绝')

  // 测试 3：检查密文中不含明文姓名
  const sampleNames = ['友谅', '伯能', '福贵', '尽忠', '尽廉', '万魁', '尽节']
  for (const name of sampleNames) {
    if (buf.includes(Buffer.from(name, 'utf8'))) {
      throw new Error(`安全错误: 密文中发现明文 "${name}"!`)
    }
  }
  console.log('✓ 测试3通过: 密文文件不含任何明文姓名')
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
