# KeyBay — Tekion ARC Process Safety Net & Parts Layer

KeyBay is a real-time add-on prototype for Tekion ARC that connects **Mechanic Tablet**, **Service Advisor Screen**, and **Parts Manager Queue** over FastAPI WebSockets and PostgreSQL.

## Quick Start

### 1. Start PostgreSQL
```bash
docker compose up -d
```

### 2. Configure & Run Backend (FastAPI)
```bash
cd backend
cp .env.example .env
# Edit backend/.env and set GEMINI_API_KEY=<your-google-ai-studio-key>

python3 -m venv .venv
.venv/bin/pip install -r requirements.txt
.venv/bin/uvicorn app.main:app --reload --port 8000
```

### 3. Run Frontend (React + Vite + Tailwind)
```bash
cd frontend
npm install
npm run dev
```
Open `http://localhost:5173` to use the **Split-Screen Demo View** (or switch between individual role screens).

## Automated Backend Tests
```bash
cd backend
.venv/bin/pytest -v
```
