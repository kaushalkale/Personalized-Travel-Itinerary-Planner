import os
import json
import uuid
from datetime import datetime, date
from typing import Optional
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from dotenv import load_dotenv

load_dotenv()

app = FastAPI(title="TripMate AI API", version="1.0.0",
              description="Personalized AI travel itinerary planner")

origins = os.getenv("FRONTEND_ORIGINS", "http://localhost:5173").split(",")
app.add_middleware(
    CORSMiddleware,
    allow_origins=[o.strip() for o in origins],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

SUPABASE_URL = os.getenv("SUPABASE_URL", "").strip()
SUPABASE_KEY = os.getenv("SUPABASE_SECRET_KEY", "").strip()
GEMINI_API_KEY = os.getenv("GEMINI_API_KEY", "").strip()
GEMINI_MODEL = os.getenv("GEMINI_MODEL", "gemini-2.5-flash")

supabase = None
if SUPABASE_URL and SUPABASE_KEY:
    try:
        from supabase import create_client
        supabase = create_client(SUPABASE_URL, SUPABASE_KEY)
    except Exception as exc:
        print("Supabase initialization warning:", exc)

class TripInput(BaseModel):
    destination: str = Field(min_length=2, max_length=120)
    start_date: date
    end_date: date
    budget: float = Field(gt=0)
    currency: str = "INR"
    travelers: int = Field(default=1, ge=1, le=30)
    travel_style: str = "Balanced"
    interests: list[str] = []
    notes: str = ""

class TripUpdate(BaseModel):
    title: Optional[str] = None
    itinerary: Optional[dict] = None
    budget: Optional[float] = None

def db_table():
    if not supabase:
        raise HTTPException(status_code=503, detail="Supabase is not configured. Add SUPABASE_URL and SUPABASE_SECRET_KEY to backend/.env.")
    return supabase.table("trips")

def fallback_itinerary(payload: TripInput):
    days = (payload.end_date - payload.start_date).days + 1
    days = max(1, min(days, 14))
    interests = payload.interests or ["sightseeing", "local food"]
    result_days = []
    for i in range(days):
        day_date = payload.start_date.fromordinal(payload.start_date.toordinal() + i)
        result_days.append({
            "day": i + 1,
            "date": day_date.isoformat(),
            "theme": ["Explore the city", "Culture and local experiences", "Relax and discover"][i % 3],
            "activities": [
                {"time": "09:00", "name": f"Breakfast near your stay", "type": "Food", "duration": "1 hour", "estimated_cost": 300, "description": "Start the day with a local breakfast."},
                {"time": "10:30", "name": f"Popular {interests[i % len(interests)]} attraction", "type": "Sightseeing", "duration": "2 hours", "estimated_cost": 500, "description": "Explore a well-known local highlight. Check current opening hours before visiting."},
                {"time": "13:00", "name": "Lunch at a local restaurant", "type": "Food", "duration": "1 hour", "estimated_cost": 400, "description": "Try a regional specialty."},
                {"time": "15:00", "name": "Neighbourhood walk and free time", "type": "Experience", "duration": "2 hours", "estimated_cost": 200, "description": "Keep the afternoon flexible for nearby discoveries."},
                {"time": "19:00", "name": "Dinner", "type": "Food", "duration": "1 hour", "estimated_cost": 500, "description": "Choose a well-reviewed restaurant close to your route."}
            ]
        })
    return {
        "title": f"{days}-day {payload.destination} getaway",
        "destination": payload.destination,
        "summary": f"A {payload.travel_style.lower()} trip for {payload.travelers} traveler(s), designed around {', '.join(interests)}.",
        "days": result_days,
        "estimated_total": sum(a["estimated_cost"] for d in result_days for a in d["activities"]),
        "currency": payload.currency,
        "tips": ["Confirm opening hours and ticket prices before leaving.", "Group nearby attractions to reduce travel time.", "Keep some flexibility for weather and local conditions."],
        "accommodation": {"suggestion": "Choose a well-reviewed stay near the main activity area.", "estimated_per_night": 1800},
        "transport": ["Use local public transport where practical.", "Check live route conditions before departure."]
    }

def generate_with_gemini(payload: TripInput):
    if not GEMINI_API_KEY:
        return fallback_itinerary(payload), "fallback"
    try:
        from google import genai
        client = genai.Client(api_key=GEMINI_API_KEY)
        prompt = f"""
Create a practical personalized travel itinerary. Return ONLY valid JSON, no markdown.
Use this exact shape:
{{
 "title": "short trip title",
 "destination": "{payload.destination}",
 "summary": "2 sentence summary",
 "days": [{{"day":1,"date":"YYYY-MM-DD","theme":"theme","activities":[
  {{"time":"09:00","name":"activity","type":"Sightseeing","duration":"2 hours","estimated_cost":500,"description":"short useful detail"}}
 ]}}],
 "estimated_total": 5000,
 "currency": "{payload.currency}",
 "tips": ["tip"],
 "accommodation": {{"suggestion":"area/type suggestion, not a fake confirmed hotel","estimated_per_night":1500}},
 "transport": ["practical transport suggestion"]
}}
Trip details:
Destination: {payload.destination}
Dates: {payload.start_date} to {payload.end_date}
Budget: {payload.budget} {payload.currency}
Travelers: {payload.travelers}
Style: {payload.travel_style}
Interests: {', '.join(payload.interests)}
Additional notes: {payload.notes}
Create 3-5 activities per day, in sensible time order. Keep costs realistic and within the overall budget where possible.
Do not claim live availability, exact current prices, confirmed bookings, or real-time opening hours. Treat costs as estimates.
"""
        response = client.models.generate_content(model=GEMINI_MODEL, contents=prompt)
        raw = response.text.strip()
        raw = raw.removeprefix("```json").removeprefix("```").removesuffix("```").strip()
        data = json.loads(raw)
        if not isinstance(data.get("days"), list):
            raise ValueError("AI response did not contain a days list")
        return data, "gemini"
    except Exception as exc:
        print("Gemini generation failed; using fallback:", exc)
        return fallback_itinerary(payload), "fallback"

@app.get("/")
def root():
    return {"message": "Welcome to TripMate AI API", "docs": "/docs"}

@app.get("/api/health")
def health():
    return {"status": "ok", "gemini_configured": bool(GEMINI_API_KEY), "supabase_configured": bool(supabase)}

@app.post("/api/trips/generate")
def generate_trip(payload: TripInput):
    if payload.end_date < payload.start_date:
        raise HTTPException(status_code=400, detail="End date must be on or after start date.")
    if (payload.end_date - payload.start_date).days > 13:
        raise HTTPException(status_code=400, detail="Please choose a trip of 14 days or fewer.")
    itinerary, source = generate_with_gemini(payload)
    trip_id = str(uuid.uuid4())
    record = {
        "id": trip_id,
        "title": itinerary.get("title", f"{payload.destination} trip"),
        "destination": payload.destination,
        "start_date": payload.start_date.isoformat(),
        "end_date": payload.end_date.isoformat(),
        "budget": payload.budget,
        "currency": payload.currency,
        "travelers": payload.travelers,
        "travel_style": payload.travel_style,
        "interests": payload.interests,
        "itinerary": itinerary,
        "ai_source": source,
        "created_at": datetime.utcnow().isoformat()
    }
    if supabase:
        try:
            db_table().insert(record).execute()
        except Exception as exc:
            raise HTTPException(status_code=500, detail=f"Could not save trip to Supabase: {exc}")
    return {"trip": record, "ai_source": source, "saved": bool(supabase)}

@app.get("/api/trips")
def list_trips():
    if not supabase:
        return {"trips": [], "message": "Configure Supabase to save and retrieve trips."}
    try:
        response = db_table().select("*").order("created_at", desc=True).execute()
        return {"trips": response.data or []}
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Could not load trips: {exc}")

@app.get("/api/trips/{trip_id}")
def get_trip(trip_id: str):
    if not supabase:
        raise HTTPException(status_code=503, detail="Supabase is not configured.")
    try:
        response = db_table().select("*").eq("id", trip_id).single().execute()
        return {"trip": response.data}
    except Exception:
        raise HTTPException(status_code=404, detail="Trip not found.")

@app.put("/api/trips/{trip_id}")
def update_trip(trip_id: str, payload: TripUpdate):
    if not supabase:
        raise HTTPException(status_code=503, detail="Supabase is not configured.")
    updates = {k: v for k, v in payload.model_dump(exclude_unset=True).items()}
    try:
        response = db_table().update(updates).eq("id", trip_id).execute()
        if not response.data:
            raise HTTPException(status_code=404, detail="Trip not found.")
        return {"trip": response.data[0]}
    except HTTPException:
        raise
    except Exception as exc:
        raise HTTPException(status_code=500, detail=str(exc))

@app.delete("/api/trips/{trip_id}")
def delete_trip(trip_id: str):
    if not supabase:
        raise HTTPException(status_code=503, detail="Supabase is not configured.")
    try:
        db_table().delete().eq("id", trip_id).execute()
        return {"message": "Trip deleted successfully."}
    except Exception as exc:
        raise HTTPException(status_code=500, detail=str(exc))
