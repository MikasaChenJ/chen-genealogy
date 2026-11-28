import React, { useEffect, useMemo, useRef, useState } from 'react'
import { hierarchy, tree } from 'd3-hierarchy'
import { zoom, zoomIdentity, type ZoomBehavior } from 'd3-zoom'
import { select } from 'd3-selection'
import {
  ZoomIn,
  ZoomOut,
  Crosshair,
  Layers,
  X,
  ArrowUpRight,
  GitFork,
  ListTree,
  Network,
  ChevronRight,
  ChevronDown,
} from 'lucide-react'
import type { DataIndex } from '../lib/dataIndex'
import type { Person } from '../types'
import { GenerationSeal, GenderDot } from '../components/PersonBadge'

interface TreePageProps {
  index: DataIndex
  focusPersonId: string
  onFocusChange: (id: string) => void
  onSelectPerson: (id: string) => void
  onCompareRelation: (id: string) => void
}

interface TreeNodeData {
  person: Person
  hiddenChildrenCount: number
  children: TreeNodeData[]
}

export const TreePage: React.FC<TreePageProps> = ({
  index,
  focusPersonId,
  onFocusChange,
  onSelectPerson,
  onCompareRelation,
}) => {
  const focusPerson = index.personMap.get(focusPersonId) ?? index.data.persons[0]
  const currentBranch = index.branchMap.get(focusPerson.branchId)

  // 手机端默认使用更适合单手竖屏阅读的「列表树」，电脑端默认「图形树」
  const [viewMode, setViewMode] = useState<'outline' | 'canvas'>(() =>
    typeof window !== 'undefined' && window.innerWidth < 768 ? 'outline' : 'canvas'
  )

  const [upLevels, setUpLevels] = useState<number>(2) // 图形树向上展示几代（-1 为直达1世始祖）
  const [downLevels, setDownLevels] = useState<number>(3) // 图形树向下展示几代
  const [selectedNodeId, setSelectedNodeId] = useState<string>(focusPerson.id)
  const [drawerOpen, setDrawerOpen] = useState(false)

  // 列表树状态：当前折叠/展开集合 & 选中展开操作条的节点
  const [expandedIds, setExpandedIds] = useState<Set<string>>(() => new Set())
  const [activeOutlineId, setActiveOutlineId] = useState<string>(focusPerson.id)

  const svgRef = useRef<SVGSVGElement | null>(null)
  const gRef = useRef<SVGGElement | null>(null)
  const zoomBehaviorRef = useRef<ZoomBehavior<SVGSVGElement, unknown> | null>(null)

  const ancestors = useMemo(() => index.getAncestors(focusPerson.id), [index, focusPerson.id])

  // 焦点切换时自动同步选中状态，并在列表树模式下自动展开焦点及其直系子代 2 层
  useEffect(() => {
    setSelectedNodeId(focusPerson.id)
    setActiveOutlineId(focusPerson.id)

    const nextExpanded = new Set<string>()
    // 展开焦点上1代父节点（若存在），以及焦点本人和直系第一层子女
    if (focusPerson.parentId) nextExpanded.add(focusPerson.parentId)
    nextExpanded.add(focusPerson.id)
    for (const cid of focusPerson.childrenIds) {
      const ch = index.personMap.get(cid)
      if (ch && ch.childrenIds.length > 0 && focusPerson.childrenIds.length <= 4) {
        nextExpanded.add(cid)
      }
    }
    setExpandedIds(nextExpanded)
  }, [focusPerson, index])

  // 列表树起点：默认取焦点的上一代父节点（方便顺带看到同辈兄弟姐妹），若无父节点则从焦点本身开始
  const outlineRoot = useMemo(() => {
    if (focusPerson.parentId && index.personMap.has(focusPerson.parentId)) {
      return index.personMap.get(focusPerson.parentId)!
    }
    return focusPerson
  }, [focusPerson, index])

  const toggleOutlineExpand = (id: string) => {
    setExpandedIds((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  // 计算图形树局部子树
  const treeRootData = useMemo(() => {
    const rootIdx = upLevels < 0 ? 0 : Math.max(0, ancestors.length - 1 - upLevels)
    const subRoot = ancestors[rootIdx] ?? focusPerson
    const ancestorSet = new Set(ancestors.map((a) => a.id))
    const maxAllowedDepth = focusPerson.depth + downLevels

    const buildNode = (p: Person, visited: Set<string>): TreeNodeData => {
      visited.add(p.id)
      const shouldExpandChildren =
        p.depth < maxAllowedDepth || (ancestorSet.has(p.id) && p.depth < focusPerson.depth)

      const childNodes: TreeNodeData[] = []
      if (shouldExpandChildren) {
        for (const cid of p.childrenIds) {
          const ch = index.personMap.get(cid)
          if (ch && !visited.has(ch.id)) {
            const isNearFocus = p.depth >= focusPerson.depth - 1
            if (isNearFocus || ancestorSet.has(ch.id) || ch.id === focusPerson.id) {
              childNodes.push(buildNode(ch, visited))
            }
          }
        }
      }
      return {
        person: p,
        hiddenChildrenCount: Math.max(0, p.childrenIds.length - childNodes.length),
        children: childNodes,
      }
    }

    return buildNode(subRoot, new Set())
  }, [index, focusPerson, ancestors, upLevels, downLevels])

  const layout = useMemo(() => {
    const root = hierarchy<TreeNodeData>(treeRootData)
    const treeLayout = tree<TreeNodeData>().nodeSize([64, 190])
    treeLayout(root)
    return { root }
  }, [treeRootData])

  const centerOnFocus = () => {
    const svgEl = svgRef.current
    const zb = zoomBehaviorRef.current
    if (!svgEl || !zb) return

    const rect = svgEl.getBoundingClientRect()
    if (rect.width === 0) return
    const focusNode = layout.root.descendants().find((d) => d.data.person.id === focusPerson.id)
    const targetX = focusNode ? focusNode.y ?? 0 : 0
    const targetY = focusNode ? focusNode.x ?? 0 : 0

    const scale = rect.width < 640 ? 0.78 : 0.92
    const tx = rect.width * 0.35 - targetX * scale
    const ty = rect.height * 0.5 - targetY * scale

    select(svgEl).call(zb.transform, zoomIdentity.translate(tx, ty).scale(scale))
  }

  useEffect(() => {
    if (viewMode !== 'canvas') return
    const svgEl = svgRef.current
    const gEl = gRef.current
    if (!svgEl || !gEl) return

    const zb = zoom<SVGSVGElement, unknown>()
      .scaleExtent([0.25, 2.2])
      .on('zoom', (event) => {
        select(gEl).attr('transform', event.transform.toString())
      })

    zoomBehaviorRef.current = zb
    select(svgEl).call(zb)
    centerOnFocus()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [layout, viewMode])

  const handleZoomBy = (factor: number) => {
    const svgEl = svgRef.current
    const zb = zoomBehaviorRef.current
    if (!svgEl || !zb) return
    select(svgEl).call(zb.scaleBy, factor)
  }

  const selectedPerson = index.personMap.get(selectedNodeId) ?? focusPerson
  const nodes = layout.root.descendants()
  const links = layout.root.links()

  // 递归渲染列表树节点（手机端竖屏友好）
  const renderOutlineNode = (person: Person, level: number): React.ReactNode => {
    const hasChildren = person.childrenIds.length > 0
    const isExpanded = expandedIds.has(person.id)
    const isFocus = person.id === focusPerson.id
    const isActive = person.id === activeOutlineId
    const genChar = index.getGenerationChar(person.generation)

    // 限制手机屏幕上的最大视觉左缩进，避免深层级把文字挤成竖条
    const visualIndent = Math.min(level, 4) * 14

    const children = hasChildren
      ? person.childrenIds
          .map((cid) => index.personMap.get(cid))
          .filter((x): x is Person => Boolean(x))
      : []

    return (
      <div key={person.id} className="select-none">
        <div
          style={{ paddingLeft: `${visualIndent}px` }}
          className={`rounded-xl border transition-colors mb-1.5 ${
            isFocus
              ? 'border-[#2E6F5E] bg-[#F2F8F6]'
              : isActive
                ? 'border-[#9E2A2B]/50 bg-[#FDF4F4]'
                : 'border-[#E5DCC8]/80 bg-[#FFFDF9]'
          }`}
        >
          <div className="flex items-center justify-between gap-2 px-2.5 py-2.5">
            {/* 左侧折叠箭头 + 人物信息 */}
            <div className="flex items-center gap-2 min-w-0 flex-1">
              {hasChildren ? (
                <button
                  type="button"
                  onClick={() => toggleOutlineExpand(person.id)}
                  aria-label={isExpanded ? '收起子女' : '展开子女'}
                  className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#FAF7F2] border border-[#E5DCC8] text-[#5C5549] hover:text-[#9E2A2B] cursor-pointer"
                >
                  {isExpanded ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
                </button>
              ) : (
                <span className="flex h-7 w-7 shrink-0 items-center justify-center text-[#D6C9B1]">
                  ·
                </span>
              )}

              <button
                type="button"
                onClick={() => {
                  setActiveOutlineId(person.id)
                  if (hasChildren && !isExpanded) {
                    toggleOutlineExpand(person.id)
                  }
                }}
                className="flex-1 min-w-0 text-left cursor-pointer"
              >
                <div className="flex items-center gap-1.5 flex-wrap">
                  <GenderDot gender={person.gender} />
                  <span className="font-serif-cn text-base font-bold text-[#1F1C18]">
                    {person.name}
                  </span>
                  {person.generation !== null && (
                    <span className="text-[11px] font-medium text-[#9E2A2B] bg-[#9E2A2B]/8 px-1.5 py-0.5 rounded">
                      {person.generation}世{genChar ? `·${genChar}` : ''}
                    </span>
                  )}
                  {isFocus && (
                    <span className="text-[10px] font-semibold text-[#2E6F5E] bg-[#2E6F5E]/12 px-1.5 py-0.5 rounded">
                      当前中心
                    </span>
                  )}
                </div>
                {(person.spouse || hasChildren) && (
                  <div className="mt-0.5 text-xs text-[#5C5549] truncate">
                    {person.spouse ? `${person.spouse}` : ''}
                    {person.spouse && hasChildren ? ' · ' : ''}
                    {hasChildren ? `${person.childrenIds.length} 子女` : ''}
                  </div>
                )}
              </button>
            </div>

            {/* 右侧快捷进入详情 */}
            <button
              type="button"
              onClick={() => onSelectPerson(person.id)}
              className="shrink-0 rounded-lg border border-[#E5DCC8] bg-[#FAF7F2] px-2.5 py-1.5 text-xs font-medium text-[#5C5549] hover:text-[#9E2A2B] cursor-pointer"
            >
              详情
            </button>
          </div>

          {/* 选中该行时展开操作栏 */}
          {isActive && (
            <div className="px-3 pb-2.5 pt-1.5 border-t border-[#E5DCC8]/60 flex flex-wrap items-center gap-2">
              {!isFocus && (
                <button
                  type="button"
                  onClick={() => onFocusChange(person.id)}
                  className="rounded-lg bg-[#9E2A2B] px-2.5 py-1 text-xs font-medium text-white cursor-pointer"
                >
                  以他为中心
                </button>
              )}
              <button
                type="button"
                onClick={() => onSelectPerson(person.id)}
                className="rounded-lg border border-[#E5DCC8] bg-white px-2.5 py-1 text-xs font-medium text-[#1F1C18] cursor-pointer"
              >
                血脉详卡
              </button>
              <button
                type="button"
                onClick={() => onCompareRelation(person.id)}
                className="rounded-lg border border-[#E5DCC8] bg-white px-2.5 py-1 text-xs font-medium text-[#5C5549] cursor-pointer"
              >
                查辈分
              </button>
              {level >= 4 && hasChildren && (
                <button
                  type="button"
                  onClick={() => onFocusChange(person.id)}
                  className="text-[11px] text-[#2E6F5E] underline ml-auto cursor-pointer"
                >
                  缩进较深，点此以他为起点查看 →
                </button>
              )}
            </div>
          )}
        </div>

        {/* 展开的子节点 */}
        {hasChildren && isExpanded && (
          <div className="relative">
            {level < 4 && (
              <div
                style={{ left: `${visualIndent + 14}px` }}
                className="absolute top-0 bottom-2 w-px bg-[#E5DCC8]"
              />
            )}
            {children.map((ch) => renderOutlineNode(ch, level + 1))}
          </div>
        )}
      </div>
    )
  }

  return (
    <div className="space-y-3">
      {/* 顶部控制栏 */}
      <div className="rounded-2xl border border-[#E5DCC8] bg-[#FFFDF9] p-3 flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex items-center gap-2 flex-wrap">
          <select
            value={focusPerson.branchId}
            onChange={(e) => {
              const br = index.branchMap.get(e.target.value)
              if (br?.rootId) onFocusChange(br.rootId)
            }}
            className="rounded-lg border border-[#E5DCC8] bg-[#FAF7F2] px-2.5 py-1.5 text-xs sm:text-sm font-medium text-[#1F1C18] focus:border-[#9E2A2B] focus:outline-none max-w-[190px] sm:max-w-xs"
          >
            {index.data.branches.map((b) => (
              <option key={b.id} value={b.id}>
                {b.men} · {b.name}
              </option>
            ))}
          </select>

          {/* 视图切换：列表树 vs 图形树 */}
          <div className="inline-flex rounded-lg border border-[#E5DCC8] bg-[#FAF7F2] p-0.5">
            <button
              type="button"
              onClick={() => setViewMode('outline')}
              className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                viewMode === 'outline'
                  ? 'bg-[#9E2A2B] text-white'
                  : 'text-[#5C5549] hover:text-[#1F1C18]'
              }`}
            >
              <ListTree className="h-3.5 w-3.5" />
              <span>列表树</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('canvas')}
              className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                viewMode === 'canvas'
                  ? 'bg-[#9E2A2B] text-white'
                  : 'text-[#5C5549] hover:text-[#1F1C18]'
              }`}
            >
              <Network className="h-3.5 w-3.5" />
              <span>图形树</span>
            </button>
          </div>
        </div>

        {/* 图形树专属工具栏 */}
        {viewMode === 'canvas' && (
          <div className="flex items-center gap-1.5 flex-wrap">
            <button
              type="button"
              onClick={() => setUpLevels((u) => (u < 0 ? 2 : -1))}
              className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-medium cursor-pointer ${
                upLevels < 0
                  ? 'border-[#9E2A2B] bg-[#9E2A2B]/10 text-[#9E2A2B]'
                  : 'border-[#E5DCC8] bg-[#FAF7F2] text-[#5C5549]'
              }`}
            >
              <Layers className="h-3.5 w-3.5" />
              <span>{upLevels < 0 ? '已溯至1世始祖' : '溯至1世友谅公'}</span>
            </button>

            <button
              type="button"
              onClick={() => setDownLevels((d) => Math.min(d + 2, 16))}
              className="rounded-lg border border-[#E5DCC8] bg-[#FAF7F2] hover:border-[#9E2A2B]/40 px-2.5 py-1.5 text-xs font-medium text-[#5C5549] cursor-pointer"
            >
              下展 (+{downLevels}代)
            </button>

            <button
              type="button"
              onClick={() => handleZoomBy(1.25)}
              title="放大"
              className="rounded-lg border border-[#E5DCC8] bg-[#FAF7F2] p-1.5 text-[#5C5549] hover:text-[#1F1C18] cursor-pointer"
            >
              <ZoomIn className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => handleZoomBy(0.8)}
              title="缩小"
              className="rounded-lg border border-[#E5DCC8] bg-[#FAF7F2] p-1.5 text-[#5C5549] hover:text-[#1F1C18] cursor-pointer"
            >
              <ZoomOut className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={centerOnFocus}
              className="inline-flex items-center gap-1 rounded-lg border border-[#E5DCC8] bg-[#FAF7F2] px-2.5 py-1.5 text-xs font-medium text-[#5C5549] hover:text-[#9E2A2B] cursor-pointer"
            >
              <Crosshair className="h-3.5 w-3.5" />
              <span>居中</span>
            </button>
          </div>
        )}
      </div>

      {/* 视图一：手机端友好的吊线列表视图 */}
      {viewMode === 'outline' ? (
        <div className="space-y-3">
          {/* 顶部直系上溯链 */}
          <div className="rounded-xl border border-[#E5DCC8] bg-[#FFFDF9] px-3 py-2.5">
            <div className="text-[11px] text-[#8A8173] mb-1.5">
              上溯先祖链（点击任意先祖切换为树起点）
            </div>
            <div className="flex items-center gap-1 overflow-x-auto no-scrollbar pb-0.5">
              {ancestors.map((anc, i) => {
                const isCurr = anc.id === focusPerson.id
                return (
                  <React.Fragment key={anc.id}>
                    <button
                      type="button"
                      onClick={() => onFocusChange(anc.id)}
                      className={`shrink-0 rounded-md px-2 py-1 text-xs transition-colors cursor-pointer ${
                        isCurr
                          ? 'bg-[#2E6F5E] text-white font-semibold'
                          : 'bg-[#FAF7F2] text-[#1F1C18] hover:bg-[#9E2A2B]/10 hover:text-[#9E2A2B]'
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

          {/* 垂直缩进吊线列表 */}
          <div className="rounded-2xl border border-[#E5DCC8] bg-[#FAF7F2]/60 p-2.5 sm:p-4">
            <div className="flex items-center justify-between px-1 mb-2.5 text-xs text-[#5C5549]">
              <span>
                {currentBranch?.menLabel} · {currentBranch?.name}
              </span>
              <span className="text-[11px] text-[#8A8173]">点击箭头展开/收起后代</span>
            </div>
            {renderOutlineNode(outlineRoot, 0)}
          </div>
        </div>
      ) : (
        /* 视图二：交互式 SVG 图形树 */
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-3 items-stretch relative">
          <div className="lg:col-span-3 relative rounded-2xl border border-[#E5DCC8] bg-[#FFFDF9] overflow-hidden h-[58vh] min-h-[380px] sm:h-[68vh]">
            <div className="absolute top-2.5 left-2.5 right-2.5 sm:right-auto z-10 rounded-lg bg-[#FAF7F2]/90 border border-[#E5DCC8] px-2.5 py-1 text-[11px] text-[#5C5549] pointer-events-none truncate">
              {currentBranch?.menLabel} · {currentBranch?.name} · 拖拽/缩放/点击节点
            </div>

            <svg ref={svgRef} className="w-full h-full touch-none cursor-grab active:cursor-grabbing">
              <g ref={gRef}>
                {links.map((lk) => {
                  const sy = lk.source.x ?? 0
                  const sx = (lk.source.y ?? 0) + 132
                  const ty = lk.target.x ?? 0
                  const tx = lk.target.y ?? 0
                  const mx = (sx + tx) / 2
                  const pathD = `M${sx},${sy} C${mx},${sy} ${mx},${ty} ${tx},${ty}`
                  return (
                    <path
                      key={`${lk.source.data.person.id}-${lk.target.data.person.id}`}
                      d={pathD}
                      fill="none"
                      stroke="#D6C9B1"
                      strokeWidth={1.6}
                    />
                  )
                })}

                {nodes.map((nd) => {
                  const p = nd.data.person
                  const x = nd.y ?? 0
                  const y = nd.x ?? 0
                  const isFocus = p.id === focusPerson.id
                  const isSelected = p.id === selectedPerson.id
                  const strokeColor = isSelected ? '#9E2A2B' : isFocus ? '#2E6F5E' : '#E5DCC8'
                  const bgColor = isSelected ? '#FDF4F4' : isFocus ? '#F2F8F6' : '#FFFDF9'

                  return (
                    <g
                      key={p.id}
                      transform={`translate(${x}, ${y - 23})`}
                      onClick={(e) => {
                        e.stopPropagation()
                        setSelectedNodeId(p.id)
                        setDrawerOpen(true)
                      }}
                      className="cursor-pointer"
                    >
                      <rect
                        width={134}
                        height={46}
                        rx={10}
                        fill={bgColor}
                        stroke={strokeColor}
                        strokeWidth={isSelected || isFocus ? 2 : 1.2}
                      />
                      <circle cx={14} cy={17} r={4} fill={p.gender === 'M' ? '#2E6F5E' : '#9E2A2B'} />
                      <text x={24} y={21} fontSize={13} fontWeight={700} fill="#1F1C18">
                        {p.name.length > 5 ? p.name.slice(0, 5) + '…' : p.name}
                      </text>
                      {p.generation !== null && (
                        <text x={125} y={20} fontSize={10} textAnchor="end" fill="#9E2A2B">
                          {p.generation}世
                        </text>
                      )}
                      <text x={12} y={37} fontSize={10} fill="#8A8173">
                        {p.spouse
                          ? p.spouse.length > 10
                            ? p.spouse.slice(0, 10) + '…'
                            : p.spouse
                          : nd.data.hiddenChildrenCount > 0
                            ? `下有 ${nd.data.hiddenChildrenCount} 后代`
                            : '点击查看详情'}
                      </text>
                      {nd.data.hiddenChildrenCount > 0 && (
                        <g transform="translate(128, 23)">
                          <circle r={8} fill="#9E2A2B" />
                          <text x={0} y={3.5} fontSize={9} textAnchor="middle" fill="#FFFFFF" fontWeight={700}>
                            +{nd.data.hiddenChildrenCount}
                          </text>
                        </g>
                      )}
                    </g>
                  )
                })}
              </g>
            </svg>
          </div>

          {/* 电脑端常驻右侧详情栏；手机端在点击节点后作为悬浮底部抽屉 */}
          <aside
            className={`${
              drawerOpen ? 'fixed inset-x-3 bottom-20 z-40 shadow-2xl lg:static lg:shadow-none' : 'hidden lg:flex'
            } rounded-2xl border border-[#E5DCC8] bg-[#FFFDF9] p-4 flex-col justify-between gap-4`}
          >
            <div className="space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2">
                  <GenderDot gender={selectedPerson.gender} />
                  <h3 className="font-serif-cn text-xl font-bold text-[#1F1C18]">
                    {selectedPerson.name}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setDrawerOpen(false)}
                  className="text-[#8A8173] hover:text-[#1F1C18] lg:hidden cursor-pointer"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="flex items-center gap-2 flex-wrap">
                <GenerationSeal
                  generation={selectedPerson.generation}
                  genChar={index.getGenerationChar(selectedPerson.generation)}
                />
                {selectedPerson.order && (
                  <span className="rounded bg-[#F3EDE2] px-2 py-0.5 text-xs text-[#5C5549]">
                    {selectedPerson.order}
                  </span>
                )}
              </div>

              <div className="rounded-xl bg-[#FAF7F2] p-3 text-xs space-y-1.5 border border-[#E5DCC8]/60">
                <div>
                  <span className="text-[#8A8173]">配偶：</span>
                  <span className="text-[#1F1C18]">{selectedPerson.spouse || '谱书未载'}</span>
                </div>
                <div className="leading-relaxed">
                  <span className="text-[#8A8173]">简介：</span>
                  <span className="text-[#1F1C18]">{selectedPerson.bio || '暂无补充简介'}</span>
                </div>
                <div className="text-[#8A8173] pt-1">
                  子女数：{selectedPerson.childrenIds.length} 人 · 树图 P{selectedPerson.treePage}
                </div>
              </div>
            </div>

            <div className="space-y-2">
              {selectedPerson.id !== focusPerson.id && (
                <button
                  type="button"
                  onClick={() => {
                    setDrawerOpen(false)
                    onFocusChange(selectedPerson.id)
                  }}
                  className="w-full rounded-xl bg-[#9E2A2B] hover:bg-[#811F20] py-2.5 text-xs font-semibold text-white transition-colors cursor-pointer"
                >
                  以「{selectedPerson.name}」为中心展开
                </button>
              )}
              <button
                type="button"
                onClick={() => onSelectPerson(selectedPerson.id)}
                className="w-full flex items-center justify-center gap-1 rounded-xl border border-[#E5DCC8] bg-[#FAF7F2] hover:border-[#9E2A2B]/50 py-2 text-xs font-medium text-[#1F1C18] cursor-pointer"
              >
                <span>进入血脉详情页</span>
                <ArrowUpRight className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => onCompareRelation(selectedPerson.id)}
                className="w-full flex items-center justify-center gap-1 rounded-xl border border-[#E5DCC8] bg-white hover:border-[#2E6F5E] py-2 text-xs font-medium text-[#5C5549] cursor-pointer"
              >
                <GitFork className="h-3.5 w-3.5" />
                <span>与我查辈分</span>
              </button>
            </div>
          </aside>
        </div>
      )}
    </div>
  )
}
