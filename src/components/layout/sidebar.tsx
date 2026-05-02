'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import {
  LayoutDashboard,
  Columns3,
  Users,
  Clock,
  DollarSign,
  Settings,
  Scale,
  LogOut,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { createClient } from '@/lib/supabase/client'
import { useRouter } from 'next/navigation'

const navItems = [
  { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/kanban', label: 'Processos', icon: Columns3 },
  { href: '/clientes', label: 'Clientes', icon: Users },
  { href: '/prazos', label: 'Prazos', icon: Clock },
  { href: '/financeiro', label: 'Financeiro', icon: DollarSign },
]

export function Sidebar() {
  const pathname = usePathname()
  const router = useRouter()
  const supabase = createClient()

  async function handleSignOut() {
    await supabase.auth.signOut()
    router.push('/login')
  }

  return (
    <aside
      className="flex h-screen w-56 shrink-0 flex-col"
      style={{
        background: 'oklch(0.11 0.007 264)',
        borderRight: '1px solid oklch(1 0 0 / 7%)',
      }}
    >
      {/* Logo */}
      <div className="flex items-center gap-2.5 px-5 pt-6 pb-7">
        <div
          className="flex h-8 w-8 items-center justify-center rounded-md"
          style={{
            background: 'oklch(0.74 0.11 76 / 15%)',
            border: '1px solid oklch(0.74 0.11 76 / 30%)',
          }}
        >
          <Scale
            className="h-4 w-4"
            style={{ color: 'oklch(0.74 0.11 76)' }}
          />
        </div>
        <div>
          <span
            className="text-base font-semibold tracking-tight"
            style={{
              fontFamily: "'Crimson Pro', Georgia, serif",
              color: 'oklch(0.93 0.008 60)',
              letterSpacing: '-0.01em',
            }}
          >
            LexFlow
          </span>
          <p
            className="text-[10px] leading-none"
            style={{ color: 'oklch(0.58 0.01 264)' }}
          >
            CRM Criminalista
          </p>
        </div>
      </div>

      {/* Divider */}
      <div
        className="mx-4 mb-4"
        style={{ height: '1px', background: 'oklch(1 0 0 / 6%)' }}
      />

      {/* Nav */}
      <nav className="flex flex-1 flex-col gap-0.5 px-2">
        <p
          className="mb-2 px-3 text-[10px] font-semibold uppercase tracking-widest"
          style={{ color: 'oklch(0.45 0.01 264)' }}
        >
          Menu
        </p>
        {navItems.map(({ href, label, icon: Icon }) => {
          const isActive = pathname.startsWith(href)
          return (
            <Link
              key={href}
              href={href}
              className={cn(
                'group flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-all duration-150',
                isActive
                  ? 'text-[oklch(0.12_0.007_264)]'
                  : 'text-[oklch(0.58_0.01_264)] hover:text-[oklch(0.88_0.008_60)]'
              )}
              style={
                isActive
                  ? {
                      background: 'oklch(0.74 0.11 76)',
                      color: 'oklch(0.12 0.007 264)',
                    }
                  : {
                      color: 'oklch(0.58 0.01 264)',
                    }
              }
              onMouseEnter={(e) => {
                if (!isActive) {
                  e.currentTarget.style.background = 'oklch(1 0 0 / 5%)'
                  e.currentTarget.style.color = 'oklch(0.88 0.008 60)'
                }
              }}
              onMouseLeave={(e) => {
                if (!isActive) {
                  e.currentTarget.style.background = 'transparent'
                  e.currentTarget.style.color = 'oklch(0.58 0.01 264)'
                }
              }}
            >
              <Icon
                className="h-4 w-4 shrink-0 transition-colors"
                style={
                  isActive
                    ? { color: 'oklch(0.12 0.007 264)' }
                    : { color: 'oklch(0.45 0.01 264)' }
                }
              />
              {label}
              {isActive && (
                <span
                  className="ml-auto h-1.5 w-1.5 rounded-full"
                  style={{ background: 'oklch(0.2 0.01 264 / 40%)' }}
                />
              )}
            </Link>
          )
        })}
      </nav>

      {/* Bottom */}
      <div className="px-2 pb-4">
        {/* Divider */}
        <div
          className="mx-2 mb-3"
          style={{ height: '1px', background: 'oklch(1 0 0 / 6%)' }}
        />

        <Link
          href="/configuracoes"
          className="flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-all duration-150"
          style={{ color: 'oklch(0.50 0.01 264)' }}
          onMouseEnter={(e) => {
            if (pathname !== '/configuracoes') {
              e.currentTarget.style.background = 'oklch(1 0 0 / 5%)'
              e.currentTarget.style.color = 'oklch(0.88 0.008 60)'
            }
          }}
          onMouseLeave={(e) => {
            if (pathname !== '/configuracoes') {
              e.currentTarget.style.background = 'transparent'
              e.currentTarget.style.color = 'oklch(0.50 0.01 264)'
            }
          }}
        >
          <Settings className="h-4 w-4 shrink-0" style={{ color: 'oklch(0.42 0.01 264)' }} />
          Configurações
        </Link>

        <button
          onClick={handleSignOut}
          className="flex w-full items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-all duration-150"
          style={{ color: 'oklch(0.50 0.01 264)' }}
          onMouseEnter={(e) => {
            e.currentTarget.style.background = 'oklch(0.62 0.22 27 / 10%)'
            e.currentTarget.style.color = 'oklch(0.70 0.18 27)'
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.background = 'transparent'
            e.currentTarget.style.color = 'oklch(0.50 0.01 264)'
          }}
        >
          <LogOut className="h-4 w-4 shrink-0" style={{ color: 'oklch(0.42 0.01 264)' }} />
          Sair
        </button>
      </div>
    </aside>
  )
}
