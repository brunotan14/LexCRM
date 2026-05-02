-- Enums
CREATE TYPE client_status AS ENUM (
  'solto', 'preso_preventivo', 'preso_definitivo', 'monitorado', 'cautelar'
);

CREATE TYPE process_phase AS ENUM (
  'consulta_inicial', 'contrato_assinado', 'inquerito_ip', 'acao_penal',
  'alegacoes_finais', 'aguardando_sentenca', 'recurso', 'execucao_penal',
  'encerrado_favoravel', 'encerrado_desfavoravel'
);

CREATE TYPE crime_type AS ENUM (
  'homicidio', 'trafico', 'roubo', 'estelionato', 'lesao_corporal', 'outros'
);

CREATE TYPE payment_type AS ENUM ('avista', 'parcelado', 'exito');
CREATE TYPE financial_status AS ENUM ('em_dia', 'parcial', 'inadimplente');
CREATE TYPE activity_type AS ENUM ('audiencia', 'ligacao', 'reuniao', 'peticao', 'nota', 'visita');
CREATE TYPE deadline_type AS ENUM ('audiencia', 'peca', 'recurso', 'outro');
CREATE TYPE org_plan AS ENUM ('trial', 'solo', 'escritorio', 'inactive');
CREATE TYPE member_role AS ENUM ('owner', 'member');

-- Organizations (multi-tenant desde o início)
CREATE TABLE organizations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  slug TEXT UNIQUE NOT NULL,
  plan org_plan NOT NULL DEFAULT 'trial',
  trial_ends_at TIMESTAMPTZ DEFAULT (NOW() + INTERVAL '14 days'),
  stripe_customer_id TEXT,
  stripe_subscription_id TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Memberships
CREATE TABLE memberships (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role member_role NOT NULL DEFAULT 'member',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (organization_id, user_id)
);

-- Clients
CREATE TABLE clients (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  cpf TEXT,
  rg TEXT,
  birth_date DATE,
  phone TEXT,
  email TEXT,
  address TEXT,
  status client_status NOT NULL DEFAULT 'solto',
  prison_location TEXT,
  emergency_contact_name TEXT,
  emergency_contact_phone TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Processes
CREATE TABLE processes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  client_id UUID NOT NULL REFERENCES clients(id) ON DELETE RESTRICT,
  cnj_number TEXT NOT NULL,
  court TEXT NOT NULL,
  jurisdiction TEXT NOT NULL,
  crime_type crime_type NOT NULL,
  crime_type_custom TEXT,
  phase process_phase NOT NULL DEFAULT 'consulta_inicial',
  phase_order INTEGER NOT NULL DEFAULT 0,
  start_date DATE NOT NULL,
  expected_end_date DATE,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Deadlines
CREATE TABLE deadlines (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  process_id UUID NOT NULL REFERENCES processes(id) ON DELETE CASCADE,
  description TEXT NOT NULL,
  due_date DATE NOT NULL,
  type deadline_type NOT NULL,
  alert_days_before INTEGER[] NOT NULL DEFAULT '{3,7}',
  notified_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Activities
CREATE TABLE activities (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  process_id UUID REFERENCES processes(id) ON DELETE CASCADE,
  client_id UUID REFERENCES clients(id) ON DELETE CASCADE,
  type activity_type NOT NULL,
  description TEXT NOT NULL,
  occurred_at TIMESTAMPTZ NOT NULL,
  result TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Financials
CREATE TABLE financials (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  process_id UUID NOT NULL UNIQUE REFERENCES processes(id) ON DELETE CASCADE,
  total_agreed NUMERIC(12,2) NOT NULL,
  payment_type payment_type NOT NULL,
  status financial_status NOT NULL DEFAULT 'em_dia',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Payments
CREATE TABLE payments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  financial_id UUID NOT NULL REFERENCES financials(id) ON DELETE CASCADE,
  amount NUMERIC(12,2) NOT NULL,
  paid_at TIMESTAMPTZ NOT NULL,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Indexes
CREATE INDEX idx_memberships_user_id ON memberships(user_id);
CREATE INDEX idx_clients_org ON clients(organization_id);
CREATE INDEX idx_processes_org ON processes(organization_id);
CREATE INDEX idx_processes_client ON processes(client_id);
CREATE INDEX idx_processes_phase ON processes(organization_id, phase);
CREATE INDEX idx_deadlines_due ON deadlines(due_date);
CREATE INDEX idx_activities_process ON activities(process_id);
CREATE INDEX idx_activities_client ON activities(client_id);

-- Updated_at triggers
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN NEW.updated_at = NOW(); RETURN NEW; END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER clients_updated_at BEFORE UPDATE ON clients
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER processes_updated_at BEFORE UPDATE ON processes
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER financials_updated_at BEFORE UPDATE ON financials
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- Helper function: get org_id for current user
CREATE OR REPLACE FUNCTION get_user_org_id()
RETURNS UUID AS $$
  SELECT organization_id FROM memberships WHERE user_id = auth.uid() LIMIT 1;
$$ LANGUAGE sql SECURITY DEFINER STABLE;

-- RLS
ALTER TABLE organizations ENABLE ROW LEVEL SECURITY;
ALTER TABLE memberships ENABLE ROW LEVEL SECURITY;
ALTER TABLE clients ENABLE ROW LEVEL SECURITY;
ALTER TABLE processes ENABLE ROW LEVEL SECURITY;
ALTER TABLE deadlines ENABLE ROW LEVEL SECURITY;
ALTER TABLE activities ENABLE ROW LEVEL SECURITY;
ALTER TABLE financials ENABLE ROW LEVEL SECURITY;
ALTER TABLE payments ENABLE ROW LEVEL SECURITY;

-- Organizations
CREATE POLICY "org_select" ON organizations FOR SELECT
  USING (id = get_user_org_id());
CREATE POLICY "org_update" ON organizations FOR UPDATE
  USING (id = get_user_org_id());

-- Memberships
CREATE POLICY "membership_select" ON memberships FOR SELECT
  USING (user_id = auth.uid() OR organization_id = get_user_org_id());
CREATE POLICY "membership_insert" ON memberships FOR INSERT
  WITH CHECK (organization_id = get_user_org_id());

-- Clients
CREATE POLICY "clients_all" ON clients FOR ALL
  USING (organization_id = get_user_org_id())
  WITH CHECK (organization_id = get_user_org_id());

-- Processes
CREATE POLICY "processes_all" ON processes FOR ALL
  USING (organization_id = get_user_org_id())
  WITH CHECK (organization_id = get_user_org_id());

-- Deadlines (via process)
CREATE POLICY "deadlines_all" ON deadlines FOR ALL
  USING (process_id IN (SELECT id FROM processes WHERE organization_id = get_user_org_id()))
  WITH CHECK (process_id IN (SELECT id FROM processes WHERE organization_id = get_user_org_id()));

-- Activities
CREATE POLICY "activities_all" ON activities FOR ALL
  USING (organization_id = get_user_org_id())
  WITH CHECK (organization_id = get_user_org_id());

-- Financials (via process)
CREATE POLICY "financials_all" ON financials FOR ALL
  USING (process_id IN (SELECT id FROM processes WHERE organization_id = get_user_org_id()))
  WITH CHECK (process_id IN (SELECT id FROM processes WHERE organization_id = get_user_org_id()));

-- Payments (via financial)
CREATE POLICY "payments_all" ON payments FOR ALL
  USING (financial_id IN (
    SELECT f.id FROM financials f
    JOIN processes p ON p.id = f.process_id
    WHERE p.organization_id = get_user_org_id()
  ))
  WITH CHECK (financial_id IN (
    SELECT f.id FROM financials f
    JOIN processes p ON p.id = f.process_id
    WHERE p.organization_id = get_user_org_id()
  ));
