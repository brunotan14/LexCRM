import { createClient } from '@/lib/supabase/server'
import { ClientForm } from '@/components/clients/client-form'

export const dynamic = 'force-dynamic'

export default async function NovoClientePage() {
  const supabase = await createClient()
  const { data: membership } = await supabase
    .from('memberships')
    .select('organization_id')
    .single()

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Novo Cliente</h1>
        <p className="text-sm text-muted-foreground">Cadastre um novo cliente no sistema</p>
      </div>
      <ClientForm organizationId={membership?.organization_id ?? ''} />
    </div>
  )
}
