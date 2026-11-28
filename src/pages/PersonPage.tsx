import React from 'react'
import { ArrowLeft, UserCheck, UserX, Network, GitFork, BookOpen, ChevronRight, Users } from 'lucide-react'
import type { DataIndex } from '../lib/dataIndex'
import type { Person } from '../types'
import { GenerationSeal, GenderDot } from '../components/PersonBadge'

interface PersonPageProps {
  index: DataIndex
  person: Person
  meId: string | null
  onSelectPerson: (id: string) => void
  onSetMe: (id: string | null) => void
  onOpenTree: (id: string) => void
  onCompareRelation: (id: string) => void
  onBackHome: () => void
}

export const PersonPage: React.FC<PersonPageProps> = ({
  index,
  person,
  meId,
  onSelectPerson,
  onSetMe,
  onOpenTree,
  onCompareRelation,
  onBackHome,
}) => {
  const branch = index.branchMap.get(person.branchId)
  const ancestors = index.getAncestors(person.id)
  const siblings = index.getSiblings(person.id)
  const children = person.childrenIds
    .map((cid) => index.personMap.get(cid))
    .filter((x): x is Person => Boolean(x))
  const parent = person.parentId ? index.personMap.get(person.parentId) : null
  const isMe = meId === person.id

  return (
    <div className="space-y-4">
      {/* 顶部返回与分支提示 */}
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={onBackHome}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[#5C5549] hover:text-[#9E2A2B] cursor-pointer"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>返回查谱</span>
        </button>
        {branch && (
          <span className="text-xs text-[#8A8173] truncate">
            {branch.menLabel} · {branch.name}
          </span>
        )}
      </div>

      {/* 直系祖先上溯面包屑（可横向滚动） */}
      <div className="rounded-xl border border-[#E5DCC8] bg-[#FFFDF9] px-3 py-2.5">
        <div className="text-[11px] text-[#8A8173] mb-1.5">直系上溯源流（通顶至1世友谅公，点击任意先祖跳转）</div>
        <div className="flex items-center gap-1 overflow-x-auto no-scrollbar pb-0.5">
          {ancestors.map((anc, i) => {
            const isCurr = anc.id === person.id
            return (
              <React.Fragment key={anc.id}>
                <button
                  type="button"
                  onClick={() => !isCurr && onSelectPerson(anc.id)}
                  className={`shrink-0 rounded-md px-2 py-1 text-xs transition-colors ${
                    isCurr
                      ? 'bg-[#9E2A2B] text-white font-semibold'
                      : 'bg-[#FAF7F2] text-[#1F1C18] hover:bg-[#9E2A2B]/10 hover:text-[#9E2A2B] cursor-pointer'
                  }`}
                >
                  {anc.name}
                  {anc.generation !== null ? `(${anc.generation}世)` : ''}
                </button>
                {i < ancestors.length - 1 && (
                  <ChevronRight className="h-3.5 w-3.5 shrink-0 text-[#8A8173]" />
                )}
              </React.Fragment>
            )
          })}
        </div>
      </div>

      {/* 双栏主体：左侧详卡+子女，右侧电脑端直系小图 */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 items-start">
        <div className="lg:col-span-2 space-y-4">
          {/* 当前人物主卡 */}
          <div className="rounded-2xl border border-[#E5DCC8] bg-[#FFFDF9] p-5 shadow-xs space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <GenderDot gender={person.gender} />
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <h1 className="font-serif-cn text-2xl sm:text-3xl font-bold text-[#1F1C18]">
                      {person.name}
                    </h1>
                    {person.order && (
                      <span className="rounded-md bg-[#F3EDE2] px-2 py-0.5 text-xs font-medium text-[#5C5549]">
                        {person.order}
                      </span>
                    )}
                  </div>
                  {parent && (
                    <button
                      type="button"
                      onClick={() => onSelectPerson(parent.id)}
                      className="mt-1 text-xs text-[#5C5549] hover:text-[#9E2A2B] cursor-pointer"
                    >
                      父亲：<span className="underline decoration-[#E5DCC8] underline-offset-2">{parent.name}</span>
                      {parent.generation !== null ? `（${parent.generation}世）` : ''}
                    </button>
                  )}
                </div>
              </div>

              <GenerationSeal
                generation={person.generation}
                genChar={index.getGenerationChar(person.generation)}
                size="md"
              />
            </div>

            {/* 配偶与简介 */}
            <div className="space-y-2.5 rounded-xl bg-[#FAF7F2] p-4 border border-[#E5DCC8]/70">
              <div className="text-sm">
                <span className="font-medium text-[#5C5549]">配偶信息：</span>
                <span className="text-[#1F1C18]">{person.spouse || '谱书未载'}</span>
              </div>
              <div className="text-sm leading-relaxed">
                <span className="font-medium text-[#5C5549]">世系简介：</span>
                <span className="text-[#1F1C18]">{person.bio || '谱书世系表中暂无补充简介。'}</span>
              </div>
              {branch && (
                <div className="pt-1 flex items-center gap-1.5 text-xs text-[#8A8173]">
                  <BookOpen className="h-3.5 w-3.5" />
                  <span>
                    原书出处：卷三第{branch.volNum}册 · 世系图第 {person.treePage} 页
                    {person.tablePage ? ` / 世系表第 ${person.tablePage} 页` : ''}
                  </span>
                </div>
              )}
            </div>

            {/* 快捷操作按钮 */}
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => onSetMe(isMe ? null : person.id)}
                className={`flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2.5 text-xs sm:text-sm font-medium transition-colors cursor-pointer ${
                  isMe
                    ? 'border-[#2E6F5E] bg-[#2E6F5E] text-white hover:bg-[#24594B]'
                    : 'border-[#E5DCC8] bg-white text-[#1F1C18] hover:border-[#2E6F5E] hover:text-[#2E6F5E]'
                }`}
              >
                {isMe ? <UserX className="h-4 w-4 shrink-0" /> : <UserCheck className="h-4 w-4 shrink-0" />}
                <span>{isMe ? '取消设为我' : '设为我'}</span>
              </button>

              <button
                type="button"
                onClick={() => onOpenTree(person.id)}
                className="flex items-center justify-center gap-1.5 rounded-xl border border-[#9E2A2B]/40 bg-[#9E2A2B]/8 px-3 py-2.5 text-xs sm:text-sm font-medium text-[#9E2A2B] hover:bg-[#9E2A2B]/15 transition-colors cursor-pointer"
              >
                <Network className="h-4 w-4 shrink-0" />
                <span>世系图</span>
              </button>

              <button
                type="button"
                onClick={() => onCompareRelation(person.id)}
                className="flex items-center justify-center gap-1.5 rounded-xl border border-[#E5DCC8] bg-white px-3 py-2.5 text-xs sm:text-sm font-medium text-[#1F1C18] hover:border-[#9E2A2B]/40 hover:text-[#9E2A2B] transition-colors cursor-pointer"
              >
                <GitFork className="h-4 w-4 shrink-0" />
                <span>查辈分</span>
              </button>
            </div>
          </div>

          {/* 同辈兄弟姐妹切换条 */}
          {siblings.length > 1 && (
            <div className="rounded-2xl border border-[#E5DCC8] bg-[#FFFDF9] p-4 space-y-2.5">
              <div className="flex items-center gap-1.5 text-xs font-medium text-[#5C5549]">
                <Users className="h-3.5 w-3.5" />
                <span>同父兄弟姐妹（共 {siblings.length} 人）</span>
              </div>
              <div className="flex flex-wrap gap-2">
                {siblings.map((sib) => {
                  const active = sib.id === person.id
                  return (
                    <button
                      key={sib.id}
                      type="button"
                      onClick={() => !active && onSelectPerson(sib.id)}
                      className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                        active
                          ? 'border-[#9E2A2B] bg-[#9E2A2B] text-white'
                          : 'border-[#E5DCC8] bg-[#FAF7F2] text-[#1F1C18] hover:border-[#9E2A2B]/50 cursor-pointer'
                      }`}
                    >
                      <span>{sib.name}</span>
                      <span className={active ? 'text-white/80' : 'text-[#8A8173]'}>
                        {sib.gender === 'M' ? '男' : '女'}
                      </span>
                    </button>
                  )
                })}
              </div>
            </div>
          )}

          {/* 膝下子女卡片 */}
          <div className="rounded-2xl border border-[#E5DCC8] bg-[#FFFDF9] p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-serif-cn text-base font-bold text-[#1F1C18]">
                膝下子女（{children.length}）
              </h2>
              {children.length > 0 && (
                <span className="text-xs text-[#8A8173]">点击子女卡片向下查看</span>
              )}
            </div>

            {children.length === 0 ? (
              <div className="rounded-xl bg-[#FAF7F2] py-6 text-center text-xs text-[#8A8173]">
                谱书中此节点下暂无续载后代。
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {children.map((ch) => (
                  <button
                    key={ch.id}
                    type="button"
                    onClick={() => onSelectPerson(ch.id)}
                    className="text-left rounded-xl border border-[#E5DCC8] bg-[#FAF7F2] hover:border-[#9E2A2B]/50 hover:bg-white p-3.5 transition-all cursor-pointer space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <GenderDot gender={ch.gender} />
                        <span className="font-serif-cn text-base font-bold text-[#1F1C18] truncate">
                          {ch.name}
                        </span>
                        {ch.order && (
                          <span className="text-[11px] text-[#8A8173]">({ch.order})</span>
                        )}
                      </div>
                      <span className="text-xs text-[#9E2A2B] shrink-0">
                        {ch.childrenIds.length > 0 ? `${ch.childrenIds.length} 子女 →` : '详情 →'}
                      </span>
                    </div>
                    {ch.spouse && (
                      <div className="text-xs text-[#5C5549] truncate">配偶：{ch.spouse}</div>
                    )}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* 电脑端右侧：直系纵览微缩卡片 */}
        <aside className="hidden lg:block rounded-2xl border border-[#E5DCC8] bg-[#FFFDF9] p-4 space-y-3 sticky top-20">
          <div className="flex items-center justify-between">
            <h3 className="font-serif-cn text-sm font-bold text-[#1F1C18]">直系传承脉络</h3>
            <button
              type="button"
              onClick={() => onOpenTree(person.id)}
              className="text-xs text-[#9E2A2B] hover:underline cursor-pointer"
            >
              展开全树 →
            </button>
          </div>
          <div className="relative pl-4 space-y-2 before:content-[''] before:absolute before:left-1.5 before:top-2 before:bottom-2 before:w-px before:bg-[#E5DCC8]">
            {ancestors.slice(-6).map((anc) => {
              const curr = anc.id === person.id
              return (
                <button
                  key={anc.id}
                  type="button"
                  onClick={() => !curr && onSelectPerson(anc.id)}
                  className={`relative w-full text-left flex items-center justify-between rounded-lg px-2.5 py-1.5 text-xs transition-colors ${
                    curr
                      ? 'bg-[#9E2A2B]/10 text-[#9E2A2B] font-bold'
                      : 'hover:bg-[#FAF7F2] text-[#1F1C18] cursor-pointer'
                  }`}
                >
                  <span
                    className={`absolute -left-[13px] h-2 w-2 rounded-full border ${
                      curr ? 'border-[#9E2A2B] bg-[#9E2A2B]' : 'border-[#8A8173] bg-[#FFFDF9]'
                    }`}
                  />
                  <span className="truncate">{anc.name}</span>
                  <span className="text-[11px] opacity-75 shrink-0">
                    {anc.generation !== null ? `${anc.generation}世` : ''}
                  </span>
                </button>
              )
            })}
            {children.slice(0, 5).map((ch) => (
              <button
                key={ch.id}
                type="button"
                onClick={() => onSelectPerson(ch.id)}
                className="relative w-full text-left flex items-center justify-between rounded-lg px-2.5 py-1.5 text-xs text-[#5C5549] hover:bg-[#FAF7F2] hover:text-[#1F1C18] cursor-pointer ml-2"
              >
                <span className="truncate">└ {ch.name}</span>
                <span className="text-[11px] opacity-75 shrink-0">
                  {ch.generation !== null ? `${ch.generation}世` : ''}
                </span>
              </button>
            ))}
            {children.length > 5 && (
              <div className="pl-4 text-[11px] text-[#8A8173]">还有 {children.length - 5} 位子女…</div>
            )}
          </div>
        </aside>
      </div>
    </div>
  )
}
