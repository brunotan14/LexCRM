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
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Textarea } from '@/components/ui/textarea'
import { CNJ_REGEX, CRIME_TYPE_CONFIG, PHASE_CONFIG } from '@/lib/constants'
import type { Client, CrimeType, ProcessPhase } from '@/types/database'

const schema = z.object({
  client_id: z.string().min(1, 'Selecione um cliente'),
  cnj_number: z.string().regex(CNJ_REGEX, 'Formato: 0000000-00.0000.0.00.0000'),
  court: z.string().min(1, 'Vara obrigatória'),
  jurisdiction: z.string().min(1, 'Comarca obrigatória'),
  crime_type: z.enum(['homicidio', 'trafico', 'roubo', 'estelionato', 'lesao_corporal', 'outros']),
  crime_type_custom: z.string().optional(),
  phase: z.enum(['consulta_inicial','contrato_assinado','inquerito_ip','acao_penal','alegacoes_finais','aguardando_sentenca','recurso','execucao_penal','encerrado_favoravel','encerrado_desfavoravel']),
  start_date: z.string().min(1, 'Data obrigatória'),
  expected_end_date: z.string().optional(),
  notes: z.string().optional(),
})
type FormData = z.infer<typeof schema>

interface Props {
  clients: Pick<Client, 'id' | 'name' | 'status'>[]
  defaultClientId?: string
  /** Passado pelo Server Component — evita round-trips getUser + memberships no cliente */
  organizationId: string
}

export function ProcessForm({ clients, defaultClientId, organizationId }: Props) {
  const [isLoading, setIsLoading] = useState(false)
  const router = useRouter()
  const supabase = createClient()

  const { register, handleSubmit, watch, setValue, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: {
      client_id: defaultClientId ?? '',
      phase: 'consulta_inicial',
      crime_type: 'outros',
      start_date: new Date().toISOString().split('T')[0],
    },
  })

  const crimeType = watch('crime_type')

  async function onSubmit(data: FormData) {
    setIsLoading(true)
    try {
      if (!organizationId) throw new Error('Organização não encontrada')

      const { data: process, error } = await supabase
        .from('processes')
        .insert({ ...data, organization_id: organizationId })
        .select()
        .single()

      if (error) throw error
      toast.success('Processo cadastrado')
      router.push(`/processos/${process.id}`)
      router.refresh()
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Erro ao salvar')
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
      <Card>
        <CardHeader><CardTitle className="text-base">Dados do Processo</CardTitle></CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label>Cliente *</Label>
            <Select
              defaultValue={defaultClientId}
              onValueChange={(v) => v && setValue('client_id', v)}
            >
              <SelectTrigger>
                <SelectValue placeholder="Selecione o cliente" />
              </SelectTrigger>
              <SelectContent>
                {clients.map((c) => (
                  <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            {errors.client_id && <p className="text-xs text-destructive">{errors.client_id.message}</p>}
          </div>

          <div className="space-y-2">
            <Label>Número CNJ *</Label>
            <Input {...register('cnj_number')} placeholder="0000000-00.0000.0.00.0000" className="font-mono" />
            {errors.cnj_number && <p className="text-xs text-destructive">{errors.cnj_number.message}</p>}
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Vara *</Label>
              <Input {...register('court')} placeholder="1ª Vara Criminal" />
              {errors.court && <p className="text-xs text-destructive">{errors.court.message}</p>}
            </div>
            <div className="space-y-2">
              <Label>Comarca *</Label>
              <Input {...register('jurisdiction')} placeholder="São Paulo" />
              {errors.jurisdiction && <p className="text-xs text-destructive">{errors.jurisdiction.message}</p>}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Tipo de crime *</Label>
              <Select defaultValue="outros" onValueChange={(v) => v && setValue('crime_type', v as CrimeType)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {(Object.entries(CRIME_TYPE_CONFIG) as [CrimeType, string][]).map(([value, label]) => (
                    <SelectItem key={value} value={value}>{label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            {crimeType === 'outros' && (
              <div className="space-y-2">
                <Label>Especifique o crime</Label>
                <Input {...register('crime_type_custom')} placeholder="Descreva o tipo de crime" />
              </div>
            )}
          </div>

          <div className="space-y-2">
            <Label>Fase atual *</Label>
            <Select defaultValue="consulta_inicial" onValueChange={(v) => v && setValue('phase', v as ProcessPhase)}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {(Object.entries(PHASE_CONFIG) as [ProcessPhase, { label: string }][]).map(([value, { label }]) => (
                  <SelectItem key={value} value={value}>{label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Data de início *</Label>
              <Input type="date" {...register('start_date')} />
              {errors.start_date && <p className="text-xs text-destructive">{errors.start_date.message}</p>}
            </div>
            <div className="space-y-2">
              <Label>Previsão de encerramento</Label>
              <Input type="date" {...register('expected_end_date')} />
            </div>
          </div>

          <div className="space-y-2">
            <Label>Observações internas</Label>
            <Textarea {...register('notes')} placeholder="Anotações sobre o processo..." rows={3} />
          </div>
        </CardContent>
      </Card>

      <div className="flex justify-end gap-3">
        <Button type="button" variant="outline" onClick={() => router.back()}>Cancelar</Button>
        <Button type="submit" disabled={isLoading}>
          {isLoading ? 'Salvando...' : 'Cadastrar processo'}
        </Button>
      </div>
    </form>
  )
}
