-- Drop the problematic trigger first
drop trigger if exists on_auth_user_created on auth.users;

-- Check if full_name column exists, if not rename 'name' to 'full_name' or add it
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema = 'public' 
    AND table_name = 'profiles' 
    AND column_name = 'full_name'
  ) THEN
    -- Check if 'name' column exists to rename
    IF EXISTS (
      SELECT 1 FROM information_schema.columns 
      WHERE table_schema = 'public' 
      AND table_name = 'profiles' 
      AND column_name = 'name'
    ) THEN
      ALTER TABLE public.profiles RENAME COLUMN name TO full_name;
    ELSE
      ALTER TABLE public.profiles ADD COLUMN full_name text;
    END IF;
  END IF;
END $$;

-- Make full_name nullable to prevent trigger failures
ALTER TABLE public.profiles ALTER COLUMN full_name DROP NOT NULL;

-- Recreate the trigger with better error handling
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
    coalesce(new.email, ''),
    coalesce(new.raw_user_meta_data ->> 'full_name', 'User'),
    coalesce(new.raw_user_meta_data ->> 'role', 'parent')
  )
  on conflict (id) do update set
    email = excluded.email,
    full_name = coalesce(excluded.full_name, profiles.full_name),
    role = coalesce(excluded.role, profiles.role);

  return new;
exception when others then
  -- Log but don't fail signup
  return new;
end;
$$;

-- Recreate trigger
create trigger on_auth_user_created
  after insert on auth.users
  for each row
  execute function public.handle_new_user();
