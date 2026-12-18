-- Study Farm · database (Stages 1 to 4)
-- Paste this whole file into Supabase → SQL Editor → Run. It is safe to run again.
--
-- Privacy and safety in three rules:
--   1. We store only: a username login (Supabase Auth; the game turns "sara_12" into the made-up, never-mailed
--      address "sara_12@players.study-farm.invalid", so no real email), character choice, coins, seeds, plants,
--      study sessions, the subjects you plan, and the topics you want to revise.
--   2. Row Level Security: every player can READ only their own rows.
--   3. No player can WRITE tables directly. All changes go through the functions below,
--      which check the rules and use the server clock (so changing your PC clock earns nothing).
--
-- "p_today" is the player's local date (YYYY-MM-DD). The server only accepts it if it is
-- within one day of the server's date, so it cannot be used to claim rewards for other days.

-- ---------- Tables ----------
-- The seeds sold in the village shop (same numbers as js/rules.js). Everyone can read this list.
create table if not exists public.seed_types (
  kind          text primary key,
  price         int  not null check (price > 0),
  harvest_coins int  not null check (harvest_coins > 0),
  ready_growth  int  not null check (ready_growth > 0)    -- study minutes until ready to harvest
);
insert into public.seed_types (kind, price, harvest_coins, ready_growth) values
  ('sage', 10, 25, 50), ('mint', 15, 40, 70), ('tomato', 25, 70, 100), ('sunflower', 40, 120, 150)
on conflict (kind) do update set price = excluded.price, harvest_coins = excluded.harvest_coins, ready_growth = excluded.ready_growth;

create table if not exists public.profiles (
  id              uuid primary key references auth.users on delete cascade,
  character       text not null default 'boy' check (character in ('boy', 'girl')),
  coins           int  not null default 20 check (coins >= 0),
  sage_seeds      int  not null default 0  check (sage_seeds >= 0),
  last_study_at   timestamptz,
  streak          int  not null default 0,
  last_claim_date date,
  created_at      timestamptz not null default now()
);
alter table public.profiles add column if not exists streak int not null default 0;
alter table public.profiles add column if not exists last_claim_date date;
-- Stage 3: a seed bag, e.g. {"sage": 2, "mint": 1}. Old sage_seeds are moved into it (runs once).
alter table public.profiles add column if not exists seeds jsonb not null default '{}'::jsonb;
update public.profiles
   set seeds = seeds || jsonb_build_object('sage', coalesce((seeds ->> 'sage')::int, 0) + sage_seeds), sage_seeds = 0
 where sage_seeds > 0;
-- House storage: harvested crops wait in the bag until sold, e.g. {"mint": 2}.
-- The house keeps seeds and crops you put away: {"seeds": {...}, "crops": {...}}.
alter table public.profiles add column if not exists crops jsonb not null default '{}'::jsonb;
alter table public.profiles add column if not exists house jsonb not null default '{"seeds": {}, "crops": {}}'::jsonb;

create table if not exists public.plots (
  user_id    uuid not null references auth.users on delete cascade,
  slot       int  not null check (slot between 0 and 11),
  plant      text not null references public.seed_types (kind),
  growth     numeric not null default 0,          -- study minutes this plant has received
  watered_at timestamptz,
  planted_at timestamptz not null default now(),
  primary key (user_id, slot)
);
-- Databases from Stage 1/2 only allowed sage: swap that rule for the seed list.
alter table public.plots drop constraint if exists plots_plant_check;
do $$ begin
  if not exists (select 1 from pg_constraint where conrelid = 'public.plots'::regclass and contype = 'f'
                 and conkey = array[(select attnum from pg_attribute where attrelid = 'public.plots'::regclass and attname = 'plant')]) then
    alter table public.plots add constraint plots_plant_fkey foreign key (plant) references public.seed_types (kind);
  end if;
end $$;

create table if not exists public.focus_sessions (
  id              bigint generated always as identity primary key,
  user_id         uuid not null references auth.users on delete cascade,
  subject         text check (char_length(subject) <= 40),
  topic           text check (char_length(topic) <= 80),
  planned_minutes int  not null,
  started_at      timestamptz not null default now(),
  ended_at        timestamptz,
  minutes         int,
  source          text not null default 'timer' check (source in ('timer', 'manual')),
  local_day       date
);
alter table public.focus_sessions add column if not exists source text not null default 'timer';
alter table public.focus_sessions add column if not exists local_day date;
alter table public.focus_sessions drop constraint if exists focus_sessions_planned_minutes_check;
alter table public.focus_sessions add constraint focus_sessions_planned_minutes_check check (planned_minutes between 1 and 180);
create index if not exists focus_sessions_user_started on public.focus_sessions (user_id, started_at desc);

create table if not exists public.subjects (
  id                  bigint generated always as identity primary key,
  user_id             uuid not null references auth.users on delete cascade,
  name                text not null check (char_length(name) between 1 and 40),
  exam_date           date,
  weekly_goal_minutes int  not null default 0 check (weekly_goal_minutes between 0 and 3000),
  created_at          timestamptz not null default now()
);
create unique index if not exists subjects_user_name on public.subjects (user_id, lower(name));

create table if not exists public.reminders (
  id         bigint generated always as identity primary key,
  user_id    uuid not null references auth.users on delete cascade,
  topic      text not null check (char_length(topic) between 1 and 80),
  subject    text check (char_length(subject) <= 40),
  step       int  not null default 0 check (step between 0 and 4),   -- how many of the 4 reviews are done
  logged_on  date not null,
  next_due   date not null,
  done_at    timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists reminders_user_due on public.reminders (user_id, next_due) where done_at is null;

-- ---------- Row Level Security: read your own rows only ----------
alter table public.profiles       enable row level security;
alter table public.plots          enable row level security;
alter table public.focus_sessions enable row level security;
alter table public.subjects       enable row level security;
alter table public.reminders      enable row level security;

drop policy if exists "read own profile"   on public.profiles;
drop policy if exists "read own plots"     on public.plots;
drop policy if exists "read own sessions"  on public.focus_sessions;
drop policy if exists "read own subjects"  on public.subjects;
drop policy if exists "read own reminders" on public.reminders;
create policy "read own profile"   on public.profiles       for select to authenticated using ((select auth.uid()) = id);
create policy "read own plots"     on public.plots          for select to authenticated using ((select auth.uid()) = user_id);
create policy "read own sessions"  on public.focus_sessions for select to authenticated using ((select auth.uid()) = user_id);
create policy "read own subjects"  on public.subjects       for select to authenticated using ((select auth.uid()) = user_id);
create policy "read own reminders" on public.reminders      for select to authenticated using ((select auth.uid()) = user_id);
-- (No insert/update/delete policies on purpose: writes only happen through the functions below.)
revoke all on public.profiles, public.plots, public.focus_sessions, public.subjects, public.reminders from anon;
grant select on public.profiles, public.plots, public.focus_sessions, public.subjects, public.reminders to authenticated;
-- The seed price list is the same for everyone and holds no personal data.
alter table public.seed_types enable row level security;
drop policy if exists "read seed list" on public.seed_types;
create policy "read seed list" on public.seed_types for select to authenticated using (true);
revoke all on public.seed_types from anon;
grant select on public.seed_types to authenticated;

-- ---------- New player: create their profile when they sign up ----------
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, character)
  values (new.id, case when new.raw_user_meta_data ->> 'character' = 'girl' then 'girl' else 'boy' end);
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------- Helpers (not callable from the website) ----------
create or replace function public._check_today(p_today date) returns void
language plpgsql set search_path = '' as $$
begin
  if p_today is null or abs(p_today - (now() at time zone 'utc')::date) > 1 then raise exception 'badDate'; end if;
end $$;

-- Studying pays coins, grows every plant, and starts revision reminders for a new topic.
create or replace function public._add_study(p_uid uuid, p_minutes int, p_coins int, p_growth numeric,
                                             p_subject text, p_topic text, p_today date) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if p_minutes <= 0 then return; end if;
  update public.profiles set coins = coins + p_coins, last_study_at = now() where id = p_uid;
  update public.plots
     set growth = growth + p_minutes * p_growth * (case when watered_at > now() - interval '24 hours' then 1.0 else 0.5 end)
   where user_id = p_uid;
  if nullif(trim(p_topic), '') is not null and not exists (
       select 1 from public.reminders where user_id = p_uid and done_at is null and lower(topic) = lower(trim(p_topic))) then
    insert into public.reminders (user_id, topic, subject, logged_on, next_due)
    values (p_uid, left(trim(p_topic), 80), left(nullif(trim(p_subject), ''), 40), p_today, p_today + 1);
  end if;
end $$;

-- ---------- Focus timer ----------
create or replace function public.start_focus(p_minutes int, p_subject text default null, p_topic text default null)
returns bigint language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := auth.uid(); v_id bigint;
begin
  if v_uid is null then raise exception 'notLoggedIn'; end if;
  if p_minutes is null or p_minutes < 1 or p_minutes > 120 then raise exception 'badInput'; end if;
  select id into v_id from public.focus_sessions where user_id = v_uid and ended_at is null limit 1;
  if v_id is not null then return v_id; end if;
  insert into public.focus_sessions (user_id, planned_minutes, subject, topic)
  values (v_uid, p_minutes, left(nullif(trim(p_subject), ''), 40), left(nullif(trim(p_topic), ''), 80))
  returning id into v_id;
  return v_id;
end $$;

-- The SERVER measures how long the session ran (never more than planned): 1 coin per minute.
drop function if exists public.finish_focus(bigint);
create or replace function public.finish_focus(p_id bigint, p_today date)
returns json language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := auth.uid(); s public.focus_sessions; v_min int;
begin
  if v_uid is null then raise exception 'notLoggedIn'; end if;
  perform public._check_today(p_today);
  select * into s from public.focus_sessions
   where id = p_id and user_id = v_uid and ended_at is null for update;
  if not found then raise exception 'noSession'; end if;
  v_min := greatest(0, least(s.planned_minutes,
            floor((extract(epoch from (now() - s.started_at)) + 5) / 60)::int));  -- 5s grace for slow networks
  update public.focus_sessions set ended_at = now(), minutes = v_min, local_day = p_today where id = p_id;
  perform public._add_study(v_uid, v_min, v_min, 1.0, s.subject, s.topic, p_today);
  return json_build_object('minutes', v_min, 'coins', v_min);
end $$;

-- ---------- Typed-in hours: max 180 minutes per day, half the coins, half the growth ----------
create or replace function public.log_manual(p_minutes int, p_subject text, p_topic text, p_today date)
returns json language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := auth.uid(); v_used int; v_coins int;
begin
  if v_uid is null then raise exception 'notLoggedIn'; end if;
  perform public._check_today(p_today);
  if p_minutes is null or p_minutes < 1 or p_minutes > 180 then raise exception 'badInput'; end if;
  perform 1 from public.profiles where id = v_uid for update;   -- one manual log at a time
  select coalesce(sum(minutes), 0) into v_used from public.focus_sessions
   where user_id = v_uid and source = 'manual' and local_day = p_today;
  if v_used + p_minutes > 180 then raise exception 'manualCap'; end if;
  v_coins := floor(p_minutes * 0.5);
  insert into public.focus_sessions (user_id, subject, topic, planned_minutes, started_at, ended_at, minutes, source, local_day)
  values (v_uid, left(nullif(trim(p_subject), ''), 40), left(nullif(trim(p_topic), ''), 80), p_minutes, now(), now(), p_minutes, 'manual', p_today);
  perform public._add_study(v_uid, p_minutes, v_coins, 0.5, p_subject, p_topic, p_today);
  return json_build_object('minutes', p_minutes, 'coins', v_coins);
end $$;

-- ---------- Daily reward: 5 coins + 2 per streak day (max +10) ----------
create or replace function public.claim_daily(p_today date)
returns json language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := auth.uid(); p public.profiles; v_streak int; v_reward int;
begin
  if v_uid is null then raise exception 'notLoggedIn'; end if;
  perform public._check_today(p_today);
  select * into p from public.profiles where id = v_uid for update;
  if p.last_claim_date is not null and p.last_claim_date >= p_today then raise exception 'alreadyClaimed'; end if;
  v_streak := case when p.last_claim_date = p_today - 1 then p.streak + 1 else 1 end;
  v_reward := 5 + 2 * least(v_streak - 1, 5);
  update public.profiles set coins = coins + v_reward, streak = v_streak, last_claim_date = p_today where id = v_uid;
  return json_build_object('coins', v_reward, 'streak', v_streak);
end $$;

-- ---------- Planner subjects ----------
create or replace function public.add_subject(p_name text, p_exam date, p_goal int)
returns void language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := auth.uid();
begin
  if v_uid is null then raise exception 'notLoggedIn'; end if;
  if nullif(trim(p_name), '') is null or p_goal is null or p_goal < 0 or p_goal > 3000 then raise exception 'badInput'; end if;
  if (select count(*) from public.subjects where user_id = v_uid) >= 12 then raise exception 'tooMany'; end if;
  insert into public.subjects (user_id, name, exam_date, weekly_goal_minutes) values (v_uid, left(trim(p_name), 40), p_exam, p_goal);
exception when unique_violation then raise exception 'subjectExists';
end $$;

create or replace function public.update_subject(p_id bigint, p_exam date, p_goal int)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'notLoggedIn'; end if;
  if p_goal is null or p_goal < 0 or p_goal > 3000 then raise exception 'badInput'; end if;
  update public.subjects set exam_date = p_exam, weekly_goal_minutes = p_goal where id = p_id and user_id = auth.uid();
  if not found then raise exception 'badInput'; end if;
end $$;

create or replace function public.delete_subject(p_id bigint)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'notLoggedIn'; end if;
  delete from public.subjects where id = p_id and user_id = auth.uid();
end $$;

-- ---------- Revision reminders: review after 1, 3, 7 and 14 days; +2 coins per review ----------
create or replace function public.complete_reminder(p_id bigint, p_today date)
returns json language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := auth.uid(); r public.reminders; v_days int[] := array[1, 3, 7, 14]; v_next date;
begin
  if v_uid is null then raise exception 'notLoggedIn'; end if;
  perform public._check_today(p_today);
  select * into r from public.reminders where id = p_id and user_id = v_uid and done_at is null for update;
  if not found then raise exception 'badInput'; end if;
  if r.next_due > p_today then raise exception 'notDue'; end if;
  if r.step + 1 >= 4 then
    update public.reminders set step = 4, done_at = now() where id = p_id;
  else
    v_next := greatest(r.logged_on + v_days[r.step + 2], p_today + 1);    -- arrays start at 1 in SQL
    update public.reminders set step = r.step + 1, next_due = v_next where id = p_id;
  end if;
  update public.profiles set coins = coins + 2 where id = v_uid;
  return json_build_object('coins', 2, 'finished', r.step + 1 >= 4);
end $$;

-- ---------- Farm ----------
-- Buy one seed of any kind on the shop list. The price comes from seed_types, never from the browser.
create or replace function public.buy_seed(p_kind text)
returns void language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := auth.uid(); v_price int;
begin
  if v_uid is null then raise exception 'notLoggedIn'; end if;
  select price into v_price from public.seed_types where kind = p_kind;
  if v_price is null then raise exception 'badInput'; end if;
  update public.profiles
     set coins = coins - v_price,
         seeds = jsonb_set(seeds, array[p_kind], to_jsonb(coalesce((seeds ->> p_kind)::int, 0) + 1))
   where id = v_uid and coins >= v_price;
  if not found then raise exception 'notEnough'; end if;
end $$;

create or replace function public.plant_seed(p_slot int, p_kind text)
returns void language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := auth.uid();
begin
  if v_uid is null then raise exception 'notLoggedIn'; end if;
  if p_slot is null or p_slot < 0 or p_slot > 11 or not exists (select 1 from public.seed_types where kind = p_kind)
    then raise exception 'badInput'; end if;
  if exists (select 1 from public.plots where user_id = v_uid and slot = p_slot) then raise exception 'plotTaken'; end if;
  update public.profiles set seeds = jsonb_set(seeds, array[p_kind], to_jsonb((seeds ->> p_kind)::int - 1))
   where id = v_uid and coalesce((seeds ->> p_kind)::int, 0) > 0;
  if not found then raise exception 'noSeeds'; end if;
  insert into public.plots (user_id, slot, plant) values (v_uid, p_slot, p_kind);
end $$;

create or replace function public.water_plot(p_slot int)
returns void language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := auth.uid();
begin
  if v_uid is null then raise exception 'notLoggedIn'; end if;
  update public.plots set watered_at = now() where user_id = v_uid and slot = p_slot;
  if not found then raise exception 'badInput'; end if;
end $$;

-- Harvesting puts the crop in the bag (it used to pay coins straight away, so the old version is dropped).
drop function if exists public.harvest_plot(int);
create function public.harvest_plot(p_slot int)
returns text language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := auth.uid(); v_kind text;
begin
  if v_uid is null then raise exception 'notLoggedIn'; end if;
  delete from public.plots p using public.seed_types st
   where p.user_id = v_uid and p.slot = p_slot and st.kind = p.plant and p.growth >= st.ready_growth
  returning p.plant into v_kind;
  if v_kind is null then raise exception 'notReady'; end if;
  update public.profiles set crops = crops || jsonb_build_object(v_kind, coalesce((crops ->> v_kind)::int, 0) + 1)
   where id = v_uid;
  return v_kind;
end $$;

-- Sell crops from the bag at the shop. The price comes from seed_types, never from the browser.
create or replace function public.sell_crops(p_kind text, p_count int)
returns int language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := auth.uid(); v_each int;
begin
  if v_uid is null then raise exception 'notLoggedIn'; end if;
  select harvest_coins into v_each from public.seed_types where kind = p_kind;
  if v_each is null or p_count is null or p_count < 1 or p_count > 999 then raise exception 'badInput'; end if;
  update public.profiles
     set crops = crops || jsonb_build_object(p_kind, (crops ->> p_kind)::int - p_count),
         coins = coins + v_each * p_count
   where id = v_uid and coalesce((crops ->> p_kind)::int, 0) >= p_count;
  if not found then raise exception 'noCrops'; end if;
  return v_each * p_count;
end $$;

-- House storage: move seeds or crops between the bag and the house.
create or replace function public.move_item(p_what text, p_kind text, p_count int, p_to_house boolean)
returns void language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := auth.uid(); v_bag int; v_home int;
begin
  if v_uid is null then raise exception 'notLoggedIn'; end if;
  if p_what is null or p_what not in ('seeds', 'crops') or p_to_house is null or p_count is null or p_count < 1 or p_count > 999
     or not exists (select 1 from public.seed_types where kind = p_kind) then raise exception 'badInput'; end if;
  select coalesce(((case when p_what = 'seeds' then seeds else crops end) ->> p_kind)::int, 0),
         coalesce((house -> p_what ->> p_kind)::int, 0)
    into v_bag, v_home
    from public.profiles where id = v_uid for update;
  if p_to_house then
    if v_bag < p_count then raise exception 'nothingToMove'; end if;
    v_bag := v_bag - p_count; v_home := v_home + p_count;
  else
    if v_home < p_count then raise exception 'nothingToMove'; end if;
    v_bag := v_bag + p_count; v_home := v_home - p_count;
  end if;
  update public.profiles
     set seeds = case when p_what = 'seeds' then seeds || jsonb_build_object(p_kind, v_bag) else seeds end,
         crops = case when p_what = 'crops' then crops || jsonb_build_object(p_kind, v_bag) else crops end,
         house = house || jsonb_build_object(p_what, coalesce(house -> p_what, '{}'::jsonb) || jsonb_build_object(p_kind, v_home))
   where id = v_uid;
end $$;

-- ---------- Privacy: delete my account (Stage 4) ----------
-- Removes the login. Every table above says "references auth.users on delete cascade",
-- so the profile, plots, study sessions, subjects and reminders are deleted with it.
create or replace function public.delete_account()
returns void language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'notLoggedIn'; end if;
  delete from auth.users where id = auth.uid();
end $$;
revoke execute on function public.delete_account() from public, anon;
grant execute on function public.delete_account() to authenticated;

-- ---------- Who may call what ----------
revoke execute on function public._check_today(date), public._add_study(uuid, int, int, numeric, text, text, date)
  from public, anon, authenticated;
revoke execute on function
  public.start_focus(int, text, text), public.finish_focus(bigint, date), public.log_manual(int, text, text, date),
  public.claim_daily(date), public.add_subject(text, date, int), public.update_subject(bigint, date, int),
  public.delete_subject(bigint), public.complete_reminder(bigint, date), public.buy_seed(text),
  public.plant_seed(int, text), public.water_plot(int), public.harvest_plot(int),
  public.sell_crops(text, int), public.move_item(text, text, int, boolean)
  from public, anon;
grant execute on function
  public.start_focus(int, text, text), public.finish_focus(bigint, date), public.log_manual(int, text, text, date),
  public.claim_daily(date), public.add_subject(text, date, int), public.update_subject(bigint, date, int),
  public.delete_subject(bigint), public.complete_reminder(bigint, date), public.buy_seed(text),
  public.plant_seed(int, text), public.water_plot(int), public.harvest_plot(int),
  public.sell_crops(text, int), public.move_item(text, text, int, boolean)
  to authenticated;
