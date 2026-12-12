-- FOTO PROFIL: jalankan di Supabase > SQL Editor > New query > Run
-- (setelah admin.sql). Aman dijalankan berulang kali.

alter table profile add column if not exists photo_url text;

-- Bucket penyimpanan foto (publik agar bisa tampil di situs)
insert into storage.buckets (id, name, public)
values ('portfolio', 'portfolio', true)
on conflict (id) do update set public = true;

-- Hanya admin yang boleh mengunggah / mengganti / menghapus file
drop policy if exists "portfolio admin select" on storage.objects;
drop policy if exists "portfolio admin insert" on storage.objects;
drop policy if exists "portfolio admin update" on storage.objects;
drop policy if exists "portfolio admin delete" on storage.objects;
create policy "portfolio admin select" on storage.objects for select to authenticated
  using (bucket_id = 'portfolio' and public.is_admin());
create policy "portfolio admin insert" on storage.objects for insert to authenticated
  with check (bucket_id = 'portfolio' and public.is_admin());
create policy "portfolio admin update" on storage.objects for update to authenticated
  using (bucket_id = 'portfolio' and public.is_admin());
create policy "portfolio admin delete" on storage.objects for delete to authenticated
  using (bucket_id = 'portfolio' and public.is_admin());
