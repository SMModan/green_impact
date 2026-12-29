# الأثر الأخضر · GreenImpact V1

Complete SQL + Node + React rebuild of the GreenImpact platform: public site, super admin, client workspace, provider portal, and partner / volunteer / beneficiary / government portals.

The previous AI-built super admin at [greenimpact.kinnovance.com](https://greenimpact.kinnovance.com/) was used as a functional reference. This repository is a clean implementation of the Version 1 workflows in the project PDFs.

## What you get

- Public bilingual site (Arabic RTL + English) with plans, sectors, plant library, species filter, carbon/water calculator, verified providers and open tenders
- Super admin: users, organisations, provider verification, inbox, invoices, libraries, audit log
- Client organisation: projects, planting, indicators, tenders, bid comparison, contracts, milestones, evidence, SROI/ESG, finance, volunteers, beneficiaries, partners, team
- Provider: opportunities, bids, contracts, milestone delivery, performance visibility
- Partner, volunteer, beneficiary and government portals
- SQL schema, seed data, DB diagram and workflow diagrams

## Requirements

- Node.js 22+ (this machine already has Node 22 via nvm)
- npm

SQLite is used as the SQL engine so the app runs immediately. Schema is standard SQL in `database/schema.sql`.

## Start

```bash
# from d:\green_park
npm run setup
```

Then open two terminals:

```bash
npm run dev
npm run dev:client
```

- App: http://127.0.0.1:5173
- API: http://127.0.0.1:4000/api/health

On Windows you can also run `start.bat`.

## Demo accounts

| Role | Email | Password |
| --- | --- | --- |
| Super admin | `alsubaie1419@gmail.com` | `Subaie@2030` |
| Client org admin | `client@greenimpact.sa` | `Client@2030` |
| Project manager | `manager@greenimpact.sa` | `Manager@2030` |
| Verified provider | `provider@greenimpact.sa` | `Provider@2030` |
| Pending provider | `nursery@greenimpact.sa` | `Nursery@2030` |
| Partner | `partner@greenimpact.sa` | `Partner@2030` |
| Volunteer | `volunteer@greenimpact.sa` | `Volunteer@2030` |
| Beneficiary | `beneficiary@greenimpact.sa` | `Beneficiary@2030` |
| Government | `gov@greenimpact.sa` | `Gov@2030` |
| Riyadh client admin | `riyadh@greenimpact.sa` | `Riyadh@2030` |
| Oasis Water admin | `oasis@greenimpact.sa` | `Oasis@2030` |
| Green Cover provider | `landscape@greenimpact.sa` | `Landscape@2030` |
| Smart Irrigation provider | `water@greenimpact.sa` | `Water@2030` |
| Najd Recycling provider | `recycle@greenimpact.sa` | `Recycle@2030` |

The login page includes one-click demo buttons for every role.

## Suggested walkthrough

1. Open the public marketplace and register interest on an open tender.
2. Sign in as super admin and verify a pending provider.
3. Sign in as the client, open **Green Roads — Sector One**, post a tender, compare bids and award.
4. Sign in as the provider, submit a milestone with evidence, then review invoices and objections.
5. Sign in as the client, accept the milestone and review indicators / SROI.
6. Sign in as super admin and record a non-binding mediation ruling on the open objection.

## Tests

With the API running:

```bash
npm test
```

## Diagrams

- [Architecture](docs/ARCHITECTURE.md)
- [Database ER diagram](docs/DATABASE.md)
- [Workflow diagrams](docs/WORKFLOWS.md)

## Notes

- The live reference super admin required a 6-digit MFA code that was not available, so authenticated screens were rebuilt from the public site, discovered app routes, and the two project PDFs.
- Platform objection rulings are recorded as mediation only.
- Carbon and water figures are indicative estimates, not certified credits.
