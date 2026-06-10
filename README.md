# VDD Platform — Vitamin Deficiency Detection via Facial Analysis

A production-ready monorepo for educational vitamin deficiency screening using computer vision facial analysis. Supports photo, video, and live webcam analysis on desktop, plus mobile capture via QR code pairing.

## Features

- **Facial Analysis Pipeline** — MediaPipe Face Mesh + OpenCV heuristics for Vitamin D, B12, Iron, C, and A indicators
- **Web Dashboard** — React + TypeScript with webcam capture, file upload, live analysis, QR pairing display
- **Mobile App (Expo)** — Scan desktop QR code, capture photo, sync results in real time
- **JWT Authentication** — Secure user accounts with report history
- **PDF Reports** — Downloadable analysis reports
- **Docker Ready** — One-command deployment with PostgreSQL, Redis, Nginx

## Architecture

```
Desktop Web  ←→  FastAPI Backend  ←→  PostgreSQL / Redis
                      ↑
Mobile Expo App (QR scan + camera)
```

## Quick Start (Docker)

```bash
# Copy environment file
cp .env.example .env

# Start full stack
docker compose up --build

# Or production compose
docker compose -f docker-compose.prod.yml up --build -d
```

Access (wait ~60s on first start for migrations):
- **Web Dashboard**: http://localhost
- **API / Swagger**: http://localhost:8000/docs
- **Health**: http://localhost:8000/health

If containers fail to start, rebuild with:
```bash
docker compose down
docker compose up --build
```

### Demo Account

After first startup (seed runs automatically):
- Email: `demo@example.com`
- Password: `demo12345`

## Development

### Backend

```bash
cd backend
python -m venv .venv
source .venv/bin/activate  # Windows: .venv\Scripts\activate
pip install -r requirements.txt
cp ../.env.example .env
alembic upgrade head
python scripts/seed.py
uvicorn app.main:app --reload --port 8000
```

### Web

```bash
cd web
npm install
npm run dev
# http://localhost:5173
```

### Mobile (Expo)

```bash
cd mobile
npm install
copy .env.example .env
# Edit .env: set EXPO_PUBLIC_API_URL to your PC LAN IP, e.g. http://192.168.1.100:8000
npm run dev
# or: npx expo start
```

Then scan the QR code in the terminal with **Expo Go** on your phone (same Wi‑Fi as your PC).

**Important:** `localhost` only works in the emulator. On a physical phone, use your computer's LAN IP address in `EXPO_PUBLIC_API_URL`.

Scan the QR code shown on the web **Analysis → Mobile QR** tab with the Expo app.

## QR Pairing Flow

1. Open web dashboard → **Analysis** → **Mobile QR**
2. A session QR code is displayed on desktop
3. Open VDD Mobile → **Scan QR**
4. After pairing, capture a photo on mobile
5. Results appear on both mobile and desktop via WebSocket

## API Endpoints

| Method | Path | Description |
|--------|------|-------------|
| POST | `/api/v1/auth/register` | Register |
| POST | `/api/v1/auth/login` | Login |
| POST | `/api/v1/sessions` | Create pairing session |
| GET | `/api/v1/sessions/{id}/qr-data` | QR payload |
| POST | `/api/v1/sessions/{id}/join` | Mobile join |
| WS | `/api/v1/ws/sessions/{id}` | Real-time events |
| POST | `/api/v1/analysis/photo` | Analyze photo |
| GET | `/api/v1/reports` | List reports |
| GET | `/api/v1/reports/{id}/pdf` | Download PDF |

## Environment Variables

See [`.env.example`](.env.example) for all configuration options.

## Medical Disclaimer

This tool provides **educational screening** based on visual facial indicators. It is **not a medical device** and does **not diagnose** vitamin deficiencies. Consult a healthcare professional for clinical testing and diagnosis.

## License

MIT
