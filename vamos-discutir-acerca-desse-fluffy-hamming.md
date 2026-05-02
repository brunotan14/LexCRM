# LexFlow CRM — Plano de Implementação

## Contexto

LexFlow CRM é um SaaS para advogados criminalistas: pipeline Kanban processual penal, controle de prazos críticos, gestão de clientes com status jurídico, controle financeiro por processo e monetização via Stripe. Motivação: ferramentas genéricas (Pipedrive, HubSpot) usam linguagem de vendas e não refletem o fluxo processual penal — um prazo perdido pode significar a prisão indevida de um cliente.

**Decisões alinhadas:**
- Projeto do zero (greenfield)
- Plano Solo: R$79,90/mês | Plano Escritório: R$180/mês
- Multi-tenant modelado no banco desde o início (mesmo sem UI)
- MVP = Fase 1-3 completa (Kanban + Prazos + Clientes + Dashboard + Financeiro)

---

## Stack Final

```
Frontend:     Next.js 15 (App Router) + React 19 + Tailwind CSS v4 + shadcn/ui
Backend:      Next.js Server Actions + API Routes
Banco + Auth: Supabase (PostgreSQL + RLS + Auth)
Estado:       Zustand
Formulários:  React Hook Form + Zod
Drag-drop:    @dnd-kit
Gráficos:     Recharts
E-mail:       Resend
Pagamento:    Stripe (Checkout + Webhooks + Customer Portal)
Datas:        date-fns
Toasts:       Sonner
Deploy:       Vercel
Linguagem:    TypeScript 5
```

---

## Schema do Banco (Supabase + RLS)

### Tabelas principais

```
organizations         id, name, slug, plan, trial_ends_at, stripe_customer_id, stripe_subscription_id
memberships           id, organization_id, user_id, role (owner|member)
clients               id, organization_id, name, cpf, rg, birth_date, phone, email, address,
                      status (solto|preso_preventivo|preso_definitivo|monitorado|cautelar),
                      prison_location, emergency_contact_name, emergency_contact_phone
processes             id, organization_id, client_id, cnj_number, court, jurisdiction,
                      crime_type (enum), phase (enum, 10 colunas Kanban), start_date,
                      expected_end_date, notes, phase_order (para ordenação no Kanban)
deadlines             id, process_id, description, due_date, type (audiencia|peca|recurso|outro),
                      alert_days_before (array int), notified_at
activities            id, process_id, client_id, type (audiencia|ligacao|reuniao|peticao|nota|visita),
                      description, occurred_at, result
financials            id, process_id, total_agreed, payment_type (avista|parcelado|exito),
                      status (em_dia|parcial|inadimplente)
payments              id, financial_id, amount, paid_at, notes
```

### RLS: todas as tabelas filtradas por `organization_id` via policy

---

## Fases de Implementação

### Fase 1 — Fundação (1-2 semanas)
**Entregável:** App rodando com auth + estrutura de dados

1. Scaffold Next.js 15 com TypeScript, Tailwind v4, shadcn/ui
2. Setup Supabase: criar projeto, migrations, RLS policies
3. Autenticação: Supabase Auth (email/senha + magic link)
4. Onboarding: criar organization ao primeiro login
5. Layout base: sidebar com navegação (Kanban, Clientes, Prazos, Financeiro, Config)
6. Middleware de proteção de rotas

**Arquivos críticos a criar:**
- `supabase/migrations/001_initial_schema.sql`
- `src/middleware.ts` (auth check)
- `src/app/(app)/layout.tsx` (sidebar + nav)
- `src/lib/supabase/` (server/client/middleware helpers)

---

### Fase 2 — Core Product (3-4 semanas)
**Entregável:** Kanban funcional com prazos

#### Gestão de Clientes
- `/clientes` — listagem com busca (nome, CPF, nº processo) e filtros (status, fase)
- `/clientes/novo` — formulário completo com validação Zod
- `/clientes/[id]` — perfil com processos vinculados e timeline de atividades
- Badge de status: solto (verde) / preso preventivo (laranja) / preso definitivo (vermelho) / etc.

#### Gestão de Processos
- Formulário com validação do formato CNJ (`NNNNNNN-DD.AAAA.J.TT.OOOO` via regex)
- Tags de crime pré-definidas (enum) + campo livre "outros"
- Vínculo obrigatório com cliente cadastrado

#### Kanban Processual
10 colunas fixas (enum `process_phase`):
```
consulta_inicial → contrato_assinado → inquerito_ip → acao_penal →
alegacoes_finais → aguardando_sentenca → recurso → execucao_penal →
encerrado_favoravel → encerrado_desfavoravel
```
- Drag-and-drop com `@dnd-kit` entre colunas
- Ao mover: registrar atividade automática na timeline (`fase alterada de X para Y`)
- Card do processo: nome do cliente, tipo de crime, nº CNJ, prazo mais próximo
- **Badge vermelho no card** se prazo vence em ≤ 7 dias

#### Controle de Prazos
- CRUD de prazos por processo
- Cron job (Vercel Cron) para verificar diariamente e enviar e-mail via Resend
- Configuração de `alert_days_before` por prazo (padrão: [3, 7])

**Arquivos críticos:**
- `src/components/kanban/` — Board, Column, Card, DragOverlay
- `src/app/(app)/kanban/page.tsx`
- `src/app/(app)/clientes/` — page, [id]/page, novo/page
- `src/app/api/cron/deadlines/route.ts` — verificação de prazos

---

### Fase 3 — Enriquecimento (2 semanas)
**Entregável:** Dashboard + Financeiro + E-mail

#### Dashboard
- Total de processos ativos
- Mini funil por fase (Recharts BarChart)
- Prazos críticos próximos 7 dias (destaque máximo, cor vermelha)
- Audiências hoje e amanhã
- Honorários a receber no mês

#### Registro de Atividades
- Timeline por processo e por cliente
- Tipos: audiência, ligação, reunião, petição, nota interna, visita ao preso
- Campos: tipo, descrição, data/hora, resultado
- Busca dentro das atividades do processo

#### Controle Financeiro
- Honorários: valor total, forma de pagamento
- Registro de parcelas recebidas
- Cálculo automático de saldo pendente
- Status: em dia / parcialmente pago / inadimplente
- Visão consolidada mensal no Dashboard

---

### Fase 4 — Monetização + Go-to-Market (1-2 semanas)
**Entregável:** Produto pronto para vender

#### Stripe
- Trial 14 dias (sem cartão) — controlado via `trial_ends_at` na tabela `organizations`
- Plano Solo R$79,90/mês (Price ID Stripe)
- Plano Escritório R$180/mês (Price ID Stripe)
- Stripe Checkout: `/api/checkout/route.ts`
- Webhook: `/api/webhooks/stripe/route.ts` (Next.js API Route — não Edge Function)
  - Eventos: `checkout.session.completed`, `customer.subscription.updated`, `customer.subscription.deleted`
- Customer Portal: link gerado via `/api/portal/route.ts`
- Gate de feature: middleware verifica `plan` e `trial_ends_at` antes de acessar o app

#### Landing Page
- Rota pública `/` separada do app
- Seções: headline criminalista, problema (prazos perdidos), Kanban demo visual, features, planos/preços, CTA
- Design referência: Pipedrive (Kanban visual) + tom jurídico sério

#### Onboarding
- Wizard pós-cadastro: nome do escritório → cadastrar primeiro cliente → criar primeiro processo
- Dica contextual no Kanban vazio

---

## Segurança (RLS obrigatório)

Todas as queries passam pela RLS do Supabase:
```sql
-- Exemplo para `processes`
CREATE POLICY "org_isolation" ON processes
  USING (organization_id = (
    SELECT organization_id FROM memberships WHERE user_id = auth.uid()
  ));
```

Mesmo padrão para: clients, deadlines, activities, financials, payments.

---

## Verificação / Teste

- Criar 1 organização de teste (advogado solo)
- Cadastrar 3 clientes com status diferentes (solto, preso preventivo, preso definitivo)
- Criar 5 processos em fases diferentes do Kanban
- Cadastrar prazos (1 vencendo em 2 dias, 1 em 10 dias)
- Verificar badge vermelho no card do Kanban
- Arrastar processo entre colunas e confirmar timeline atualizada
- Simular pagamento Stripe com cartão de teste `4242 4242 4242 4242`
- Verificar webhook ativando plano na organização
- Confirmar que usuário sem plano ativo é redirecionado para /upgrade
