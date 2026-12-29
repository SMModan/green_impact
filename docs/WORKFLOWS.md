# GreenImpact workflows

## Three-party lifecycle

```mermaid
flowchart LR
  Client[Client organisation] -->|plan, tender, accept| Platform[GreenImpact]
  Provider[Service provider] -->|licences, bid, evidence| Platform
  Platform -->|verify, match, audit, measure| Client
  Platform -->|matched tenders and invitations| Provider
  Client <-->|service agreement and milestones| Provider
```

## End-to-end stages

```mermaid
flowchart TD
  A[1 Join and verify] --> B[2 Plan the project]
  B --> C[3 Tender and award]
  C --> D[4 Contract and deliver]
  D --> E[5 Measure and report]
  E --> F[6 Pay and rate]
```

### 1. Join and verify
- Client picks a plan, creates the organisation and invites the team.
- Provider registers CR, sectors and licences.
- Super admin verifies the commercial registration before the firm appears in the public directory.

### 2. Plan the project
- Client creates a project with goals, sectors, budget, indicators and an optional planting plan.
- Species filter and carbon/water calculator feed the planting lines.

### 3. Tender and award
- Posting freezes a project snapshot.
- Public tenders can be browsed without an account.
- Interest leads to a private invitation token.
- Each invitation accepts one bid. Bids stay hidden from other providers.
- Award declines losing bids and drafts a service agreement.

### 4. Contract and deliver
- Client activates the draft agreement.
- Provider submits each milestone with field evidence.
- Client accepts or returns the milestone.

### 5. Measure and report
- Field quantities update planting and tree indicators.
- Client prepares impact, SROI or ESG reports and approves them internally.

### 6. Pay and rate
- Platform invoices plans and paid services.
- Provider invoices accepted milestones.
- Performance record appears only after 3 accepted milestones.
- Objection rulings are mediation only and bind no party.

## Tender trust controls

```mermaid
sequenceDiagram
  participant C as Client
  participant P as Platform
  participant S as Provider
  C->>P: Post tender and freeze scope
  P->>S: Match by sector and region
  S->>P: Register interest
  C->>P: Issue private invitation
  S->>P: Submit one bid
  C->>P: Compare and award
  P->>C: Draft contract
  P->>S: Notify award
```

## Role portals

```mermaid
flowchart TB
  Login[Signed session] --> SA[Super admin]
  Login --> OA[Organisation admin / member]
  Login --> PR[Provider]
  Login --> PA[Partner]
  Login --> VO[Volunteer]
  Login --> BE[Beneficiary]
  Login --> GV[Government]
  SA --> Verify[Users, orgs, verification, audit]
  OA --> Work[Projects, tenders, impact, finance]
  PR --> Bid[Opportunities, contracts, evidence]
  GV --> Watch[National overview and approved reports]
```
