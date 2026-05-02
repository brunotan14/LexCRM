'use client'

import { useState, useCallback } from 'react'
import {
  DndContext,
  DragOverlay,
  PointerSensor,
  useSensor,
  useSensors,
  type DragStartEvent,
  type DragEndEvent,
} from '@dnd-kit/core'
import { createClient } from '@/lib/supabase/client'
import { toast } from 'sonner'
import { KanbanColumn } from './column'
import { ProcessCard } from './process-card'
import type { Process, ProcessPhase } from '@/types/database'

export const PHASES: { id: ProcessPhase; label: string }[] = [
  { id: 'consulta_inicial', label: 'Consulta Inicial' },
  { id: 'contrato_assinado', label: 'Contrato Assinado' },
  { id: 'inquerito_ip', label: 'Inquérito / IP' },
  { id: 'acao_penal', label: 'Ação Penal' },
  { id: 'alegacoes_finais', label: 'Alegações Finais' },
  { id: 'aguardando_sentenca', label: 'Aguardando Sentença' },
  { id: 'recurso', label: 'Recurso' },
  { id: 'execucao_penal', label: 'Execução Penal' },
  { id: 'encerrado_favoravel', label: 'Encerrado — Favorável' },
  { id: 'encerrado_desfavoravel', label: 'Encerrado — Desfavorável' },
]

interface Props {
  initialProcesses: Process[]
}

export function KanbanBoard({ initialProcesses }: Props) {
  const [processes, setProcesses] = useState(initialProcesses)
  const [activeProcess, setActiveProcess] = useState<Process | null>(null)
  const supabase = createClient()

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } })
  )

  const getProcessesByPhase = useCallback(
    (phase: ProcessPhase) => processes.filter((p) => p.phase === phase),
    [processes]
  )

  function handleDragStart(event: DragStartEvent) {
    const process = processes.find((p) => p.id === event.active.id)
    setActiveProcess(process ?? null)
  }

  async function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event
    setActiveProcess(null)

    if (!over || active.id === over.id) return

    const processId = active.id as string
    const newPhase = over.id as ProcessPhase

    const process = processes.find((p) => p.id === processId)
    if (!process || process.phase === newPhase) return

    // Optimistic update
    setProcesses((prev) =>
      prev.map((p) => (p.id === processId ? { ...p, phase: newPhase } : p))
    )

    const { error } = await supabase
      .from('processes')
      .update({ phase: newPhase })
      .eq('id', processId)

    if (error) {
      // Rollback
      setProcesses((prev) =>
        prev.map((p) => (p.id === processId ? { ...p, phase: process.phase } : p))
      )
      toast.error('Erro ao mover processo')
      return
    }

    // Register activity
    await supabase.from('activities').insert({
      process_id: processId,
      client_id: process.client_id,
      organization_id: process.organization_id,
      type: 'nota',
      description: `Fase alterada: ${PHASES.find((p) => p.id === process.phase)?.label} → ${PHASES.find((p) => p.id === newPhase)?.label}`,
      occurred_at: new Date().toISOString(),
    })
  }

  return (
    <DndContext sensors={sensors} onDragStart={handleDragStart} onDragEnd={handleDragEnd}>
      <div className="flex gap-3 overflow-x-auto pb-4">
        {PHASES.map((phase) => (
          <KanbanColumn
            key={phase.id}
            phase={phase}
            processes={getProcessesByPhase(phase.id)}
          />
        ))}
      </div>
      <DragOverlay>
        {activeProcess && <ProcessCard process={activeProcess} isDragging />}
      </DragOverlay>
    </DndContext>
  )
}
