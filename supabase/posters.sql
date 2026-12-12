-- POSTER (Graphic design archive): jalankan di Supabase > SQL Editor > New query > Run
-- (setelah admin.sql dan photo.sql; bucket penyimpanan "portfolio" dibuat oleh photo.sql)
create table if not exists posters (
  id bigint generated always as identity primary key,
  sort_order int default 0,
  title text,
  image_url text
);
alter table posters enable row level security;
drop policy if exists "public read" on posters;
create policy "public read" on posters for select using (true);
drop policy if exists "admin write" on posters;
create policy "admin write" on posters for all to authenticated
  using (public.is_admin()) with check (public.is_admin());
