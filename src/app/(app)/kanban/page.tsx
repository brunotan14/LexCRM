import { createClient } from '@/lib/supabase/server'
import { KanbanBoard } from '@/components/kanban/board'
import { buttonVariants } from '@/components/ui/button'
import { Plus } from 'lucide-react'
import Link from 'next/link'
import { cn } from '@/lib/utils'

export default async function KanbanPage() {
  const supabase = await createClient()

  const { data: processes } = await supabase
    .from('processes')
    .select(`
      *,
      client:clients(id, name, status),
      deadlines(id, description, due_date, type)
    `)
    .order('created_at', { ascending: true })

  return (
    <div className="flex h-full flex-col gap-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Pipeline Processual</h1>
          <p className="text-sm text-muted-foreground">
            {processes?.length ?? 0} processo{processes?.length !== 1 ? 's' : ''} ativo{processes?.length !== 1 ? 's' : ''}
          </p>
        </div>
        <Link href="/processos/novo" className={cn(buttonVariants())}>
          <Plus className="mr-2 h-4 w-4" />
          Novo Processo
        </Link>
      </div>
      <KanbanBoard initialProcesses={processes ?? []} />
    </div>
  )
}
