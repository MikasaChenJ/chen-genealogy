import React, { useEffect, useState } from 'react'

interface IntroSplashProps {
  onFinish: () => void
}

export const IntroSplash: React.FC<IntroSplashProps> = ({ onFinish }) => {
  const [phase, setPhase] = useState<'stamp' | 'opening'>('stamp')

  useEffect(() => {
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    const openDelay = reduced ? 350 : 1950
    const endDelay = reduced ? 650 : 2700

    const tOpen = window.setTimeout(() => setPhase('opening'), openDelay)
    const tEnd = window.setTimeout(() => onFinish(), endDelay)

    return () => {
      window.clearTimeout(tOpen)
      window.clearTimeout(tEnd)
    }
  }, [onFinish])

  return (
    <div
      className="fixed inset-0 z-50 overflow-hidden select-none pointer-events-none"
      role="dialog"
      aria-label="族谱开场动画"
    >
      {/* 左扇宣纸书扉 */}
      <div
        className={`absolute inset-y-0 left-0 w-1/2 bg-gradient-to-l from-[#F3ECE0] via-[#FAF6EE] to-[#EFE5D4] border-r border-[#D8CBB3] shadow-[4px_0_24px_rgba(31,28,24,0.08)] will-change-transform ${
          phase === 'opening' ? 'animate-door-left-open' : ''
        }`}
      >
        <div className="absolute inset-4 sm:inset-8 border border-[#D8CBB3]/60 pointer-events-none" />
        <div className="hidden sm:flex absolute left-8 top-1/2 -translate-y-1/2 flex-col items-center gap-3 text-[11px] tracking-[0.35em] text-[#8A8173]/70 font-serif-cn [writing-mode:vertical-rl]">
          <span>晋迁东都偃 · 缑邙伊洛长</span>
        </div>
      </div>

      {/* 右扇宣纸书扉 */}
      <div
        className={`absolute inset-y-0 right-0 w-1/2 bg-gradient-to-r from-[#F3ECE0] via-[#FAF6EE] to-[#EFE5D4] border-l border-[#D8CBB3] shadow-[-4px_0_24px_rgba(31,28,24,0.08)] will-change-transform ${
          phase === 'opening' ? 'animate-door-right-open' : ''
        }`}
      >
        <div className="absolute inset-4 sm:inset-8 border border-[#D8CBB3]/60 pointer-events-none" />
        <div className="hidden sm:flex absolute right-8 top-1/2 -translate-y-1/2 flex-col items-center gap-3 text-[11px] tracking-[0.35em] text-[#8A8173]/70 font-serif-cn [writing-mode:vertical-rl]">
          <span>颍川重复兴 · 嵩岳照淮阳</span>
        </div>
      </div>

      {/* 中央落印与题字层 */}
      <div
        className={`relative z-10 h-full w-full flex flex-col items-center justify-center px-6 text-center transition-opacity duration-400 ${
          phase === 'opening' ? 'opacity-0' : 'opacity-100'
        }`}
      >
        <div className="w-px h-10 sm:h-12 bg-gradient-to-b from-transparent to-[#9E2A2B]/60 mb-5 animate-line-draw origin-bottom" />

        {/* 朱砂方印 + 涟漪 */}
        <div className="relative flex items-center justify-center mb-6">
          <span className="absolute h-20 w-20 rounded-2xl border border-[#9E2A2B]/45 animate-seal-ripple pointer-events-none" />
          <span className="absolute h-20 w-20 rounded-2xl border border-[#9E2A2B]/30 animate-seal-ripple-2 pointer-events-none" />
          <div className="relative flex h-20 w-20 sm:h-22 sm:w-22 items-center justify-center rounded-2xl border-[3px] border-[#9E2A2B] bg-[#9E2A2B] text-[#FFFDF9] shadow-[0_12px_30px_rgba(158,42,43,0.28)] animate-seal-stamp">
            <div className="absolute inset-1 rounded-xl border border-[#FFFDF9]/30 pointer-events-none" />
            <span className="font-serif-cn text-4xl sm:text-[44px] font-bold leading-none">
              陈
            </span>
          </div>
        </div>

        {/* 题字逐层浮现 */}
        <p className="text-xs sm:text-sm tracking-[0.32em] text-[#5C5549] font-serif-cn opacity-0 animate-title-reveal [animation-delay:680ms]">
          江州义门陈 · 汉王友谅裔
        </p>

        <h1 className="mt-2.5 font-serif-cn text-3xl sm:text-4xl font-bold text-[#1F1C18] opacity-0 animate-title-reveal-wide [animation-delay:860ms]">
          冀鲁豫陈氏族谱
        </h1>

        <div className="mt-3.5 inline-flex items-center gap-2 rounded-full border border-[#9E2A2B]/35 bg-[#FFFDF9]/85 px-4 py-1 text-xs sm:text-sm font-medium text-[#9E2A2B] opacity-0 animate-title-reveal [animation-delay:1050ms]">
          <span>卷三 · 偃师福贵公支（一至四门）</span>
        </div>

        <div className="w-px h-10 sm:h-12 bg-gradient-to-t from-transparent to-[#9E2A2B]/60 mt-6 animate-line-draw origin-top" />
      </div>
    </div>
  )
}
