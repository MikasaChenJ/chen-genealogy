import React, { useState } from 'react'
import { Eye, EyeOff, KeyRound, ShieldCheck, Loader2, CalendarCheck2 } from 'lucide-react'

interface GatePageProps {
  onUnlock: (password: string) => Promise<void>
  initialError?: string | null
}

export const GatePage: React.FC<GatePageProps> = ({ onUnlock, initialError }) => {
  const [password, setPassword] = useState('')
  const [showPwd, setShowPwd] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(initialError ?? null)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    const pwd = password.trim()
    if (!pwd) {
      setError('请输入宗亲访问密码')
      return
    }
    setError(null)
    setLoading(true)
    try {
      await onUnlock(pwd)
    } catch (err) {
      setError(err instanceof Error ? err.message : '密码不正确，请核对宗亲群通知的访问密码')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-[#FAF7F2]">
      <div className="w-full max-w-md rounded-2xl border border-[#E5DCC8] bg-[#FFFDF9] shadow-sm overflow-hidden">
        {/* 古风封面题头 */}
        <div className="border-b border-[#E5DCC8] bg-gradient-to-b from-[#F5EFE3] to-[#FFFDF9] px-6 pt-8 pb-6 text-center">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-xl border-2 border-[#9E2A2B] bg-[#9E2A2B] font-serif-cn text-3xl font-bold text-[#FFFDF9] shadow-sm">
            陈
          </div>
          <p className="text-xs tracking-[0.25em] text-[#8A8173] mb-1.5">江州义门陈 · 汉王友谅裔</p>
          <h1 className="font-serif-cn text-2xl sm:text-[26px] font-bold text-[#1F1C18] tracking-wide">
            冀鲁豫陈氏族谱
          </h1>
          <div className="mt-2 inline-flex items-center gap-1.5 rounded-full border border-[#9E2A2B]/30 bg-[#9E2A2B]/5 px-3 py-0.5 text-xs font-medium text-[#9E2A2B]">
            <span>卷三 · 偃师福贵公支（一至四门）</span>
          </div>
          <div className="mt-3.5 mx-auto max-w-xs rounded-xl border border-[#9E2A2B]/30 bg-[#FFFDF9] px-3.5 py-2 shadow-2xs space-y-0.5">
            <div className="flex items-center justify-center gap-1.5 text-sm font-bold text-[#1F1C18]">
              <CalendarCheck2 className="h-4 w-4 text-[#9E2A2B] shrink-0" />
              <span>
                最新校对日期：<span className="text-[#9E2A2B]">{__LATEST_PROOFREAD_DATE__}</span>
              </span>
            </div>
            <div className="text-[11px] text-[#5C5549]">
              原谱成书：2026年10月（丙午金秋）
            </div>
          </div>
        </div>

        {/* 密码表单 */}
        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          <div>
            <label htmlFor="vault-password" className="block text-sm font-medium text-[#1F1C18] mb-2">
              宗亲访问密码
            </label>
            <div className="relative">
              <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5 text-[#8A8173]">
                <KeyRound className="h-4 w-4" />
              </div>
              <input
                id="vault-password"
                type={showPwd ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="请输入宗亲访问密码"
                autoComplete="current-password"
                disabled={loading}
                className="w-full rounded-xl border border-[#E5DCC8] bg-[#FAF7F2] pl-10 pr-11 py-3 text-base text-[#1F1C18] placeholder:text-[#8A8173]/70 focus:border-[#9E2A2B] focus:bg-white focus:outline-none transition-colors"
              />
              <button
                type="button"
                onClick={() => setShowPwd((v) => !v)}
                aria-label={showPwd ? '隐藏密码' : '显示密码'}
                className="absolute inset-y-0 right-0 flex items-center pr-3.5 text-[#8A8173] hover:text-[#1F1C18] cursor-pointer"
              >
                {showPwd ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          {error && (
            <div className="rounded-xl border border-[#9E2A2B]/30 bg-[#9E2A2B]/8 px-3.5 py-2.5 text-sm text-[#9E2A2B]">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full flex items-center justify-center gap-2 rounded-xl bg-[#9E2A2B] hover:bg-[#811F20] disabled:opacity-70 px-4 py-3 text-base font-semibold text-white transition-colors cursor-pointer"
          >
            {loading ? (
              <>
                <Loader2 className="h-5 w-5 animate-spin" />
                <span>正在校验并开启族谱…</span>
              </>
            ) : (
              <span>开启族谱</span>
            )}
          </button>

          <div className="flex items-start gap-2 rounded-xl bg-[#F3EDE2]/70 px-3.5 py-3 text-xs leading-relaxed text-[#5C5549]">
            <ShieldCheck className="h-4 w-4 shrink-0 text-[#2E6F5E] mt-0.5" />
            <p>
              为保护在世宗亲个人隐私，全谱数据经 AES-256 本地加密存储。输入密码后仅在您的设备浏览器本地解密，不会上传任何个人信息，且会自动记住登录状态。
            </p>
          </div>
        </form>
      </div>
    </div>
  )
}
