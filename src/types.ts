export interface Branch {
  id: string
  men: string
  menLabel: string
  name: string
  volNum: number
  treePages: [number, number]
  tablePages: [number, number]
  expectedCount: number
  parsedCount: number
  minGen: number
  maxGen: number
  rootId: string | null
  upstreamAncestor: string
}

export interface Person {
  id: string
  branchId: string
  name: string
  gender: 'M' | 'F'
  spouse: string
  parentId: string | null
  childrenIds: string[]
  depth: number
  generation: number | null
  order: string
  bio: string
  treePage: number
  tablePage: number | null
}

export interface Article {
  id: string
  title: string
  category: string
  pages: string
  content: string
}

export interface GalleryItem {
  id: string
  title: string
  category: string
  source: string
}

export interface GenealogyMeta {
  title: string
  totalPersons: number
  generationChars: string[]
  generationStart: number
  bookPublishedAt?: string
  updatedAt?: string
}

export interface GenealogyData {
  meta: GenealogyMeta
  branches: Branch[]
  persons: Person[]
  articles: Article[]
  gallery?: GalleryItem[]
}

export type RoutePage = 'home' | 'person' | 'tree' | 'relation' | 'culture'

export interface AppRoute {
  page: RoutePage
  personId?: string
  branchId?: string
  aId?: string
  bId?: string
  gen?: number
  articleId?: string
}
