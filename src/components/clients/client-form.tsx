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
import { Separator } from '@/components/ui/separator'
import { CLIENT_STATUS_CONFIG } from '@/lib/constants'
import type { Client, ClientStatus } from '@/types/database'

const schema = z.object({
  name: z.string().min(2, 'Nome obrigatório'),
  cpf: z.string().optional(),
  rg: z.string().optional(),
  birth_date: z.string().optional(),
  phone: z.string().optional(),
  email: z.string().email('E-mail inválido').optional().or(z.literal('')),
  address: z.string().optional(),
  status: z.enum(['solto', 'preso_preventivo', 'preso_definitivo', 'monitorado', 'cautelar']),
  prison_location: z.string().optional(),
  emergency_contact_name: z.string().optional(),
  emergency_contact_phone: z.string().optional(),
})
type FormData = z.infer<typeof schema>

interface Props {
  client?: Client
  /** Passado pelo Server Component — evita round-trips getUser + memberships no cliente */
  organizationId?: string
}

export function ClientForm({ client, organizationId }: Props) {
  const [isLoading, setIsLoading] = useState(false)
  const router = useRouter()
  const supabase = createClient()

  const { register, handleSubmit, watch, setValue, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: client?.name ?? '',
      cpf: client?.cpf ?? '',
      rg: client?.rg ?? '',
      birth_date: client?.birth_date ?? '',
      phone: client?.phone ?? '',
      email: client?.email ?? '',
      address: client?.address ?? '',
      status: (client?.status as ClientStatus) ?? 'solto',
      prison_location: client?.prison_location ?? '',
      emergency_contact_name: client?.emergency_contact_name ?? '',
      emergency_contact_phone: client?.emergency_contact_phone ?? '',
    },
  })

  const status = watch('status')
  const isPriso = status === 'preso_preventivo' || status === 'preso_definitivo'

  async function onSubmit(data: FormData) {
    setIsLoading(true)
    try {
      if (client) {
        const { error } = await supabase.from('clients').update(data).eq('id', client.id)
        if (error) throw error
        toast.success('Cliente atualizado')
        router.push(`/clientes/${client.id}`)
      } else {
        if (!organizationId) throw new Error('Organização não encontrada')
        const { data: newClient, error } = await supabase
          .from('clients')
          .insert({ ...data, organization_id: organizationId })
          .select()
          .single()
        if (error) throw error
        toast.success('Cliente cadastrado')
        router.push(`/clientes/${newClient.id}`)
      }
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
        <CardHeader><CardTitle className="text-base">Dados Pessoais</CardTitle></CardHeader>
        <CardContent className="grid grid-cols-2 gap-4">
          <div className="col-span-2 space-y-2">
            <Label>Nome completo *</Label>
            <Input {...register('name')} placeholder="João da Silva" />
            {errors.name && <p className="text-xs text-destructive">{errors.name.message}</p>}
          </div>
          <div className="space-y-2">
            <Label>CPF</Label>
            <Input {...register('cpf')} placeholder="000.000.000-00" />
          </div>
          <div className="space-y-2">
            <Label>RG</Label>
            <Input {...register('rg')} placeholder="00.000.000-0" />
          </div>
          <div className="space-y-2">
            <Label>Data de nascimento</Label>
            <Input type="date" {...register('birth_date')} />
          </div>
          <div className="space-y-2">
            <Label>Telefone</Label>
            <Input {...register('phone')} placeholder="(11) 99999-9999" />
          </div>
          <div className="space-y-2">
            <Label>E-mail</Label>
            <Input {...register('email')} placeholder="joao@email.com" />
            {errors.email && <p className="text-xs text-destructive">{errors.email.message}</p>}
          </div>
          <div className="col-span-2 space-y-2">
            <Label>Endereço</Label>
            <Input {...register('address')} placeholder="Rua, número, bairro, cidade" />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle className="text-base">Status Jurídico</CardTitle></CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label>Status do cliente *</Label>
            <Select
              defaultValue={client?.status ?? 'solto'}
              onValueChange={(v) => setValue('status', v as ClientStatus)}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {(Object.entries(CLIENT_STATUS_CONFIG) as [ClientStatus, { label: string }][]).map(([value, { label }]) => (
                  <SelectItem key={value} value={value}>{label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {isPriso && (
            <div className="space-y-2">
              <Label>Localização (unidade prisional)</Label>
              <Input {...register('prison_location')} placeholder="Ex: CDP Guarulhos, Penitenciária de Campinas" />
            </div>
          )}

          <Separator />
          <p className="text-sm font-medium">Contato de emergência</p>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Nome do familiar/responsável</Label>
              <Input {...register('emergency_contact_name')} placeholder="Maria da Silva" />
            </div>
            <div className="space-y-2">
              <Label>Telefone</Label>
              <Input {...register('emergency_contact_phone')} placeholder="(11) 99999-9999" />
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="flex justify-end gap-3">
        <Button type="button" variant="outline" onClick={() => router.back()}>
          Cancelar
        </Button>
        <Button type="submit" disabled={isLoading}>
          {isLoading ? 'Salvando...' : client ? 'Salvar alterações' : 'Cadastrar cliente'}
        </Button>
      </div>
    </form>
  )
}
