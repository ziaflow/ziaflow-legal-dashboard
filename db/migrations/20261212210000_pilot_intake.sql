begin;
create schema pilot_private;
revoke all on schema pilot_private from public, anon, authenticated;
create table pilot_private.grants (matter text not null, reviewer uuid references auth.users(id) on delete cascade, primary key(matter, reviewer));
alter table pilot_private.grants enable row level security;
create function pilot_private.allowed(m text) returns boolean language sql stable security definer set search_path = '' as $$
 select exists(select 1 from pilot_private.grants g join auth.sessions s on g.reviewer=s.user_id where g.matter=m and g.reviewer=auth.uid() and s.id=(auth.jwt()->>'session_id')::uuid)
$$;
revoke all on function pilot_private.allowed(text) from public, anon;
grant usage on schema pilot_private to authenticated;
grant execute on function pilot_private.allowed(text) to authenticated;
create table public.pilot_inbox (matter text primary key, subject text not null, message text not null);
create table public.pilot_queue (matter text primary key references public.pilot_inbox, item uuid unique not null default gen_random_uuid(), summary jsonb not null check(jsonb_typeof(summary)='array' and jsonb_array_length(summary)=3), draft text not null check(length(draft) between 1 and 2000), status text not null default 'unsent' check(status='unsent'), created_at timestamptz not null default now());
alter table public.pilot_inbox enable row level security;
alter table public.pilot_queue enable row level security;
revoke all on public.pilot_inbox, public.pilot_queue from public, anon, authenticated;
grant select on public.pilot_inbox, public.pilot_queue to authenticated;
grant insert(matter,summary,draft) on public.pilot_queue to authenticated;
create policy pilot_read on public.pilot_inbox for select to authenticated using (pilot_private.allowed(matter));
create policy pilot_review on public.pilot_queue for select to authenticated using (pilot_private.allowed(matter));
create policy pilot_prepare on public.pilot_queue for insert to authenticated with check (pilot_private.allowed(matter));
create policy pilot_sources on storage.objects for select to authenticated using (bucket_id='pilot-demo-01' and name in ('report.txt','discharge.txt') and (select pilot_private.allowed('DEMO-01')));
insert into public.pilot_inbox values ('DEMO-01','Documents for my I-10 consultation',$msg$January 30, 2026 · 9:04 AM EST

Hello, I’m following up on my consultation request about the Copper State Freight collision. I’ve attached the crash report and my discharge note. I don’t have the ambulance paperwork yet. What else should I bring?$msg$);
commit;
