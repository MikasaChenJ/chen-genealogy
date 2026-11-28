import { useEffect, useMemo, useState } from 'react'
import { Loader2 } from 'lucide-react'
import type { AppRoute, GenealogyData, RoutePage } from './types'
import {
  clearImageCache,
  clearSavedKey,
  decryptWithPassword,
  decryptWithRawKey,
  fetchEncryptedVault,
  fromBase64Url,
  getSavedElderMode,
  getSavedKeyB64,
  getSavedMeId,
  saveElderMode,
  saveKeyB64,
  saveMeId,
} from './lib/crypto'
import { buildDataIndex } from './lib/dataIndex'
import { GatePage } from './pages/GatePage'
import { Layout } from './components/Layout'
import { IntroSplash } from './components/IntroSplash'
import { HomePage } from './pages/HomePage'
import { PersonPage } from './pages/PersonPage'
import { TreePage } from './pages/TreePage'
import { RelationPage } from './pages/RelationPage'
import { CulturePage } from './pages/CulturePage'

function parseHashRoute(): { route: AppRoute; urlKey?: string } {
  const raw = window.location.hash.replace(/^#/, '')
  if (!raw) return { route: { page: 'home' } }

  // 支持 #k=<base64url> 一键进入链接
  if (raw.startsWith('k=')) {
    return { route: { page: 'home' }, urlKey: raw.slice(2).split('&')[0] }
  }

  const [pathPart, queryPart] = raw.split('?')
  const params = new URLSearchParams(queryPart || '')
  const seg = pathPart.replace(/^\/+/, '') as RoutePage

  const validPages: RoutePage[] = ['home', 'person', 'tree', 'relation', 'culture']
  const page: RoutePage = validPages.includes(seg) ? seg : 'home'

  return {
    route: {
      page,
      personId: params.get('id') || undefined,
      branchId: params.get('branch') || undefined,
      aId: params.get('a') || undefined,
      bId: params.get('b') || undefined,
      gen: params.get('gen') ? Number(params.get('gen')) : undefined,
    },
  }
}

function writeHashRoute(route: AppRoute): void {
  const params = new URLSearchParams()
  if (route.personId) params.set('id', route.personId)
  if (route.branchId) params.set('branch', route.branchId)
  if (route.aId) params.set('a', route.aId)
  if (route.bId) params.set('b', route.bId)
  if (route.gen !== undefined) params.set('gen', String(route.gen))
  const qs = params.toString()
  window.location.hash = qs ? `/${route.page}?${qs}` : `/${route.page}`
}

const INTRO_SEEN_KEY = 'chen_intro_seen_v1'

export function App() {
  const [data, setData] = useState<GenealogyData | null>(null)
  const [rawKeyBytes, setRawKeyBytes] = useState<Uint8Array | null>(null)
  const [booting, setBooting] = useState(true)
  const [bootError, setBootError] = useState<string | null>(null)
  const [route, setRoute] = useState<AppRoute>(() => parseHashRoute().route)
  const [meId, setMeId] = useState<string | null>(() => getSavedMeId())
  const [elderMode, setElderMode] = useState<boolean>(() => getSavedElderMode())
  const [showIntro, setShowIntro] = useState<boolean>(() => {
    try {
      return sessionStorage.getItem(INTRO_SEEN_KEY) !== '1'
    } catch {
      return true
    }
  })

  const finishIntro = () => {
    try {
      sessionStorage.setItem(INTRO_SEEN_KEY, '1')
    } catch {
      // ignore
    }
    setShowIntro(false)
  }

  // 同步长辈大字模式
  useEffect(() => {
    document.documentElement.classList.toggle('elder-mode', elderMode)
    saveElderMode(elderMode)
  }, [elderMode])

  // 监听 Hash 路由变化
  useEffect(() => {
    const onHashChange = () => {
      const parsed = parseHashRoute()
      if (!parsed.urlKey) {
        setRoute(parsed.route)
      }
    }
    window.addEventListener('hashchange', onHashChange)
    return () => window.removeEventListener('hashchange', onHashChange)
  }, [])

  // 启动时尝试用 URL #k= 或 localStorage 缓存密钥自动解密
  useEffect(() => {
    let cancelled = false
    async function tryAutoUnlock() {
      const parsed = parseHashRoute()
      const candidateKey = parsed.urlKey || getSavedKeyB64()
      if (!candidateKey) {
        if (!cancelled) setBooting(false)
        return
      }
      try {
        const encBuf = await fetchEncryptedVault()
        const rawKey = fromBase64Url(candidateKey)
        const decoded = await decryptWithRawKey(encBuf, rawKey)
        if (!cancelled) {
          saveKeyB64(candidateKey)
          if (parsed.urlKey) {
            // 解锁后立即抹除地址栏里的 key 防止截屏外泄
            window.history.replaceState(null, '', '#/home')
            setRoute({ page: 'home' })
          }
          setData(decoded)
          setRawKeyBytes(rawKey)
          setBooting(false)
        }
      } catch {
        clearSavedKey()
        if (!cancelled) {
          if (parsed.urlKey) {
            setBootError('该一键链接已失效（可能密码已更新），请输入最新密码。')
          }
          setBooting(false)
        }
      }
    }
    tryAutoUnlock()
    return () => {
      cancelled = true
    }
  }, [])

  const handlePasswordUnlock = async (password: string) => {
    const encBuf = await fetchEncryptedVault()
    try {
      const { data: decoded, rawKeyB64 } = await decryptWithPassword(encBuf, password)
      saveKeyB64(rawKeyB64)
      setData(decoded)
      setRawKeyBytes(fromBase64Url(rawKeyB64))
      setBootError(null)
    } catch {
      throw new Error('密码不正确，请检查大小写与连字符后重试。')
    }
  }

  const handleLock = () => {
    clearImageCache()
    clearSavedKey()
    setData(null)
    setRawKeyBytes(null)
    setRoute({ page: 'home' })
    window.location.hash = ''
  }

  const index = useMemo(() => (data ? buildDataIndex(data) : null), [data])

  const navigate = (next: AppRoute) => {
    setRoute(next)
    writeHashRoute(next)
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior })
  }

  if (booting) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-3 bg-[#FAF7F2] text-[#5C5549]">
        <Loader2 className="h-7 w-7 animate-spin text-[#9E2A2B]" />
        <p className="text-sm font-serif-cn">正在载入族谱密卷…</p>
      </div>
    )
  }

  if (!data || !index) {
    return (
      <>
        {showIntro && <IntroSplash onFinish={finishIntro} />}
        <GatePage onUnlock={handlePasswordUnlock} initialError={bootError} />
      </>
    )
  }

  const mePerson = meId ? index.personMap.get(meId) ?? null : null
  const activePerson =
    (route.personId && index.personMap.get(route.personId)) ||
    mePerson ||
    index.data.persons[0]

  return (
    <>
      {showIntro && <IntroSplash onFinish={finishIntro} />}
      <Layout
        activePage={route.page}
        onNavigate={(page) => {
          if (page === 'tree') {
            navigate({ page: 'tree', personId: activePerson.id })
          } else if (page === 'relation') {
            navigate({ page: 'relation', aId: mePerson?.id || activePerson.id })
          } else {
            navigate({ page })
          }
        }}
        elderMode={elderMode}
        onToggleElder={() => setElderMode((v) => !v)}
        onLock={handleLock}
        bookPublishedAt={data.meta.bookPublishedAt}
        updatedAt={data.meta.updatedAt}
      >
      {route.page === 'home' && (
        <HomePage
          index={index}
          mePerson={mePerson}
          initialGenFilter={route.gen ?? null}
          onSelectPerson={(id) => navigate({ page: 'person', personId: id })}
          onOpenTree={(id) => navigate({ page: 'tree', personId: id })}
          onOpenZibei={() => navigate({ page: 'culture' })}
          onClearMe={() => {
            saveMeId(null)
            setMeId(null)
          }}
          onClearInitialGen={() => navigate({ page: 'home' })}
        />
      )}

      {route.page === 'person' && (
        <PersonPage
          index={index}
          person={activePerson}
          meId={meId}
          onSelectPerson={(id) => navigate({ page: 'person', personId: id })}
          onSetMe={(id) => {
            saveMeId(id)
            setMeId(id)
          }}
          onOpenTree={(id) => navigate({ page: 'tree', personId: id })}
          onCompareRelation={(id) =>
            navigate({
              page: 'relation',
              aId: mePerson?.id && mePerson.id !== id ? mePerson.id : id,
              bId: mePerson?.id && mePerson.id !== id ? id : undefined,
            })
          }
          onBackHome={() => navigate({ page: 'home' })}
        />
      )}

      {route.page === 'tree' && (
        <TreePage
          index={index}
          focusPersonId={activePerson.id}
          onFocusChange={(id) => navigate({ page: 'tree', personId: id })}
          onSelectPerson={(id) => navigate({ page: 'person', personId: id })}
          onCompareRelation={(id) =>
            navigate({
              page: 'relation',
              aId: mePerson?.id && mePerson.id !== id ? mePerson.id : id,
              bId: mePerson?.id && mePerson.id !== id ? id : undefined,
            })
          }
        />
      )}

      {route.page === 'relation' && (
        <RelationPage
          index={index}
          initialAId={route.aId || mePerson?.id}
          initialBId={route.bId}
          onSelectPerson={(id) => navigate({ page: 'person', personId: id })}
        />
      )}

      {route.page === 'culture' && (
        <CulturePage
          index={index}
          rawKeyBytes={rawKeyBytes}
          mePerson={mePerson}
          onSearchGeneration={(gen) => navigate({ page: 'home', gen })}
        />
      )}
    </Layout>
    </>
  )
}

export default App
