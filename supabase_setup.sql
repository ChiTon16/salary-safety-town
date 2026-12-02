-- =========================================================
-- SALARY SAFETY TOWN — SUPABASE DATABASE SETUP
-- Chạy đoạn SQL này 1 lần trong: Supabase Dashboard -> SQL Editor
-- =========================================================

create table if not exists public.salary_town_data (
  user_id uuid primary key references auth.users(id) on delete cascade,
  data jsonb not null default '{"months":{}}'::jsonb,
  updated_at timestamptz not null default now()
);

-- Cấp quyền truy cập bảng cho user đã đăng nhập (bắt buộc trên Postgres/Supabase)
grant usage on schema public to authenticated;
grant select, insert, update, delete on table public.salary_town_data to authenticated;

-- Bật Row Level Security (chỉ chủ tài khoản mới đọc/ghi được dữ liệu của mình)
alter table public.salary_town_data enable row level security;

drop policy if exists "Users can view own town data" on public.salary_town_data;
create policy "Users can view own town data"
  on public.salary_town_data for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "Users can insert own town data" on public.salary_town_data;
create policy "Users can insert own town data"
  on public.salary_town_data for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "Users can update own town data" on public.salary_town_data;
create policy "Users can update own town data"
  on public.salary_town_data for update
  to authenticated
  using (auth.uid() = user_id);
