'use client'

import { useDroppable } from '@dnd-kit/core'
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { cn } from '@/lib/utils'
import { ProcessCard } from './process-card'
import type { Process, ProcessPhase } from '@/types/database'

interface Props {
  phase: { id: ProcessPhase; label: string }
  processes: Process[]
}

export function KanbanColumn({ phase, processes }: Props) {
  const { setNodeRef, isOver } = useDroppable({ id: phase.id })

  return (
    <div className="flex w-64 shrink-0 flex-col gap-2">
      {/* Cabeçalho da coluna */}
      <div
        className="flex items-center justify-between rounded-md px-3 py-2"
        style={{
          background: 'oklch(0.13 0.007 264)',
          border: '1px solid oklch(1 0 0 / 7%)',
        }}
      >
        <h3
          className="text-[11px] font-semibold uppercase tracking-widest"
          style={{ color: 'oklch(0.52 0.01 264)' }}
        >
          {phase.label}
        </h3>
        <span
          className="flex h-5 min-w-5 items-center justify-center rounded px-1.5 text-[10px] font-semibold tabular-nums"
          style={{
            background: processes.length > 0
              ? 'oklch(0.74 0.11 76 / 14%)'
              : 'oklch(1 0 0 / 5%)',
            color: processes.length > 0
              ? 'oklch(0.80 0.10 76)'
              : 'oklch(0.40 0.008 264)',
          }}
        >
          {processes.length}
        </span>
      </div>

      {/* Drop zone */}
      <div
        ref={setNodeRef}
        className={cn(
          'flex min-h-28 flex-col gap-2 rounded-lg p-1.5 transition-all duration-150'
        )}
        style={
          isOver
            ? {
                background: 'oklch(0.74 0.11 76 / 5%)',
                boxShadow: 'inset 0 0 0 1.5px oklch(0.74 0.11 76 / 35%)',
              }
            : {
                background: 'oklch(0.10 0.006 264 / 60%)',
                boxShadow: 'inset 0 0 0 1px oklch(1 0 0 / 4%)',
              }
        }
      >
        <SortableContext
          items={processes.map((p) => p.id)}
          strategy={verticalListSortingStrategy}
        >
          {processes.map((process) => (
            <ProcessCard key={process.id} process={process} />
          ))}
        </SortableContext>

        {processes.length === 0 && (
          <div
            className="flex flex-1 items-center justify-center py-6"
          >
            <p
              className="text-[11px]"
              style={{ color: 'oklch(0.35 0.007 264)' }}
            >
              Nenhum processo
            </p>
          </div>
        )}
      </div>
    </div>
  )
}
