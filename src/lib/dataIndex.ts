import type { Branch, GenealogyData, Person } from '../types'
import { normalizeSearchText, stripChenSurname } from './chinese'

export interface SearchFilters {
  query?: string
  men?: string
  branchId?: string
  minGen?: number | null
  maxGen?: number | null
}

export interface DataIndex {
  data: GenealogyData
  personMap: Map<string, Person>
  branchMap: Map<string, Branch>
  menList: { men: string; menLabel: string; branches: Branch[]; totalCount: number }[]
  getGenerationChar: (gen: number | null) => string
  getAncestors: (personId: string) => Person[]
  getSiblings: (personId: string) => Person[]
  searchPersons: (filters: SearchFilters, limit?: number) => { items: Person[]; total: number }
}

const MEN_ORDER = ['一门', '二门', '三门', '四门']

export function buildDataIndex(data: GenealogyData): DataIndex {
  const personMap = new Map<string, Person>()
  for (const p of data.persons) {
    personMap.set(p.id, p)
  }

  const branchMap = new Map<string, Branch>()
  for (const b of data.branches) {
    branchMap.set(b.id, b)
  }

  const menGrouped = new Map<string, { men: string; menLabel: string; branches: Branch[]; totalCount: number }>()
  for (const b of data.branches) {
    if (!MEN_ORDER.includes(b.men)) continue
    const existing = menGrouped.get(b.men)
    if (existing) {
      existing.branches.push(b)
      existing.totalCount += b.parsedCount
    } else {
      menGrouped.set(b.men, {
        men: b.men,
        menLabel: b.menLabel,
        branches: [b],
        totalCount: b.parsedCount,
      })
    }
  }

  const menList = Array.from(menGrouped.values()).sort(
    (a, b) => MEN_ORDER.indexOf(a.men) - MEN_ORDER.indexOf(b.men)
  )

  const getGenerationChar = (gen: number | null): string => {
    if (gen === null) return ''
    const idx = gen - data.meta.generationStart
    if (idx >= 0 && idx < data.meta.generationChars.length) {
      return data.meta.generationChars[idx]
    }
    return ''
  }

  const getAncestors = (personId: string): Person[] => {
    const chain: Person[] = []
    let curr = personMap.get(personId)
    const visited = new Set<string>()
    while (curr && !visited.has(curr.id)) {
      visited.add(curr.id)
      chain.unshift(curr)
      curr = curr.parentId ? personMap.get(curr.parentId) : undefined
    }
    return chain
  }

  const getSiblings = (personId: string): Person[] => {
    const p = personMap.get(personId)
    if (!p || !p.parentId) return []
    const parent = personMap.get(p.parentId)
    if (!parent) return []
    return parent.childrenIds
      .map((cid) => personMap.get(cid))
      .filter((x): x is Person => Boolean(x))
  }

  // 预计算归一化文本加快搜索速度
  const normCache = new Map<string, { name: string; spouse: string; bio: string }>()
  for (const p of data.persons) {
    normCache.set(p.id, {
      name: normalizeSearchText(p.name),
      spouse: normalizeSearchText(p.spouse),
      bio: normalizeSearchText(p.bio),
    })
  }

  const searchPersons = (filters: SearchFilters, limit = 120) => {
    const rawQ = (filters.query ?? '').trim()
    const qFull = normalizeSearchText(rawQ)
    const qNoChen = stripChenSurname(rawQ)

    const exactMatches: Person[] = []
    const nameMatches: Person[] = []
    const otherMatches: Person[] = []

    for (const p of data.persons) {
      if (filters.branchId && p.branchId !== filters.branchId) continue
      if (filters.men) {
        const br = branchMap.get(p.branchId)
        if (!br || br.men !== filters.men) continue
      }
      if (filters.minGen != null && (p.generation === null || p.generation < filters.minGen)) continue
      if (filters.maxGen != null && (p.generation === null || p.generation > filters.maxGen)) continue

      if (!qFull) {
        nameMatches.push(p)
        continue
      }

      const cached = normCache.get(p.id)!
      if (cached.name === qFull || (qNoChen && cached.name === qNoChen)) {
        exactMatches.push(p)
      } else if (cached.name.includes(qFull) || (qNoChen && cached.name.includes(qNoChen))) {
        nameMatches.push(p)
      } else if (
        cached.spouse.includes(qFull) ||
        (qNoChen && cached.spouse.includes(qNoChen)) ||
        cached.bio.includes(qFull)
      ) {
        otherMatches.push(p)
      }
    }

    const merged = [...exactMatches, ...nameMatches, ...otherMatches]
    return {
      items: merged.slice(0, limit),
      total: merged.length,
    }
  }

  return {
    data,
    personMap,
    branchMap,
    menList,
    getGenerationChar,
    getAncestors,
    getSiblings,
    searchPersons,
  }
}
