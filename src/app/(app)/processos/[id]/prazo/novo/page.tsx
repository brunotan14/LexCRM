import { notFound } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { DeadlineForm } from '@/components/processes/deadline-form'

export const dynamic = 'force-dynamic'

export default async function NovoPrazoPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const supabase = await createClient()

  const { data: process } = await supabase
    .from('processes')
    .select('id, cnj_number, crime_type, crime_type_custom')
    .eq('id', id)
    .single()

  if (!process) notFound()

  return (
    <div className="mx-auto max-w-lg space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Novo Prazo</h1>
        <p className="font-mono text-sm text-muted-foreground">{process.cnj_number}</p>
      </div>
      <DeadlineForm processId={id} />
    </div>
  )
}
