# IntHub — API + Data Sync Platform

Connects multiple APIs, normalizes their data into a single schema, and shows everything in a dashboard. Think mini Zapier / ETL tool.

## Stack (all free)

| Layer | Tech |
|-------|------|
| Frontend | React 18 + TypeScript + Vite + TailwindCSS |
| Charts | Recharts |
| Data fetching | TanStack Query |
| Backend | Node.js + Express + TypeScript |
| Database | PostgreSQL via Supabase |
| Auth | Supabase Auth |
| Backend hosting | Render |
| Frontend hosting | Vercel |

## Features

- 3 API integrations: OpenWeatherMap, Alpha Vantage (stocks), Mock CRM
- Field-mapping transform layer — normalizes each API's shape into one consistent record format
- Background sync via node-cron (every 15 min), manual trigger from the UI
- Retry with exponential backoff + jitter on every external call
- Winston logging written to rotating files and persisted to Supabase so you can see it in the dashboard
- Light/dark mode toggle

## Project layout

```
inthub/
├── backend/
│   └── src/
│       ├── jobs/         cron scheduler + syncIntegration()
│       ├── routes/       integrations, data, logs, jobs, metrics
│       ├── services/     weather, finance, crm, transformer
│       └── utils/        logger, retry
├── frontend/
│   └── src/
│       ├── pages/        Dashboard, Integrations, Data, Jobs, Logs
│       └── lib/          api client, supabase, theme
├── db/migrations/        001_initial.sql — run this first
├── render.yaml
└── README.md
```

## Setup

### 1. Database

Go to Supabase → SQL Editor, paste `db/migrations/001_initial.sql`, run it.

### 2. Free API keys

| API | Limit | Link |
|-----|-------|------|
| OpenWeatherMap | 1,000 calls/day | https://openweathermap.org/api |
| Alpha Vantage | 25 calls/day | https://www.alphavantage.co |
| Mock CRM | built-in | — |

### 3. Backend

```bash
cd backend
cp .env.example .env   # fill in your keys
npm install
npm run dev            # http://localhost:3001
```

### 4. Frontend

```bash
cd frontend
cp .env.example .env   # fill in Supabase URL + anon key
npm install
npm run dev            # http://localhost:5173
```

## Deploying

**Backend → Render**: connect repo, build `cd backend && npm install && npm run build`, start `cd backend && npm start`, add env vars.

**Frontend → Vercel**: import repo, set root to `frontend/`, framework Vite, add `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `VITE_API_URL`.

## API

```
GET  /health
GET  /api/integrations
POST /api/integrations
PUT  /api/integrations/:id
DELETE /api/integrations/:id
POST /api/integrations/:id/sync

GET  /api/data
GET  /api/data/weather
GET  /api/data/finance
GET  /api/data/crm
GET  /api/data/latest

GET  /api/logs
DELETE /api/logs

GET  /api/jobs
POST /api/jobs/trigger-all

GET  /api/metrics
```
