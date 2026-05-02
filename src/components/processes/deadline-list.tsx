'use client'

import { differenceInDays, format, parseISO } from 'date-fns'
import { ptBR } from 'date-fns/locale'
import { Badge } from '@/components/ui/badge'
import { AlertTriangle, Calendar } from 'lucide-react'
import { cn } from '@/lib/utils'
import { DEADLINE_TYPE_CONFIG } from '@/lib/constants'
import type { Deadline, DeadlineType } from '@/types/database'

export function DeadlineList({ deadlines, processId }: { deadlines: Deadline[]; processId: string }) {
  if (!deadlines.length) {
    return <p className="text-sm text-muted-foreground">Nenhum prazo cadastrado.</p>
  }

  return (
    <div className="space-y-2">
      {deadlines.map((d) => {
        const days = differenceInDays(parseISO(d.due_date), new Date())
        const isUrgent = days <= 7
        const isOverdue = days < 0

        return (
          <div
            key={d.id}
            className={cn(
              'flex items-center justify-between rounded-lg border p-3',
              isOverdue && 'border-destructive/50 bg-destructive/5',
              isUrgent && !isOverdue && 'border-orange-200 bg-orange-50'
            )}
          >
            <div className="flex items-center gap-3">
              <div className={cn(
                'flex h-8 w-8 shrink-0 items-center justify-center rounded-full',
                isOverdue ? 'bg-destructive/10' : isUrgent ? 'bg-orange-100' : 'bg-muted'
              )}>
                {isUrgent || isOverdue
                  ? <AlertTriangle className={cn('h-4 w-4', isOverdue ? 'text-destructive' : 'text-orange-600')} />
                  : <Calendar className="h-4 w-4 text-muted-foreground" />
                }
              </div>
              <div>
                <p className="text-sm font-medium">{d.description}</p>
                <p className="text-xs text-muted-foreground">
                  {DEADLINE_TYPE_CONFIG[d.type as DeadlineType]} · {format(parseISO(d.due_date), "d 'de' MMMM", { locale: ptBR })}
                </p>
              </div>
            </div>
            <Badge
              variant={isOverdue ? 'destructive' : isUrgent ? 'outline' : 'secondary'}
              className={cn('shrink-0 text-xs', isUrgent && !isOverdue && 'border-orange-300 text-orange-700')}
            >
              {isOverdue
                ? `${Math.abs(days)}d atraso`
                : days === 0
                ? 'Hoje'
                : `${days}d`}
            </Badge>
          </div>
        )
      })}
    </div>
  )
}
