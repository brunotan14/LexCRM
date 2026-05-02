'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter, usePathname, useSearchParams } from 'next/navigation'
import { Search, ChevronRight } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Badge } from '@/components/ui/badge'
import { cn } from '@/lib/utils'
import { CLIENT_STATUS_CONFIG } from '@/lib/constants'
import type { Client, ClientStatus } from '@/types/database'

interface ClientWithProcesses extends Client {
  processes?: { id: string; phase: string; cnj_number: string }[]
}

export function ClientsTable({ clients }: { clients: ClientWithProcesses[] }) {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const [search, setSearch] = useState(searchParams.get('q') ?? '')

  function updateFilter(key: string, value: string) {
    const params = new URLSearchParams(searchParams.toString())
    if (value && value !== 'todos') {
      params.set(key, value)
    } else {
      params.delete(key)
    }
    router.push(`${pathname}?${params.toString()}`)
  }

  function handleSearchSubmit(e: React.FormEvent) {
    e.preventDefault()
    updateFilter('q', search)
  }

  return (
    <div className="space-y-4">
      <div className="flex gap-3">
        <form onSubmit={handleSearchSubmit} className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            className="pl-9"
            placeholder="Buscar por nome ou CPF..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </form>
        <Select
          defaultValue={searchParams.get('status') ?? 'todos'}
          onValueChange={(v) => updateFilter('status', v ?? 'todos')}
        >
          <SelectTrigger className="w-48">
            <SelectValue placeholder="Status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="todos">Todos os status</SelectItem>
            {(Object.entries(CLIENT_STATUS_CONFIG) as [ClientStatus, { label: string; className: string }][]).map(([value, { label }]) => (
              <SelectItem key={value} value={value}>{label}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {clients.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-lg border border-dashed py-16 text-center">
          <p className="text-muted-foreground">Nenhum cliente encontrado</p>
          <Link href="/clientes/novo" className="mt-2 text-sm text-primary hover:underline">
            Cadastrar primeiro cliente
          </Link>
        </div>
      ) : (
        <div className="rounded-lg border bg-background">
          {clients.map((client, i) => {
            const statusCfg = CLIENT_STATUS_CONFIG[client.status as ClientStatus]
            return (
              <Link
                key={client.id}
                href={`/clientes/${client.id}`}
                className={cn(
                  'flex items-center justify-between px-4 py-3 hover:bg-muted/50 transition-colors',
                  i > 0 && 'border-t'
                )}
              >
                <div className="flex items-center gap-4">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary/10 text-sm font-semibold text-primary">
                    {client.name.charAt(0).toUpperCase()}
                  </div>
                  <div>
                    <p className="font-medium">{client.name}</p>
                    <p className="text-xs text-muted-foreground">
                      {client.cpf ?? 'CPF não informado'} · {client.processes?.length ?? 0} processo{client.processes?.length !== 1 ? 's' : ''}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <Badge variant="outline" className={cn('text-xs', statusCfg?.className)}>
                    {statusCfg?.label}
                  </Badge>
                  <ChevronRight className="h-4 w-4 text-muted-foreground" />
                </div>
              </Link>
            )
          })}
        </div>
      )}
    </div>
  )
}
