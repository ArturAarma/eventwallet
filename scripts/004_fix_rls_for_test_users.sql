-- Temporarily allow all operations on tables for MVP testing
-- This bypasses RLS since we're using mock auth that doesn't use Supabase auth

-- Profiles - allow all for testing
drop policy if exists "profiles_select_all" on public.profiles;
drop policy if exists "profiles_insert_own" on public.profiles;
drop policy if exists "profiles_update_own" on public.profiles;

create policy "profiles_all" on public.profiles for all using (true) with check (true);

-- Events - allow all for testing
drop policy if exists "events_select_all" on public.events;
drop policy if exists "events_insert_organizer" on public.events;
drop policy if exists "events_update_organizer" on public.events;
drop policy if exists "events_delete_organizer" on public.events;

create policy "events_all" on public.events for all using (true) with check (true);

-- Event children - allow all for testing
drop policy if exists "event_children_select_all" on public.event_children;
drop policy if exists "event_children_insert" on public.event_children;
drop policy if exists "event_children_delete" on public.event_children;

create policy "event_children_all" on public.event_children for all using (true) with check (true);

-- Payments - allow all for testing
drop policy if exists "payments_select_all" on public.payments;
drop policy if exists "payments_insert" on public.payments;
drop policy if exists "payments_update" on public.payments;

create policy "payments_all" on public.payments for all using (true) with check (true);

-- Event expenses - allow all for testing
drop policy if exists "event_expenses_select_all" on public.event_expenses;
drop policy if exists "event_expenses_insert" on public.event_expenses;
drop policy if exists "event_expenses_delete" on public.event_expenses;

create policy "event_expenses_all" on public.event_expenses for all using (true) with check (true);
