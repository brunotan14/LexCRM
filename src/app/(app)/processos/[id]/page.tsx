import { notFound } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import Link from 'next/link'
import { cn } from '@/lib/utils'
import { buttonVariants } from '@/components/ui/button'
import { PHASE_CONFIG, CRIME_TYPE_CONFIG, CLIENT_STATUS_CONFIG, ACTIVITY_TYPE_CONFIG, DEADLINE_TYPE_CONFIG } from '@/lib/constants'
import { format, parseISO, differenceInDays } from 'date-fns'
import { ptBR } from 'date-fns/locale'
import { Pencil, Plus, AlertTriangle } from 'lucide-react'
import type { ProcessPhase, CrimeType, ClientStatus, ActivityType, DeadlineType } from '@/types/database'
import { DeadlineList } from '@/components/processes/deadline-list'
import { ActivityForm } from '@/components/processes/activity-form'

export const dynamic = 'force-dynamic'

export default async function ProcessoPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const supabase = await createClient()

  const { data: process } = await supabase
    .from('processes')
    .select('*, client:clients(id, name, status, phone, prison_location)')
    .eq('id', id)
    .single()

  if (!process) notFound()

  const { data: deadlines } = await supabase
    .from('deadlines')
    .select('*')
    .eq('process_id', id)
    .order('due_date')

  const { data: activities } = await supabase
    .from('activities')
    .select('*')
    .eq('process_id', id)
    .order('occurred_at', { ascending: false })

  const phaseCfg = PHASE_CONFIG[process.phase as ProcessPhase]
  const clientStatusCfg = CLIENT_STATUS_CONFIG[process.client?.status as ClientStatus]
  const nextDeadline = deadlines?.find(d => new Date(d.due_date) >= new Date())
  const daysUntil = nextDeadline ? differenceInDays(parseISO(nextDeadline.due_date), new Date()) : null

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="flex items-start justify-between">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Badge variant="outline" className={cn('text-xs', phaseCfg?.color)}>
              {phaseCfg?.label}
            </Badge>
            {daysUntil !== null && daysUntil <= 7 && (
              <Badge variant="destructive" className="gap-1 text-xs">
                <AlertTriangle className="h-3 w-3" />
                Prazo em {daysUntil === 0 ? 'hoje' : `${daysUntil}d`}
              </Badge>
            )}
          </div>
          <h1 className="text-2xl font-bold">
            {CRIME_TYPE_CONFIG[process.crime_type as CrimeType]}
            {process.crime_type === 'outros' && process.crime_type_custom && ` — ${process.crime_type_custom}`}
          </h1>
          <p className="font-mono text-sm text-muted-foreground">{process.cnj_number}</p>
        </div>
        <Link href={`/processos/${id}/editar`} className={cn(buttonVariants({ variant: 'outline' }), 'gap-2')}>
          <Pencil className="h-4 w-4" />
          Editar
        </Link>
      </div>

      <div className="grid grid-cols-4 gap-3">
        {[
          { label: 'Cliente', value: process.client?.name, href: `/clientes/${process.client?.id}` },
          { label: 'Vara', value: process.court },
          { label: 'Comarca', value: process.jurisdiction },
          { label: 'Início', value: format(parseISO(process.start_date), 'd MMM yyyy', { locale: ptBR }) },
        ].map(({ label, value, href }) => (
          <Card key={label}>
            <CardContent className="pt-3 pb-3">
              <p className="text-xs text-muted-foreground">{label}</p>
              {href ? (
                <Link href={href} className="text-sm font-medium text-primary hover:underline">{value}</Link>
              ) : (
                <p className="text-sm font-medium">{value ?? '—'}</p>
              )}
            </CardContent>
          </Card>
        ))}
      </div>

      {process.client && (
        <Card>
          <CardContent className="pt-3 pb-3 flex items-center gap-6">
            <div>
              <p className="text-xs text-muted-foreground">Status do cliente</p>
              <Badge variant="outline" className={cn('text-xs mt-0.5', clientStatusCfg?.className)}>
                {clientStatusCfg?.label}
              </Badge>
            </div>
            {process.client.prison_location && (
              <div>
                <p className="text-xs text-muted-foreground">Localização</p>
                <p className="text-sm font-medium">{process.client.prison_location}</p>
              </div>
            )}
            {process.client.phone && (
              <div>
                <p className="text-xs text-muted-foreground">Telefone</p>
                <p className="text-sm font-medium">{process.client.phone}</p>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      <div className="grid grid-cols-5 gap-6">
        <div className="col-span-3 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold">Prazos</h2>
            <Link href={`/processos/${id}/prazo/novo`} className={cn(buttonVariants({ size: 'sm' }), 'gap-1')}>
              <Plus className="h-3 w-3" />
              Novo prazo
            </Link>
          </div>
          <DeadlineList deadlines={deadlines ?? []} processId={id} />

          <div className="flex items-center justify-between pt-4">
            <h2 className="font-semibold">Registrar atividade</h2>
          </div>
          <ActivityForm processId={id} clientId={process.client_id} organizationId={process.organization_id} />
        </div>

        <div className="col-span-2 space-y-4">
          <h2 className="font-semibold">Timeline</h2>
          {!activities?.length ? (
            <p className="text-sm text-muted-foreground">Nenhuma atividade registrada.</p>
          ) : (
            <div className="relative space-y-4 pl-4 before:absolute before:left-1.5 before:top-0 before:h-full before:w-px before:bg-border">
              {activities.map((a) => (
                <div key={a.id} className="relative">
                  <div className="absolute -left-[13px] top-1.5 h-2 w-2 rounded-full bg-primary" />
                  <p className="text-xs font-semibold">{ACTIVITY_TYPE_CONFIG[a.type as ActivityType]}</p>
                  <p className="text-xs text-foreground mt-0.5">{a.description}</p>
                  {a.result && <p className="text-xs text-muted-foreground italic">→ {a.result}</p>}
                  <p className="text-[10px] text-muted-foreground mt-1">
                    {format(parseISO(a.occurred_at), "d MMM yyyy 'às' HH:mm", { locale: ptBR })}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {process.notes && (
        <Card>
          <CardHeader><CardTitle className="text-sm">Observações internas</CardTitle></CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground whitespace-pre-wrap">{process.notes}</p>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
