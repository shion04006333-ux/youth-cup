-- Youth Cup エントリー用テーブル
-- Supabase Dashboard > SQL Editor に貼って Run してください。
create table if not exists public.entries (
  entry_number bigint generated always as identity primary key,
  user_id uuid references auth.users(id),
  email text not null,
  family_name text not null,
  first_name text not null,
  family_kana text not null,
  first_kana text not null,
  affiliation text not null,
  grade text not null,
  entry_name text not null,
  message text default '',
  inquiry text default '',
  eligibility_confirmed boolean not null default false,
  cancelled boolean not null default false,
  cancelled_at timestamptz,
  created_at timestamptz not null default now()
);

-- キャンセル済みは除き、同じメールで二重エントリーできないようにする
create unique index if not exists entries_active_email_unique
  on public.entries (email) where cancelled = false;

alter table public.entries enable row level security;

-- 本人は自分のメールアドレスの行だけ追加できる
drop policy if exists "insert own" on public.entries;
create policy "insert own" on public.entries
  for insert to authenticated
  with check (email = (select email from auth.users where id = auth.uid()));

-- 本人は自分の行だけ見られる
drop policy if exists "select own" on public.entries;
create policy "select own" on public.entries
  for select to authenticated
  using (email = (select email from auth.users where id = auth.uid()));

-- 本人は自分の行だけ更新できる（キャンセル用）
drop policy if exists "update own" on public.entries;
create policy "update own" on public.entries
  for update to authenticated
  using (email = (select email from auth.users where id = auth.uid()))
  with check (email = (select email from auth.users where id = auth.uid()));

-- 公開エントリーリスト用ビュー（氏名・メール・連絡事項は含まない）
create or replace view public.public_entries as
  select entry_number, entry_name, affiliation, grade, message, created_at
  from public.entries where cancelled = false order by entry_number;
grant select on public.public_entries to anon, authenticated;

-- 大会後の個人結果（マイページ表示用）
-- 運営が大会後にCSVで取り込む。参加者は自分の分だけ見られる。
create table if not exists public.results (
  entry_number bigint primary key references public.entries(entry_number),
  email text not null,
  r1_score integer,
  r1_rank integer,
  approx_answer text,
  approx_error integer,
  stage_reached text,        -- 例: 2nd Round / 3rd Round / Semi-Final / Final / 優勝
  r2_detail text,            -- 例: Group 2 / 5○2× 勝ち抜け
  r3_detail text,            -- 例: Course B / 7○3× 勝ち抜け
  sf_rank integer,
  sf_detail text,            -- 例: 12pt
  final_detail text,         -- 例: 10○2× 優勝
  note text,
  published boolean not null default false,
  updated_at timestamptz not null default now()
);
alter table public.results enable row level security;
drop policy if exists "select own result" on public.results;
create policy "select own result" on public.results
  for select to authenticated
  using (published = true and email = (select email from auth.users where id = auth.uid()));
-- 書き込みはダッシュボード（運営）からのみ。参加者向けの insert/update ポリシーは作らない。

-- 既に results テーブルを作った場合はこちらも実行: alter table public.results add column if not exists sf_rank integer;
