import React, { useMemo, useState } from 'react'
import { ArrowLeftRight, Search, GitFork, ChevronDown } from 'lucide-react'
import type { DataIndex } from '../lib/dataIndex'
import { computeRelation, type PathNode } from '../lib/relation'
import type { Person } from '../types'
import { GenerationSeal } from '../components/PersonBadge'

interface RelationPageProps {
  index: DataIndex
  initialAId?: string
  initialBId?: string
  onSelectPerson: (id: string) => void
}

interface PersonPickerProps {
  label: string
  index: DataIndex
  selected: Person
  onPick: (id: string) => void
}

const PersonPicker: React.FC<PersonPickerProps> = ({ label, index, selected, onPick }) => {
  const [open, setOpen] = useState(false)
  const [kw, setKw] = useState('')

  const matches = useMemo(() => {
    if (!open) return []
    return index.searchPersons({ query: kw }, 30).items
  }, [index, kw, open])

  const branch = index.branchMap.get(selected.branchId)

  return (
    <div className="relative rounded-2xl border border-[#E5DCC8] bg-[#FFFDF9] p-4">
      <div className="text-xs font-medium text-[#8A8173] mb-1.5">{label}</div>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="w-full flex items-center justify-between gap-2 rounded-xl border border-[#E5DCC8] bg-[#FAF7F2] px-3.5 py-2.5 text-left hover:border-[#9E2A2B]/50 cursor-pointer"
      >
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span className="font-serif-cn text-lg font-bold text-[#1F1C18]">{selected.name}</span>
            <GenerationSeal generation={selected.generation} />
          </div>
          <div className="text-xs text-[#8A8173] truncate mt-0.5">
            {branch?.menLabel} · {branch?.name}
          </div>
        </div>
        <ChevronDown className="h-4 w-4 shrink-0 text-[#8A8173]" />
      </button>

      {open && (
        <div className="mt-2 rounded-xl border border-[#E5DCC8] bg-white p-3 shadow-md space-y-2 z-20">
          <div className="relative">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[#8A8173]" />
            <input
              type="text"
              autoFocus
              value={kw}
              onChange={(e) => setKw(e.target.value)}
              placeholder="输入姓名搜索…"
              className="w-full rounded-lg border border-[#E5DCC8] bg-[#FAF7F2] pl-8 pr-3 py-1.5 text-sm focus:border-[#9E2A2B] focus:outline-none"
            />
          </div>
          <div className="max-h-56 overflow-y-auto divide-y divide-[#E5DCC8]/40">
            {matches.map((p) => {
              const pParent = p.parentId ? index.personMap.get(p.parentId) : null
              const pBr = index.branchMap.get(p.branchId)
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => {
                    onPick(p.id)
                    setOpen(false)
                    setKw('')
                  }}
                  className="w-full text-left py-2 px-2 hover:bg-[#FAF7F2] rounded-lg flex items-center justify-between gap-2 cursor-pointer"
                >
                  <div className="min-w-0">
                    <div className="text-sm font-medium text-[#1F1C18]">
                      {p.name}
                      {pParent && <span className="ml-1.5 text-xs text-[#8A8173]">父:{pParent.name}</span>}
                    </div>
                    <div className="text-[11px] text-[#8A8173] truncate">{pBr?.men} · {pBr?.name}</div>
                  </div>
                  <span className="shrink-0 text-xs text-[#9E2A2B]">
                    {p.generation !== null ? `${p.generation}世` : ''}
                  </span>
                </button>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}

export const RelationPage: React.FC<RelationPageProps> = ({
  index,
  initialAId,
  initialBId,
  onSelectPerson,
}) => {
  const fallbackA = index.data.persons[0]?.id ?? ''
  const fallbackB = index.data.persons[Math.min(5, index.data.persons.length - 1)]?.id ?? fallbackA

  const [aId, setAId] = useState(initialAId || fallbackA)
  const [bId, setBId] = useState(initialBId || fallbackB)

  const personA = index.personMap.get(aId) ?? index.data.persons[0]
  const personB = index.personMap.get(bId) ?? index.data.persons[0]

  const result = useMemo(() => computeRelation(index, personA, personB), [index, personA, personB])

  const renderChain = (title: string, nodes: PathNode[], accent: 'red' | 'green') => (
    <div className="rounded-xl border border-[#E5DCC8] bg-[#FAF7F2] p-3.5 space-y-2">
      <div className="text-xs font-semibold text-[#5C5549]">{title}</div>
      {nodes.length === 0 ? (
        <div className="text-xs text-[#8A8173]">本人即为共同先祖</div>
      ) : (
        <div className="space-y-1.5">
          {nodes.map((nd, idx) => {
            const isLast = idx === nodes.length - 1
            return (
              <div key={nd.key + idx} className="flex items-center gap-2 text-xs">
                <span className="text-[#8A8173] w-5 text-right shrink-0">↓</span>
                {nd.personId ? (
                  <button
                    type="button"
                    onClick={() => onSelectPerson(nd.personId!)}
                    className={`rounded-md px-2 py-1 font-medium cursor-pointer ${
                      isLast
                        ? accent === 'red'
                          ? 'bg-[#9E2A2B] text-white'
                          : 'bg-[#2E6F5E] text-white'
                        : 'bg-white border border-[#E5DCC8] text-[#1F1C18] hover:border-[#9E2A2B]/50'
                    }`}
                  >
                    {nd.name}
                    {nd.generation !== null ? ` (${nd.generation}世)` : ''}
                  </button>
                ) : (
                  <span className="rounded-md bg-[#F3EDE2] px-2 py-1 text-[#5C5549]">
                    {nd.name}
                    {nd.generation !== null ? ` (${nd.generation}世)` : ''}
                  </span>
                )}
              </div>
            )
          })}
        </div>
      )}
    </div>
  )

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-serif-cn text-xl font-bold text-[#1F1C18]">查辈分与血脉溯源</h1>
        <p className="mt-1 text-xs sm:text-sm text-[#5C5549]">
          选择任意两位族人（支持跨门派、跨分支），自动上溯共同先祖并计算辈分关系。
        </p>
      </div>

      {/* 两人选择器 */}
      <div className="grid grid-cols-1 md:grid-cols-[1fr_auto_1fr] gap-3 items-start">
        <PersonPicker label="族人甲" index={index} selected={personA} onPick={setAId} />

        <div className="flex justify-center md:pt-8">
          <button
            type="button"
            onClick={() => {
              setAId(bId)
              setBId(aId)
            }}
            title="互换两人"
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#E5DCC8] bg-[#FFFDF9] px-3 py-2 text-xs font-medium text-[#5C5549] hover:text-[#9E2A2B] hover:border-[#9E2A2B]/40 cursor-pointer"
          >
            <ArrowLeftRight className="h-4 w-4" />
            <span className="md:hidden">互换</span>
          </button>
        </div>

        <PersonPicker label="族人乙" index={index} selected={personB} onPick={setBId} />
      </div>

      {/* 关系结论大卡 */}
      <div className="rounded-2xl border border-[#9E2A2B]/30 bg-[#FFFDF9] p-5 space-y-4 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#E5DCC8]/70 pb-4">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#9E2A2B]/10 text-[#9E2A2B]">
              <GitFork className="h-5 w-5" />
            </div>
            <div>
              <div className="text-xs text-[#8A8173]">辈分关系判定</div>
              <div className="font-serif-cn text-xl sm:text-2xl font-bold text-[#9E2A2B]">
                {result.title}
              </div>
            </div>
          </div>

          <div className="rounded-xl bg-[#FAF7F2] border border-[#E5DCC8] px-3.5 py-2 text-xs">
            <span className="text-[#8A8173]">最近共同先祖：</span>
            <span className="font-serif-cn font-bold text-sm text-[#1F1C18]">{result.lca.name}</span>
            {result.lca.generation !== null && (
              <span className="ml-1 text-[#9E2A2B]">({result.lca.generation}世)</span>
            )}
          </div>
        </div>

        <p className="text-sm text-[#1F1C18] leading-relaxed">{result.description}</p>

        {/* 双线溯源路径 */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
          {renderChain(`从「${result.lca.name}」到 ${personA.name}`, result.pathA, 'red')}
          {renderChain(`从「${result.lca.name}」到 ${personB.name}`, result.pathB, 'green')}
        </div>
      </div>
    </div>
  )
}
