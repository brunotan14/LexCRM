import type { ClientStatus, CrimeType, ProcessPhase, ActivityType, DeadlineType } from '@/types/database'

export const CLIENT_STATUS_CONFIG: Record<ClientStatus, { label: string; className: string }> = {
  solto:            { label: 'Solto',             className: 'bg-green-100 text-green-700 border-green-200' },
  preso_preventivo: { label: 'Preso Preventivo',  className: 'bg-orange-100 text-orange-700 border-orange-200' },
  preso_definitivo: { label: 'Preso Definitivo',  className: 'bg-red-100 text-red-700 border-red-200' },
  monitorado:       { label: 'Monitorado',         className: 'bg-yellow-100 text-yellow-700 border-yellow-200' },
  cautelar:         { label: 'Medida Cautelar',    className: 'bg-blue-100 text-blue-700 border-blue-200' },
}

export const CRIME_TYPE_CONFIG: Record<CrimeType, string> = {
  homicidio:    'Homicídio',
  trafico:      'Tráfico',
  roubo:        'Roubo',
  estelionato:  'Estelionato',
  lesao_corporal: 'Lesão Corporal',
  outros:       'Outros',
}

export const PHASE_CONFIG: Record<ProcessPhase, { label: string; color: string }> = {
  consulta_inicial:      { label: 'Consulta Inicial',      color: 'bg-slate-100 text-slate-700' },
  contrato_assinado:     { label: 'Contrato Assinado',     color: 'bg-blue-100 text-blue-700' },
  inquerito_ip:          { label: 'Inquérito / IP',        color: 'bg-purple-100 text-purple-700' },
  acao_penal:            { label: 'Ação Penal',            color: 'bg-indigo-100 text-indigo-700' },
  alegacoes_finais:      { label: 'Alegações Finais',      color: 'bg-yellow-100 text-yellow-700' },
  aguardando_sentenca:   { label: 'Aguardando Sentença',   color: 'bg-orange-100 text-orange-700' },
  recurso:               { label: 'Recurso',               color: 'bg-pink-100 text-pink-700' },
  execucao_penal:        { label: 'Execução Penal',        color: 'bg-red-100 text-red-700' },
  encerrado_favoravel:   { label: 'Encerrado — Favorável', color: 'bg-green-100 text-green-700' },
  encerrado_desfavoravel:{ label: 'Encerrado — Desfavorável', color: 'bg-gray-100 text-gray-700' },
}

export const ACTIVITY_TYPE_CONFIG: Record<ActivityType, string> = {
  audiencia: 'Audiência',
  ligacao:   'Ligação',
  reuniao:   'Reunião',
  peticao:   'Petição Protocolada',
  nota:      'Nota Interna',
  visita:    'Visita ao Cliente',
}

export const DEADLINE_TYPE_CONFIG: Record<DeadlineType, string> = {
  audiencia: 'Audiência',
  peca:      'Peça Processual',
  recurso:   'Recurso',
  outro:     'Outro',
}

export const CNJ_REGEX = /^\d{7}-\d{2}\.\d{4}\.\d\.\d{2}\.\d{4}$/
