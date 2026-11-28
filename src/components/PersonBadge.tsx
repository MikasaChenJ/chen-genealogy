import React from 'react'
import type { Person } from '../types'

interface SealProps {
  generation: number | null
  genChar?: string
  size?: 'sm' | 'md'
}

export const GenerationSeal: React.FC<SealProps> = ({ generation, genChar, size = 'sm' }) => {
  if (generation === null) return null
  const cls =
    size === 'md'
      ? 'px-2.5 py-1 text-sm font-semibold rounded border-[1.5px]'
      : 'px-1.5 py-0.5 text-xs font-medium rounded border'
  return (
    <span className={`inline-flex items-center gap-1 border-[#9E2A2B] text-[#9E2A2B] bg-[#9E2A2B]/5 ${cls}`}>
      <span>{generation}世</span>
      {genChar && (
        <span className="border-l border-[#9E2A2B]/30 pl-1 font-serif-cn font-bold">{genChar}字辈</span>
      )}
    </span>
  )
}

export const GenderDot: React.FC<{ gender: Person['gender'] }> = ({ gender }) => {
  return gender === 'M' ? (
    <span
      title="男丁 (◎)"
      className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#2E6F5E]/12 text-[11px] font-bold text-[#2E6F5E]"
    >
      男
    </span>
  ) : (
    <span
      title="女眷 (★/☆)"
      className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#9E2A2B]/12 text-[11px] font-bold text-[#9E2A2B]"
    >
      女
    </span>
  )
}
