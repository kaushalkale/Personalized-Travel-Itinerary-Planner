-- Run this SQL in Supabase Dashboard > SQL Editor.
-- This starter uses a server-side secret key in FastAPI. Never expose it in React.
create table if not exists public.trips (
  id text primary key,
  title text not null,
  destination text not null,
  start_date date not null,
  end_date date not null,
  budget numeric not null,
  currency text not null default 'INR',
  travelers integer not null default 1,
  travel_style text not null default 'Balanced',
  interests jsonb not null default '[]'::jsonb,
  itinerary jsonb not null default '{}'::jsonb,
  ai_source text not null default 'fallback',
  created_at timestamptz not null default now()
);

alter table public.trips enable row level security;
-- Access is performed only by the FastAPI server using the secret key.
-- Do not add a public anon policy for this table.
