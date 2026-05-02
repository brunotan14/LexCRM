import { createClient } from '@/lib/supabase/server'
import { ProcessForm } from '@/components/processes/process-form'

export const dynamic = 'force-dynamic'

export default async function NovoProcessoPage({
  searchParams,
}: {
  searchParams: Promise<{ client_id?: string }>
}) {
  const { client_id } = await searchParams
  const supabase = await createClient()

  // Busca clientes e organization_id em paralelo — evita round-trips sequenciais
  // no Client Component (process-form fazia getUser() + memberships separados)
  const [
    { data: clients },
    { data: membership },
  ] = await Promise.all([
    supabase.from('clients').select('id, name, status').order('name'),
    supabase.from('memberships').select('organization_id').single(),
  ])

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Novo Processo</h1>
        <p className="text-sm text-muted-foreground">Cadastre um processo penal</p>
      </div>
      <ProcessForm
        clients={clients ?? []}
        defaultClientId={client_id}
        organizationId={membership?.organization_id ?? ''}
      />
    </div>
  )
}
