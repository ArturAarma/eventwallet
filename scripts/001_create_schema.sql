-- Users/Profiles table
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  full_name text not null,
  role text not null default 'parent' check (role in ('organizer', 'parent')),
  created_at timestamptz default now()
);

alter table public.profiles enable row level security;

create policy "profiles_select_all" on public.profiles for select using (true);
create policy "profiles_insert_own" on public.profiles for insert with check (auth.uid() = id);
create policy "profiles_update_own" on public.profiles for update using (auth.uid() = id);

-- Events table (school trips)
create table if not exists public.events (
  id uuid primary key default gen_random_uuid(),
  organizer_id uuid not null references public.profiles(id) on delete cascade,
  title text not null,
  description text,
  fee_per_child integer not null, -- in cents
  platform_fee_percent numeric default 5,
  iban text not null,
  bank_name text,
  account_holder text,
  event_date date,
  status text default 'active' check (status in ('active', 'completed', 'cancelled')),
  created_at timestamptz default now()
);

alter table public.events enable row level security;

create policy "events_select_all" on public.events for select using (true);
create policy "events_insert_organizer" on public.events for insert with check (auth.uid() = organizer_id);
create policy "events_update_organizer" on public.events for update using (auth.uid() = organizer_id);
create policy "events_delete_organizer" on public.events for delete using (auth.uid() = organizer_id);

-- Children for events (added by organizer)
create table if not exists public.event_children (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events(id) on delete cascade,
  child_name text not null,
  parent_email text, -- optional, to link/notify parent
  created_at timestamptz default now()
);

alter table public.event_children enable row level security;

create policy "event_children_select_all" on public.event_children for select using (true);
create policy "event_children_insert" on public.event_children for insert 
  with check (exists (select 1 from public.events where id = event_id and organizer_id = auth.uid()));
create policy "event_children_update" on public.event_children for update 
  using (exists (select 1 from public.events where id = event_id and organizer_id = auth.uid()));
create policy "event_children_delete" on public.event_children for delete 
  using (exists (select 1 from public.events where id = event_id and organizer_id = auth.uid()));

-- Payments tracking
create table if not exists public.payments (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events(id) on delete cascade,
  child_id uuid not null references public.event_children(id) on delete cascade,
  payer_id uuid references public.profiles(id) on delete set null,
  payer_email text,
  payer_name text,
  amount integer not null, -- total in cents (includes platform fee)
  base_amount integer not null, -- original fee in cents
  platform_fee integer not null, -- platform fee in cents
  stripe_payment_link_id text,
  stripe_session_id text,
  status text default 'pending' check (status in ('pending', 'paid', 'failed', 'refunded')),
  paid_at timestamptz,
  created_at timestamptz default now()
);

alter table public.payments enable row level security;

create policy "payments_select_event_organizer" on public.payments for select 
  using (
    exists (select 1 from public.events where id = event_id and organizer_id = auth.uid())
    or payer_id = auth.uid()
    or true -- allow public view for transparency
  );
create policy "payments_insert_all" on public.payments for insert with check (true);
create policy "payments_update" on public.payments for update 
  using (
    exists (select 1 from public.events where id = event_id and organizer_id = auth.uid())
    or payer_id = auth.uid()
  );

-- Event expenses (added by organizer)
create table if not exists public.event_expenses (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events(id) on delete cascade,
  description text not null,
  amount integer not null, -- in cents
  created_at timestamptz default now()
);

alter table public.event_expenses enable row level security;

create policy "event_expenses_select_all" on public.event_expenses for select using (true);
create policy "event_expenses_insert" on public.event_expenses for insert 
  with check (exists (select 1 from public.events where id = event_id and organizer_id = auth.uid()));
create policy "event_expenses_update" on public.event_expenses for update 
  using (exists (select 1 from public.events where id = event_id and organizer_id = auth.uid()));
create policy "event_expenses_delete" on public.event_expenses for delete 
  using (exists (select 1 from public.events where id = event_id and organizer_id = auth.uid()));

-- Trigger to auto-create profile on signup
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name, role)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data ->> 'full_name', split_part(new.email, '@', 1)),
    coalesce(new.raw_user_meta_data ->> 'role', 'parent')
  )
  on conflict (id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;

create trigger on_auth_user_created
  after insert on auth.users
  for each row
  execute function public.handle_new_user();
