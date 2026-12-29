# Architecture

```mermaid
flowchart LR
  Browser[React SPA] -->|REST JSON + JWT| API[Node Express]
  API --> SQL[(SQLite SQL)]
  API --> Files[uploads]
```

## Stack

- **SQL**: relational schema in `database/schema.sql`, executed on SQLite for local run
- **Node**: Express API on port 4000, JWT sessions, role checks, audit log
- **React**: Vite SPA on port 5173, Arabic/English, RTL, light/dark

## Portals

| Portal | Path | Role |
| --- | --- | --- |
| Public site | `/` | anonymous |
| Super admin | `/admin` | `super_admin` |
| Client workspace | `/app` | `org_admin`, `org_member` |
| Provider | `/provider` | `provider` |
| Partner | `/partner` | `partner` |
| Volunteer | `/volunteer` | `volunteer` |
| Beneficiary | `/beneficiary` | `beneficiary` |
| Government | `/government` | `government` |

## Security notes

- Passwords are hashed with bcrypt.
- API routes require a signed JWT except public catalogue and tender browse/interest.
- Organisation data is scoped on the server.
- Tender scope is snapshotted at posting.
