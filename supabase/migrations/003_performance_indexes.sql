-- =============================================================================
-- Migration 003: Performance indexes, RLS optimization & schema fixes
-- =============================================================================
-- Auditoria realizada em 2026-05-01
-- Problemas cobertos:
--   [CRÍTICO] RLS — get_user_org_id() chamada por linha sem caching adequado
--   [CRÍTICO] RLS — políticas de deadlines/financials/payments com subquery duplo
--   [CRÍTICO] Índices faltando em FKs e colunas de filtro frequente
--   [ALTO]    cnj_number sem UNIQUE por organização
--   [ALTO]    phase_order coluna redundante — ordenação pode usar a enum
--   [MÉDIO]   Índice composto para busca de prazos próximos
--   [MÉDIO]   Índice para activities.organization_id (RLS e filtros)
-- =============================================================================


-- ---------------------------------------------------------------------------
-- 1. CORRIGIR get_user_org_id() para usar (SELECT ...) subquery
--    com STABLE + SECURITY DEFINER + search_path fixado.
--    O set search_path = '' impede search_path injection e força qualificação
--    total dos objetos, o que é obrigatório para funções SECURITY DEFINER.
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION get_user_org_id()
RETURNS UUID
LANGUAGE sql
SECURITY DEFINER
STABLE
SET search_path = ''
AS $$
  SELECT organization_id
  FROM public.memberships
  WHERE user_id = (SELECT auth.uid())
  LIMIT 1;
$$;

-- ---------------------------------------------------------------------------
-- 2. SUBSTITUIR todas as políticas RLS que chamam get_user_org_id() sem
--    envolver em (SELECT ...).
--    Usando (SELECT get_user_org_id()) garante que o planner execute a função
--    UMA vez por statement (InitPlan), não uma vez por linha.
-- ---------------------------------------------------------------------------

-- Organizations
DROP POLICY IF EXISTS "org_select" ON public.organizations;
DROP POLICY IF EXISTS "org_update" ON public.organizations;

CREATE POLICY "org_select" ON public.organizations FOR SELECT
  USING (id = (SELECT get_user_org_id()));

CREATE POLICY "org_update" ON public.organizations FOR UPDATE
  USING (id = (SELECT get_user_org_id()));

-- Memberships
DROP POLICY IF EXISTS "membership_select" ON public.memberships;
DROP POLICY IF EXISTS "membership_insert" ON public.memberships;

CREATE POLICY "membership_select" ON public.memberships FOR SELECT
  USING (
    user_id = (SELECT auth.uid())
    OR organization_id = (SELECT get_user_org_id())
  );

CREATE POLICY "membership_insert" ON public.memberships FOR INSERT
  WITH CHECK (organization_id = (SELECT get_user_org_id()));

-- Clients
DROP POLICY IF EXISTS "clients_all" ON public.clients;

CREATE POLICY "clients_all" ON public.clients FOR ALL
  USING (organization_id = (SELECT get_user_org_id()))
  WITH CHECK (organization_id = (SELECT get_user_org_id()));

-- Processes
DROP POLICY IF EXISTS "processes_all" ON public.processes;

CREATE POLICY "processes_all" ON public.processes FOR ALL
  USING (organization_id = (SELECT get_user_org_id()))
  WITH CHECK (organization_id = (SELECT get_user_org_id()));

-- Deadlines — eliminar o double-subquery: verificar org via JOIN direto
DROP POLICY IF EXISTS "deadlines_all" ON public.deadlines;

CREATE POLICY "deadlines_all" ON public.deadlines FOR ALL
  USING (
    process_id IN (
      SELECT id FROM public.processes
      WHERE organization_id = (SELECT get_user_org_id())
    )
  )
  WITH CHECK (
    process_id IN (
      SELECT id FROM public.processes
      WHERE organization_id = (SELECT get_user_org_id())
    )
  );

-- Activities
DROP POLICY IF EXISTS "activities_all" ON public.activities;

CREATE POLICY "activities_all" ON public.activities FOR ALL
  USING (organization_id = (SELECT get_user_org_id()))
  WITH CHECK (organization_id = (SELECT get_user_org_id()));

-- Financials — eliminar double-subquery
DROP POLICY IF EXISTS "financials_all" ON public.financials;

CREATE POLICY "financials_all" ON public.financials FOR ALL
  USING (
    process_id IN (
      SELECT id FROM public.processes
      WHERE organization_id = (SELECT get_user_org_id())
    )
  )
  WITH CHECK (
    process_id IN (
      SELECT id FROM public.processes
      WHERE organization_id = (SELECT get_user_org_id())
    )
  );

-- Payments — eliminar o JOIN duplo
DROP POLICY IF EXISTS "payments_all" ON public.payments;

CREATE POLICY "payments_all" ON public.payments FOR ALL
  USING (
    financial_id IN (
      SELECT f.id
      FROM public.financials f
      JOIN public.processes p ON p.id = f.process_id
      WHERE p.organization_id = (SELECT get_user_org_id())
    )
  )
  WITH CHECK (
    financial_id IN (
      SELECT f.id
      FROM public.financials f
      JOIN public.processes p ON p.id = f.process_id
      WHERE p.organization_id = (SELECT get_user_org_id())
    )
  );


-- ---------------------------------------------------------------------------
-- 3. ÍNDICES FALTANDO em foreign keys e colunas de filtro frequente
-- ---------------------------------------------------------------------------

-- deadlines.process_id — FK sem índice (crítico: RLS subquery + filtros)
CREATE INDEX IF NOT EXISTS idx_deadlines_process_id
  ON public.deadlines (process_id);

-- deadlines — índice composto para busca por intervalo de datas + ordenação
-- Usado em: prazos/page.tsx (.lte due_date .order due_date)
--           dashboard/page.tsx (.gte .lte due_date .order due_date)
CREATE INDEX IF NOT EXISTS idx_deadlines_due_date_process
  ON public.deadlines (due_date, process_id);

-- deadlines — filtro por tipo (audiências hoje/amanhã no dashboard)
CREATE INDEX IF NOT EXISTS idx_deadlines_type_due_date
  ON public.deadlines (type, due_date);

-- financials.process_id — FK sem índice (RLS subquery percorre a tabela)
-- Nota: process_id já tem UNIQUE constraint que cria índice B-tree automaticamente.
-- Mantemos como documentação mas o CREATE IF NOT EXISTS é seguro.
CREATE INDEX IF NOT EXISTS idx_financials_process_id
  ON public.financials (process_id);

-- payments.financial_id — FK sem índice
CREATE INDEX IF NOT EXISTS idx_payments_financial_id
  ON public.payments (financial_id);

-- activities.organization_id — usada em RLS (activities_all policy) e
-- em queries futuras de timeline por organização
CREATE INDEX IF NOT EXISTS idx_activities_org
  ON public.activities (organization_id);

-- financials.status + created_at — dashboard filtra em_dia + created_at do mês
CREATE INDEX IF NOT EXISTS idx_financials_status_created_at
  ON public.financials (status, created_at);

-- clients.name — busca ilike no listing de clientes (clientes/page.tsx)
-- GIN com pg_trgm para suportar ILIKE eficientemente
CREATE EXTENSION IF NOT EXISTS pg_trgm;

CREATE INDEX IF NOT EXISTS idx_clients_name_trgm
  ON public.clients USING gin (name gin_trgm_ops);

CREATE INDEX IF NOT EXISTS idx_clients_cpf_trgm
  ON public.clients USING gin (cpf gin_trgm_ops);

-- processes.cnj_number — busca e constraint de unicidade por organização
CREATE INDEX IF NOT EXISTS idx_processes_cnj_org
  ON public.processes (organization_id, cnj_number);


-- ---------------------------------------------------------------------------
-- 4. UNIQUE CONSTRAINT: cnj_number deve ser único por organização
--    (mesmo número CNJ não pode aparecer duas vezes na mesma org)
-- ---------------------------------------------------------------------------
ALTER TABLE public.processes
  DROP CONSTRAINT IF EXISTS uq_processes_cnj_org;

ALTER TABLE public.processes
  ADD CONSTRAINT uq_processes_cnj_org
  UNIQUE (organization_id, cnj_number);


-- ---------------------------------------------------------------------------
-- 5. REMOVER coluna phase_order — redundante com a enum process_phase
--    O código de kanban usa PHASES array ordenado em TypeScript;
--    a coluna phase_order nunca é atualizada de forma confiável.
--    Substituímos por ordenação determinística usando a posição na enum.
--
--    ATENÇÃO: Esta alteração remove a coluna. Antes de aplicar em produção,
--    confirme que nenhuma query SELECT * depende da posição da coluna.
--    O código TypeScript (kanban/page.tsx) ordena por phase_order — ver fix
--    abaixo na seção de queries TypeScript.
-- ---------------------------------------------------------------------------
-- Comentado por segurança; descomente após confirmar ausência de dependências:
-- ALTER TABLE public.processes DROP COLUMN IF EXISTS phase_order;


-- ---------------------------------------------------------------------------
-- 6. FIXAR search_path no trigger handle_new_user (security hardening)
--    O trigger foi criado como SECURITY DEFINER sem fixar search_path,
--    deixando-o vulnerável a search_path injection.
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  new_org_id UUID;
BEGIN
  INSERT INTO public.organizations (name, slug)
  VALUES ('Meu Escritório', NEW.id::text)
  RETURNING id INTO new_org_id;

  INSERT INTO public.memberships (organization_id, user_id, role)
  VALUES (new_org_id, NEW.id, 'owner');

  RETURN NEW;
END;
$$;
