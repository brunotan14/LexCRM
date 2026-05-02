'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { createClient } from '@/lib/supabase/client'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { ACTIVITY_TYPE_CONFIG } from '@/lib/constants'
import type { ActivityType } from '@/types/database'

const schema = z.object({
  type: z.enum(['audiencia','ligacao','reuniao','peticao','nota','visita']),
  description: z.string().min(1, 'Descrição obrigatória'),
  occurred_at: z.string().min(1, 'Data obrigatória'),
  result: z.string().optional(),
})
type FormData = z.infer<typeof schema>

interface Props {
  processId: string
  clientId: string
  organizationId: string
}

export function ActivityForm({ processId, clientId, organizationId }: Props) {
  const [isLoading, setIsLoading] = useState(false)
  const router = useRouter()
  const supabase = createClient()

  const { register, handleSubmit, reset, setValue, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: {
      type: 'nota',
      occurred_at: new Date().toISOString().slice(0, 16),
    },
  })

  async function onSubmit(data: FormData) {
    setIsLoading(true)
    try {
      const { error } = await supabase.from('activities').insert({
        ...data,
        process_id: processId,
        client_id: clientId,
        organization_id: organizationId,
      })
      if (error) throw error
      toast.success('Atividade registrada')
      reset({ type: 'nota', occurred_at: new Date().toISOString().slice(0, 16) })
      router.refresh()
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Erro ao registrar')
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-3 rounded-lg border p-4">
      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-1">
          <Label className="text-xs">Tipo</Label>
          <Select defaultValue="nota" onValueChange={(v) => setValue('type', v as ActivityType)}>
            <SelectTrigger className="h-8 text-sm">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {(Object.entries(ACTIVITY_TYPE_CONFIG) as [ActivityType, string][]).map(([value, label]) => (
                <SelectItem key={value} value={value}>{label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-1">
          <Label className="text-xs">Data/hora</Label>
          <Input type="datetime-local" className="h-8 text-sm" {...register('occurred_at')} />
        </div>
      </div>
      <div className="space-y-1">
        <Label className="text-xs">Descrição *</Label>
        <Textarea {...register('description')} placeholder="O que aconteceu?" rows={2} className="text-sm" />
        {errors.description && <p className="text-xs text-destructive">{errors.description.message}</p>}
      </div>
      <div className="space-y-1">
        <Label className="text-xs">Resultado</Label>
        <Input {...register('result')} placeholder="Resultado ou próximo passo..." className="h-8 text-sm" />
      </div>
      <Button type="submit" size="sm" disabled={isLoading} className="w-full">
        {isLoading ? 'Registrando...' : 'Registrar atividade'}
      </Button>
    </form>
  )
}
