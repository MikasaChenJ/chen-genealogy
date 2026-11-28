import React, { useEffect, useMemo, useState } from 'react'
import {
  BookOpen,
  ScrollText,
  Image as ImageIcon,
  X,
  ChevronLeft,
  ChevronRight,
  ZoomIn,
  ZoomOut,
  LayoutGrid,
  TableProperties,
  Search,
  UserCheck,
} from 'lucide-react'
import type { DataIndex } from '../lib/dataIndex'
import type { GalleryItem, Person } from '../types'
import { fetchAndDecryptImage } from '../lib/crypto'

interface CulturePageProps {
  index: DataIndex
  rawKeyBytes: Uint8Array | null
  mePerson: Person | null
  onSearchGeneration: (gen: number) => void
}

const ZIBEI_NOTES = [
  {
    phrase: '坤、锡、波、枝、爦，莹、鈊、溯、本、燃',
    desc: '三世福贵公为“坤”字，依次传至十二世“燃”字。',
  },
  {
    phrase: '天、地、开、辟、后，洪、荒、御、世、始',
    desc: '十三世至二十二世字辈：自天地开辟、远古洪荒御世起始。',
  },
  {
    phrase: '三、皇、传、五、帝，夏、后、殷、周、继',
    desc: '二十三世至三十二世字辈：承三皇五帝、夏商周三代正统文脉。',
  },
  {
    phrase: '晋、迁、东、都、偃，缑、邙、伊、洛、长',
    desc: '三十三世至四十二世字辈：记我族由山西洪洞迁居洛阳偃师，在缑山、邙岭、伊河、洛河两岸繁衍绵长。',
  },
  {
    phrase: '颍、川、重、复、兴，嵩、岳、照、淮、阳',
    desc: '四十三世至五十二世字辈：颍川为陈姓发祥地，中岳嵩山照耀淮阳故土，寓族人重振复兴。',
  },
]

interface GenRow {
  gen: number
  oldGen: number | null
  char: string
  note: string
  count: number
}

interface DecryptedThumbProps {
  item: GalleryItem
  rawKeyBytes: Uint8Array | null
  onClick: () => void
}

const DecryptedGalleryCard: React.FC<DecryptedThumbProps> = ({ item, rawKeyBytes, onClick }) => {
  const [src, setSrc] = useState<string | null>(null)
  const [err, setErr] = useState(false)

  useEffect(() => {
    let cancelled = false
    if (!rawKeyBytes) return
    fetchAndDecryptImage(item.id, rawKeyBytes)
      .then((url) => {
        if (!cancelled) setSrc(url)
      })
      .catch(() => {
        if (!cancelled) setErr(true)
      })
    return () => {
      cancelled = true
    }
  }, [item.id, rawKeyBytes])

  return (
    <button
      type="button"
      onClick={onClick}
      className="group text-left rounded-2xl border border-[#E5DCC8] bg-[#FFFDF9] overflow-hidden hover:border-[#9E2A2B]/50 hover:shadow-sm transition-all cursor-pointer flex flex-col"
    >
      <div className="aspect-[3/4] w-full bg-[#F3EDE2] relative overflow-hidden flex items-center justify-center">
        {src ? (
          <img
            src={src}
            alt={item.title}
            loading="lazy"
            className="w-full h-full object-contain bg-white group-hover:scale-[1.02] transition-transform duration-200"
          />
        ) : err ? (
          <span className="text-xs text-[#8A8173]">图片加载失败</span>
        ) : (
          <div className="flex flex-col items-center gap-1.5 text-xs text-[#8A8173]">
            <ImageIcon className="h-6 w-6 opacity-50 animate-pulse" />
            <span>解密加载中…</span>
          </div>
        )}
      </div>
      <div className="p-3 border-t border-[#E5DCC8]/60">
        <div className="font-serif-cn text-sm font-bold text-[#1F1C18] truncate group-hover:text-[#9E2A2B]">
          {item.title}
        </div>
        <div className="mt-0.5 text-[11px] text-[#8A8173]">
          {item.category} · {item.source}
        </div>
      </div>
    </button>
  )
}

export const CulturePage: React.FC<CulturePageProps> = ({
  index,
  rawKeyBytes,
  mePerson,
  onSearchGeneration,
}) => {
  const [tab, setTab] = useState<'zibei' | 'articles' | 'gallery'>('zibei')
  const [zibeiView, setZibeiView] = useState<'matrix' | 'table'>('matrix')
  const [zibeiQuery, setZibeiQuery] = useState('')
  const [activeArtId, setActiveArtId] = useState<string>(index.data.articles[0]?.id ?? '')
  const [lightboxIdx, setLightboxIdx] = useState<number | null>(null)
  const [lightboxSrc, setLightboxSrc] = useState<string | null>(null)
  const [zoomed, setZoomed] = useState(false)

  const gallery = index.data.gallery ?? []
  const activeArticle =
    index.data.articles.find((a) => a.id === activeArtId) ?? index.data.articles[0]

  const genChars = index.data.meta.generationChars
  const startGen = index.data.meta.generationStart

  // 统计每个世代的实际入谱人数
  const genCountMap = useMemo(() => {
    const map = new Map<number, number>()
    for (const p of index.data.persons) {
      if (p.generation !== null) {
        map.set(p.generation, (map.get(p.generation) ?? 0) + 1)
      }
    }
    return map
  }, [index])

  // 构建 1-52 世完整世次字辈表
  const allGenerations = useMemo<GenRow[]>(() => {
    const rows: GenRow[] = [
      {
        gen: 1,
        oldGen: null,
        char: '友谅',
        note: '大汉王陈友谅公（一世始祖）',
        count: genCountMap.get(1) ?? 0,
      },
      {
        gen: 2,
        oldGen: null,
        char: '伯能',
        note: '始迁祖伯能公（山西洪洞东迁）',
        count: genCountMap.get(2) ?? 0,
      },
    ]
    genChars.forEach((ch, idx) => {
      const g = startGen + idx
      const oldG = g - 2
      let note = `福贵公起第 ${idx + 1} 字辈`
      if (g === 3) note = '福贵公（偃师立祖 · 五十字辈首位）'
      else if (g === 4) note = '四门始祖（刚强/纪法/友宏/胜振）'
      else if (g === 5) note = '五世祖（敖慧/敖哲/敖勇/敖峰）'
      rows.push({
        gen: g,
        oldGen: oldG,
        char: ch,
        note,
        count: genCountMap.get(g) ?? 0,
      })
    })
    return rows
  }, [genChars, startGen, genCountMap])

  const filteredGenerations = useMemo(() => {
    const kw = zibeiQuery.trim()
    if (!kw) return allGenerations
    return allGenerations.filter(
      (r) =>
        String(r.gen).includes(kw) ||
        (r.oldGen !== null && String(r.oldGen).includes(kw)) ||
        r.char.includes(kw) ||
        r.note.includes(kw)
    )
  }, [allGenerations, zibeiQuery])

  // 按 5 字一组切分五十个字辈成诗
  const zibeiGroups = useMemo(() => {
    const groups: { title: string; items: { gen: number; char: string; count: number }[] }[] = []
    for (let i = 0; i < genChars.length; i += 5) {
      const slice = genChars.slice(i, i + 5).map((ch, j) => {
        const g = startGen + i + j
        return { gen: g, char: ch, count: genCountMap.get(g) ?? 0 }
      })
      groups.push({
        title: `第 ${startGen + i}–${startGen + i + slice.length - 1} 世`,
        items: slice,
      })
    }
    return groups
  }, [genChars, startGen, genCountMap])

  useEffect(() => {
    if (lightboxIdx === null || !gallery[lightboxIdx] || !rawKeyBytes) {
      setLightboxSrc(null)
      return
    }
    let cancelled = false
    setZoomed(false)
    fetchAndDecryptImage(gallery[lightboxIdx].id, rawKeyBytes).then((url) => {
      if (!cancelled) setLightboxSrc(url)
    })
    return () => {
      cancelled = true
    }
  }, [lightboxIdx, gallery, rawKeyBytes])

  useEffect(() => {
    if (lightboxIdx === null) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightboxIdx(null)
      else if (e.key === 'ArrowLeft') setLightboxIdx((i) => (i !== null && i > 0 ? i - 1 : i))
      else if (e.key === 'ArrowRight')
        setLightboxIdx((i) => (i !== null && i < gallery.length - 1 ? i + 1 : i))
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [lightboxIdx, gallery.length])

  const docImages = gallery.filter((g) => g.category === '资料图片')
  const chartImages = gallery.filter((g) => g.category === '源流总图')

  const myGen = mePerson?.generation ?? null

  return (
    <div className="space-y-4">
      {/* 顶部切换 */}
      <div className="flex flex-wrap items-center gap-2 border-b border-[#E5DCC8] pb-3">
        <button
          type="button"
          onClick={() => setTab('zibei')}
          className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-sm font-semibold transition-colors cursor-pointer ${
            tab === 'zibei'
              ? 'bg-[#9E2A2B] text-white'
              : 'bg-[#FFFDF9] border border-[#E5DCC8] text-[#5C5549] hover:text-[#1F1C18]'
          }`}
        >
          <ScrollText className="h-4 w-4" />
          <span>全世代字辈（1–52世）</span>
        </button>
        <button
          type="button"
          onClick={() => setTab('articles')}
          className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-sm font-semibold transition-colors cursor-pointer ${
            tab === 'articles'
              ? 'bg-[#9E2A2B] text-white'
              : 'bg-[#FFFDF9] border border-[#E5DCC8] text-[#5C5549] hover:text-[#1F1C18]'
          }`}
        >
          <BookOpen className="h-4 w-4" />
          <span>文史典籍（{index.data.articles.length}篇）</span>
        </button>
        {gallery.length > 0 && (
          <button
            type="button"
            onClick={() => setTab('gallery')}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-sm font-semibold transition-colors cursor-pointer ${
              tab === 'gallery'
                ? 'bg-[#9E2A2B] text-white'
                : 'bg-[#FFFDF9] border border-[#E5DCC8] text-[#5C5549] hover:text-[#1F1C18]'
            }`}
          >
            <ImageIcon className="h-4 w-4" />
            <span>宗族图录（{gallery.length}张）</span>
          </button>
        )}
      </div>

      {tab === 'zibei' && (
        <div className="space-y-4">
          {/* 当前我的辈分摘要卡（已设为我时展示） */}
          {mePerson && myGen !== null && (
            <div className="rounded-2xl border border-[#2E6F5E]/35 bg-gradient-to-r from-[#2E6F5E]/8 to-[#FFFDF9] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#2E6F5E] text-white">
                  <UserCheck className="h-4.5 w-4.5" />
                </div>
                <div>
                  <div className="text-xs text-[#2E6F5E] font-medium">
                    您的辈分定位 · 陈{mePerson.name}
                  </div>
                  <div className="text-sm font-bold text-[#1F1C18]">
                    第 {myGen} 世「{index.getGenerationChar(myGen) || '—'}」字辈
                    {myGen >= 3 && (
                      <span className="ml-2 text-xs font-normal text-[#5C5549]">
                        （老谱第 {myGen - 2} 世）
                      </span>
                    )}
                  </div>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2 text-xs text-[#5C5549]">
                {myGen > 3 && (
                  <span className="rounded-lg bg-white border border-[#E5DCC8] px-2.5 py-1">
                    父辈：{myGen - 1}世「{index.getGenerationChar(myGen - 1)}」
                  </span>
                )}
                <span className="rounded-lg bg-white border border-[#E5DCC8] px-2.5 py-1">
                  子辈：{myGen + 1}世「{index.getGenerationChar(myGen + 1)}」
                </span>
                <span className="rounded-lg bg-white border border-[#E5DCC8] px-2.5 py-1">
                  孙辈：{myGen + 2}世「{index.getGenerationChar(myGen + 2)}」
                </span>
              </div>
            </div>
          )}

          {/* 主面板：视图切换 + 搜索定位 */}
          <div className="rounded-2xl border border-[#E5DCC8] bg-[#FFFDF9] p-4 sm:p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="font-serif-cn text-xl font-bold text-[#1F1C18]">
                  全世代字辈总览（1世 — 52世）
                </h2>
                <p className="text-xs text-[#8A8173] mt-0.5">
                  合谱以汉王友谅公为一世、伯能公为二世、福贵公为三世（“坤”字辈起，与老谱相差两世）。点击任意世代可查看该辈所有族人。
                </p>
              </div>

              <div className="inline-flex self-start rounded-lg border border-[#E5DCC8] bg-[#FAF7F2] p-0.5 shrink-0">
                <button
                  type="button"
                  onClick={() => setZibeiView('matrix')}
                  className={`inline-flex items-center gap-1 rounded-md px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                    zibeiView === 'matrix'
                      ? 'bg-[#9E2A2B] text-white'
                      : 'text-[#5C5549] hover:text-[#1F1C18]'
                  }`}
                >
                  <LayoutGrid className="h-3.5 w-3.5" />
                  <span>诗句矩阵</span>
                </button>
                <button
                  type="button"
                  onClick={() => setZibeiView('table')}
                  className={`inline-flex items-center gap-1 rounded-md px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                    zibeiView === 'table'
                      ? 'bg-[#9E2A2B] text-white'
                      : 'text-[#5C5549] hover:text-[#1F1C18]'
                  }`}
                >
                  <TableProperties className="h-3.5 w-3.5" />
                  <span>全世代对照表</span>
                </button>
              </div>
            </div>

            {zibeiView === 'matrix' ? (
              <div className="space-y-4">
                {/* 1-2 世上源始祖卡片 */}
                <div className="grid grid-cols-2 gap-2.5">
                  {allGenerations.slice(0, 2).map((row) => {
                    const isMe = myGen === row.gen
                    return (
                      <button
                        key={row.gen}
                        type="button"
                        onClick={() => onSearchGeneration(row.gen)}
                        className={`rounded-xl border p-3 text-left transition-all cursor-pointer flex items-center justify-between gap-2 ${
                          isMe
                            ? 'border-[#2E6F5E] bg-[#F2F8F6]'
                            : 'border-[#9E2A2B]/30 bg-[#FAF7F2] hover:border-[#9E2A2B]'
                        }`}
                      >
                        <div>
                          <div className="text-[11px] font-medium text-[#9E2A2B]">
                            第 {row.gen} 世 · {row.gen === 1 ? '一世始祖' : '始迁祖'}
                          </div>
                          <div className="font-serif-cn text-base sm:text-lg font-bold text-[#1F1C18]">
                            {row.char}公
                          </div>
                        </div>
                        <span className="rounded-md bg-white border border-[#E5DCC8] px-2 py-0.5 text-[11px] text-[#5C5549] shrink-0">
                          {row.count} 人
                        </span>
                      </button>
                    )
                  })}
                </div>

                {/* 五十字辈：十组五言诗句矩阵 */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {zibeiGroups.map((grp) => (
                    <div
                      key={grp.title}
                      className="rounded-xl border border-[#E5DCC8]/80 bg-[#FAF7F2]/50 p-2.5 space-y-2"
                    >
                      <div className="flex items-center justify-between px-1">
                        <span className="text-[11px] font-medium text-[#8A8173]">{grp.title}</span>
                        <span className="text-[10px] text-[#8A8173]">
                          老谱 {grp.items[0].gen - 2}–{grp.items[grp.items.length - 1].gen - 2} 世
                        </span>
                      </div>
                      <div className="grid grid-cols-5 gap-1.5">
                        {grp.items.map((item) => {
                          const isMe = myGen === item.gen
                          const hasData = item.count > 0
                          return (
                            <button
                              key={item.gen}
                              type="button"
                              onClick={() => onSearchGeneration(item.gen)}
                              className={`relative rounded-xl border p-2 text-center transition-all cursor-pointer ${
                                isMe
                                  ? 'border-[#2E6F5E] bg-[#2E6F5E] text-white shadow-xs'
                                  : hasData
                                    ? 'border-[#E5DCC8] bg-white hover:border-[#9E2A2B] hover:bg-[#9E2A2B]/5'
                                    : 'border-[#E5DCC8]/60 bg-[#FAF7F2]/60 opacity-75 hover:opacity-100'
                              }`}
                            >
                              <div
                                className={`text-[10px] ${
                                  isMe ? 'text-white/85' : 'text-[#8A8173]'
                                }`}
                              >
                                {item.gen}世
                              </div>
                              <div
                                className={`font-serif-cn text-lg font-bold mt-0.5 ${
                                  isMe ? 'text-white' : 'text-[#1F1C18]'
                                }`}
                              >
                                {item.char}
                              </div>
                              <div
                                className={`text-[10px] mt-0.5 ${
                                  isMe
                                    ? 'text-white/90 font-semibold'
                                    : hasData
                                      ? 'text-[#9E2A2B]'
                                      : 'text-[#8A8173]/60'
                                }`}
                              >
                                {isMe ? '我在这' : hasData ? `${item.count}人` : '续传'}
                              </div>
                            </button>
                          )
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              /* 全世代对照表视图（1-52世，含新老谱对照和快速搜索） */
              <div className="space-y-3">
                <div className="relative">
                  <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#8A8173]" />
                  <input
                    type="text"
                    value={zibeiQuery}
                    onChange={(e) => setZibeiQuery(e.target.value)}
                    placeholder="输入世代数字（如 21）或字辈汉字（如 世、爦、鈊）快速定位…"
                    className="w-full rounded-xl border border-[#E5DCC8] bg-[#FAF7F2] pl-9 pr-3 py-2 text-sm text-[#1F1C18] placeholder:text-[#8A8173] focus:border-[#9E2A2B] focus:bg-white focus:outline-none"
                  />
                </div>

                <div className="overflow-x-auto rounded-xl border border-[#E5DCC8]">
                  <table className="w-full text-left border-collapse text-xs sm:text-sm">
                    <thead>
                      <tr className="bg-[#FAF7F2] border-b border-[#E5DCC8] text-[#5C5549]">
                        <th className="py-2.5 px-3 font-semibold">新谱世次</th>
                        <th className="py-2.5 px-3 font-semibold">老谱世次</th>
                        <th className="py-2.5 px-3 font-semibold">字辈</th>
                        <th className="py-2.5 px-3 font-semibold hidden sm:table-cell">说明</th>
                        <th className="py-2.5 px-3 font-semibold text-right">入谱人数</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E5DCC8]/60">
                      {filteredGenerations.map((row) => {
                        const isMe = myGen === row.gen
                        return (
                          <tr
                            key={row.gen}
                            onClick={() => onSearchGeneration(row.gen)}
                            className={`transition-colors cursor-pointer ${
                              isMe
                                ? 'bg-[#2E6F5E]/10 font-semibold'
                                : 'hover:bg-[#FAF7F2]'
                            }`}
                          >
                            <td className="py-2.5 px-3 text-[#1F1C18]">
                              第 {row.gen} 世
                              {isMe && (
                                <span className="ml-1.5 rounded bg-[#2E6F5E] px-1.5 py-0.5 text-[10px] text-white">
                                  我
                                </span>
                              )}
                            </td>
                            <td className="py-2.5 px-3 text-[#5C5549]">
                              {row.oldGen !== null ? `第 ${row.oldGen} 世` : '—'}
                            </td>
                            <td className="py-2.5 px-3 font-serif-cn text-base font-bold text-[#9E2A2B]">
                              {row.char}
                            </td>
                            <td className="py-2.5 px-3 text-xs text-[#8A8173] hidden sm:table-cell">
                              {row.note}
                            </td>
                            <td className="py-2.5 px-3 text-right">
                              {row.count > 0 ? (
                                <span className="text-[#9E2A2B] font-medium">
                                  {row.count.toLocaleString()} 人 →
                                </span>
                              ) : (
                                <span className="text-[#8A8173]/70">待续</span>
                              )}
                            </td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>

          <div className="rounded-2xl border border-[#E5DCC8] bg-[#FFFDF9] p-4 sm:p-6 space-y-3">
            <h3 className="font-serif-cn text-base font-bold text-[#1F1C18]">辈序注释</h3>
            <div className="space-y-2.5">
              {ZIBEI_NOTES.map((item) => (
                <div key={item.phrase} className="rounded-xl bg-[#FAF7F2] p-3.5 border border-[#E5DCC8]/60">
                  <div className="font-serif-cn text-sm font-bold text-[#9E2A2B]">{item.phrase}</div>
                  <div className="mt-1 text-xs sm:text-sm text-[#5C5549] leading-relaxed">{item.desc}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {tab === 'articles' && (
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-4 items-start">
          {/* 手机端下拉选篇 */}
          <div className="lg:hidden">
            <select
              value={activeArticle?.id ?? ''}
              onChange={(e) => setActiveArtId(e.target.value)}
              className="w-full rounded-xl border border-[#E5DCC8] bg-[#FFFDF9] px-3.5 py-2.5 text-sm font-medium text-[#1F1C18]"
            >
              {index.data.articles.map((art) => (
                <option key={art.id} value={art.id}>
                  [{art.category}] {art.title}（{art.pages}）
                </option>
              ))}
            </select>
          </div>

          {/* 电脑端左侧目录 */}
          <aside className="hidden lg:block rounded-2xl border border-[#E5DCC8] bg-[#FFFDF9] p-3 space-y-1 sticky top-20 max-h-[75vh] overflow-y-auto">
            <div className="px-2 py-1.5 text-xs font-semibold text-[#8A8173]">卷三（一册）文史篇目录</div>
            {index.data.articles.map((art) => {
              const active = art.id === activeArticle?.id
              return (
                <button
                  key={art.id}
                  type="button"
                  onClick={() => setActiveArtId(art.id)}
                  className={`w-full text-left rounded-xl px-3 py-2 text-xs transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#9E2A2B]/10 text-[#9E2A2B] font-semibold'
                      : 'text-[#5C5549] hover:bg-[#FAF7F2] hover:text-[#1F1C18]'
                  }`}
                >
                  <div className="truncate">{art.title}</div>
                  <div className="text-[10px] opacity-70 mt-0.5">{art.category} · {art.pages}</div>
                </button>
              )
            })}
          </aside>

          {/* 正文阅读区 */}
          {activeArticle && (
            <article className="lg:col-span-3 rounded-2xl border border-[#E5DCC8] bg-[#FFFDF9] p-5 sm:p-8 space-y-4">
              <div className="border-b border-[#E5DCC8] pb-4">
                <span className="inline-block rounded-md bg-[#9E2A2B]/10 px-2 py-0.5 text-xs font-medium text-[#9E2A2B] mb-2">
                  {activeArticle.category} · {activeArticle.pages}
                </span>
                <h2 className="font-serif-cn text-xl sm:text-2xl font-bold text-[#1F1C18]">
                  {activeArticle.title}
                </h2>
              </div>

              <div className="space-y-3 text-sm sm:text-base leading-loose text-[#1F1C18]/90 whitespace-pre-line font-serif-cn">
                {activeArticle.content}
              </div>
            </article>
          )}
        </div>
      )}

      {tab === 'gallery' && (
        <div className="space-y-6">
          <div className="rounded-xl border border-[#E5DCC8] bg-[#FFFDF9] px-4 py-3 text-xs text-[#5C5549]">
            原书珍贵影像与世系总图均经 AES-256 加密存储，点击任意图片可全屏放大查阅。
          </div>

          <section className="space-y-3">
            <div className="flex items-center gap-2">
              <span className="h-4 w-1 rounded-full bg-[#9E2A2B]" />
              <h2 className="font-serif-cn text-base font-bold text-[#1F1C18]">
                卷首资料图片（{docImages.length} 张）
              </h2>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
              {docImages.map((item) => {
                const idx = gallery.findIndex((g) => g.id === item.id)
                return (
                  <DecryptedGalleryCard
                    key={item.id}
                    item={item}
                    rawKeyBytes={rawKeyBytes}
                    onClick={() => setLightboxIdx(idx)}
                  />
                )
              })}
            </div>
          </section>

          <section className="space-y-3">
            <div className="flex items-center gap-2">
              <span className="h-4 w-1 rounded-full bg-[#2E6F5E]" />
              <h2 className="font-serif-cn text-base font-bold text-[#1F1C18]">
                源流分布与总世系图（{chartImages.length} 张）
              </h2>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
              {chartImages.map((item) => {
                const idx = gallery.findIndex((g) => g.id === item.id)
                return (
                  <DecryptedGalleryCard
                    key={item.id}
                    item={item}
                    rawKeyBytes={rawKeyBytes}
                    onClick={() => setLightboxIdx(idx)}
                  />
                )
              })}
            </div>
          </section>
        </div>
      )}

      {/* 全屏高清灯箱 */}
      {lightboxIdx !== null && gallery[lightboxIdx] && (
        <div
          className="fixed inset-0 z-50 bg-black/85 flex flex-col justify-between p-3 sm:p-5"
          onClick={() => setLightboxIdx(null)}
        >
          <div
            className="flex items-center justify-between text-white gap-3"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="min-w-0">
              <div className="font-serif-cn text-base sm:text-lg font-bold truncate">
                {gallery[lightboxIdx].title}
              </div>
              <div className="text-xs text-white/70">
                {gallery[lightboxIdx].category} · {gallery[lightboxIdx].source} ({lightboxIdx + 1}/{gallery.length})
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setZoomed((z) => !z)}
                className="rounded-lg bg-white/15 hover:bg-white/25 p-2 text-white cursor-pointer"
                title={zoomed ? '还原大小' : '放大查看'}
              >
                {zoomed ? <ZoomOut className="h-4 w-4" /> : <ZoomIn className="h-4 w-4" />}
              </button>
              <button
                type="button"
                onClick={() => setLightboxIdx(null)}
                className="rounded-lg bg-white/15 hover:bg-white/25 p-2 text-white cursor-pointer"
                title="关闭"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
          </div>

          <div
            className="flex-1 my-3 overflow-auto flex items-center justify-center relative"
            onClick={(e) => e.stopPropagation()}
          >
            {lightboxSrc ? (
              <img
                src={lightboxSrc}
                alt={gallery[lightboxIdx].title}
                onClick={() => setZoomed((z) => !z)}
                className={`rounded-lg shadow-xl bg-white transition-all cursor-zoom-in ${
                  zoomed ? 'max-w-none w-[160vw] sm:w-[1100px] cursor-zoom-out' : 'max-h-[75vh] max-w-full object-contain'
                }`}
              />
            ) : (
              <div className="text-white/80 text-sm">正在解密高清原图…</div>
            )}
          </div>

          <div
            className="flex items-center justify-center gap-4"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              disabled={lightboxIdx <= 0}
              onClick={() => setLightboxIdx((i) => (i !== null && i > 0 ? i - 1 : i))}
              className="inline-flex items-center gap-1 rounded-xl bg-white/15 hover:bg-white/25 disabled:opacity-35 px-4 py-2 text-xs sm:text-sm text-white cursor-pointer"
            >
              <ChevronLeft className="h-4 w-4" />
              <span>上一张</span>
            </button>
            <button
              type="button"
              disabled={lightboxIdx >= gallery.length - 1}
              onClick={() => setLightboxIdx((i) => (i !== null && i < gallery.length - 1 ? i + 1 : i))}
              className="inline-flex items-center gap-1 rounded-xl bg-white/15 hover:bg-white/25 disabled:opacity-35 px-4 py-2 text-xs sm:text-sm text-white cursor-pointer"
            >
              <span>下一张</span>
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
