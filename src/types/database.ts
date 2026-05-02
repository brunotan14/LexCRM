export type ClientStatus =
  | 'solto'
  | 'preso_preventivo'
  | 'preso_definitivo'
  | 'monitorado'
  | 'cautelar'

export type ProcessPhase =
  | 'consulta_inicial'
  | 'contrato_assinado'
  | 'inquerito_ip'
  | 'acao_penal'
  | 'alegacoes_finais'
  | 'aguardando_sentenca'
  | 'recurso'
  | 'execucao_penal'
  | 'encerrado_favoravel'
  | 'encerrado_desfavoravel'

export type CrimeType =
  | 'homicidio'
  | 'trafico'
  | 'roubo'
  | 'estelionato'
  | 'lesao_corporal'
  | 'outros'

export type PaymentType = 'avista' | 'parcelado' | 'exito'

export type FinancialStatus = 'em_dia' | 'parcial' | 'inadimplente'

export type ActivityType =
  | 'audiencia'
  | 'ligacao'
  | 'reuniao'
  | 'peticao'
  | 'nota'
  | 'visita'

export type DeadlineType = 'audiencia' | 'peca' | 'recurso' | 'outro'

export type OrgPlan = 'trial' | 'solo' | 'escritorio' | 'inactive'

export type MemberRole = 'owner' | 'member'

export interface Organization {
  id: string
  name: string
  slug: string
  plan: OrgPlan
  trial_ends_at: string | null
  stripe_customer_id: string | null
  stripe_subscription_id: string | null
  created_at: string
}

export interface Membership {
  id: string
  organization_id: string
  user_id: string
  role: MemberRole
  created_at: string
}

export interface Client {
  id: string
  organization_id: string
  name: string
  cpf: string | null
  rg: string | null
  birth_date: string | null
  phone: string | null
  email: string | null
  address: string | null
  status: ClientStatus
  prison_location: string | null
  emergency_contact_name: string | null
  emergency_contact_phone: string | null
  created_at: string
  updated_at: string
}

export interface Process {
  id: string
  organization_id: string
  client_id: string
  cnj_number: string
  court: string
  jurisdiction: string
  crime_type: CrimeType
  crime_type_custom: string | null
  phase: ProcessPhase
  phase_order: number
  start_date: string
  expected_end_date: string | null
  notes: string | null
  created_at: string
  updated_at: string
  client?: Client
  next_deadline?: Deadline | null
}

export interface Deadline {
  id: string
  process_id: string
  description: string
  due_date: string
  type: DeadlineType
  alert_days_before: number[]
  notified_at: string | null
  created_at: string
}

export interface Activity {
  id: string
  process_id: string | null
  client_id: string | null
  organization_id: string
  type: ActivityType
  description: string
  occurred_at: string
  result: string | null
  created_at: string
}

export interface Financial {
  id: string
  process_id: string
  total_agreed: number
  payment_type: PaymentType
  status: FinancialStatus
  created_at: string
  updated_at: string
  payments?: Payment[]
}

export interface Payment {
  id: string
  financial_id: string
  amount: number
  paid_at: string
  notes: string | null
  created_at: string
}
