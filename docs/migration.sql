-- ScamShield AI — Reference PostgreSQL Migration SQL
-- Note: Live AI Studio deployments use Cloud SQL for PostgreSQL via Drizzle ORM (src/db/schema.ts).
-- This file documents the equivalent relational schema and Row Level Security policies for Supabase PostgreSQL.

create table if not exists public.profiles (
  id serial primary key,
  uid text not null unique,
  full_name text not null,
  email text not null,
  role text not null default 'user' check (role in ('user', 'admin')),
  created_at timestamp with time zone not null default now()
);

create table if not exists public.analyses (
  id serial primary key,
  report_code text not null unique,
  user_id integer not null references public.profiles(id) on delete cascade,
  analysis_type text not null check (analysis_type in ('message', 'url', 'email', 'general')),
  submitted_content text not null,
  redacted_preview text not null,
  risk_score integer not null check (risk_score >= 0 and risk_score <= 100),
  risk_level text not null check (risk_level in ('Low', 'Medium', 'High', 'Critical')),
  threat_category text not null,
  confidence text not null check (confidence in ('Low', 'Medium', 'High')),
  summary text not null,
  limitations text not null,
  rule_signals text not null default '[]',
  created_at timestamp with time zone not null default now()
);

create table if not exists public.threat_indicators (
  id serial primary key,
  analysis_id integer not null references public.analyses(id) on delete cascade,
  indicator_name text not null,
  severity text not null check (severity in ('Low', 'Medium', 'High', 'Critical')),
  evidence text not null,
  explanation text not null
);

create table if not exists public.recommendations (
  id serial primary key,
  analysis_id integer not null references public.analyses(id) on delete cascade,
  recommendation text not null
);

create table if not exists public.feedback (
  id serial primary key,
  user_id integer not null references public.profiles(id) on delete cascade,
  analysis_id integer references public.analyses(id) on delete set null,
  rating integer not null check (rating >= 1 and rating <= 5),
  comments text not null,
  created_at timestamp with time zone not null default now()
);

create index if not exists analyses_user_id_idx on public.analyses(user_id);
create index if not exists analyses_created_at_idx on public.analyses(created_at);
create index if not exists analyses_risk_level_idx on public.analyses(risk_level);
create index if not exists analyses_type_idx on public.analyses(analysis_type);
create index if not exists threat_indicators_analysis_id_idx on public.threat_indicators(analysis_id);
create index if not exists recommendations_analysis_id_idx on public.recommendations(analysis_id);
create index if not exists feedback_user_id_idx on public.feedback(user_id);
create index if not exists feedback_analysis_id_idx on public.feedback(analysis_id);

-- Row Level Security (Supabase deployments)
alter table public.profiles enable row level security;
alter table public.analyses enable row level security;
alter table public.threat_indicators enable row level security;
alter table public.recommendations enable row level security;
alter table public.feedback enable row level security;

create policy "Users view own profile" on public.profiles
  for select using (uid = auth.uid()::text);

create policy "Users update own profile" on public.profiles
  for update using (uid = auth.uid()::text);

create policy "Users manage own analyses" on public.analyses
  for all using (
    user_id in (select id from public.profiles where uid = auth.uid()::text)
  );

create policy "Users read own indicators" on public.threat_indicators
  for select using (
    analysis_id in (
      select a.id from public.analyses a
      join public.profiles p on p.id = a.user_id
      where p.uid = auth.uid()::text
    )
  );

create policy "Users read own recommendations" on public.recommendations
  for select using (
    analysis_id in (
      select a.id from public.analyses a
      join public.profiles p on p.id = a.user_id
      where p.uid = auth.uid()::text
    )
  );

create policy "Users manage own feedback" on public.feedback
  for all using (
    user_id in (select id from public.profiles where uid = auth.uid()::text)
  );
