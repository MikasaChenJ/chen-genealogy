import React, { useMemo, useState, useEffect } from 'react'
import { Search, UserCheck, ChevronRight, X, Users, Filter, CalendarCheck2 } from 'lucide-react'
import type { DataIndex } from '../lib/dataIndex'
import type { Person } from '../types'
import { GenerationSeal, GenderDot } from '../components/PersonBadge'

interface HomePageProps {
  index: DataIndex
  mePerson: Person | null
  initialGenFilter?: number | null
  onSelectPerson: (personId: string) => void
  onOpenTree: (personId: string) => void
  onOpenZibei: () => void
  onClearMe: () => void
  onClearInitialGen?: () => void
}

export const HomePage: React.FC<HomePageProps> = ({
  index,
  mePerson,
  initialGenFilter,
  onSelectPerson,
  onOpenTree,
  onOpenZibei,
  onClearMe,
  onClearInitialGen,
}) => {
  const [query, setQuery] = useState('')
  const [menFilter, setMenFilter] = useState('')
  const [branchFilter, setBranchFilter] = useState('')
  const [genFilter, setGenFilter] = useState<number | null>(initialGenFilter ?? null)
  const [limit, setLimit] = useState(60)
  const [showFilters, setShowFilters] = useState(Boolean(initialGenFilter))

  useEffect(() => {
    if (initialGenFilter !== undefined) {
      setGenFilter(initialGenFilter)
      if (initialGenFilter !== null) setShowFilters(true)
    }
  }, [initialGenFilter])

  const hasActiveFilter = Boolean(query.trim() || menFilter || branchFilter || genFilter !== null)

  const searchResult = useMemo(() => {
    if (!hasActiveFilter) return null
    return index.searchPersons(
      {
        query,
        men: menFilter || undefined,
        branchId: branchFilter || undefined,
        minGen: genFilter,
        maxGen: genFilter,
      },
      limit
    )
  }, [index, query, menFilter, branchFilter, genFilter, limit, hasActiveFilter])

  const branchOptions = useMemo(() => {
    const nonOrigin = index.data.branches.filter((b) => b.id !== 'b00_origin')
    if (!menFilter) return nonOrigin
    return nonOrigin.filter((b) => b.men === menFilter)
  }, [index, menFilter])

  const resetFilters = () => {
    setQuery('')
    setMenFilter('')
    setBranchFilter('')
    setGenFilter(null)
    setLimit(60)
    onClearInitialGen?.()
  }

  const formatDate = (iso?: string) => {
    if (!iso) return __LATEST_PROOFREAD_DATE__
    const m = iso.match(/^(\d{4})-(\d{2})-(\d{2})/)
    return m ? `${m[1]}年${Number(m[2])}月${Number(m[3])}日` : iso
  }

  return (
    <div className="space-y-4 sm:space-y-5">
      {/* 首屏醒目校对日期横幅 */}
      <div className="rounded-2xl border border-[#9E2A2B]/30 bg-gradient-to-r from-[#9E2A2B]/8 via-[#FFFDF9] to-[#FFFDF9] px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 shadow-2xs">
        <div className="flex items-center gap-2 text-sm sm:text-base font-bold text-[#1F1C18]">
          <CalendarCheck2 className="h-4.5 w-4.5 text-[#9E2A2B] shrink-0" />
          <span>
            最新校对日期：
            <span className="text-[#9E2A2B]">{formatDate(index.data.meta.updatedAt)}</span>
          </span>
        </div>
        <div className="text-xs text-[#5C5549] pl-6.5 sm:pl-0">
          原谱成书：{index.data.meta.bookPublishedAt || '2026年10月（丙午金秋）'} · 共收录 {index.data.meta.totalPersons.toLocaleString()} 人
        </div>
      </div>

      {/* 个人快捷定位卡片 */}
      {mePerson ? (
        <div className="rounded-2xl border border-[#2E6F5E]/30 bg-gradient-to-r from-[#2E6F5E]/8 to-[#FFFDF9] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#2E6F5E] text-white">
              <UserCheck className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-xs font-medium text-[#2E6F5E]">我的世系位置</span>
                <GenerationSeal
                  generation={mePerson.generation}
                  genChar={index.getGenerationChar(mePerson.generation)}
                />
              </div>
              <div className="mt-0.5 font-serif-cn text-lg font-bold text-[#1F1C18] truncate">
                陈{mePerson.name}
                <span className="ml-2 text-xs font-sans font-normal text-[#5C5549]">
                  {index.branchMap.get(mePerson.branchId)?.menLabel} · {index.branchMap.get(mePerson.branchId)?.name}
                </span>
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onSelectPerson(mePerson.id)}
              className="flex-1 sm:flex-none rounded-xl border border-[#2E6F5E]/40 bg-white px-3.5 py-2 text-xs font-semibold text-[#2E6F5E] hover:bg-[#2E6F5E]/5 transition-colors cursor-pointer"
            >
              血脉详情
            </button>
            <button
              type="button"
              onClick={() => onOpenTree(mePerson.id)}
              className="flex-1 sm:flex-none rounded-xl bg-[#2E6F5E] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#24594B] transition-colors cursor-pointer"
            >
              看世系图
            </button>
            <button
              type="button"
              onClick={onClearMe}
              title="取消我的位置标记"
              className="rounded-xl border border-[#E5DCC8] bg-white px-3 py-2 text-xs font-medium text-[#5C5549] hover:border-[#9E2A2B]/50 hover:text-[#9E2A2B] transition-colors cursor-pointer"
            >
              取消
            </button>
          </div>
        </div>
      ) : (
        <div className="rounded-2xl border border-[#E5DCC8] bg-[#FFFDF9] px-4 py-3 text-xs sm:text-sm text-[#5C5549] flex items-center justify-between gap-3">
          <span>
            💡 提示：在下方搜索您的名字（或父辈名字），进入详情页点击「设为我」，即可记住您的支系位置。
          </span>
          <span className="shrink-0 text-xs text-[#8A8173] hidden sm:inline">
            共收录 {index.data.meta.totalPersons.toLocaleString()} 位宗亲
          </span>
        </div>
      )}

      {/* 搜索栏与筛选 */}
      <div className="rounded-2xl border border-[#E5DCC8] bg-[#FFFDF9] p-4 space-y-3 shadow-xs">
        <div className="flex gap-2">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4.5 w-4.5 text-[#8A8173]" />
            <input
              type="text"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value)
                setLimit(60)
              }}
              placeholder="搜姓名（带不带陈均可）、配偶或简介关键词，如：友谅、福贵、张氏…"
              className="w-full rounded-xl border border-[#E5DCC8] bg-[#FAF7F2] pl-10 pr-9 py-2.5 text-sm sm:text-base text-[#1F1C18] placeholder:text-[#8A8173] focus:border-[#9E2A2B] focus:bg-white focus:outline-none"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[#8A8173] hover:text-[#1F1C18] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
          <button
            type="button"
            onClick={() => setShowFilters((v) => !v)}
            className={`flex items-center gap-1.5 rounded-xl border px-3.5 py-2.5 text-sm font-medium transition-colors cursor-pointer ${
              showFilters || menFilter || branchFilter || genFilter !== null
                ? 'border-[#9E2A2B]/50 bg-[#9E2A2B]/8 text-[#9E2A2B]'
                : 'border-[#E5DCC8] bg-[#FAF7F2] text-[#5C5549]'
            }`}
          >
            <Filter className="h-4 w-4" />
            <span className="hidden sm:inline">筛选</span>
          </button>
        </div>

        {showFilters && (
          <div className="pt-2 border-t border-[#E5DCC8]/70 grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <select
              value={menFilter}
              onChange={(e) => {
                setMenFilter(e.target.value)
                setBranchFilter('')
              }}
              className="rounded-lg border border-[#E5DCC8] bg-[#FAF7F2] px-3 py-2 text-sm text-[#1F1C18] focus:border-[#9E2A2B] focus:outline-none"
            >
              <option value="">全部门派（一至四门）</option>
              {index.menList.map((m) => (
                <option key={m.men} value={m.men}>
                  {m.menLabel}（{m.totalCount}人）
                </option>
              ))}
            </select>

            <select
              value={branchFilter}
              onChange={(e) => setBranchFilter(e.target.value)}
              className="rounded-lg border border-[#E5DCC8] bg-[#FAF7F2] px-3 py-2 text-sm text-[#1F1C18] focus:border-[#9E2A2B] focus:outline-none"
            >
              <option value="">全部分支（12支）</option>
              {branchOptions.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.men} · {b.name}
                </option>
              ))}
            </select>

            <div className="flex gap-2">
              <select
                value={genFilter ?? ''}
                onChange={(e) => {
                  const v = e.target.value ? Number(e.target.value) : null
                  setGenFilter(v)
                  if (v === null) onClearInitialGen?.()
                }}
                className="flex-1 rounded-lg border border-[#E5DCC8] bg-[#FAF7F2] px-3 py-2 text-sm text-[#1F1C18] focus:border-[#9E2A2B] focus:outline-none"
              >
                <option value="">全部世代</option>
                {Array.from({ length: 26 }, (_, i) => i + 1).map((g) => {
                  const ch = index.getGenerationChar(g)
                  return (
                    <option key={g} value={g}>
                      第 {g} 世{ch ? `（${ch}字辈）` : ''}
                    </option>
                  )
                })}
              </select>
              {hasActiveFilter && (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="rounded-lg border border-[#E5DCC8] px-3 py-2 text-xs text-[#5C5549] hover:text-[#9E2A2B] cursor-pointer"
                >
                  重置
                </button>
              )}
            </div>
          </div>
        )}
      </div>

      {/* 搜索结果 vs 四门十二支总览 */}
      {searchResult ? (
        <section className="space-y-3">
          <div className="flex items-center justify-between px-1">
            <h2 className="text-sm font-medium text-[#5C5549]">
              共找到 <span className="font-bold text-[#9E2A2B]">{searchResult.total}</span> 位族人
            </h2>
            <button
              type="button"
              onClick={resetFilters}
              className="text-xs text-[#9E2A2B] hover:underline cursor-pointer"
            >
              返回十二支总览
            </button>
          </div>

          {searchResult.items.length === 0 ? (
            <div className="rounded-2xl border border-[#E5DCC8] bg-[#FFFDF9] p-10 text-center text-sm text-[#8A8173]">
              未找到符合条件的族人记录，请尝试输入简短谱名（支持简繁体与带“陈”搜索）。
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {searchResult.items.map((p) => {
                  const br = index.branchMap.get(p.branchId)
                  const parent = p.parentId ? index.personMap.get(p.parentId) : null
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => onSelectPerson(p.id)}
                      className="text-left rounded-2xl border border-[#E5DCC8] bg-[#FFFDF9] hover:border-[#9E2A2B]/50 hover:shadow-xs p-4 transition-all cursor-pointer flex flex-col justify-between gap-2.5"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <GenderDot gender={p.gender} />
                          <span className="font-serif-cn text-lg font-bold text-[#1F1C18] truncate">
                            {p.name}
                          </span>
                          {p.order && (
                            <span className="text-xs text-[#8A8173] shrink-0">({p.order})</span>
                          )}
                        </div>
                        <GenerationSeal
                          generation={p.generation}
                          genChar={index.getGenerationChar(p.generation)}
                        />
                      </div>

                      <div className="text-xs text-[#5C5549] space-y-1">
                        <div className="flex flex-wrap gap-x-3 gap-y-0.5">
                          <span>{br?.menLabel} · {br?.name}</span>
                          {parent && <span>父：{parent.name}</span>}
                        </div>
                        {p.spouse && <div className="text-[#1F1C18]/80">配偶：{p.spouse}</div>}
                        {p.bio && (
                          <div className="text-[#8A8173] line-clamp-2 leading-relaxed">{p.bio}</div>
                        )}
                      </div>
                    </button>
                  )
                })}
              </div>

              {searchResult.total > searchResult.items.length && (
                <div className="text-center pt-2">
                  <button
                    type="button"
                    onClick={() => setLimit((l) => l + 80)}
                    className="rounded-xl border border-[#E5DCC8] bg-[#FFFDF9] px-6 py-2.5 text-sm font-medium text-[#5C5549] hover:border-[#9E2A2B]/50 hover:text-[#9E2A2B] cursor-pointer"
                  >
                    加载更多（已显示 {searchResult.items.length} / {searchResult.total}）
                  </button>
                </div>
              )}
            </>
          )}
        </section>
      ) : (
        <section className="space-y-6">
          {/* 一至五世总源流快捷横条 */}
          {index.branchMap.has('b00_origin') && (
            <div className="rounded-2xl border border-[#9E2A2B]/30 bg-gradient-to-r from-[#9E2A2B]/6 via-[#FFFDF9] to-[#FFFDF9] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="rounded bg-[#9E2A2B] px-1.5 py-0.5 text-[10px] font-bold text-white">总源流</span>
                  <h2 className="font-serif-cn text-base font-bold text-[#1F1C18]">
                    一至五世先祖总干
                  </h2>
                </div>
                <div className="flex flex-wrap items-center gap-1.5 text-xs text-[#5C5549]">
                  {[
                    { id: 'anc_01_youliang', label: '1世 友谅公' },
                    { id: 'anc_02_boneng', label: '2世 伯能公' },
                    { id: 'anc_03_fugui', label: '3世 福贵公' },
                    { id: 'anc_04_gangqiang', label: '4世 刚强/纪法/友宏/胜振' },
                  ].map((item, idx) => (
                    <React.Fragment key={item.id}>
                      <button
                        type="button"
                        onClick={() => onSelectPerson(item.id)}
                        className="hover:text-[#9E2A2B] underline decoration-[#E5DCC8] underline-offset-2 cursor-pointer"
                      >
                        {item.label}
                      </button>
                      {idx < 3 && <span className="text-[#8A8173]">→</span>}
                    </React.Fragment>
                  ))}
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={onOpenZibei}
                  className="rounded-xl border border-[#9E2A2B]/40 bg-white px-3 py-1.5 text-xs font-medium text-[#9E2A2B] hover:bg-[#9E2A2B]/5 cursor-pointer"
                >
                  全部字辈 (1–52世)
                </button>
                <button
                  type="button"
                  onClick={() => onSelectPerson('anc_01_youliang')}
                  className="rounded-xl border border-[#E5DCC8] bg-white px-3 py-1.5 text-xs font-medium text-[#1F1C18] hover:border-[#9E2A2B]/50 cursor-pointer"
                >
                  从1世浏览
                </button>
                <button
                  type="button"
                  onClick={() => onOpenTree('anc_01_youliang')}
                  className="rounded-xl bg-[#9E2A2B] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#811F20] cursor-pointer"
                >
                  总世系图
                </button>
              </div>
            </div>
          )}

          <div className="flex items-center justify-between px-1">
            <h2 className="font-serif-cn text-lg font-bold text-[#1F1C18]">
              偃师福贵公支 · 四门十二分支总览
            </h2>
            <span className="text-xs text-[#8A8173]">
              共 {index.data.meta.totalPersons.toLocaleString()} 人 · 三册合谱
            </span>
          </div>

          {index.menList.map((group) => (
            <div key={group.men} className="space-y-2.5">
              <div className="flex items-center justify-between px-1">
                <div className="flex items-center gap-2">
                  <span className="h-4 w-1 rounded-full bg-[#9E2A2B]" />
                  <h3 className="font-serif-cn text-base font-bold text-[#1F1C18]">
                    {group.menLabel}
                  </h3>
                </div>
                <span className="text-xs text-[#8A8173] flex items-center gap-1">
                  <Users className="h-3.5 w-3.5" />
                  {group.totalCount.toLocaleString()} 人
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {group.branches.map((br) => (
                  <div
                    key={br.id}
                    className="rounded-2xl border border-[#E5DCC8] bg-[#FFFDF9] p-4 flex flex-col justify-between gap-3 hover:border-[#9E2A2B]/40 transition-colors"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <h4 className="font-serif-cn text-base font-bold text-[#1F1C18]">
                          {br.name}
                        </h4>
                        <span className="shrink-0 rounded-md bg-[#F3EDE2] px-2 py-0.5 text-[11px] font-medium text-[#5C5549]">
                          卷三第{br.volNum}册
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-[#8A8173]">{br.upstreamAncestor}</p>
                      <div className="mt-2.5 flex items-center gap-3 text-xs text-[#5C5549]">
                        <span>{br.minGen}–{br.maxGen}世</span>
                        <span>·</span>
                        <span>入谱 {br.parsedCount} 人</span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 pt-2 border-t border-[#E5DCC8]/60">
                      <button
                        type="button"
                        onClick={() => br.rootId && onSelectPerson(br.rootId)}
                        className="flex-1 flex items-center justify-center gap-1 rounded-lg bg-[#FAF7F2] hover:bg-[#F3EDE2] py-1.5 text-xs font-medium text-[#1F1C18] cursor-pointer"
                      >
                        <span>血脉浏览</span>
                        <ChevronRight className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => br.rootId && onOpenTree(br.rootId)}
                        className="flex-1 flex items-center justify-center gap-1 rounded-lg bg-[#9E2A2B]/8 hover:bg-[#9E2A2B]/15 py-1.5 text-xs font-medium text-[#9E2A2B] cursor-pointer"
                      >
                        <span>看世系树</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </section>
      )}
    </div>
  )
}
