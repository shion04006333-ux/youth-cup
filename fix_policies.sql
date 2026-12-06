-- 権限ポリシーの修正（auth.users を参照する方式から JWT 方式へ）
drop policy if exists "insert own" on public.entries;
create policy "insert own" on public.entries
  for insert to authenticated
  with check (email = (auth.jwt() ->> 'email'));

drop policy if exists "select own" on public.entries;
create policy "select own" on public.entries
  for select to authenticated
  using (email = (auth.jwt() ->> 'email'));

drop policy if exists "update own" on public.entries;
create policy "update own" on public.entries
  for update to authenticated
  using (email = (auth.jwt() ->> 'email'))
  with check (email = (auth.jwt() ->> 'email'));

drop policy if exists "select own result" on public.results;
create policy "select own result" on public.results
  for select to authenticated
  using (published = true and email = (auth.jwt() ->> 'email'));
