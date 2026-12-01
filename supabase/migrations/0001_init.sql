-- FINTRACK AI — initial schema (Supabase / PostgreSQL)
-- Run this in Supabase Dashboard → SQL Editor (or via `psql`).

create extension if not exists "pgcrypto";

-- ---------------------------------------------------------------- profiles
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text not null default 'Pengguna',
  email text,
  currency text not null default 'IDR',
  timezone text not null default 'Asia/Jakarta',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.profiles enable row level security;
drop policy if exists "profiles_select_own" on public.profiles;
create policy "profiles_select_own" on public.profiles for select using (auth.uid() = id);
drop policy if exists "profiles_insert_own" on public.profiles;
create policy "profiles_insert_own" on public.profiles for insert with check (auth.uid() = id);
drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own" on public.profiles for update using (auth.uid() = id) with check (auth.uid() = id);

-- ---------------------------------------------------------------- wallets
create table if not exists public.wallets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null,
  type text not null default 'Tunai',
  account_number text,
  balance numeric(15, 2) not null default 0,
  tone text not null default 'navy',
  created_at timestamptz not null default now()
);
create index if not exists wallets_user_idx on public.wallets (user_id);

alter table public.wallets enable row level security;
drop policy if exists "wallets_all_own" on public.wallets;
create policy "wallets_all_own" on public.wallets for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- ---------------------------------------------------------------- categories
create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null,
  color text not null default '#7A1F2B',
  created_at timestamptz not null default now(),
  unique (user_id, name)
);
create index if not exists categories_user_idx on public.categories (user_id);

alter table public.categories enable row level security;
drop policy if exists "categories_all_own" on public.categories;
create policy "categories_all_own" on public.categories for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- ---------------------------------------------------------------- receipts
create table if not exists public.receipts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  storage_path text,
  file_name text not null,
  mime_type text,
  ocr_text text,
  merchant text,
  total numeric(15, 2),
  status text not null default 'processed',
  occurred_at date,
  created_at timestamptz not null default now()
);
create index if not exists receipts_user_idx on public.receipts (user_id);

alter table public.receipts enable row level security;
drop policy if exists "receipts_all_own" on public.receipts;
create policy "receipts_all_own" on public.receipts for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- ---------------------------------------------------------------- transactions
create table if not exists public.transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  wallet_id uuid references public.wallets (id) on delete set null,
  category_id uuid references public.categories (id) on delete set null,
  receipt_id uuid references public.receipts (id) on delete set null,
  title text not null,
  amount numeric(15, 2) not null check (amount > 0),
  type text not null check (type in ('income', 'expense', 'transfer')),
  method text not null default 'Tunai',
  source text not null default 'Manual',
  notes text,
  occurred_at date not null default current_date,
  created_at timestamptz not null default now()
);
create index if not exists transactions_user_date_idx on public.transactions (user_id, occurred_at desc);
create index if not exists transactions_category_idx on public.transactions (category_id);

alter table public.transactions enable row level security;
drop policy if exists "transactions_all_own" on public.transactions;
create policy "transactions_all_own" on public.transactions for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- ---------------------------------------------------------------- budgets
create table if not exists public.budgets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  category_id uuid not null references public.categories (id) on delete cascade,
  period text not null default to_char(now(), 'YYYY-MM'),
  limit_amount numeric(15, 2) not null default 0,
  created_at timestamptz not null default now(),
  unique (user_id, category_id, period)
);
create index if not exists budgets_user_idx on public.budgets (user_id);

alter table public.budgets enable row level security;
drop policy if exists "budgets_all_own" on public.budgets;
create policy "budgets_all_own" on public.budgets for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- ---------------------------------------------------------------- chat
create table if not exists public.chat_messages (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  role text not null check (role in ('user', 'assistant')),
  content text not null,
  drafts jsonb,
  created_at timestamptz not null default now()
);
create index if not exists chat_messages_user_idx on public.chat_messages (user_id, created_at desc);

alter table public.chat_messages enable row level security;
drop policy if exists "chat_messages_all_own" on public.chat_messages;
create policy "chat_messages_all_own" on public.chat_messages for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- ---------------------------------------------------------------- new user seed
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  w_bca uuid;
  w_cash uuid;
  w_gopay uuid;
  w_saving uuid;
  c_makan uuid;
  c_transport uuid;
  c_belanja uuid;
  c_tagihan uuid;
  c_pendidikan uuid;
  c_kesehatan uuid;
  c_hiburan uuid;
  c_honor uuid;
  c_proyek uuid;
  c_lain uuid;
begin
  insert into public.profiles (id, full_name, email)
  values (
    new.id,
    coalesce(nullif(new.raw_user_meta_data ->> 'full_name', ''), split_part(new.email, '@', 1), 'Pengguna'),
    new.email
  );

  insert into public.wallets (user_id, name, type, account_number, tone, balance)
  values (new.id, 'BCA', 'Rekening bank', '•••• 2841', 'navy', 0)
  returning id into w_bca;
  insert into public.wallets (user_id, name, type, account_number, tone, balance)
  values (new.id, 'Tunai', 'Uang cash', 'Dompet fisik', 'green', 0)
  returning id into w_cash;
  insert into public.wallets (user_id, name, type, account_number, tone, balance)
  values (new.id, 'GoPay', 'E-wallet', '•••• 9012', 'blue', 0)
  returning id into w_gopay;
  insert into public.wallets (user_id, name, type, account_number, tone, balance)
  values (new.id, 'Dana darurat', 'Tabungan', 'Target simpanan', 'purple', 0)
  returning id into w_saving;

  insert into public.categories (user_id, name, color) values
    (new.id, 'Makanan', '#7A1F2B'),
    (new.id, 'Transportasi', '#5B8DEF'),
    (new.id, 'Belanja', '#E6A23C'),
    (new.id, 'Tagihan', '#9B83D5'),
    (new.id, 'Pendidikan', '#2F8F83'),
    (new.id, 'Kesehatan', '#E27A9A'),
    (new.id, 'Hiburan', '#C2703D'),
    (new.id, 'Honorarium', '#237A65'),
    (new.id, 'Proyek', '#4C6EF5'),
    (new.id, 'Lainnya', '#9AA7B7');

  select id into c_makan from public.categories where user_id = new.id and name = 'Makanan';
  select id into c_transport from public.categories where user_id = new.id and name = 'Transportasi';
  select id into c_belanja from public.categories where user_id = new.id and name = 'Belanja';
  select id into c_tagihan from public.categories where user_id = new.id and name = 'Tagihan';
  select id into c_pendidikan from public.categories where user_id = new.id and name = 'Pendidikan';
  select id into c_kesehatan from public.categories where user_id = new.id and name = 'Kesehatan';
  select id into c_hiburan from public.categories where user_id = new.id and name = 'Hiburan';
  select id into c_honor from public.categories where user_id = new.id and name = 'Honorarium';
  select id into c_proyek from public.categories where user_id = new.id and name = 'Proyek';
  select id into c_lain from public.categories where user_id = new.id and name = 'Lainnya';

  insert into public.budgets (user_id, category_id, period, limit_amount) values
    (new.id, c_makan, to_char(now(), 'YYYY-MM'), 1000000),
    (new.id, c_transport, to_char(now(), 'YYYY-MM'), 600000),
    (new.id, c_belanja, to_char(now(), 'YYYY-MM'), 750000),
    (new.id, c_hiburan, to_char(now(), 'YYYY-MM'), 300000)
  on conflict (user_id, category_id, period) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------- storage
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('receipts', 'receipts', false, 10485760, array['image/png', 'image/jpeg', 'image/webp'])
on conflict (id) do nothing;

drop policy if exists "receipts_read_own" on storage.objects;
create policy "receipts_read_own" on storage.objects
for select to authenticated
using (bucket_id = 'receipts' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "receipts_insert_own" on storage.objects;
create policy "receipts_insert_own" on storage.objects
for insert to authenticated
with check (bucket_id = 'receipts' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "receipts_update_own" on storage.objects;
create policy "receipts_update_own" on storage.objects
for update to authenticated
using (bucket_id = 'receipts' and (storage.foldername(name))[1] = auth.uid()::text)
with check (bucket_id = 'receipts' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "receipts_delete_own" on storage.objects;
create policy "receipts_delete_own" on storage.objects
for delete to authenticated
using (bucket_id = 'receipts' and (storage.foldername(name))[1] = auth.uid()::text);
