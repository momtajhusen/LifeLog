# LifeLog Backend

Private personal & family asset vault API. Single-account only — no multi-tenant SaaS.

## Stack

- Node.js + Express + TypeScript
- MongoDB + Mongoose
- Zod validation
- argon2id passwords, JWT access + rotating refresh tokens
- AES-256-GCM for sensitive field encryption

## Setup

```bash
cp .env.example .env
# Edit .env — set SETUP_SECRET, token secrets, FIELD_ENCRYPTION_KEY
make install
make seed      # seeds default AssetTypes (idempotent)
make run      # http://localhost:4100
```

| Command | What it does |
|---------|----------------|
| `make run` | Start API in watch mode |
| `make test` | Run tests |
| `make seed` | Seed asset types |
| `make health` | Curl `/api/v1/health` |
| `make stop` | Kill process on port 4100 |

## Auth (one account)

1. `POST /api/v1/auth/register` with `{ email, password, name, setupSecret }` — only works when no user exists and `setupSecret` matches `.env`.
2. `POST /api/v1/auth/login` → access + refresh tokens.
3. `POST /api/v1/auth/refresh` with refresh token → new pair (old refresh revoked).
4. `POST /api/v1/auth/logout` (authenticated) → revoke refresh token.

## Main routes

| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/v1/health` | Health check |
| GET/POST | `/api/v1/asset-types` | List / create custom types |
| GET/PATCH/DELETE | `/api/v1/asset-types/:id` | Type CRUD |
| GET/POST | `/api/v1/assets` | List (filter) / create |
| GET/PATCH/DELETE | `/api/v1/assets/:id` | Asset CRUD |

Money is stored as integer **paisa**. Area as **m²**. Weight as **grams**.

## Tests

```bash
npm test
```

Uses an in-memory MongoDB. Does not touch your local `lifelog` database.

## Security notes

- Never commit `.env`
- `FIELD_ENCRYPTION_KEY` and JWT secrets must be strong random values
- Production: terminate TLS at reverse proxy / use HTTPS
