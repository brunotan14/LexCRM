import { createClient } from '@/lib/supabase/server'
import Link from 'next/link'
import { cn } from '@/lib/utils'
import { differenceInDays, format, parseISO, startOfMonth, endOfMonth } from 'date-fns'
import { ptBR } from 'date-fns/locale'
import { AlertTriangle, Users, Scale, Clock, DollarSign, TrendingUp } from 'lucide-react'
import { PHASE_CONFIG, CRIME_TYPE_CONFIG } from '@/lib/constants'
import type { ProcessPhase, CrimeType } from '@/types/database'
import React from 'react'

export const dynamic = 'force-dynamic'

export default async function DashboardPage() {
  const supabase = await createClient()
  const today = new Date()
  const in7Days = new Date(today); in7Days.setDate(today.getDate() + 7)
  const tomorrow = new Date(today); tomorrow.setDate(today.getDate() + 1)

  const [
    { count: totalClients },
    { data: processes },
    { data: urgentDeadlines },
    { data: todayDeadlines },
    { data: financials },
  ] = await Promise.all([
    supabase.from('clients').select('*', { count: 'exact', head: true }),
    supabase
      .from('processes')
      .select('id, phase, crime_type, cnj_number, client:clients(name)')
      .not('phase', 'in', '("encerrado_favoravel","encerrado_desfavoravel")'),
    supabase
      .from('deadlines')
      .select('*, process:processes(id, cnj_number, crime_type, client:clients(name))')
      .gte('due_date', today.toISOString().split('T')[0])
      .lte('due_date', in7Days.toISOString().split('T')[0])
      .order('due_date'),
    supabase
      .from('deadlines')
      .select('*, process:processes(id, cnj_number, client:clients(name))')
      .gte('due_date', today.toISOString().split('T')[0])
      .lte('due_date', tomorrow.toISOString().split('T')[0])
      .eq('type', 'audiencia'),
    supabase
      .from('financials')
      .select('total_agreed, status, payments(amount)')
      .eq('status', 'em_dia')
      .gte('created_at', startOfMonth(today).toISOString())
      .lte('created_at', endOfMonth(today).toISOString()),
  ])

  const activeProcesses = processes?.length ?? 0
  const phaseCount =
    processes?.reduce((acc: Record<string, number>, p) => {
      acc[p.phase] = (acc[p.phase] ?? 0) + 1
      return acc
    }, {}) ?? {}

  const honorariosAReceber =
    financials?.reduce((sum, f) => {
      const pago =
        f.payments?.reduce(
          (s: number, p: { amount: number }) => s + (p.amount ?? 0),
          0
        ) ?? 0
      return sum + (f.total_agreed - pago)
    }, 0) ?? 0

  const honorariosFormatted = new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(honorariosAReceber)

  const urgentCount = urgentDeadlines?.length ?? 0

  return (
    <div className="space-y-8 p-8">
      {/* Header */}
      <div className="space-y-1">
        <h1
          className="text-3xl font-semibold leading-tight"
          style={{
            fontFamily: "'Crimson Pro', Georgia, serif",
            color: 'oklch(0.93 0.008 60)',
            letterSpacing: '-0.02em',
          }}
        >
          Visão Geral
        </h1>
        <p
          className="text-sm"
          style={{ color: 'oklch(0.50 0.01 264)' }}
        >
          {format(today, "EEEE, d 'de' MMMM 'de' yyyy", { locale: ptBR })}
        </p>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        <StatCard
          icon={Scale}
          label="Processos ativos"
          value={String(activeProcesses)}
          accent="neutral"
        />
        <StatCard
          icon={Users}
          label="Clientes"
          value={String(totalClients ?? 0)}
          accent="neutral"
        />
        <StatCard
          icon={Clock}
          label="Prazos críticos"
          sublabel="próximos 7 dias"
          value={String(urgentCount)}
          accent={urgentCount > 0 ? 'warning' : 'neutral'}
        />
        <StatCard
          icon={DollarSign}
          label="A receber"
          sublabel="este mês"
          value={honorariosFormatted}
          accent="gold"
        />
      </div>

      {/* Corpo */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        {/* Coluna principal — prazos */}
        <div className="xl:col-span-2 space-y-6">
          {/* Prazos urgentes */}
          <section className="space-y-3">
            <SectionHeader
              icon={AlertTriangle}
              title="Prazos urgentes"
              accentColor="oklch(0.72 0.18 27)"
            />

            {!urgentDeadlines?.length ? (
              <EmptyState message="Nenhum prazo nos próximos 7 dias." />
            ) : (
              <div className="space-y-1.5">
                {urgentDeadlines.map((d: Record<string, unknown>) => {
                  const deadline = d as {
                    id: string
                    due_date: string
                    description: string
                    process: {
                      id: string
                      cnj_number: string
                      crime_type: string
                      client: { name: string } | null
                    } | null
                  }
                  const days = differenceInDays(parseISO(deadline.due_date), today)
                  const isCritical = days <= 3

                  return (
                    <Link
                      key={deadline.id}
                      href={`/processos/${deadline.process?.id}`}
                    >
                      <div
                        className="flex items-center justify-between rounded-lg px-4 py-3 transition-all duration-150"
                        style={{
                          background: isCritical
                            ? 'oklch(0.55 0.22 27 / 8%)'
                            : 'oklch(0.13 0.007 264)',
                          border: isCritical
                            ? '1px solid oklch(0.62 0.22 27 / 25%)'
                            : '1px solid oklch(1 0 0 / 6%)',
                        }}
                        onMouseEnter={(e) => {
                          e.currentTarget.style.borderColor = isCritical
                            ? 'oklch(0.62 0.22 27 / 40%)'
                            : 'oklch(1 0 0 / 12%)'
                        }}
                        onMouseLeave={(e) => {
                          e.currentTarget.style.borderColor = isCritical
                            ? 'oklch(0.62 0.22 27 / 25%)'
                            : 'oklch(1 0 0 / 6%)'
                        }}
                      >
                        <div className="space-y-0.5">
                          <p
                            className="text-sm font-medium"
                            style={{ color: 'oklch(0.88 0.008 60)' }}
                          >
                            {deadline.description}
                          </p>
                          <p
                            className="text-xs"
                            style={{ color: 'oklch(0.50 0.01 264)' }}
                          >
                            {deadline.process?.client?.name}
                            {deadline.process?.cnj_number && (
                              <>
                                {' '}
                                <span
                                  style={{
                                    fontFamily: "'JetBrains Mono', monospace",
                                    fontSize: '10px',
                                  }}
                                >
                                  · {deadline.process.cnj_number}
                                </span>
                              </>
                            )}
                          </p>
                        </div>

                        <DeadlinePill days={days} />
                      </div>
                    </Link>
                  )
                })}

                <Link
                  href="/prazos"
                  className="block text-center text-xs py-2 transition-colors"
                  style={{ color: 'oklch(0.50 0.01 264)' }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.color = 'oklch(0.74 0.11 76)'
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.color = 'oklch(0.50 0.01 264)'
                  }}
                >
                  Ver todos os prazos →
                </Link>
              </div>
            )}
          </section>

          {/* Audiências hoje/amanhã */}
          {todayDeadlines && todayDeadlines.length > 0 && (
            <section className="space-y-3">
              <SectionHeader
                icon={Clock}
                title="Audiências hoje / amanhã"
                accentColor="oklch(0.74 0.11 76)"
              />
              <div className="space-y-1.5">
                {todayDeadlines.map((d: Record<string, unknown>) => {
                  const deadline = d as {
                    id: string
                    due_date: string
                    description: string
                    process: {
                      id: string
                      cnj_number: string
                      client: { name: string } | null
                    } | null
                  }
                  return (
                    <Link
                      key={deadline.id}
                      href={`/processos/${deadline.process?.id}`}
                    >
                      <div
                        className="flex items-center justify-between rounded-lg px-4 py-3 transition-all duration-150"
                        style={{
                          background: 'oklch(0.74 0.11 76 / 6%)',
                          border: '1px solid oklch(0.74 0.11 76 / 18%)',
                        }}
                        onMouseEnter={(e) => {
                          e.currentTarget.style.borderColor = 'oklch(0.74 0.11 76 / 32%)'
                        }}
                        onMouseLeave={(e) => {
                          e.currentTarget.style.borderColor = 'oklch(0.74 0.11 76 / 18%)'
                        }}
                      >
                        <div className="space-y-0.5">
                          <p
                            className="text-sm font-medium"
                            style={{ color: 'oklch(0.88 0.008 60)' }}
                          >
                            {deadline.description}
                          </p>
                          <p
                            className="text-xs"
                            style={{ color: 'oklch(0.55 0.01 264)' }}
                          >
                            {deadline.process?.client?.name}
                          </p>
                        </div>
                        <p
                          className="shrink-0 text-xs tabular-nums"
                          style={{ color: 'oklch(0.74 0.11 76)' }}
                        >
                          {format(parseISO(deadline.due_date), "d MMM", { locale: ptBR })}
                        </p>
                      </div>
                    </Link>
                  )
                })}
              </div>
            </section>
          )}
        </div>

        {/* Coluna lateral — fases */}
        <div className="space-y-3">
          <SectionHeader
            icon={TrendingUp}
            title="Processos por fase"
            accentColor="oklch(0.65 0.15 160)"
          />
          <div
            className="rounded-lg p-4 space-y-3"
            style={{
              background: 'oklch(0.12 0.007 264)',
              border: '1px solid oklch(1 0 0 / 7%)',
            }}
          >
            {Object.entries(phaseCount).length === 0 ? (
              <EmptyState message="Nenhum processo ativo." />
            ) : (
              (Object.entries(phaseCount) as [ProcessPhase, number][])
                .sort(([, a], [, b]) => b - a)
                .map(([phase, count]) => {
                  const cfg = PHASE_CONFIG[phase]
                  const pct = activeProcesses > 0 ? (count / activeProcesses) * 100 : 0
                  return (
                    <div key={phase} className="space-y-1.5">
                      <div className="flex items-center justify-between">
                        <span
                          className={cn('rounded px-2 py-0.5 text-[11px] font-medium', cfg?.color)}
                        >
                          {cfg?.label}
                        </span>
                        <span
                          className="text-sm font-semibold tabular-nums"
                          style={{ color: 'oklch(0.80 0.008 60)' }}
                        >
                          {count}
                        </span>
                      </div>
                      {/* Barra de progresso */}
                      <div
                        className="h-1 w-full rounded-full overflow-hidden"
                        style={{ background: 'oklch(1 0 0 / 7%)' }}
                      >
                        <div
                          className="h-full rounded-full transition-all duration-500"
                          style={{
                            width: `${pct}%`,
                            background: 'oklch(0.74 0.11 76 / 60%)',
                          }}
                        />
                      </div>
                    </div>
                  )
                })
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Componentes internos                                                  */
/* ------------------------------------------------------------------ */

function StatCard({
  icon: Icon,
  label,
  sublabel,
  value,
  accent,
}: {
  icon: React.ComponentType<{ className?: string; style?: React.CSSProperties }>
  label: string
  sublabel?: string
  value: string
  accent: 'neutral' | 'warning' | 'gold'
}) {
  const accentColors = {
    neutral: {
      iconBg: 'oklch(1 0 0 / 5%)',
      iconColor: 'oklch(0.52 0.01 264)',
      valueColor: 'oklch(0.90 0.008 60)',
    },
    warning: {
      iconBg: 'oklch(0.62 0.22 27 / 12%)',
      iconColor: 'oklch(0.72 0.18 27)',
      valueColor: 'oklch(0.78 0.18 27)',
    },
    gold: {
      iconBg: 'oklch(0.74 0.11 76 / 12%)',
      iconColor: 'oklch(0.74 0.11 76)',
      valueColor: 'oklch(0.80 0.11 76)',
    },
  }

  const colors = accentColors[accent]

  return (
    <div
      className="rounded-xl p-5 space-y-4"
      style={{
        background: 'oklch(0.12 0.007 264)',
        border: '1px solid oklch(1 0 0 / 7%)',
      }}
    >
      <div className="flex items-center justify-between">
        <div className="space-y-0.5">
          <p
            className="text-xs font-semibold uppercase tracking-widest"
            style={{ color: 'oklch(0.48 0.01 264)' }}
          >
            {label}
          </p>
          {sublabel && (
            <p
              className="text-[10px]"
              style={{ color: 'oklch(0.38 0.008 264)' }}
            >
              {sublabel}
            </p>
          )}
        </div>
        <div
          className="flex h-8 w-8 items-center justify-center rounded-lg"
          style={{ background: colors.iconBg }}
        >
          <Icon className="h-4 w-4" style={{ color: colors.iconColor }} />
        </div>
      </div>

      <p
        className="text-2xl font-semibold leading-none tabular-nums"
        style={{
          fontFamily: "'Crimson Pro', Georgia, serif",
          color: colors.valueColor,
          letterSpacing: '-0.02em',
        }}
      >
        {value}
      </p>
    </div>
  )
}

function SectionHeader({
  icon: Icon,
  title,
  accentColor,
}: {
  icon: React.ComponentType<{ className?: string; style?: React.CSSProperties }>
  title: string
  accentColor: string
}) {
  return (
    <div className="flex items-center gap-2.5">
      <Icon
        className="h-3.5 w-3.5 shrink-0"
        style={{ color: accentColor }}
      />
      <h2
        className="text-sm font-semibold"
        style={{ color: 'oklch(0.75 0.008 60)' }}
      >
        {title}
      </h2>
    </div>
  )
}

function EmptyState({ message }: { message: string }) {
  return (
    <p
      className="text-sm py-2"
      style={{ color: 'oklch(0.42 0.008 264)' }}
    >
      {message}
    </p>
  )
}

function DeadlinePill({ days }: { days: number }) {
  const isOverdue = days < 0
  const isCritical = days >= 0 && days <= 1
  const isUrgent = days > 1 && days <= 3
  const isWarning = days > 3

  const label = days === 0
    ? 'Hoje'
    : isOverdue
    ? `${Math.abs(days)}d atraso`
    : `${days}d`

  const style = isOverdue || isCritical
    ? {
        background: 'oklch(0.55 0.22 27 / 18%)',
        color: 'oklch(0.72 0.18 27)',
        border: '1px solid oklch(0.62 0.22 27 / 30%)',
      }
    : isUrgent
    ? {
        background: 'oklch(0.62 0.18 45 / 14%)',
        color: 'oklch(0.78 0.14 45)',
        border: '1px solid oklch(0.68 0.14 45 / 25%)',
      }
    : {
        background: 'oklch(0.74 0.11 76 / 12%)',
        color: 'oklch(0.80 0.10 76)',
        border: '1px solid oklch(0.74 0.11 76 / 20%)',
      }

  return (
    <span
      className="shrink-0 rounded-md px-2 py-1 text-xs font-semibold tabular-nums"
      style={style}
    >
      {label}
    </span>
  )
}
