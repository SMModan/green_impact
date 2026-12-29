# GreenImpact database

SQL schema lives in `database/schema.sql`. Local runtime uses SQLite (`server/data/greenimpact.sqlite`) so the platform runs without a separate database server. The same relational model can be moved to MySQL or PostgreSQL.

## Entity relationship diagram

```mermaid
erDiagram
  PLANS ||--o{ ORGANIZATIONS : subscribes
  ORGANIZATIONS ||--o{ USERS : employs
  ORGANIZATIONS ||--o{ MEMBERSHIPS : has
  USERS ||--o{ MEMBERSHIPS : belongs
  ORGANIZATIONS ||--o{ PROJECTS : owns
  PROJECTS ||--o{ PROJECT_SECTORS : tagged
  SECTORS ||--o{ PROJECT_SECTORS : classifies
  PROJECTS ||--o{ ACTIVITIES : contains
  PROJECTS ||--o{ TASKS : contains
  PROJECTS ||--o{ MILESTONES : gates
  PROJECTS ||--o{ PLANTING_LINES : plants
  PLANTS ||--o{ PLANTING_LINES : species
  PROJECTS ||--o{ PROJECT_INDICATORS : measures
  INDICATORS ||--o{ PROJECT_INDICATORS : library
  PROJECT_INDICATORS ||--o{ INDICATOR_READINGS : records
  PROJECTS ||--o{ TENDERS : posts
  TENDERS ||--o{ TENDER_INVITES : invites
  TENDERS ||--o{ TENDER_INTERESTS : receives
  TENDERS ||--o{ BIDS : collects
  PROVIDERS ||--o{ BIDS : submits
  PROVIDERS ||--o{ PROVIDER_SECTORS : serves
  PROVIDERS ||--o{ PROVIDER_LICENSES : uploads
  BIDS ||--o| CONTRACTS : awarded
  CONTRACTS ||--o{ EVIDENCE : proves
  CONTRACTS ||--o{ INVOICES : bills
  CONTRACTS ||--o{ OBJECTIONS : disputes
  ORGANIZATIONS ||--o{ VOLUNTEERS : registers
  ORGANIZATIONS ||--o{ BENEFICIARIES : serves
  ORGANIZATIONS ||--o{ PARTNERS : collaborates
  ORGANIZATIONS ||--o{ REPORTS : publishes
  USERS ||--o{ NOTIFICATIONS : receives
  USERS ||--o{ AUDIT_LOGS : acts
```

## Core tables

| Area | Tables |
| --- | --- |
| Identity | `users`, `memberships`, `organizations`, `plans`, `subscriptions` |
| Delivery | `projects`, `activities`, `tasks`, `milestones`, `planting_lines` |
| Market | `providers`, `tenders`, `tender_invites`, `tender_interests`, `bids`, `contracts` |
| Measurement | `indicators`, `project_indicators`, `indicator_readings`, `evidence`, `reports`, `sroi_studies`, `esg_assessments` |
| Community | `volunteers`, `volunteer_logs`, `beneficiaries`, `partners` |
| Governance | `audit_logs`, `notifications`, `compliance_items`, `ref_library`, `inbox_items` |

## Isolation rules

- Organisation users only read and write rows for their `organization_id`.
- Providers see open tenders and their own bids, contracts and invoices.
- Super admin can verify providers, manage users and read the audit log.
- Beneficiary records stay inside the owning organisation.
