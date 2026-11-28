import React from 'react'
import { Search, Network, GitFork, BookOpen, Lock, Type } from 'lucide-react'
import type { RoutePage } from '../types'

interface LayoutProps {
  activePage: RoutePage
  onNavigate: (page: RoutePage) => void
  elderMode: boolean
  onToggleElder: () => void
  onLock: () => void
  bookPublishedAt?: string
  updatedAt?: string
  children: React.ReactNode
}

const NAV_ITEMS: { page: RoutePage; label: string; shortLabel: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { page: 'home', label: '首页查谱', shortLabel: '查谱', icon: Search },
  { page: 'tree', label: '世系图谱', shortLabel: '世系', icon: Network },
  { page: 'relation', label: '查辈分', shortLabel: '辈分', icon: GitFork },
  { page: 'culture', label: '文史字辈', shortLabel: '文史', icon: BookOpen },
]

export const Layout: React.FC<LayoutProps> = ({
  activePage,
  onNavigate,
  elderMode,
  onToggleElder,
  onLock,
  bookPublishedAt,
  updatedAt,
  children,
}) => {
  const isNavActive = (itemPage: RoutePage) => {
    if (activePage === 'person' && itemPage === 'home') return true
    return activePage === itemPage
  }

  return (
    <div className="min-h-screen flex flex-col">
      {/* 顶部栏 */}
      <header className="sticky top-0 z-30 border-b border-[#E5DCC8] bg-[#FFFDF9]/95 backdrop-blur-sm">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4">
          <button
            type="button"
            onClick={() => onNavigate('home')}
            className="flex items-center gap-2.5 text-left cursor-pointer group"
          >
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded border-2 border-[#9E2A2B] bg-[#9E2A2B] font-serif-cn text-base font-bold text-[#FFFDF9]">
              陈
            </span>
            <div className="leading-tight">
              <div className="font-serif-cn text-base font-bold tracking-wide text-[#1F1C18] group-hover:text-[#9E2A2B] transition-colors">
                冀鲁豫陈氏族谱
              </div>
              <div className="text-[11px] text-[#8A8173] hidden sm:block">
                江州义门 · 汉王友谅裔 · 卷三（福贵公支）
              </div>
            </div>
          </button>

          {/* 电脑端导航 */}
          <nav className="hidden md:flex items-center gap-1">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon
              const active = isNavActive(item.page)
              return (
                <button
                  key={item.page}
                  type="button"
                  onClick={() => onNavigate(item.page)}
                  className={`flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-sm font-medium transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#9E2A2B]/10 text-[#9E2A2B]'
                      : 'text-[#5C5549] hover:bg-[#F3EDE2] hover:text-[#1F1C18]'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  <span>{item.label}</span>
                </button>
              )
            })}
          </nav>

          {/* 右侧工具：长辈大字 + 退出锁定 */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onToggleElder}
              title="切换长辈大字模式"
              className={`flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                elderMode
                  ? 'border-[#2E6F5E] bg-[#2E6F5E] text-white'
                  : 'border-[#E5DCC8] bg-[#FAF7F2] text-[#5C5549] hover:border-[#2E6F5E]/50'
              }`}
            >
              <Type className="h-3.5 w-3.5" />
              <span>{elderMode ? '大字中' : '大字'}</span>
            </button>
            <button
              type="button"
              onClick={onLock}
              title="退出并重新锁定"
              className="flex items-center gap-1 rounded-lg border border-[#E5DCC8] bg-[#FAF7F2] px-2.5 py-1.5 text-xs font-medium text-[#5C5549] hover:border-[#9E2A2B]/40 hover:text-[#9E2A2B] transition-colors cursor-pointer"
            >
              <Lock className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">锁定</span>
            </button>
          </div>
        </div>
      </header>

      {/* 主体内容（手机端预留底部 Tab 高度） */}
      <main className="flex-1 mx-auto w-full max-w-6xl px-3.5 sm:px-6 py-4 sm:py-6 pb-24 md:pb-10">
        {children}
        {(bookPublishedAt || updatedAt) && (
          <footer className="mt-8 pt-4 border-t border-[#E5DCC8]/70 text-center text-[11px] text-[#8A8173] space-y-0.5">
            <div>
              {bookPublishedAt ? `原谱成书：${bookPublishedAt}` : ''}
              {bookPublishedAt && updatedAt ? ' · ' : ''}
              {updatedAt ? `最新校对日期：${updatedAt}` : ''}
            </div>
          </footer>
        )}
      </main>

      {/* 手机端底部固定 4 栏 Tab */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 z-30 border-t border-[#E5DCC8] bg-[#FFFDF9]/98 backdrop-blur-sm pb-[env(safe-area-inset-bottom)]">
        <div className="grid grid-cols-4 h-15">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon
            const active = isNavActive(item.page)
            return (
              <button
                key={item.page}
                type="button"
                onClick={() => onNavigate(item.page)}
                className={`flex flex-col items-center justify-center gap-0.5 text-xs transition-colors cursor-pointer ${
                  active ? 'text-[#9E2A2B] font-semibold' : 'text-[#5C5549]'
                }`}
              >
                <Icon className={`h-5 w-5 ${active ? 'stroke-[2.2]' : 'stroke-[1.75]'}`} />
                <span>{item.shortLabel}</span>
              </button>
            )
          })}
        </div>
      </nav>
    </div>
  )
}
