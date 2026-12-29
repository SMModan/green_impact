-- GreenImpact PostgreSQL schema
-- Standard relational layout: typed columns, primary keys, foreign keys,
-- check constraints, unique keys, and tenant/query indexes.

CREATE TABLE IF NOT EXISTS schema_migrations (
  id TEXT PRIMARY KEY,
  applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS plans (
  id TEXT PRIMARY KEY,
  code TEXT NOT NULL UNIQUE,
  name_ar TEXT NOT NULL,
  name_en TEXT NOT NULL,
  billing TEXT NOT NULL CHECK (billing IN ('monthly', 'yearly', 'annual')),
  price_sar NUMERIC(14,2) NOT NULL CHECK (price_sar >= 0),
  max_projects INTEGER CHECK (max_projects IS NULL OR max_projects >= 0),
  max_users INTEGER CHECK (max_users IS NULL OR max_users >= 0),
  features_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  trial_days INTEGER NOT NULL DEFAULT 14 CHECK (trial_days >= 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS sectors (
  id TEXT PRIMARY KEY,
  code TEXT NOT NULL UNIQUE,
  name_ar TEXT NOT NULL,
  name_en TEXT NOT NULL,
  summary_ar TEXT,
  summary_en TEXT,
  national_target_ar TEXT,
  national_target_en TEXT,
  sort_order INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS regions (
  id TEXT PRIMARY KEY,
  name_ar TEXT NOT NULL,
  name_en TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS organizations (
  id TEXT PRIMARY KEY,
  name_ar TEXT NOT NULL,
  name_en TEXT NOT NULL,
  type TEXT NOT NULL CHECK (type IN ('nonprofit', 'company', 'public', 'partner', 'government', 'private', 'university', 'other')),
  cr_number TEXT,
  city TEXT,
  region_id TEXT REFERENCES regions(id),
  email TEXT,
  phone TEXT,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('pending', 'info_requested', 'active', 'suspended', 'archived', 'rejected')),
  plan_id TEXT REFERENCES plans(id),
  trial_ends_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS providers (
  id TEXT PRIMARY KEY,
  organization_id TEXT REFERENCES organizations(id),
  name_ar TEXT NOT NULL,
  name_en TEXT NOT NULL,
  cr_number TEXT NOT NULL,
  city TEXT,
  email TEXT,
  phone TEXT,
  bio_ar TEXT,
  bio_en TEXT,
  verification_status TEXT NOT NULL DEFAULT 'pending' CHECK (verification_status IN ('pending', 'info_requested', 'verified', 'rejected')),
  verified_at TIMESTAMPTZ,
  verified_by TEXT,
  rejection_reason TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  first_name TEXT NOT NULL,
  last_name TEXT NOT NULL,
  phone TEXT,
  job_title TEXT,
  role TEXT NOT NULL CHECK (role IN ('super_admin', 'org_admin', 'org_member', 'provider', 'partner', 'volunteer', 'beneficiary', 'government')),
  organization_id TEXT REFERENCES organizations(id),
  provider_id TEXT REFERENCES providers(id),
  locale TEXT NOT NULL DEFAULT 'ar' CHECK (locale IN ('ar', 'en')),
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'inactive', 'pending')),
  mfa_enabled BOOLEAN NOT NULL DEFAULT FALSE,
  last_login_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE providers
  DROP CONSTRAINT IF EXISTS providers_verified_by_fkey;
ALTER TABLE providers
  ADD CONSTRAINT providers_verified_by_fkey FOREIGN KEY (verified_by) REFERENCES users(id);

CREATE TABLE IF NOT EXISTS memberships (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  organization_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  role TEXT NOT NULL,
  permissions_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'invited', 'suspended')),
  UNIQUE (user_id, organization_id)
);

CREATE TABLE IF NOT EXISTS subscriptions (
  id TEXT PRIMARY KEY,
  organization_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  plan_id TEXT NOT NULL REFERENCES plans(id),
  status TEXT NOT NULL CHECK (status IN ('trial', 'active', 'past_due', 'cancelled', 'expired')),
  starts_at TIMESTAMPTZ NOT NULL,
  ends_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS provider_sectors (
  provider_id TEXT NOT NULL REFERENCES providers(id) ON DELETE CASCADE,
  sector_id TEXT NOT NULL REFERENCES sectors(id),
  PRIMARY KEY (provider_id, sector_id)
);

CREATE TABLE IF NOT EXISTS provider_regions (
  provider_id TEXT NOT NULL REFERENCES providers(id) ON DELETE CASCADE,
  region_id TEXT NOT NULL REFERENCES regions(id),
  PRIMARY KEY (provider_id, region_id)
);

CREATE TABLE IF NOT EXISTS provider_licenses (
  id TEXT PRIMARY KEY,
  provider_id TEXT NOT NULL REFERENCES providers(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  license_no TEXT,
  expires_at DATE,
  file_path TEXT,
  status TEXT NOT NULL DEFAULT 'submitted',
  review_note TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE providers ADD COLUMN IF NOT EXISTS nationwide BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE provider_licenses ADD COLUMN IF NOT EXISTS review_note TEXT;
ALTER TABLE provider_licenses ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ NOT NULL DEFAULT NOW();

CREATE TABLE IF NOT EXISTS programs (
  id TEXT PRIMARY KEY,
  organization_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  code TEXT NOT NULL,
  name_ar TEXT NOT NULL,
  name_en TEXT,
  description_ar TEXT,
  description_en TEXT,
  strategic_objective TEXT,
  impact_dimension TEXT,
  manager_id TEXT REFERENCES users(id),
  start_date DATE,
  end_date DATE,
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'active', 'on_hold', 'completed', 'archived')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (organization_id, code)
);

CREATE TABLE IF NOT EXISTS projects (
  id TEXT PRIMARY KEY,
  organization_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  program_id TEXT REFERENCES programs(id),
  code TEXT,
  name_ar TEXT NOT NULL,
  name_en TEXT NOT NULL,
  summary_ar TEXT,
  summary_en TEXT,
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'active', 'on_hold', 'completed', 'archived')),
  budget_sar NUMERIC(14,2) NOT NULL DEFAULT 0 CHECK (budget_sar >= 0),
  start_date DATE,
  end_date DATE,
  region_id TEXT REFERENCES regions(id),
  city TEXT,
  goals_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  project_type TEXT,
  strategic_objective TEXT,
  impact_dimensions_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  manager_id TEXT REFERENCES users(id),
  progress_mode TEXT NOT NULL DEFAULT 'MANUAL' CHECK (progress_mode IN ('MANUAL', 'TASK_BASED')),
  created_by TEXT REFERENCES users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE projects ADD COLUMN IF NOT EXISTS project_type TEXT;
ALTER TABLE projects ADD COLUMN IF NOT EXISTS strategic_objective TEXT;
ALTER TABLE projects ADD COLUMN IF NOT EXISTS impact_dimensions_json JSONB NOT NULL DEFAULT '[]'::jsonb;
ALTER TABLE projects ADD COLUMN IF NOT EXISTS manager_id TEXT REFERENCES users(id);
ALTER TABLE projects ADD COLUMN IF NOT EXISTS progress_mode TEXT NOT NULL DEFAULT 'MANUAL';

CREATE TABLE IF NOT EXISTS project_team (
  id TEXT PRIMARY KEY,
  project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  user_id TEXT NOT NULL REFERENCES users(id),
  project_role TEXT,
  allocation_percentage NUMERIC(5,2),
  UNIQUE (project_id, user_id)
);

CREATE TABLE IF NOT EXISTS project_sectors (
  project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  sector_id TEXT NOT NULL REFERENCES sectors(id),
  PRIMARY KEY (project_id, sector_id)
);

CREATE TABLE IF NOT EXISTS activities (
  id TEXT PRIMARY KEY,
  project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  name_ar TEXT NOT NULL,
  name_en TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'planned',
  start_date DATE,
  end_date DATE,
  owner_id TEXT REFERENCES users(id)
);

CREATE TABLE IF NOT EXISTS tasks (
  id TEXT PRIMARY KEY,
  project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  activity_id TEXT REFERENCES activities(id) ON DELETE SET NULL,
  title TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'in_progress', 'done', 'cancelled')),
  assignee_id TEXT REFERENCES users(id),
  due_date DATE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
ALTER TABLE tasks ADD COLUMN IF NOT EXISTS district TEXT;
ALTER TABLE tasks ADD COLUMN IF NOT EXISTS start_date DATE;
ALTER TABLE tasks ADD COLUMN IF NOT EXISTS end_date DATE;
ALTER TABLE tasks ADD COLUMN IF NOT EXISTS description TEXT;
ALTER TABLE tasks ADD COLUMN IF NOT EXISTS owner_role TEXT;
ALTER TABLE tasks ADD COLUMN IF NOT EXISTS kind TEXT;
ALTER TABLE tasks ADD COLUMN IF NOT EXISTS link TEXT;
ALTER TABLE tasks ADD COLUMN IF NOT EXISTS related_id TEXT;
ALTER TABLE tasks ADD COLUMN IF NOT EXISTS reminder_sent_on DATE;

CREATE TABLE IF NOT EXISTS milestones (
  id TEXT PRIMARY KEY,
  project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  contract_id TEXT,
  title_ar TEXT NOT NULL,
  title_en TEXT NOT NULL,
  due_date DATE,
  amount_sar NUMERIC(14,2) NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'submitted', 'accepted', 'returned', 'invoiced', 'paid')),
  gate TEXT,
  sort_order INTEGER NOT NULL DEFAULT 0
);
ALTER TABLE milestones DROP CONSTRAINT IF EXISTS milestones_status_check;
ALTER TABLE milestones ADD CONSTRAINT milestones_status_check CHECK (status IN ('pending', 'submitted', 'accepted', 'returned', 'invoiced', 'paid'));
ALTER TABLE milestones ADD COLUMN IF NOT EXISTS criterion TEXT NOT NULL DEFAULT 'evidence';
ALTER TABLE milestones ADD COLUMN IF NOT EXISTS target_value NUMERIC(14,2);
ALTER TABLE milestones ADD COLUMN IF NOT EXISTS project_indicator_id TEXT;
ALTER TABLE milestones ADD COLUMN IF NOT EXISTS evidence_id TEXT;
ALTER TABLE milestones ADD COLUMN IF NOT EXISTS submission_note TEXT;
ALTER TABLE milestones ADD COLUMN IF NOT EXISTS rejection_reason TEXT;
ALTER TABLE milestones ADD COLUMN IF NOT EXISTS rejection_count INTEGER NOT NULL DEFAULT 0;
ALTER TABLE milestones ADD COLUMN IF NOT EXISTS start_date DATE;
ALTER TABLE milestones ADD COLUMN IF NOT EXISTS description TEXT;

CREATE TABLE IF NOT EXISTS risks (
  id TEXT PRIMARY KEY,
  project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  severity TEXT NOT NULL DEFAULT 'high' CHECK (severity IN ('low', 'medium', 'high', 'critical')),
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'closed')),
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS plants (
  id TEXT PRIMARY KEY,
  name_ar TEXT NOT NULL,
  name_en TEXT NOT NULL,
  scientific TEXT NOT NULL,
  origin TEXT NOT NULL CHECK (origin IN ('native', 'imported')),
  form TEXT,
  habitats_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  uses_ar TEXT,
  salinity_ppm INTEGER,
  temp_min INTEGER,
  temp_max INTEGER,
  growth TEXT,
  drought TEXT,
  irrigation TEXT,
  flowering TEXT,
  carbon_kg_year NUMERIC(10,2),
  water_m3_year NUMERIC(10,2),
  survival_rate NUMERIC(5,2),
  source TEXT
);

CREATE TABLE IF NOT EXISTS planting_lines (
  id TEXT PRIMARY KEY,
  project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  plant_id TEXT NOT NULL REFERENCES plants(id),
  planned_qty INTEGER NOT NULL CHECK (planned_qty >= 0),
  planted_qty INTEGER NOT NULL DEFAULT 0 CHECK (planted_qty >= 0),
  surviving_qty INTEGER NOT NULL DEFAULT 0 CHECK (surviving_qty >= 0),
  habitat TEXT,
  notes TEXT
);

CREATE TABLE IF NOT EXISTS indicators (
  id TEXT PRIMARY KEY,
  code TEXT NOT NULL UNIQUE,
  sector_id TEXT REFERENCES sectors(id),
  name_ar TEXT NOT NULL,
  name_en TEXT NOT NULL,
  level TEXT,
  unit TEXT,
  baseline TEXT,
  target_2030 TEXT,
  source TEXT,
  standard BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE IF NOT EXISTS project_indicators (
  id TEXT PRIMARY KEY,
  project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  indicator_id TEXT NOT NULL REFERENCES indicators(id),
  baseline NUMERIC(14,2),
  target NUMERIC(14,2),
  current_value NUMERIC(14,2) NOT NULL DEFAULT 0,
  UNIQUE (project_id, indicator_id)
);

CREATE TABLE IF NOT EXISTS indicator_readings (
  id TEXT PRIMARY KEY,
  project_indicator_id TEXT NOT NULL REFERENCES project_indicators(id) ON DELETE CASCADE,
  value NUMERIC(14,2) NOT NULL,
  recorded_at TIMESTAMPTZ NOT NULL,
  evidence_id TEXT,
  notes TEXT,
  recorded_by TEXT REFERENCES users(id)
);

CREATE TABLE IF NOT EXISTS ref_library (
  id TEXT PRIMARY KEY,
  code TEXT NOT NULL UNIQUE,
  name_ar TEXT NOT NULL,
  name_en TEXT NOT NULL,
  issuer TEXT,
  year TEXT,
  summary_ar TEXT,
  summary_en TEXT
);

CREATE TABLE IF NOT EXISTS compliance_items (
  id TEXT PRIMARY KEY,
  code TEXT NOT NULL UNIQUE,
  category TEXT,
  title_ar TEXT NOT NULL,
  title_en TEXT NOT NULL,
  source TEXT
);

CREATE TABLE IF NOT EXISTS tenders (
  id TEXT PRIMARY KEY,
  project_id TEXT NOT NULL REFERENCES projects(id),
  organization_id TEXT NOT NULL REFERENCES organizations(id),
  title_ar TEXT NOT NULL,
  title_en TEXT NOT NULL,
  sector_id TEXT REFERENCES sectors(id),
  region_id TEXT REFERENCES regions(id),
  budget_sar NUMERIC(14,2),
  deadline TIMESTAMPTZ,
  visibility TEXT NOT NULL DEFAULT 'public' CHECK (visibility IN ('public', 'private', 'both')),
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'open', 'closed', 'awarded', 'cancelled')),
  snapshot_json JSONB,
  awarded_bid_id TEXT,
  created_by TEXT REFERENCES users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  posted_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS tender_invites (
  id TEXT PRIMARY KEY,
  tender_id TEXT NOT NULL REFERENCES tenders(id) ON DELETE CASCADE,
  provider_id TEXT REFERENCES providers(id),
  email TEXT,
  token TEXT NOT NULL UNIQUE,
  status TEXT NOT NULL DEFAULT 'sent' CHECK (status IN ('sent', 'opened', 'submitted', 'expired')),
  expires_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS tender_interests (
  id TEXT PRIMARY KEY,
  tender_id TEXT NOT NULL REFERENCES tenders(id) ON DELETE CASCADE,
  org_name TEXT NOT NULL,
  contact_name TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT,
  experience TEXT,
  status TEXT NOT NULL DEFAULT 'new',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS bids (
  id TEXT PRIMARY KEY,
  tender_id TEXT NOT NULL REFERENCES tenders(id) ON DELETE CASCADE,
  provider_id TEXT REFERENCES providers(id),
  invite_id TEXT REFERENCES tender_invites(id),
  amount_sar NUMERIC(14,2) NOT NULL CHECK (amount_sar >= 0),
  duration_days INTEGER,
  methodology TEXT,
  status TEXT NOT NULL DEFAULT 'submitted' CHECK (status IN ('submitted', 'awarded', 'declined', 'withdrawn')),
  submitted_at TIMESTAMPTZ NOT NULL
);

CREATE TABLE IF NOT EXISTS contracts (
  id TEXT PRIMARY KEY,
  tender_id TEXT REFERENCES tenders(id),
  project_id TEXT NOT NULL REFERENCES projects(id),
  organization_id TEXT NOT NULL REFERENCES organizations(id),
  provider_id TEXT NOT NULL REFERENCES providers(id),
  title TEXT NOT NULL,
  value_sar NUMERIC(14,2),
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'offered', 'active', 'completed', 'terminated')),
  agreement_text TEXT,
  starts_at DATE,
  ends_at DATE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
ALTER TABLE contracts DROP CONSTRAINT IF EXISTS contracts_status_check;
ALTER TABLE contracts ADD CONSTRAINT contracts_status_check CHECK (status IN ('draft', 'offered', 'active', 'completed', 'terminated'));
ALTER TABLE contracts ADD COLUMN IF NOT EXISTS contract_number TEXT;
ALTER TABLE contracts ADD COLUMN IF NOT EXISTS offered_at TIMESTAMPTZ;
ALTER TABLE contracts ADD COLUMN IF NOT EXISTS accepted_at TIMESTAMPTZ;
ALTER TABLE contracts ADD COLUMN IF NOT EXISTS terminated_at TIMESTAMPTZ;
ALTER TABLE contracts ADD COLUMN IF NOT EXISTS terminated_by TEXT;
ALTER TABLE contracts ADD COLUMN IF NOT EXISTS termination_category TEXT;
ALTER TABLE contracts ADD COLUMN IF NOT EXISTS termination_reason TEXT;
CREATE UNIQUE INDEX IF NOT EXISTS contracts_number_idx ON contracts (contract_number);

ALTER TABLE milestones
  DROP CONSTRAINT IF EXISTS milestones_contract_id_fkey;
ALTER TABLE milestones
  ADD CONSTRAINT milestones_contract_id_fkey FOREIGN KEY (contract_id) REFERENCES contracts(id);

CREATE TABLE IF NOT EXISTS evidence (
  id TEXT PRIMARY KEY,
  organization_id TEXT REFERENCES organizations(id),
  project_id TEXT REFERENCES projects(id),
  contract_id TEXT REFERENCES contracts(id),
  milestone_id TEXT REFERENCES milestones(id),
  title TEXT NOT NULL,
  kind TEXT CHECK (kind IS NULL OR kind IN ('photo', 'coordinate', 'test', 'report', 'other')),
  notes TEXT,
  lat NUMERIC(10,6),
  lng NUMERIC(10,6),
  file_path TEXT,
  submitted_by TEXT REFERENCES users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS objections (
  id TEXT PRIMARY KEY,
  contract_id TEXT NOT NULL REFERENCES contracts(id),
  milestone_id TEXT REFERENCES milestones(id),
  raised_by TEXT REFERENCES users(id),
  reason TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'mediated', 'closed')),
  ruling TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS invoices (
  id TEXT PRIMARY KEY,
  organization_id TEXT REFERENCES organizations(id),
  provider_id TEXT REFERENCES providers(id),
  contract_id TEXT REFERENCES contracts(id),
  milestone_id TEXT REFERENCES milestones(id),
  subscription_id TEXT REFERENCES subscriptions(id),
  number TEXT UNIQUE,
  kind TEXT NOT NULL CHECK (kind IN ('plan', 'service', 'milestone')),
  amount_sar NUMERIC(14,2) NOT NULL CHECK (amount_sar >= 0),
  status TEXT NOT NULL DEFAULT 'issued' CHECK (status IN ('draft', 'issued', 'paid', 'overdue')),
  issued_at TIMESTAMPTZ,
  paid_at TIMESTAMPTZ
);
ALTER TABLE invoices ADD COLUMN IF NOT EXISTS tax_invoice_number TEXT;
ALTER TABLE invoices ADD COLUMN IF NOT EXISTS vat_sar NUMERIC(14,2) NOT NULL DEFAULT 0;
ALTER TABLE invoices ADD COLUMN IF NOT EXISTS due_at TIMESTAMPTZ;
ALTER TABLE invoices ADD COLUMN IF NOT EXISTS payment_reference TEXT;

CREATE TABLE IF NOT EXISTS contract_disputes (
  id TEXT PRIMARY KEY,
  contract_id TEXT NOT NULL REFERENCES contracts(id) ON DELETE CASCADE,
  milestone_id TEXT REFERENCES milestones(id),
  subject TEXT NOT NULL CHECK (subject IN ('milestone_rejection', 'termination', 'payment', 'other')),
  raised_by TEXT NOT NULL CHECK (raised_by IN ('customer', 'provider')),
  raised_by_user TEXT REFERENCES users(id),
  statement TEXT NOT NULL,
  response TEXT,
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'responded', 'escalated', 'resolved')),
  outcome TEXT,
  decision TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  responded_at TIMESTAMPTZ,
  escalated_at TIMESTAMPTZ,
  resolved_at TIMESTAMPTZ,
  resolved_by TEXT
);

CREATE TABLE IF NOT EXISTS volunteers (
  id TEXT PRIMARY KEY,
  organization_id TEXT REFERENCES organizations(id),
  user_id TEXT REFERENCES users(id),
  name TEXT NOT NULL,
  email TEXT,
  phone TEXT,
  skills TEXT,
  status TEXT NOT NULL DEFAULT 'active',
  hours_total NUMERIC(10,2) NOT NULL DEFAULT 0
);
ALTER TABLE volunteers ADD COLUMN IF NOT EXISTS volunteer_code TEXT;
ALTER TABLE volunteers ADD COLUMN IF NOT EXISTS first_name TEXT;
ALTER TABLE volunteers ADD COLUMN IF NOT EXISTS middle_name TEXT;
ALTER TABLE volunteers ADD COLUMN IF NOT EXISTS last_name TEXT;
ALTER TABLE volunteers ADD COLUMN IF NOT EXISTS region TEXT;
ALTER TABLE volunteers ADD COLUMN IF NOT EXISTS city TEXT;
ALTER TABLE volunteers ADD COLUMN IF NOT EXISTS availability TEXT;
ALTER TABLE volunteers ADD COLUMN IF NOT EXISTS interests TEXT;
ALTER TABLE volunteers ADD COLUMN IF NOT EXISTS admin_new BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE volunteers ADD COLUMN IF NOT EXISTS review_note TEXT;
ALTER TABLE volunteers ADD COLUMN IF NOT EXISTS reviewed_at TIMESTAMPTZ;
ALTER TABLE volunteers ADD COLUMN IF NOT EXISTS reviewed_by TEXT;
ALTER TABLE volunteers ADD COLUMN IF NOT EXISTS info_request TEXT;
ALTER TABLE volunteers ADD COLUMN IF NOT EXISTS info_response TEXT;
ALTER TABLE volunteers ADD COLUMN IF NOT EXISTS info_token TEXT;
ALTER TABLE volunteers ADD COLUMN IF NOT EXISTS locale TEXT;
ALTER TABLE volunteers ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ NOT NULL DEFAULT NOW();
CREATE UNIQUE INDEX IF NOT EXISTS volunteers_org_code_idx ON volunteers (organization_id, volunteer_code);

CREATE TABLE IF NOT EXISTS volunteer_logs (
  id TEXT PRIMARY KEY,
  volunteer_id TEXT NOT NULL REFERENCES volunteers(id) ON DELETE CASCADE,
  project_id TEXT REFERENCES projects(id),
  hours NUMERIC(10,2) NOT NULL CHECK (hours >= 0),
  activity TEXT,
  logged_at TIMESTAMPTZ NOT NULL,
  verified BOOLEAN NOT NULL DEFAULT FALSE
);

CREATE TABLE IF NOT EXISTS volunteer_opportunities (
  id TEXT PRIMARY KEY,
  organization_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  project_id TEXT REFERENCES projects(id) ON DELETE SET NULL,
  title_ar TEXT NOT NULL,
  title_en TEXT,
  description TEXT,
  region TEXT,
  city TEXT,
  required_volunteers INTEGER NOT NULL DEFAULT 1,
  required_skills TEXT,
  status TEXT NOT NULL DEFAULT 'open',
  starts_at DATE,
  ends_at DATE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS volunteer_events (
  id TEXT PRIMARY KEY,
  volunteer_id TEXT NOT NULL REFERENCES volunteers(id) ON DELETE CASCADE,
  kind TEXT NOT NULL,
  actor_role TEXT NOT NULL DEFAULT 'system',
  actor_id TEXT,
  actor_name TEXT,
  message TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_volunteer_events_vol ON volunteer_events(volunteer_id, created_at);

CREATE TABLE IF NOT EXISTS volunteer_interests (
  id TEXT PRIMARY KEY,
  volunteer_id TEXT NOT NULL REFERENCES volunteers(id) ON DELETE CASCADE,
  opportunity_id TEXT NOT NULL REFERENCES volunteer_opportunities(id) ON DELETE CASCADE,
  message TEXT,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'granted', 'declined')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  reviewed_at TIMESTAMPTZ,
  reviewed_by TEXT,
  review_note TEXT,
  UNIQUE (volunteer_id, opportunity_id)
);
CREATE INDEX IF NOT EXISTS idx_volunteer_interests_status ON volunteer_interests(status, created_at);

CREATE TABLE IF NOT EXISTS volunteer_assignments (
  id TEXT PRIMARY KEY,
  volunteer_id TEXT NOT NULL REFERENCES volunteers(id) ON DELETE CASCADE,
  opportunity_id TEXT NOT NULL REFERENCES volunteer_opportunities(id) ON DELETE CASCADE,
  interest_id TEXT REFERENCES volunteer_interests(id) ON DELETE SET NULL,
  status TEXT NOT NULL DEFAULT 'granted' CHECK (status IN ('granted', 'submitted', 'recognized', 'returned')),
  granted_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  granted_by TEXT,
  UNIQUE (volunteer_id, opportunity_id)
);

CREATE TABLE IF NOT EXISTS volunteer_submissions (
  id TEXT PRIMARY KEY,
  assignment_id TEXT NOT NULL REFERENCES volunteer_assignments(id) ON DELETE CASCADE,
  volunteer_id TEXT NOT NULL REFERENCES volunteers(id) ON DELETE CASCADE,
  opportunity_id TEXT NOT NULL REFERENCES volunteer_opportunities(id) ON DELETE CASCADE,
  hours NUMERIC(10,2) NOT NULL CHECK (hours >= 0),
  activity TEXT NOT NULL,
  notes TEXT,
  submitted_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  status TEXT NOT NULL DEFAULT 'submitted' CHECK (status IN ('submitted', 'verified', 'returned')),
  verified_at TIMESTAMPTZ,
  verified_by TEXT,
  review_note TEXT
);
CREATE INDEX IF NOT EXISTS idx_volunteer_submissions_status ON volunteer_submissions(status, submitted_at);

CREATE TABLE IF NOT EXISTS volunteer_recognitions (
  id TEXT PRIMARY KEY,
  volunteer_id TEXT NOT NULL REFERENCES volunteers(id) ON DELETE CASCADE,
  assignment_id TEXT REFERENCES volunteer_assignments(id) ON DELETE SET NULL,
  submission_id TEXT REFERENCES volunteer_submissions(id) ON DELETE SET NULL,
  title_ar TEXT NOT NULL,
  title_en TEXT NOT NULL,
  hours NUMERIC(10,2),
  note TEXT,
  issued_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  issued_by TEXT
);
CREATE INDEX IF NOT EXISTS idx_volunteer_recognitions_vol ON volunteer_recognitions(volunteer_id, issued_at);

CREATE TABLE IF NOT EXISTS beneficiaries (
  id TEXT PRIMARY KEY,
  organization_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  category TEXT,
  city TEXT,
  phone TEXT,
  notes TEXT,
  consent BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE beneficiaries ADD COLUMN IF NOT EXISTS beneficiary_code TEXT;
ALTER TABLE beneficiaries ADD COLUMN IF NOT EXISTS first_name TEXT;
ALTER TABLE beneficiaries ADD COLUMN IF NOT EXISTS middle_name TEXT;
ALTER TABLE beneficiaries ADD COLUMN IF NOT EXISTS last_name TEXT;
ALTER TABLE beneficiaries ADD COLUMN IF NOT EXISTS preferred_name TEXT;
ALTER TABLE beneficiaries ADD COLUMN IF NOT EXISTS gender TEXT;
ALTER TABLE beneficiaries ADD COLUMN IF NOT EXISTS date_of_birth DATE;
ALTER TABLE beneficiaries ADD COLUMN IF NOT EXISTS nationality TEXT;
ALTER TABLE beneficiaries ADD COLUMN IF NOT EXISTS region TEXT;
ALTER TABLE beneficiaries ADD COLUMN IF NOT EXISTS email TEXT;
ALTER TABLE beneficiaries ADD COLUMN IF NOT EXISTS preferred_language TEXT NOT NULL DEFAULT 'ar';
ALTER TABLE beneficiaries ADD COLUMN IF NOT EXISTS status TEXT NOT NULL DEFAULT 'active';
ALTER TABLE beneficiaries ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW();
CREATE UNIQUE INDEX IF NOT EXISTS beneficiaries_org_code_idx ON beneficiaries (organization_id, beneficiary_code);

CREATE TABLE IF NOT EXISTS beneficiary_projects (
  id TEXT PRIMARY KEY,
  organization_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  beneficiary_id TEXT NOT NULL REFERENCES beneficiaries(id) ON DELETE CASCADE,
  project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  status TEXT NOT NULL DEFAULT 'enrolled',
  enrolled_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (beneficiary_id, project_id)
);

CREATE TABLE IF NOT EXISTS consent_definitions (
  id TEXT PRIMARY KEY,
  organization_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  code TEXT NOT NULL,
  title_ar TEXT NOT NULL,
  title_en TEXT,
  purpose_ar TEXT NOT NULL,
  purpose_en TEXT,
  version INTEGER NOT NULL DEFAULT 1,
  status TEXT NOT NULL DEFAULT 'active',
  effective_from DATE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (organization_id, code, version)
);

CREATE TABLE IF NOT EXISTS consent_records (
  id TEXT PRIMARY KEY,
  organization_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  beneficiary_id TEXT NOT NULL REFERENCES beneficiaries(id) ON DELETE CASCADE,
  definition_id TEXT NOT NULL REFERENCES consent_definitions(id) ON DELETE CASCADE,
  channel TEXT,
  status TEXT NOT NULL DEFAULT 'granted',
  recorded_by TEXT REFERENCES users(id),
  recorded_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS assessment_definitions (
  id TEXT PRIMARY KEY,
  organization_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  name_ar TEXT NOT NULL,
  name_en TEXT,
  description TEXT,
  assessment_type TEXT NOT NULL DEFAULT 'custom',
  questions_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  version INTEGER NOT NULL DEFAULT 1,
  status TEXT NOT NULL DEFAULT 'active',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
ALTER TABLE assessment_definitions ADD COLUMN IF NOT EXISTS description TEXT;

CREATE TABLE IF NOT EXISTS assessment_responses (
  id TEXT PRIMARY KEY,
  organization_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  beneficiary_id TEXT NOT NULL REFERENCES beneficiaries(id) ON DELETE CASCADE,
  definition_id TEXT NOT NULL REFERENCES assessment_definitions(id) ON DELETE CASCADE,
  project_id TEXT REFERENCES projects(id) ON DELETE SET NULL,
  answers_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  score NUMERIC(8,2),
  recorded_by TEXT REFERENCES users(id),
  recorded_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS survey_definitions (
  id TEXT PRIMARY KEY,
  organization_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  name_ar TEXT NOT NULL,
  name_en TEXT,
  description TEXT,
  purpose TEXT NOT NULL DEFAULT 'feedback',
  questions_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  version INTEGER NOT NULL DEFAULT 1,
  status TEXT NOT NULL DEFAULT 'active',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS survey_responses (
  id TEXT PRIMARY KEY,
  organization_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  beneficiary_id TEXT NOT NULL REFERENCES beneficiaries(id) ON DELETE CASCADE,
  definition_id TEXT NOT NULL REFERENCES survey_definitions(id) ON DELETE CASCADE,
  project_id TEXT REFERENCES projects(id) ON DELETE SET NULL,
  answers_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  score NUMERIC(8,2),
  recorded_by TEXT REFERENCES users(id),
  recorded_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS beneficiary_attendance (
  id TEXT PRIMARY KEY,
  organization_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  beneficiary_id TEXT NOT NULL REFERENCES beneficiaries(id) ON DELETE CASCADE,
  project_id TEXT REFERENCES projects(id) ON DELETE SET NULL,
  attendance_date DATE NOT NULL,
  status TEXT NOT NULL DEFAULT 'present',
  notes TEXT,
  recorded_by TEXT REFERENCES users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS beneficiary_follow_ups (
  id TEXT PRIMARY KEY,
  organization_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  beneficiary_id TEXT NOT NULL REFERENCES beneficiaries(id) ON DELETE CASCADE,
  project_id TEXT REFERENCES projects(id) ON DELETE SET NULL,
  follow_up_date DATE NOT NULL,
  method TEXT NOT NULL DEFAULT 'phone',
  status TEXT NOT NULL DEFAULT 'planned',
  notes TEXT,
  created_by TEXT REFERENCES users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS partners (
  id TEXT PRIMARY KEY,
  organization_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  partner_org_id TEXT REFERENCES organizations(id),
  name TEXT NOT NULL,
  type TEXT,
  status TEXT NOT NULL DEFAULT 'active',
  notes TEXT
);
ALTER TABLE partners ADD COLUMN IF NOT EXISTS partner_code TEXT;
ALTER TABLE partners ADD COLUMN IF NOT EXISTS name_ar TEXT;
ALTER TABLE partners ADD COLUMN IF NOT EXISTS name_en TEXT;
ALTER TABLE partners ADD COLUMN IF NOT EXISTS sector TEXT;
ALTER TABLE partners ADD COLUMN IF NOT EXISTS registration_number TEXT;
ALTER TABLE partners ADD COLUMN IF NOT EXISTS website TEXT;
ALTER TABLE partners ADD COLUMN IF NOT EXISTS email TEXT;
ALTER TABLE partners ADD COLUMN IF NOT EXISTS phone TEXT;
ALTER TABLE partners ADD COLUMN IF NOT EXISTS region TEXT;
ALTER TABLE partners ADD COLUMN IF NOT EXISTS city TEXT;
ALTER TABLE partners ADD COLUMN IF NOT EXISTS relationship_status TEXT NOT NULL DEFAULT 'active';
ALTER TABLE partners ADD COLUMN IF NOT EXISTS owner_id TEXT REFERENCES users(id);
CREATE UNIQUE INDEX IF NOT EXISTS partners_org_code_idx ON partners (organization_id, partner_code);

CREATE TABLE IF NOT EXISTS partner_agreements (
  id TEXT PRIMARY KEY,
  organization_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  partner_id TEXT NOT NULL REFERENCES partners(id) ON DELETE CASCADE,
  project_id TEXT REFERENCES projects(id) ON DELETE SET NULL,
  agreement_number TEXT NOT NULL,
  title TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'active',
  starts_at DATE,
  ends_at DATE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS partner_projects (
  id TEXT PRIMARY KEY,
  organization_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  partner_id TEXT NOT NULL REFERENCES partners(id) ON DELETE CASCADE,
  project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  role TEXT,
  status TEXT NOT NULL DEFAULT 'active',
  UNIQUE (partner_id, project_id)
);

CREATE TABLE IF NOT EXISTS reports (
  id TEXT PRIMARY KEY,
  organization_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  project_id TEXT REFERENCES projects(id),
  kind TEXT NOT NULL CHECK (kind IN ('impact', 'sroi', 'esg')),
  title TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'in_review', 'approved', 'shared')),
  body_json JSONB,
  created_by TEXT REFERENCES users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  approved_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS sroi_studies (
  id TEXT PRIMARY KEY,
  organization_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  project_id TEXT REFERENCES projects(id),
  investment_sar NUMERIC(14,2),
  social_value_sar NUMERIC(14,2),
  ratio NUMERIC(10,4),
  assumptions TEXT,
  status TEXT NOT NULL DEFAULT 'draft'
);

CREATE TABLE IF NOT EXISTS financial_proxies (
  id TEXT PRIMARY KEY,
  code TEXT NOT NULL UNIQUE,
  name_ar TEXT NOT NULL,
  name_en TEXT,
  impact_domain TEXT,
  proxy_value NUMERIC(14,2) NOT NULL,
  currency TEXT NOT NULL DEFAULT 'SAR',
  price_year INTEGER,
  country TEXT,
  region TEXT,
  source_type TEXT,
  source_title TEXT,
  source_org TEXT,
  source_url TEXT,
  published_at DATE,
  rationale TEXT,
  status TEXT NOT NULL DEFAULT 'draft',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS esg_assessments (
  id TEXT PRIMARY KEY,
  organization_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  environment_score NUMERIC(6,2),
  social_score NUMERIC(6,2),
  governance_score NUMERIC(6,2),
  notes TEXT,
  status TEXT NOT NULL DEFAULT 'draft',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS budgets (
  id TEXT PRIMARY KEY,
  organization_id TEXT REFERENCES organizations(id),
  project_id TEXT REFERENCES projects(id),
  name TEXT NOT NULL,
  fiscal_year TEXT,
  currency TEXT NOT NULL DEFAULT 'SAR',
  total_approved NUMERIC(14,2) NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'approved',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS expenses (
  id TEXT PRIMARY KEY,
  organization_id TEXT REFERENCES organizations(id),
  project_id TEXT REFERENCES projects(id),
  number TEXT,
  expense_date DATE,
  vendor_name TEXT,
  description TEXT,
  amount_sar NUMERIC(14,2) NOT NULL,
  tax_amount NUMERIC(14,2) NOT NULL DEFAULT 0,
  currency TEXT NOT NULL DEFAULT 'SAR',
  status TEXT NOT NULL DEFAULT 'recorded',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS revenues (
  id TEXT PRIMARY KEY,
  organization_id TEXT REFERENCES organizations(id),
  project_id TEXT REFERENCES projects(id),
  revenue_type TEXT,
  description TEXT,
  amount_sar NUMERIC(14,2) NOT NULL,
  currency TEXT NOT NULL DEFAULT 'SAR',
  revenue_date DATE,
  status TEXT NOT NULL DEFAULT 'confirmed',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS payments (
  id TEXT PRIMARY KEY,
  organization_id TEXT REFERENCES organizations(id),
  invoice_id TEXT REFERENCES invoices(id),
  reference TEXT,
  amount_sar NUMERIC(14,2) NOT NULL,
  currency TEXT NOT NULL DEFAULT 'SAR',
  paid_at DATE,
  method TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS purchase_requests (
  id TEXT PRIMARY KEY,
  organization_id TEXT REFERENCES organizations(id),
  project_id TEXT REFERENCES projects(id),
  description TEXT NOT NULL,
  amount_sar NUMERIC(14,2) NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'pending',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS assets (
  id TEXT PRIMARY KEY,
  organization_id TEXT REFERENCES organizations(id),
  project_id TEXT REFERENCES projects(id),
  code TEXT,
  name TEXT NOT NULL,
  category TEXT,
  acquired_at DATE,
  cost_sar NUMERIC(14,2) NOT NULL DEFAULT 0,
  location TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS inventory_items (
  id TEXT PRIMARY KEY,
  organization_id TEXT REFERENCES organizations(id),
  code TEXT,
  name TEXT NOT NULL,
  unit TEXT,
  reorder_level NUMERIC(14,2) NOT NULL DEFAULT 0,
  quantity NUMERIC(14,2) NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS committees (
  id TEXT PRIMARY KEY,
  organization_id TEXT REFERENCES organizations(id),
  name TEXT NOT NULL,
  purpose TEXT,
  status TEXT NOT NULL DEFAULT 'active',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS governance_meetings (
  id TEXT PRIMARY KEY,
  organization_id TEXT REFERENCES organizations(id),
  committee_id TEXT REFERENCES committees(id),
  title TEXT NOT NULL,
  held_at TIMESTAMPTZ,
  status TEXT NOT NULL DEFAULT 'scheduled',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS governance_decisions (
  id TEXT PRIMARY KEY,
  organization_id TEXT REFERENCES organizations(id),
  title TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending',
  due_date DATE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS policies (
  id TEXT PRIMARY KEY,
  organization_id TEXT REFERENCES organizations(id),
  title TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'draft',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS corrective_actions (
  id TEXT PRIMARY KEY,
  organization_id TEXT REFERENCES organizations(id),
  title TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'open',
  due_date DATE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS privacy_breaches (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  severity TEXT,
  occurred_at TIMESTAMPTZ,
  aware_at TIMESTAMPTZ,
  subjects_affected INTEGER,
  details TEXT,
  containment TEXT,
  categories_json JSONB,
  notify_authority BOOLEAN NOT NULL DEFAULT TRUE,
  status TEXT NOT NULL DEFAULT 'open',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS data_subject_requests (
  id TEXT PRIMARY KEY,
  request_type TEXT,
  data_subject TEXT,
  requester_email TEXT,
  received_at TIMESTAMPTZ,
  details TEXT,
  status TEXT NOT NULL DEFAULT 'open',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS retention_policies (
  id TEXT PRIMARY KEY,
  data_category TEXT NOT NULL,
  retention_days INTEGER NOT NULL CHECK (retention_days >= 0),
  period_starts TEXT,
  action_at_expiry TEXT,
  legal_basis TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS transfer_assessments (
  id TEXT PRIMARY KEY,
  endpoint TEXT,
  processing_location TEXT,
  outside_kingdom BOOLEAN NOT NULL DEFAULT FALSE,
  purpose TEXT,
  nature_scope TEXT,
  data_minimization TEXT,
  safeguard TEXT,
  recipient_ability TEXT,
  status TEXT NOT NULL DEFAULT 'under_review',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS data_locations (
  id TEXT PRIMARY KEY,
  component TEXT NOT NULL,
  data_summary TEXT,
  stored_at TEXT,
  backup TEXT,
  processor TEXT,
  leaves_kingdom BOOLEAN NOT NULL DEFAULT FALSE,
  basis TEXT,
  status TEXT NOT NULL DEFAULT 'under_review',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS feature_flags (
  id TEXT PRIMARY KEY,
  code TEXT NOT NULL UNIQUE,
  description TEXT,
  scope TEXT NOT NULL DEFAULT 'platform',
  environment TEXT,
  organization_id TEXT REFERENCES organizations(id),
  share_pct NUMERIC(5,2),
  enabled BOOLEAN NOT NULL DEFAULT TRUE,
  kill_switch BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS backups (
  id TEXT PRIMARY KEY,
  label TEXT,
  status TEXT,
  size_bytes BIGINT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS restore_tests (
  id TEXT PRIMARY KEY,
  backup_id TEXT REFERENCES backups(id),
  result TEXT,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS jobs (
  id TEXT PRIMARY KEY,
  type TEXT NOT NULL,
  status TEXT NOT NULL,
  attempts INTEGER NOT NULL DEFAULT 0,
  max_attempts INTEGER NOT NULL DEFAULT 3,
  scheduled_at TIMESTAMPTZ,
  last_error TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS break_glass (
  id TEXT PRIMARY KEY,
  organization_id TEXT REFERENCES organizations(id),
  reason TEXT NOT NULL,
  duration_minutes INTEGER NOT NULL DEFAULT 60,
  status TEXT NOT NULL DEFAULT 'active',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS pilots (
  id TEXT PRIMARY KEY,
  organization_id TEXT NOT NULL REFERENCES organizations(id),
  status TEXT NOT NULL DEFAULT 'active',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS releases (
  id TEXT PRIMARY KEY,
  version TEXT NOT NULL,
  environment TEXT,
  commit_ref TEXT,
  migration TEXT,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS import_batches (
  id TEXT PRIMARY KEY,
  data_type TEXT NOT NULL,
  filename TEXT,
  rows_imported INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'completed',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS support_tickets (
  id TEXT PRIMARY KEY,
  organization_id TEXT REFERENCES organizations(id),
  support TEXT,
  priority TEXT,
  subject TEXT NOT NULL,
  requirements TEXT,
  status TEXT NOT NULL DEFAULT 'open',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS service_requests (
  id TEXT PRIMARY KEY,
  organization_id TEXT REFERENCES organizations(id),
  service_id TEXT,
  requirements TEXT,
  status TEXT NOT NULL DEFAULT 'new',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS integrations (
  id TEXT PRIMARY KEY,
  code TEXT NOT NULL UNIQUE,
  name_ar TEXT NOT NULL,
  name_en TEXT,
  status TEXT NOT NULL DEFAULT 'available',
  last_sync_at TIMESTAMPTZ,
  error TEXT
);

CREATE TABLE IF NOT EXISTS notifications (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  body TEXT,
  link TEXT,
  type TEXT,
  priority TEXT NOT NULL DEFAULT 'NORMAL',
  read_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
ALTER TABLE notifications ADD COLUMN IF NOT EXISTS type TEXT;
ALTER TABLE notifications ADD COLUMN IF NOT EXISTS priority TEXT NOT NULL DEFAULT 'NORMAL';

CREATE TABLE IF NOT EXISTS audit_logs (
  id TEXT PRIMARY KEY,
  actor_id TEXT REFERENCES users(id),
  organization_id TEXT REFERENCES organizations(id),
  action TEXT NOT NULL,
  entity TEXT,
  entity_id TEXT,
  details_json JSONB,
  ip TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS inbox_items (
  id TEXT PRIMARY KEY,
  kind TEXT NOT NULL CHECK (kind IN ('contact', 'complaint', 'demo', 'participation')),
  name TEXT,
  organization TEXT,
  email TEXT,
  phone TEXT,
  subject TEXT,
  message TEXT,
  status TEXT NOT NULL DEFAULT 'new',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS news_items (
  id TEXT PRIMARY KEY,
  slug TEXT UNIQUE,
  title_ar TEXT NOT NULL,
  title_en TEXT NOT NULL,
  body_ar TEXT,
  body_en TEXT,
  published_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS service_catalog (
  id TEXT PRIMARY KEY,
  name_ar TEXT NOT NULL,
  name_en TEXT NOT NULL,
  summary_ar TEXT,
  summary_en TEXT,
  price_sar NUMERIC(14,2),
  category TEXT
);

CREATE TABLE IF NOT EXISTS password_resets (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  token TEXT NOT NULL UNIQUE,
  expires_at TIMESTAMPTZ NOT NULL,
  used BOOLEAN NOT NULL DEFAULT FALSE
);

CREATE TABLE IF NOT EXISTS settings (
  key TEXT PRIMARY KEY,
  value TEXT
);

CREATE TABLE IF NOT EXISTS cms_site (
  id TEXT PRIMARY KEY,
  payload JSONB NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_by TEXT
);

CREATE TABLE IF NOT EXISTS cms_media (
  id TEXT PRIMARY KEY,
  filename TEXT NOT NULL,
  url TEXT NOT NULL,
  mime TEXT,
  size_bytes INTEGER,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_users_org ON users(organization_id);
CREATE INDEX IF NOT EXISTS idx_users_provider ON users(provider_id);
CREATE INDEX IF NOT EXISTS idx_users_role ON users(role);
CREATE INDEX IF NOT EXISTS idx_orgs_plan ON organizations(plan_id);
CREATE INDEX IF NOT EXISTS idx_orgs_region ON organizations(region_id);
CREATE INDEX IF NOT EXISTS idx_projects_org ON projects(organization_id);
CREATE INDEX IF NOT EXISTS idx_projects_program ON projects(program_id);
CREATE INDEX IF NOT EXISTS idx_projects_status ON projects(status);
CREATE INDEX IF NOT EXISTS idx_programs_org ON programs(organization_id);
CREATE INDEX IF NOT EXISTS idx_tasks_project ON tasks(project_id);
CREATE INDEX IF NOT EXISTS idx_tasks_assignee ON tasks(assignee_id);
CREATE INDEX IF NOT EXISTS idx_milestones_project ON milestones(project_id);
CREATE INDEX IF NOT EXISTS idx_tenders_status ON tenders(status);
CREATE INDEX IF NOT EXISTS idx_tenders_org ON tenders(organization_id);
CREATE INDEX IF NOT EXISTS idx_bids_tender ON bids(tender_id);
CREATE INDEX IF NOT EXISTS idx_contracts_org ON contracts(organization_id);
CREATE INDEX IF NOT EXISTS idx_invoices_org ON invoices(organization_id);
CREATE INDEX IF NOT EXISTS idx_audit_created ON audit_logs(created_at);
CREATE INDEX IF NOT EXISTS idx_notifications_user ON notifications(user_id);
CREATE INDEX IF NOT EXISTS idx_beneficiaries_org ON beneficiaries(organization_id);
CREATE INDEX IF NOT EXISTS idx_volunteers_org ON volunteers(organization_id);

ALTER TABLE organizations DROP CONSTRAINT IF EXISTS organizations_type_check;
ALTER TABLE organizations ADD CONSTRAINT organizations_type_check
  CHECK (type IN ('nonprofit', 'company', 'public', 'partner', 'government', 'private', 'university', 'other'));
ALTER TABLE organizations ADD COLUMN IF NOT EXISTS sector TEXT;
ALTER TABLE organizations DROP CONSTRAINT IF EXISTS organizations_status_check;
ALTER TABLE organizations ADD CONSTRAINT organizations_status_check
  CHECK (status IN ('pending', 'info_requested', 'active', 'suspended', 'archived', 'rejected'));
ALTER TABLE organizations ADD COLUMN IF NOT EXISTS review_note TEXT;
ALTER TABLE organizations ADD COLUMN IF NOT EXISTS info_request TEXT;
ALTER TABLE organizations ADD COLUMN IF NOT EXISTS info_response TEXT;
ALTER TABLE organizations ADD COLUMN IF NOT EXISTS info_token TEXT;
ALTER TABLE organizations ADD COLUMN IF NOT EXISTS reviewed_at TIMESTAMPTZ;
ALTER TABLE organizations ADD COLUMN IF NOT EXISTS reviewed_by TEXT;
ALTER TABLE organizations ADD COLUMN IF NOT EXISTS admin_new BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE providers ADD COLUMN IF NOT EXISTS admin_new BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE providers DROP CONSTRAINT IF EXISTS providers_verification_status_check;
ALTER TABLE providers ADD CONSTRAINT providers_verification_status_check
  CHECK (verification_status IN ('pending', 'info_requested', 'verified', 'rejected', 'suspended'));
ALTER TABLE providers ADD COLUMN IF NOT EXISTS review_note TEXT;
ALTER TABLE providers ADD COLUMN IF NOT EXISTS info_request TEXT;
ALTER TABLE providers ADD COLUMN IF NOT EXISTS info_response TEXT;
ALTER TABLE providers ADD COLUMN IF NOT EXISTS info_token TEXT;
ALTER TABLE providers ADD COLUMN IF NOT EXISTS reviewed_at TIMESTAMPTZ;
ALTER TABLE providers ADD COLUMN IF NOT EXISTS reviewed_by TEXT;
ALTER TABLE providers ADD COLUMN IF NOT EXISTS locale TEXT;
ALTER TABLE organizations ADD COLUMN IF NOT EXISTS signature_name TEXT;
ALTER TABLE organizations ADD COLUMN IF NOT EXISTS signature_data TEXT;
ALTER TABLE organizations ADD COLUMN IF NOT EXISTS signed_at TIMESTAMPTZ;
ALTER TABLE providers ADD COLUMN IF NOT EXISTS signature_name TEXT;
ALTER TABLE providers ADD COLUMN IF NOT EXISTS signature_data TEXT;
ALTER TABLE providers ADD COLUMN IF NOT EXISTS signed_at TIMESTAMPTZ;
ALTER TABLE contracts ADD COLUMN IF NOT EXISTS org_signature_name TEXT;
ALTER TABLE contracts ADD COLUMN IF NOT EXISTS org_signature_data TEXT;
ALTER TABLE contracts ADD COLUMN IF NOT EXISTS org_signed_at TIMESTAMPTZ;
ALTER TABLE contracts ADD COLUMN IF NOT EXISTS provider_signature_name TEXT;
ALTER TABLE contracts ADD COLUMN IF NOT EXISTS provider_signature_data TEXT;
ALTER TABLE contracts ADD COLUMN IF NOT EXISTS provider_signed_at TIMESTAMPTZ;

CREATE TABLE IF NOT EXISTS provider_events (
  id TEXT PRIMARY KEY,
  provider_id TEXT NOT NULL REFERENCES providers(id) ON DELETE CASCADE,
  kind TEXT NOT NULL,
  actor_role TEXT NOT NULL DEFAULT 'system',
  actor_id TEXT,
  actor_name TEXT,
  message TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_provider_events_provider ON provider_events(provider_id, created_at);

CREATE TABLE IF NOT EXISTS outbound_emails (
  id TEXT PRIMARY KEY,
  to_email TEXT NOT NULL,
  subject TEXT NOT NULL,
  body TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'queued',
  related_type TEXT,
  related_id TEXT,
  error TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  sent_at TIMESTAMPTZ
);

ALTER TABLE outbound_emails ADD COLUMN IF NOT EXISTS html TEXT;
ALTER TABLE outbound_emails ADD COLUMN IF NOT EXISTS preview_path TEXT;

ALTER TABLE programs ADD COLUMN IF NOT EXISTS approval_status TEXT NOT NULL DEFAULT 'approved';
ALTER TABLE programs ADD COLUMN IF NOT EXISTS review_note TEXT;
ALTER TABLE programs ADD COLUMN IF NOT EXISTS reviewed_at TIMESTAMPTZ;
ALTER TABLE programs ADD COLUMN IF NOT EXISTS reviewed_by TEXT;
ALTER TABLE programs DROP CONSTRAINT IF EXISTS programs_approval_status_check;
ALTER TABLE programs ADD CONSTRAINT programs_approval_status_check
  CHECK (approval_status IN ('pending', 'approved', 'rejected'));

ALTER TABLE projects ADD COLUMN IF NOT EXISTS approval_status TEXT NOT NULL DEFAULT 'approved';
ALTER TABLE projects ADD COLUMN IF NOT EXISTS review_note TEXT;
ALTER TABLE projects ADD COLUMN IF NOT EXISTS reviewed_at TIMESTAMPTZ;
ALTER TABLE projects ADD COLUMN IF NOT EXISTS reviewed_by TEXT;
ALTER TABLE projects DROP CONSTRAINT IF EXISTS projects_approval_status_check;
ALTER TABLE projects ADD CONSTRAINT projects_approval_status_check
  CHECK (approval_status IN ('pending', 'approved', 'rejected'));

ALTER TABLE bids ADD COLUMN IF NOT EXISTS org_responded_at TIMESTAMPTZ;
ALTER TABLE bids ADD COLUMN IF NOT EXISTS org_response TEXT;
ALTER TABLE bids ADD COLUMN IF NOT EXISTS followup_at TIMESTAMPTZ;
ALTER TABLE bids ADD COLUMN IF NOT EXISTS followup_note TEXT;
ALTER TABLE bids ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ;
ALTER TABLE bids ADD COLUMN IF NOT EXISTS profile_confirmed BOOLEAN DEFAULT FALSE;
ALTER TABLE bids ADD COLUMN IF NOT EXISTS profile_snapshot_json TEXT;
ALTER TABLE bids ADD COLUMN IF NOT EXISTS cr_copy_path TEXT;
ALTER TABLE bids ADD COLUMN IF NOT EXISTS experience_text TEXT;
ALTER TABLE bids ADD COLUMN IF NOT EXISTS experience_path TEXT;
ALTER TABLE bids ADD COLUMN IF NOT EXISTS technical_proposal TEXT;
ALTER TABLE bids ADD COLUMN IF NOT EXISTS technical_path TEXT;
ALTER TABLE bids ADD COLUMN IF NOT EXISTS financial_proposal TEXT;
ALTER TABLE bids ADD COLUMN IF NOT EXISTS financial_path TEXT;
UPDATE bids SET org_responded_at = submitted_at
  WHERE status IN ('awarded', 'declined', 'withdrawn') AND org_responded_at IS NULL;

CREATE TABLE IF NOT EXISTS bid_messages (
  id TEXT PRIMARY KEY,
  bid_id TEXT NOT NULL REFERENCES bids(id) ON DELETE CASCADE,
  sender_id TEXT REFERENCES users(id),
  sender_role TEXT NOT NULL,
  body TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_bid_messages_bid ON bid_messages(bid_id);
CREATE INDEX IF NOT EXISTS idx_projects_approval ON projects(approval_status);
CREATE INDEX IF NOT EXISTS idx_programs_approval ON programs(approval_status);

CREATE TABLE IF NOT EXISTS organization_events (
  id TEXT PRIMARY KEY,
  organization_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  kind TEXT NOT NULL,
  actor_role TEXT NOT NULL DEFAULT 'system',
  actor_id TEXT,
  actor_name TEXT,
  message TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_organization_events_org ON organization_events(organization_id, created_at);

INSERT INTO schema_migrations (id) VALUES ('001_postgresql_baseline')
ON CONFLICT (id) DO NOTHING;

ALTER TABLE providers ADD COLUMN IF NOT EXISTS logo_path TEXT;
ALTER TABLE providers ADD COLUMN IF NOT EXISTS vat_number TEXT;
ALTER TABLE organizations ADD COLUMN IF NOT EXISTS vat_number TEXT;
ALTER TABLE invoices ADD COLUMN IF NOT EXISTS service_id TEXT;
ALTER TABLE invoices ADD COLUMN IF NOT EXISTS description TEXT;
ALTER TABLE invoices ADD COLUMN IF NOT EXISTS nature_ar TEXT;
ALTER TABLE invoices ADD COLUMN IF NOT EXISTS nature_en TEXT;
ALTER TABLE invoices DROP CONSTRAINT IF EXISTS invoices_status_check;
ALTER TABLE invoices ADD CONSTRAINT invoices_status_check CHECK (status IN ('draft', 'issued', 'paid', 'overdue', 'returned', 'rejected'));
ALTER TABLE invoices ADD COLUMN IF NOT EXISTS rejection_reason TEXT;
ALTER TABLE invoices ADD COLUMN IF NOT EXISTS review_comment TEXT;
ALTER TABLE invoices ADD COLUMN IF NOT EXISTS expected_amount_sar NUMERIC(14,2);
ALTER TABLE invoices ADD COLUMN IF NOT EXISTS reviewed_at TIMESTAMPTZ;
ALTER TABLE invoices ADD COLUMN IF NOT EXISTS reviewed_by TEXT;

CREATE TABLE IF NOT EXISTS invoice_messages (
  id TEXT PRIMARY KEY,
  invoice_id TEXT NOT NULL REFERENCES invoices(id) ON DELETE CASCADE,
  sender_id TEXT REFERENCES users(id),
  sender_role TEXT NOT NULL,
  body TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_invoice_messages_invoice ON invoice_messages(invoice_id, created_at);

CREATE TABLE IF NOT EXISTS project_types (
  id TEXT PRIMARY KEY,
  code TEXT NOT NULL UNIQUE,
  name_ar TEXT NOT NULL,
  name_en TEXT NOT NULL,
  description_ar TEXT,
  description_en TEXT,
  sort_order INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'inactive')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS project_type_kpis (
  id TEXT PRIMARY KEY,
  project_type_id TEXT NOT NULL REFERENCES project_types(id) ON DELETE CASCADE,
  indicator_id TEXT REFERENCES indicators(id),
  code TEXT NOT NULL,
  name_ar TEXT NOT NULL,
  name_en TEXT NOT NULL,
  description_ar TEXT,
  description_en TEXT,
  unit TEXT,
  level TEXT,
  default_baseline NUMERIC(14,2) NOT NULL DEFAULT 0,
  default_target NUMERIC(14,2) NOT NULL DEFAULT 0,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (project_type_id, code)
);
CREATE INDEX IF NOT EXISTS idx_project_type_kpis_type ON project_type_kpis(project_type_id, sort_order);
ALTER TABLE project_type_kpis ADD COLUMN IF NOT EXISTS description_ar TEXT;
ALTER TABLE project_type_kpis ADD COLUMN IF NOT EXISTS description_en TEXT;

ALTER TABLE users DROP CONSTRAINT IF EXISTS users_role_check;
ALTER TABLE users ADD CONSTRAINT users_role_check CHECK (role IN ('super_admin', 'platform_staff', 'org_admin', 'org_member', 'provider', 'partner', 'volunteer', 'beneficiary', 'government'));
ALTER TABLE users ADD COLUMN IF NOT EXISTS permissions_json JSONB NOT NULL DEFAULT '[]'::jsonb;

ALTER TABLE projects DROP CONSTRAINT IF EXISTS projects_approval_status_check;
ALTER TABLE projects ADD CONSTRAINT projects_approval_status_check
  CHECK (approval_status IN ('pending', 'approved', 'rejected', 'cancelled', 'disapproved'));

ALTER TABLE project_indicators ADD COLUMN IF NOT EXISTS approval_status TEXT NOT NULL DEFAULT 'approved';
ALTER TABLE project_indicators ADD COLUMN IF NOT EXISTS review_note TEXT;
ALTER TABLE project_indicators ADD COLUMN IF NOT EXISTS kpi_id TEXT;
ALTER TABLE project_indicators DROP CONSTRAINT IF EXISTS project_indicators_approval_status_check;
ALTER TABLE project_indicators ADD CONSTRAINT project_indicators_approval_status_check
  CHECK (approval_status IN ('pending', 'approved', 'rejected'));

ALTER TABLE invoices ADD COLUMN IF NOT EXISTS project_indicator_id TEXT;

ALTER TABLE news_items ADD COLUMN IF NOT EXISTS image_path TEXT;
ALTER TABLE news_items ADD COLUMN IF NOT EXISTS status TEXT NOT NULL DEFAULT 'published';
ALTER TABLE news_items ADD COLUMN IF NOT EXISTS created_by TEXT;
ALTER TABLE news_items ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ;
ALTER TABLE news_items ADD COLUMN IF NOT EXISTS blocks_json JSONB NOT NULL DEFAULT '[]'::jsonb;

CREATE TABLE IF NOT EXISTS gallery_categories (
  id TEXT PRIMARY KEY,
  name_ar TEXT NOT NULL,
  name_en TEXT NOT NULL,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS gallery_items (
  id TEXT PRIMARY KEY,
  title_ar TEXT,
  title_en TEXT,
  caption_ar TEXT,
  caption_en TEXT,
  image_path TEXT NOT NULL,
  sort_order INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'published',
  created_by TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ
);

ALTER TABLE gallery_items ADD COLUMN IF NOT EXISTS category_id TEXT REFERENCES gallery_categories(id);

INSERT INTO gallery_categories (id, name_ar, name_en, sort_order) VALUES
  ('gcat_planting', 'التشجير', 'Planting', 1),
  ('gcat_water', 'المياه', 'Water', 2),
  ('gcat_community', 'المجتمع', 'Community', 3),
  ('gcat_events', 'الفعاليات', 'Events', 4),
  ('gcat_projects', 'المشاريع', 'Projects', 5),
  ('gcat_general', 'عام', 'General', 6)
ON CONFLICT (id) DO NOTHING;

UPDATE gallery_items SET category_id = 'gcat_general' WHERE category_id IS NULL;

ALTER TABLE programs ADD COLUMN IF NOT EXISTS region_ids JSONB NOT NULL DEFAULT '[]'::jsonb;
ALTER TABLE programs ADD COLUMN IF NOT EXISTS sector_ids JSONB NOT NULL DEFAULT '[]'::jsonb;
ALTER TABLE programs ADD COLUMN IF NOT EXISTS published_kpi_set_id TEXT;

CREATE TABLE IF NOT EXISTS kpi_sets (
  id TEXT PRIMARY KEY,
  program_id TEXT NOT NULL REFERENCES programs(id) ON DELETE CASCADE,
  version INTEGER NOT NULL DEFAULT 1,
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published', 'archived')),
  document_path TEXT,
  notes TEXT,
  created_by TEXT,
  published_by TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  published_at TIMESTAMPTZ,
  UNIQUE (program_id, version)
);

CREATE TABLE IF NOT EXISTS kpi_set_items (
  id TEXT PRIMARY KEY,
  kpi_set_id TEXT NOT NULL REFERENCES kpi_sets(id) ON DELETE CASCADE,
  name_ar TEXT NOT NULL,
  name_en TEXT,
  description_ar TEXT,
  description_en TEXT,
  parameter TEXT,
  required_value TEXT,
  unit TEXT,
  mandatory BOOLEAN NOT NULL DEFAULT TRUE,
  source_clause TEXT,
  source_page TEXT,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE tenders ADD COLUMN IF NOT EXISTS kpi_set_id TEXT;
ALTER TABLE tenders ADD COLUMN IF NOT EXISTS kpi_snapshot_json JSONB;

ALTER TABLE bids ADD COLUMN IF NOT EXISTS technical_status TEXT NOT NULL DEFAULT 'pending';
ALTER TABLE bids ADD COLUMN IF NOT EXISTS technical_review_note TEXT;
ALTER TABLE bids ADD COLUMN IF NOT EXISTS technical_reviewed_at TIMESTAMPTZ;
ALTER TABLE bids ADD COLUMN IF NOT EXISTS technical_reviewed_by TEXT;
ALTER TABLE bids DROP CONSTRAINT IF EXISTS bids_status_check;
ALTER TABLE bids ADD CONSTRAINT bids_status_check CHECK (status IN ('submitted', 'returned', 'awarded', 'declined', 'withdrawn'));

CREATE TABLE IF NOT EXISTS bid_kpi_answers (
  id TEXT PRIMARY KEY,
  bid_id TEXT NOT NULL REFERENCES bids(id) ON DELETE CASCADE,
  kpi_item_id TEXT NOT NULL,
  answer_text TEXT,
  document_path TEXT,
  review_status TEXT NOT NULL DEFAULT 'pending' CHECK (review_status IN ('pending', 'pass', 'fail', 'needs_review')),
  review_note TEXT,
  reviewed_by TEXT,
  reviewed_at TIMESTAMPTZ,
  UNIQUE (bid_id, kpi_item_id)
);

ALTER TABLE project_types ADD COLUMN IF NOT EXISTS sector_id TEXT REFERENCES sectors(id);
ALTER TABLE project_type_kpis ADD COLUMN IF NOT EXISTS evaluations_json JSONB NOT NULL DEFAULT '[]'::jsonb;
ALTER TABLE programs ADD COLUMN IF NOT EXISTS program_type TEXT;
ALTER TABLE kpi_set_items ADD COLUMN IF NOT EXISTS evaluations_json JSONB NOT NULL DEFAULT '[]'::jsonb;
ALTER TABLE kpi_set_items ADD COLUMN IF NOT EXISTS source_kpi_id TEXT;
ALTER TABLE bid_kpi_answers ADD COLUMN IF NOT EXISTS evaluation_results_json JSONB NOT NULL DEFAULT '[]'::jsonb;

ALTER TABLE project_type_kpis ADD COLUMN IF NOT EXISTS national_baseline TEXT;
ALTER TABLE project_type_kpis ADD COLUMN IF NOT EXISTS national_target TEXT;
ALTER TABLE kpi_set_items ADD COLUMN IF NOT EXISTS level TEXT;
ALTER TABLE kpi_set_items ADD COLUMN IF NOT EXISTS national_baseline TEXT;
ALTER TABLE kpi_set_items ADD COLUMN IF NOT EXISTS national_target TEXT;

ALTER TABLE plans ADD COLUMN IF NOT EXISTS summary_ar TEXT;
ALTER TABLE plans ADD COLUMN IF NOT EXISTS summary_en TEXT;
ALTER TABLE plans ADD COLUMN IF NOT EXISTS highlights_ar TEXT;
ALTER TABLE plans ADD COLUMN IF NOT EXISTS highlights_en TEXT;
ALTER TABLE plans ADD COLUMN IF NOT EXISTS cta_ar TEXT;
ALTER TABLE plans ADD COLUMN IF NOT EXISTS cta_en TEXT;
ALTER TABLE plans ADD COLUMN IF NOT EXISTS featured BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE plans ADD COLUMN IF NOT EXISTS sort_order INTEGER NOT NULL DEFAULT 0;

ALTER TABLE service_catalog ADD COLUMN IF NOT EXISTS category_ar TEXT;
ALTER TABLE service_catalog ADD COLUMN IF NOT EXISTS category_en TEXT;
ALTER TABLE service_catalog ADD COLUMN IF NOT EXISTS sort_order INTEGER NOT NULL DEFAULT 0;
