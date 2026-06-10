# VDD Platform — Quick Start Scripts

## Docker (recommended)

```powershell
# From project root
Copy-Item .env.example .env
docker compose up --build
```

Production:
```powershell
docker compose -f docker-compose.prod.yml up --build -d
```

## Local development

### Backend (requires Python 3.11 in Docker, or 3.11 locally)
```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\activate
pip install -r requirements.txt
$env:DATABASE_URL="postgresql+asyncpg://vdd:vdd_secret@localhost:5432/vdd"
alembic upgrade head
python scripts/seed.py
uvicorn app.main:app --reload --port 8000
```

### Web
```powershell
cd web
npm install
npm run dev
```

### Mobile
```powershell
cd mobile
npm install
$env:EXPO_PUBLIC_API_URL="http://YOUR_LAN_IP:8000"
npx expo start
```
