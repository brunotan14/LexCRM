'use client'

import { useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import Link from 'next/link'
import { differenceInDays, parseISO } from 'date-fns'
import { cn } from '@/lib/utils'
import type { Process, ClientStatus } from '@/types/database'

const CRIME_LABELS: Record<string, string> = {
  homicidio: 'Homicídio',
  trafico: 'Tráfico',
  roubo: 'Roubo',
  estelionato: 'Estelionato',
  lesao_corporal: 'Lesão Corporal',
  outros: 'Outros',
}

type StatusConfig = {
  label: string
  bg: string
  text: string
  dot: string
}

const CLIENT_STATUS_CONFIG: Record<ClientStatus, StatusConfig> = {
  solto: {
    label: 'Solto',
    bg: 'oklch(0.38 0.10 160 / 18%)',
    text: 'oklch(0.72 0.13 160)',
    dot: 'oklch(0.62 0.16 160)',
  },
  preso_preventivo: {
    label: 'Preso Preventivo',
    bg: 'oklch(0.62 0.22 27 / 16%)',
    text: 'oklch(0.72 0.18 27)',
    dot: 'oklch(0.65 0.22 27)',
  },
  preso_definitivo: {
    label: 'Preso',
    bg: 'oklch(0.55 0.22 27 / 20%)',
    text: 'oklch(0.78 0.20 27)',
    dot: 'oklch(0.65 0.22 27)',
  },
  monitorado: {
    label: 'Monitorado',
    bg: 'oklch(0.74 0.11 76 / 14%)',
    text: 'oklch(0.80 0.11 76)',
    dot: 'oklch(0.74 0.11 76)',
  },
  cautelar: {
    label: 'Cautelar',
    bg: 'oklch(0.55 0.18 240 / 18%)',
    text: 'oklch(0.70 0.14 240)',
    dot: 'oklch(0.62 0.18 240)',
  },
}

interface Props {
  process: Process
  isDragging?: boolean
}

export function ProcessCard({ process, isDragging }: Props) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging: isSortableDragging,
  } = useSortable({ id: process.id })

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  }

  const nextDeadline = process.next_deadline
  const daysUntilDeadline = nextDeadline
    ? differenceInDays(parseISO(nextDeadline.due_date), new Date())
    : null

  const isOverdue = daysUntilDeadline !== null && daysUntilDeadline < 0
  const isUrgent = daysUntilDeadline !== null && daysUntilDeadline >= 0 && daysUntilDeadline <= 3
  const isWarning = daysUntilDeadline !== null && daysUntilDeadline > 3 && daysUntilDeadline <= 7

  const clientStatus = process.client?.status as ClientStatus | undefined
  const statusConfig = clientStatus ? CLIENT_STATUS_CONFIG[clientStatus] : null

  function deadlineLabel() {
    if (daysUntilDeadline === null) return ''
    if (daysUntilDeadline === 0) return 'Vence hoje'
    if (daysUntilDeadline < 0) return `${Math.abs(daysUntilDeadline)}d em atraso`
    return `${daysUntilDeadline}d restantes`
  }

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...attributes}
      {...listeners}
      className={cn(
        'cursor-grab active:cursor-grabbing select-none',
        (isDragging || isSortableDragging) && 'opacity-40'
      )}
    >
      <Link href={`/processos/${process.id}`} onClick={(e) => e.stopPropagation()}>
        <div
          className="group rounded-lg p-3 transition-all duration-150 space-y-2.5"
          style={{
            background: 'oklch(0.14 0.007 264)',
            border: '1px solid oklch(1 0 0 / 7%)',
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.borderColor = 'oklch(0.74 0.11 76 / 30%)'
            e.currentTarget.style.background = 'oklch(0.15 0.007 264)'
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.borderColor = 'oklch(1 0 0 / 7%)'
            e.currentTarget.style.background = 'oklch(0.14 0.007 264)'
          }}
        >
          {/* Linha 1: nome + status */}
          <div className="flex items-start justify-between gap-2">
            <p
              className="text-sm font-medium leading-tight line-clamp-1 flex-1"
              style={{ color: 'oklch(0.90 0.008 60)' }}
            >
              {process.client?.name ?? '—'}
            </p>
            {statusConfig && (
              <span
                className="inline-flex shrink-0 items-center gap-1 rounded-full px-1.5 py-0.5 text-[10px] font-medium leading-none"
                style={{
                  background: statusConfig.bg,
                  color: statusConfig.text,
                }}
              >
                <span
                  className="h-1.5 w-1.5 rounded-full"
                  style={{ background: statusConfig.dot }}
                  aria-hidden
                />
                {statusConfig.label}
              </span>
            )}
          </div>

          {/* Tipo de crime */}
          <p
            className="text-xs leading-none"
            style={{ color: 'oklch(0.50 0.01 264)' }}
          >
            {CRIME_LABELS[process.crime_type] ?? process.crime_type}
          </p>

          {/* Número CNJ */}
          {process.cnj_number && (
            <p
              className="truncate text-[10px] leading-none font-cnj"
              style={{
                fontFamily: "'JetBrains Mono', monospace",
                color: 'oklch(0.40 0.008 264)',
                letterSpacing: '0.02em',
              }}
            >
              {process.cnj_number}
            </p>
          )}

          {/* Badge de prazo */}
          {nextDeadline && (
            <div
              className="inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-[10px] font-semibold leading-none"
              style={
                isOverdue
                  ? {
                      background: 'oklch(0.55 0.22 27 / 20%)',
                      color: 'oklch(0.75 0.20 27)',
                      border: '1px solid oklch(0.62 0.22 27 / 30%)',
                    }
                  : isUrgent
                  ? {
                      background: 'oklch(0.62 0.22 27 / 14%)',
                      color: 'oklch(0.72 0.18 27)',
                      border: '1px solid oklch(0.62 0.22 27 / 25%)',
                    }
                  : isWarning
                  ? {
                      background: 'oklch(0.74 0.11 76 / 12%)',
                      color: 'oklch(0.78 0.11 76)',
                      border: '1px solid oklch(0.74 0.11 76 / 22%)',
                    }
                  : {
                      background: 'oklch(1 0 0 / 5%)',
                      color: 'oklch(0.55 0.01 264)',
                      border: '1px solid oklch(1 0 0 / 8%)',
                    }
              }
            >
              <span
                className="h-1 w-1 rounded-full"
                aria-hidden
                style={{
                  background: isOverdue || isUrgent
                    ? 'oklch(0.65 0.22 27)'
                    : isWarning
                    ? 'oklch(0.74 0.11 76)'
                    : 'oklch(0.45 0.01 264)',
                }}
              />
              {deadlineLabel()}
            </div>
          )}
        </div>
      </Link>
    </div>
  )
}
