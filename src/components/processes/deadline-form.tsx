'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { createClient } from '@/lib/supabase/client'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Card, CardContent } from '@/components/ui/card'
import { DEADLINE_TYPE_CONFIG } from '@/lib/constants'
import type { DeadlineType } from '@/types/database'

const schema = z.object({
  description: z.string().min(1, 'Descrição obrigatória'),
  due_date: z.string().min(1, 'Data obrigatória'),
  type: z.enum(['audiencia', 'peca', 'recurso', 'outro']),
})
type FormData = z.infer<typeof schema>

export function DeadlineForm({ processId }: { processId: string }) {
  const [isLoading, setIsLoading] = useState(false)
  const router = useRouter()
  const supabase = createClient()

  const { register, handleSubmit, setValue, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: { type: 'peca' },
  })

  async function onSubmit(data: FormData) {
    setIsLoading(true)
    try {
      const { error } = await supabase.from('deadlines').insert({
        ...data,
        process_id: processId,
        alert_days_before: [3, 7],
      })
      if (error) throw error
      toast.success('Prazo cadastrado')
      router.push(`/processos/${processId}`)
      router.refresh()
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Erro ao salvar')
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      <Card>
        <CardContent className="pt-4 space-y-4">
          <div className="space-y-2">
            <Label>Descrição *</Label>
            <Input {...register('description')} placeholder="Ex: Alegações finais, Audiência de instrução" />
            {errors.description && <p className="text-xs text-destructive">{errors.description.message}</p>}
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Tipo *</Label>
              <Select defaultValue="peca" onValueChange={(v) => setValue('type', v as DeadlineType)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {(Object.entries(DEADLINE_TYPE_CONFIG) as [DeadlineType, string][]).map(([value, label]) => (
                    <SelectItem key={value} value={value}>{label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Data de vencimento *</Label>
              <Input type="date" {...register('due_date')} />
              {errors.due_date && <p className="text-xs text-destructive">{errors.due_date.message}</p>}
            </div>
          </div>
          <p className="text-xs text-muted-foreground">
            Alertas automáticos por e-mail serão enviados 3 e 7 dias antes do vencimento.
          </p>
        </CardContent>
      </Card>
      <div className="flex justify-end gap-3">
        <Button type="button" variant="outline" onClick={() => router.back()}>Cancelar</Button>
        <Button type="submit" disabled={isLoading}>
          {isLoading ? 'Salvando...' : 'Cadastrar prazo'}
        </Button>
      </div>
    </form>
  )
}
