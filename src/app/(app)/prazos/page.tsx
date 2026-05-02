import { createClient } from '@/lib/supabase/server'
import { differenceInDays, format, parseISO } from 'date-fns'
import { ptBR } from 'date-fns/locale'
import { Badge } from '@/components/ui/badge'
import Link from 'next/link'
import { cn } from '@/lib/utils'
import { AlertTriangle, Calendar } from 'lucide-react'
import { DEADLINE_TYPE_CONFIG, CRIME_TYPE_CONFIG } from '@/lib/constants'
import type { DeadlineType, CrimeType } from '@/types/database'

export const dynamic = 'force-dynamic'

export default async function PrazosPage() {
  const supabase = await createClient()

  const today = new Date()
  const in30Days = new Date(today)
  in30Days.setDate(today.getDate() + 30)

  // Inclui vencidos dos últimos 90 dias para visibilidade de pendências
  const since90Days = new Date(today)
  since90Days.setDate(today.getDate() - 90)

  const { data: deadlines } = await supabase
    .from('deadlines')
    .select('*, process:processes(id, cnj_number, crime_type, crime_type_custom, client:clients(name))')
    .gte('due_date', since90Days.toISOString().split('T')[0])
    .lte('due_date', in30Days.toISOString().split('T')[0])
    .order('due_date')

  const grouped = {
    overdue: deadlines?.filter(d => differenceInDays(parseISO(d.due_date), new Date()) < 0) ?? [],
    urgent: deadlines?.filter(d => { const days = differenceInDays(parseISO(d.due_date), new Date()); return days >= 0 && days <= 7 }) ?? [],
    upcoming: deadlines?.filter(d => differenceInDays(parseISO(d.due_date), new Date()) > 7) ?? [],
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Controle de Prazos</h1>
        <p className="text-sm text-muted-foreground">Próximos 30 dias</p>
      </div>

      {grouped.overdue.length > 0 && (
        <Section title="Vencidos" count={grouped.overdue.length} variant="destructive">
          {grouped.overdue.map(d => <DeadlineRow key={d.id} deadline={d} />)}
        </Section>
      )}

      {grouped.urgent.length > 0 && (
        <Section title="Urgentes (≤ 7 dias)" count={grouped.urgent.length} variant="urgent">
          {grouped.urgent.map(d => <DeadlineRow key={d.id} deadline={d} />)}
        </Section>
      )}

      {grouped.upcoming.length > 0 && (
        <Section title="Próximos 30 dias" count={grouped.upcoming.length} variant="normal">
          {grouped.upcoming.map(d => <DeadlineRow key={d.id} deadline={d} />)}
        </Section>
      )}

      {!deadlines?.length && (
        <div className="flex flex-col items-center justify-center rounded-lg border border-dashed py-16 text-center">
          <Calendar className="h-8 w-8 text-muted-foreground mb-2" />
          <p className="text-muted-foreground">Nenhum prazo nos próximos 30 dias</p>
        </div>
      )}
    </div>
  )
}

function Section({ title, count, variant, children }: {
  title: string
  count: number
  variant: 'destructive' | 'urgent' | 'normal'
  children: React.ReactNode
}) {
  return (
    <div className="space-y-2">
      <div className="flex items-center gap-2">
        <h2 className="font-semibold">{title}</h2>
        <Badge variant={variant === 'destructive' ? 'destructive' : 'secondary'} className={cn(
          'text-xs',
          variant === 'urgent' && 'border-orange-300 bg-orange-100 text-orange-700'
        )}>
          {count}
        </Badge>
      </div>
      <div className="space-y-2">{children}</div>
    </div>
  )
}

function DeadlineRow({ deadline }: { deadline: Record<string, unknown> }) {
  const d = deadline as {
    id: string
    due_date: string
    description: string
    type: DeadlineType
    process: { id: string; cnj_number: string; crime_type: CrimeType; crime_type_custom: string | null; client: { name: string } | null } | null
  }
  const days = differenceInDays(parseISO(d.due_date), new Date())
  const isOverdue = days < 0

  return (
    <Link href={`/processos/${d.process?.id}`}>
      <div className={cn(
        'flex items-center justify-between rounded-lg border px-4 py-3 hover:bg-muted/50 transition-colors',
        isOverdue && 'border-destructive/40 bg-destructive/5',
        !isOverdue && days <= 7 && 'border-orange-200 bg-orange-50/50'
      )}>
        <div className="flex items-center gap-3">
          {(isOverdue || days <= 7) && (
            <AlertTriangle className={cn('h-4 w-4 shrink-0', isOverdue ? 'text-destructive' : 'text-orange-500')} />
          )}
          <div>
            <p className="text-sm font-medium">{d.description}</p>
            <p className="text-xs text-muted-foreground">
              {d.process?.client?.name} · {CRIME_TYPE_CONFIG[d.process?.crime_type ?? 'outros']} · {DEADLINE_TYPE_CONFIG[d.type]}
            </p>
          </div>
        </div>
        <div className="text-right">
          <p className="text-sm font-medium">
            {format(parseISO(d.due_date), "d 'de' MMM", { locale: ptBR })}
          </p>
          <p className={cn('text-xs', isOverdue ? 'text-destructive' : days <= 7 ? 'text-orange-600' : 'text-muted-foreground')}>
            {isOverdue ? `${Math.abs(days)}d atraso` : days === 0 ? 'Hoje' : `em ${days}d`}
          </p>
        </div>
      </div>
    </Link>
  )
}
