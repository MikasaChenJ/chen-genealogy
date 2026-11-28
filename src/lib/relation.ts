import type { Person } from '../types'
import type { DataIndex } from './dataIndex'

export interface PathNode {
  key: string
  name: string
  generation: number | null
  personId?: string
  note?: string
}

export interface RelationResult {
  lca: PathNode
  pathA: PathNode[] // 从 LCA 往下到 A（不含 LCA 本身，若 A 即 LCA 则为空）
  pathB: PathNode[] // 从 LCA 往下到 B
  genDiff: number | null // genA - genB，正数表示 A 辈分低于 B（晚辈），负数表示 A 辈分高于 B（长辈）
  title: string
  description: string
}

function buildFullAncestry(index: DataIndex, person: Person): PathNode[] {
  const chain = index.getAncestors(person.id)
  return chain.map((p) => {
    // 二门（日增、国兴）与（检、选、桥）共六世斡公
    if (
      (p.branchId === 'b09_rizeng_guoxing' || p.branchId === 'b10_guoan_jianxuanqiao') &&
      p.generation === 6 &&
      p.name === '斡'
    ) {
      return {
        key: 'v_6_wo',
        name: '斡',
        generation: 6,
        personId: p.id,
        note: '六世共祖',
      }
    }
    return {
      key: p.id,
      name: p.name,
      generation: p.generation,
      personId: p.id,
    }
  })
}

export function computeRelation(index: DataIndex, personA: Person, personB: Person): RelationResult {
  if (personA.id === personB.id) {
    const node: PathNode = {
      key: personA.id,
      name: personA.name,
      generation: personA.generation,
      personId: personA.id,
    }
    return {
      lca: node,
      pathA: [],
      pathB: [],
      genDiff: 0,
      title: '同一人',
      description: '所选两位为同一位族人。',
    }
  }

  const fullA = buildFullAncestry(index, personA)
  const fullB = buildFullAncestry(index, personB)

  let lcaIdx = 0
  const maxCommon = Math.min(fullA.length, fullB.length)
  for (let i = 0; i < maxCommon; i++) {
    if (fullA[i].key === fullB[i].key) {
      lcaIdx = i
    } else {
      break
    }
  }

  const lca = fullA[lcaIdx]
  const pathA = fullA.slice(lcaIdx + 1)
  const pathB = fullB.slice(lcaIdx + 1)

  const genA = personA.generation
  const genB = personB.generation
  const genDiff = genA !== null && genB !== null ? genA - genB : null

  const distA = pathA.length
  const distB = pathB.length

  let title = '同宗亲属'
  let description = ''

  if (distA === 0 && distB > 0) {
    title = distB === 1 ? '父辈（直系尊亲）' : `直系先祖（长 ${distB} 辈）`
    description = `${personA.name} 是 ${personB.name} 的第 ${distB} 代直系尊亲。`
  } else if (distB === 0 && distA > 0) {
    title = distA === 1 ? '子女（直系晚辈）' : `直系后裔（晚 ${distA} 辈）`
    description = `${personA.name} 是 ${personB.name} 的第 ${distA} 代直系后裔。`
  } else if (genDiff === 0) {
    if (distA === 1 && distB === 1) {
      title = '亲兄弟 / 亲兄妹 / 亲姐妹'
    } else if (distA === 2 && distB === 2) {
      title = '亲堂兄弟姐妹（同祖父）'
    } else if (distA === 3 && distB === 3) {
      title = '再从堂兄弟姐妹（同曾祖）'
    } else {
      title = `同辈宗亲（第 ${genA} 世）`
    }
    description = `两人同属第 ${genA} 世，共溯至「${lca.name}」，辈分平齐。`
  } else if (genDiff !== null) {
    const absDiff = Math.abs(genDiff)
    if (genDiff < 0) {
      // A 辈分高
      if (absDiff === 1 && distA === 1) {
        title = '叔伯 / 姑母（长 1 辈）'
      } else if (absDiff === 1) {
        title = `同宗长辈（长 1 辈）`
      } else if (absDiff === 2) {
        title = `同宗祖辈（长 2 辈）`
      } else {
        title = `同宗长辈（长 ${absDiff} 辈）`
      }
      description = `${personA.name}（${genA}世）比 ${personB.name}（${genB}世）长 ${absDiff} 辈，共祖「${lca.name}」。`
    } else {
      // A 辈分低
      if (absDiff === 1 && distB === 1) {
        title = '侄子 / 侄女（晚 1 辈）'
      } else if (absDiff === 1) {
        title = `同宗晚辈（晚 1 辈）`
      } else if (absDiff === 2) {
        title = `同宗孙辈（晚 2 辈）`
      } else {
        title = `同宗晚辈（晚 ${absDiff} 辈）`
      }
      description = `${personA.name}（${genA}世）比 ${personB.name}（${genB}世）晚 ${absDiff} 辈，共祖「${lca.name}」。`
    }
  } else {
    description = `两人共祖「${lca.name}」。`
  }

  return {
    lca,
    pathA,
    pathB,
    genDiff,
    title,
    description,
  }
}
