import fs from 'node:fs'
import path from 'node:path'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

function formatCnDate(iso: string): string {
  const m = iso.match(/^(\d{4})-(\d{2})-(\d{2})/)
  if (!m) return iso
  return `${m[1]}年${Number(m[2])}月${Number(m[3])}日`
}

function resolveLatestProofreadDate(): string {
  try {
    const jsonPath = path.resolve(__dirname, 'data_private', 'genealogy.json')
    if (fs.existsSync(jsonPath)) {
      const raw = JSON.parse(fs.readFileSync(jsonPath, 'utf-8'))
      if (raw?.meta?.updatedAt) {
        return formatCnDate(String(raw.meta.updatedAt))
      }
    }
  } catch {
    // 忽略读取失败，退回构建当天日期
  }
  const now = new Date()
  return `${now.getFullYear()}年${now.getMonth() + 1}月${now.getDate()}日`
}

export default defineConfig({
  base: './',
  plugins: [react(), tailwindcss()],
  define: {
    __LATEST_PROOFREAD_DATE__: JSON.stringify(resolveLatestProofreadDate()),
  },
})
