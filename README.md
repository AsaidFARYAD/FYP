# AI-Based Community Hub

Final Year Project, BSCS, COMSATS University Islamabad, Vehari Campus.
The source of truth is the project SDD. Decisions beyond the SDD are recorded in [docs/decisions-log.md](docs/decisions-log.md).

| Part | Folder | Stack (SDD Table 1.2) | Dev address |
|---|---|---|---|
| Frontend | [client/](client/) | React 19, Tailwind CSS 4, Vite | http://localhost:5173 |
| REST API | [server/](server/) | Node.js 22 LTS, Express 5, Mongoose 8 | http://localhost:5000 |
| AI service | [ai-service/](ai-service/) | Python 3.12, FastAPI, scikit-learn | http://127.0.0.1:8000 |
| Database | MongoDB (local in development, Atlas when deployed) | 15 collections (SDD Fig. 4.21) | mongodb://127.0.0.1:27017 |

The browser talks only to the API. Only the API talks to MongoDB and to the AI service.

## Prerequisites

- Node.js 22.12 or newer (`node -v`)
- Python 3.12 (`python --version`)
- Git
- MongoDB: a local MongoDB server for development, or a MongoDB Atlas cluster and its connection string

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
| http://localhost:5173 | The home page with search, categories and the language switch |
| http://localhost:5173/api/health | Same JSON as the API (proves the Vite proxy works) |
| `npm test` in `server/` | All unit, integration and security tests pass |
| `npm test` in `client/` | Translation and helper tests pass |
| `pytest` in `ai-service/` | All tests pass |

## Shortcuts from the project root

The root `package.json` only forwards commands to `server/` and `client/`, so these work from `Community_hub`: `npm test` (server and client), `npm run test:server`, `npm run test:client`, `npm run dev:server`, `npm run dev:client`, `npm run db:sync`, `npm run seed:settings`, `npm run seed:categories`, `npm run seed:admin`.

## Database setup (once, inside `server/`)

| Command | What it does |
|---|---|
| `npm run db:sync` | Creates the 15 collections and their indexes |
| `npm run seed:settings` | Creates the settings document with the SDD defaults |
| `npm run seed:categories` | Adds the 15 service categories and the 8 shop categories |
| `npm run seed:admin` | Creates the first admin from the `ADMIN_*` values in `.env` (only if no admin exists) |

Then train the first AI model, inside `ai-service/` with the virtual environment active: `python -m app.training.train` (development sample) or `python -m app.training.train data/raw/<collected file>.csv`. See [ai-service/data/README.md](ai-service/data/README.md).

API reference: [docs/api/README.md](docs/api/README.md) (every endpoint, Increments 1 to 6, and the AI service).

## Tests

- `server/tests/unit`, `integration`, `security`: `npm test`, or `npm run test:unit` and the like
- Database tests are skipped unless you point them at a **separate test database** (its name must contain `test`) in the same terminal. With MongoDB installed on your PC:
  ```powershell
  $env:TEST_MONGODB_URI = "mongodb://127.0.0.1:27017/community_hub_test"
  npm test
  ```
  Expected: `# pass 183`, `# fail 0` (without the test database: `# pass 71`). The tests delete the data they create.
- `client/tests`: `npm test` (expected `# pass 41`), then `npm run build`
- `ai-service/tests/unit`, `integration`, `security`: `.\.venv\Scripts\python.exe -m pytest -q` (expected `35 passed`)

## Other checks and tools (inside `server/` unless noted)

| Command | What it does |
|---|---|
| `npm run dev:postman-accounts` | Creates the 6 Postman test accounts; add `-- remove` to delete them and their data |
| `npm run dev:demo-data` | Fills the local database with realistic demo data around Vehari (customers, verified providers, shops, jobs, offers, reviews; password `Demo12345`); add `-- remove` to delete it |
| `npx -y newman@6 run docs/postman/increment-6.postman_collection.json --working-dir docs/postman` | Runs a Postman collection from the project root (API and AI service running; change the number for other increments). Reports: [docs/test-reports/](docs/test-reports/) |
| `npm run perf:check` | Measures PER-1, PER-2 and PER-4 with 10,000 generated providers. Needs `$env:PERF_MONGODB_URI` set to a database whose name contains `perf` (it is dropped afterwards) and the AI service running |
| `npm run backup` | Copies the database with `mongodump` and keeps the newest 14 copies; nightly when `BACKUP_ENABLED=true` |
| `npm run dev:verify-provider -- <email>`, `npm run dev:approve-shop -- <email>` | Development shortcuts that verify a provider or approve a shop (by the account's email) without the admin pages |

## Deployment

Render (two free web services) and MongoDB Atlas, set up from [render.yaml](render.yaml). Step-by-step guide: [docs/deployment.md](docs/deployment.md). To try production mode locally: build the client, then start the API with `NODE_ENV=production` and `CLIENT_DIST_DIR=../client/dist` (launch entry `server-prod`, port 5050).

Requirement-by-requirement status: [docs/test-reports/final-requirements-check.md](docs/test-reports/final-requirements-check.md). Progress and commits: [PROJECT_PROCESS.md](PROJECT_PROCESS.md).
