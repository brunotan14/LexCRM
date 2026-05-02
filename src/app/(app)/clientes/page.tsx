import { createClient } from '@/lib/supabase/server'
import { buttonVariants } from '@/components/ui/button'
import { Plus } from 'lucide-react'
import Link from 'next/link'
import { cn } from '@/lib/utils'
import { ClientsTable } from '@/components/clients/clients-table'

export const dynamic = 'force-dynamic'

export default async function ClientesPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; status?: string }>
}) {
  const { q, status } = await searchParams
  const supabase = await createClient()

  let query = supabase
    .from('clients')
    .select('*, processes(id, phase, cnj_number)')
    .order('name')

  if (q) {
    query = query.or(`name.ilike.%${q}%,cpf.ilike.%${q}%`)
  }
  if (status) {
    query = query.eq('status', status)
  }

  const { data: clients } = await query

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Clientes</h1>
          <p className="text-sm text-muted-foreground">
            {clients?.length ?? 0} cliente{clients?.length !== 1 ? 's' : ''} cadastrado{clients?.length !== 1 ? 's' : ''}
          </p>
        </div>
        <Link href="/clientes/novo" className={cn(buttonVariants())}>
          <Plus className="mr-2 h-4 w-4" />
          Novo Cliente
        </Link>
      </div>
      <ClientsTable clients={clients ?? []} />
    </div>
  )
}
