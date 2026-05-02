import { notFound } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { buttonVariants } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Separator } from '@/components/ui/separator'
import Link from 'next/link'
import { cn } from '@/lib/utils'
import { CLIENT_STATUS_CONFIG, PHASE_CONFIG, CRIME_TYPE_CONFIG, ACTIVITY_TYPE_CONFIG } from '@/lib/constants'
import { format, parseISO } from 'date-fns'
import { ptBR } from 'date-fns/locale'
import { Pencil, Plus } from 'lucide-react'
import type { ClientStatus, ProcessPhase, CrimeType, ActivityType } from '@/types/database'

export const dynamic = 'force-dynamic'

export default async function ClientePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const supabase = await createClient()

  const { data: client } = await supabase
    .from('clients')
    .select('*')
    .eq('id', id)
    .single()

  if (!client) notFound()

  const { data: processes } = await supabase
    .from('processes')
    .select('*, deadlines(id, due_date, description)')
    .eq('client_id', id)
    .order('created_at', { ascending: false })

  const { data: activities } = await supabase
    .from('activities')
    .select('*')
    .eq('client_id', id)
    .order('occurred_at', { ascending: false })
    .limit(20)

  const statusCfg = CLIENT_STATUS_CONFIG[client.status as ClientStatus]

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="flex items-start justify-between">
        <div className="flex items-center gap-4">
          <div className="flex h-14 w-14 items-center justify-center rounded-full bg-primary/10 text-xl font-bold text-primary">
            {client.name.charAt(0).toUpperCase()}
          </div>
          <div>
            <h1 className="text-2xl font-bold">{client.name}</h1>
            <div className="flex items-center gap-2 mt-1">
              <Badge variant="outline" className={cn('text-xs', statusCfg?.className)}>
                {statusCfg?.label}
              </Badge>
              {client.prison_location && (
                <span className="text-xs text-muted-foreground">{client.prison_location}</span>
              )}
            </div>
          </div>
        </div>
        <Link href={`/clientes/${id}/editar`} className={cn(buttonVariants({ variant: 'outline' }), 'gap-2')}>
          <Pencil className="h-4 w-4" />
          Editar
        </Link>
      </div>

      <div className="grid grid-cols-3 gap-4">
        <Card>
          <CardContent className="pt-4">
            <p className="text-xs text-muted-foreground">CPF</p>
            <p className="font-medium">{client.cpf ?? '—'}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4">
            <p className="text-xs text-muted-foreground">Telefone</p>
            <p className="font-medium">{client.phone ?? '—'}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4">
            <p className="text-xs text-muted-foreground">Processos ativos</p>
            <p className="font-medium">{processes?.filter(p => !p.phase.startsWith('encerrado')).length ?? 0}</p>
          </CardContent>
        </Card>
      </div>

      {client.emergency_contact_name && (
        <Card>
          <CardContent className="pt-4 flex gap-6">
            <div>
              <p className="text-xs text-muted-foreground">Contato de emergência</p>
              <p className="font-medium">{client.emergency_contact_name}</p>
            </div>
            {client.emergency_contact_phone && (
              <div>
                <p className="text-xs text-muted-foreground">Telefone</p>
                <p className="font-medium">{client.emergency_contact_phone}</p>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      <div className="grid grid-cols-5 gap-6">
        <div className="col-span-3 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold">Processos</h2>
            <Link href={`/processos/novo?client_id=${id}`} className={cn(buttonVariants({ size: 'sm' }), 'gap-1')}>
              <Plus className="h-3 w-3" />
              Novo
            </Link>
          </div>
          {!processes?.length ? (
            <p className="text-sm text-muted-foreground">Nenhum processo vinculado.</p>
          ) : (
            <div className="space-y-2">
              {processes.map((p) => {
                const phaseCfg = PHASE_CONFIG[p.phase as ProcessPhase]
                return (
                  <Link key={p.id} href={`/processos/${p.id}`}>
                    <Card className="hover:border-primary/50 transition-colors">
                      <CardContent className="p-3 flex items-center justify-between">
                        <div>
                          <p className="text-sm font-medium">{CRIME_TYPE_CONFIG[p.crime_type as CrimeType]}</p>
                          <p className="font-mono text-xs text-muted-foreground">{p.cnj_number}</p>
                        </div>
                        <Badge variant="outline" className={cn('text-xs', phaseCfg?.color)}>
                          {phaseCfg?.label}
                        </Badge>
                      </CardContent>
                    </Card>
                  </Link>
                )
              })}
            </div>
          )}
        </div>

        <div className="col-span-2 space-y-4">
          <h2 className="font-semibold">Atividades recentes</h2>
          {!activities?.length ? (
            <p className="text-sm text-muted-foreground">Sem atividades registradas.</p>
          ) : (
            <div className="relative space-y-3 pl-4 before:absolute before:left-1.5 before:top-0 before:h-full before:w-px before:bg-border">
              {activities.map((a) => (
                <div key={a.id} className="relative">
                  <div className="absolute -left-[13px] top-1.5 h-2 w-2 rounded-full bg-primary" />
                  <p className="text-xs font-medium">{ACTIVITY_TYPE_CONFIG[a.type as ActivityType]}</p>
                  <p className="text-xs text-muted-foreground line-clamp-2">{a.description}</p>
                  <p className="text-[10px] text-muted-foreground">
                    {format(parseISO(a.occurred_at), "d MMM yyyy", { locale: ptBR })}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
