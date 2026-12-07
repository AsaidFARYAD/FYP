# AI-Based Community Hub

Final Year Project, BSCS, COMSATS University Islamabad, Vehari Campus.
The source of truth is the project SDD. Decisions beyond the SDD are recorded in [docs/decisions-log.md](docs/decisions-log.md).

| Part | Folder | Stack (SDD Table 1.2) | Dev address |
|---|---|---|---|
| Frontend | [client/](client/) | React 19, Tailwind CSS 4, Vite | http://localhost:5173 |
| REST API | [server/](server/) | Node.js 22 LTS, Express 5, Mongoose 8 | http://localhost:5000 |
| AI service | [ai-service/](ai-service/) | Python 3.12, FastAPI (scikit-learn added in Increment 4) | http://127.0.0.1:8000 |
| Database | MongoDB Atlas | 15 collections (SDD Fig. 4.21) | n/a |

The browser talks only to the API. Only the API talks to MongoDB and to the AI service.

## Prerequisites

- Node.js 22.12 or newer (`node -v`)
- Python 3.12 (`python --version`)
- Git
- A MongoDB Atlas cluster and its connection string

## First-time setup

Run these from the project root in PowerShell.

### 1. API server

```powershell
cd server
npm install
Copy-Item .env.example .env
```

Open `server/.env` and set at least `MONGODB_URI`, `JWT_SECRET` and `AI_SERVICE_API_KEY`.

### 2. AI service

```powershell
cd ai-service
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements-dev.txt
Copy-Item .env.example .env
```

Set `AI_SERVICE_API_KEY` in `ai-service/.env` to the **same** value as in `server/.env`.

### 3. Client

```powershell
cd client
npm install
```

## Running (three terminals)

| Terminal | Commands |
|---|---|
| API | `cd server` then `npm run dev` |
| AI service | `cd ai-service`, `.\.venv\Scripts\Activate.ps1`, then `uvicorn app.main:app --reload --env-file .env --host 127.0.0.1 --port 8000` |
| Client | `cd client` then `npm run dev` |

## Verifying the setup

| Check | Expected result |
|---|---|
| http://localhost:5000/api/health | `{"status":"ok","service":"api","database":"connected"}` |
| http://127.0.0.1:8000/health | `{"status":"ok","service":"ai"}` |
| http://localhost:5173 | A card saying "Frontend setup is working." |
| http://localhost:5173/api/health | Same JSON as the API (proves the Vite proxy works) |
| `npm test` in `server/` | All unit, integration and security tests pass |
| `npm test` in `client/` | Translation-file tests pass |
| `pytest` in `ai-service/` | All tests pass |

## Shortcuts from the project root

The root `package.json` only forwards commands to `server/` and `client/`, so these work from `Community_hub`: `npm test` (server and client), `npm run test:server`, `npm run test:client`, `npm run dev:server`, `npm run dev:client`, `npm run db:sync`, `npm run seed:settings`, `npm run seed:categories`, `npm run seed:admin`.

## Database setup (once, inside `server/`)

| Command | What it does |
|---|---|
| `npm run db:sync` | Creates the 15 collections and their indexes |
| `npm run seed:settings` | Creates the settings document with the SDD defaults |
| `npm run seed:categories` | Adds the 15 service categories |
| `npm run seed:admin` | Creates the first admin from the `ADMIN_*` values in `.env` (only if no admin exists) |

API reference: [docs/api/increment-1.md](docs/api/increment-1.md).

## Tests

- `server/tests/unit`, `integration`, `security`: `npm test`, or `npm run test:unit` and the like
- Database tests are skipped unless you point them at a **separate test database** (its name must contain `test`) in the same terminal. With MongoDB installed on your PC:
  ```powershell
  $env:TEST_MONGODB_URI = "mongodb://127.0.0.1:27017/community_hub_test"
  npm test
  ```
  Expected: `# pass 67`, `# fail 0`. The tests delete the data they create.
- `client/tests`: `npm test`
- `ai-service/tests/unit`, `integration`, `security`: `pytest`
