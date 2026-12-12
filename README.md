# TripMate AI — Personalized Travel Itinerary Planner

A full-stack starter application built with React + Vite, FastAPI, Gemini AI, and Supabase.

## Features
- Responsive SaaS-style travel dashboard
- Trip builder: destination, dates, budget, travelers, travel style, interests and notes
- Gemini-powered itinerary generation (with a clearly marked fallback itinerary if no Gemini key is configured)
- Day-wise itinerary, activities, estimated costs, accommodation and transport suggestions
- Supabase persistence: list, create, rename and delete trips
- API health endpoint and interactive FastAPI docs

> Prices, opening hours, accommodation and transport suggestions are estimates. This app does not make bookings or verify live availability.

## Requirements
- Node.js 20.19+ or 22.12+
- Python 3.10+
- VS Code (recommended)
- Gemini API key from https://aistudio.google.com/
- Supabase project from https://supabase.com/

## 1. Backend setup (Windows CMD / VS Code terminal)

From the project root:

```cmd
cd backend
py -m venv .venv
.venv\Scripts\activate
py -m pip install --upgrade pip
pip install -r requirements.txt
copy .env.example .env
```

Edit `backend/.env` and add:
```env
GEMINI_API_KEY=your_gemini_api_key
GEMINI_MODEL=gemini-2.5-flash
SUPABASE_URL=https://YOUR_PROJECT.supabase.co
SUPABASE_SECRET_KEY=your_server_side_secret_key
FRONTEND_ORIGINS=http://localhost:5173
```

Use the current Supabase server-side secret key. Never put it in frontend environment variables or commit `.env` to Git.

In Supabase Dashboard → SQL Editor, run the contents of `backend/schema.sql`.

Start backend:
```cmd
uvicorn main:app --reload
```
API: http://127.0.0.1:8000
Docs: http://127.0.0.1:8000/docs
Health: http://127.0.0.1:8000/api/health

If you have not configured Supabase yet, the API still generates an itinerary, but saved trips will not persist across reloads. The frontend includes two demo journeys. If Gemini is not configured, the backend returns a sample fallback itinerary.

## 2. Frontend setup

Open a second terminal from the project root:

```cmd
cd frontend
npm install
```

Optional: create `frontend/.env`:
```env
VITE_API_URL=http://127.0.0.1:8000
```

Start frontend:
```cmd
npm run dev
```
Open http://localhost:5173

## 3. Run both servers
Keep two terminals open:
- Terminal 1: `backend` virtual environment activated, run `uvicorn main:app --reload`
- Terminal 2: inside `frontend`, run `npm run dev`

## API endpoints
- `GET /api/health`
- `POST /api/trips/generate`
- `GET /api/trips`
- `GET /api/trips/{trip_id}`
- `PUT /api/trips/{trip_id}`
- `DELETE /api/trips/{trip_id}`

## Notes / production hardening
This is a learning-project baseline. Before public deployment:
- Add Supabase Auth and associate each trip with the authenticated user's ID.
- Enforce per-user row-level security and avoid a shared service key for user-facing data.
- Add rate limiting, request validation, API key rotation, logging and monitoring.
- Validate AI JSON more strictly and add retries/timeouts.
- Use a live places/maps/transport provider if verified current recommendations are required.
- Deploy frontend and backend with production CORS and HTTPS settings.
