-- MODE ADMIN: jalankan di Supabase > SQL Editor > New query > Run
-- (setelah schema.sql). Aman dijalankan berulang kali.

-- 1) Tabel profil (satu baris, id = 1) agar profil bisa diedit dari web
create table if not exists profile (
  id int primary key default 1 check (id = 1),
  name text, tagline text, bio text,
  fields jsonb default '[]',
  tools text[] default '{}',
  email text, github text, linkedin text, instagram text
);
alter table profile enable row level security;
drop policy if exists "public read" on profile;
create policy "public read" on profile for select using (true);

insert into profile (id, name, tagline, bio, fields, tools, email, github, linkedin, instagram) values (
  1,
  'Nama Kamu',
  'Mahasiswa [Jurusan] di [Kampus] — menjembatani Fullstack Development, Database & Sistem, dan UI/UX Design.',
  'Halo, saya [Nama]! Ceritakan singkat siapa Anda, apa yang Anda bangun, dan pencapaian terbaik Anda.',
  '[["Bahasa","Indonesia (native), English (proficient)"],["Pendidikan","S1 [Jurusan], [Kampus] (IPK 3.xx / 4.00)"],["Aktivitas saat ini","[Jabatan] · [Komunitas]"],["Tech stack","PHP, TypeScript, SQL, Laravel, Next.js, React, Tailwind CSS"],["Skill utama","Fullstack Web, Database 3NF, BPMN, UI/UX Prototyping"]]'::jsonb,
  array['Figma','PostgreSQL','Supabase','GitHub','Vercel','VS Code','Canva'],
  'email@kamu.com', 'https://github.com/username', 'https://linkedin.com/in/username', 'https://instagram.com/username'
) on conflict (id) do nothing;

-- 2) Daftar email admin. Tabel ini tidak bisa dibaca/ditulis dari web (RLS tanpa policy).
create table if not exists admins (email text primary key);
alter table admins enable row level security;

-- >>> GANTI dengan email yang kamu pakai untuk login admin <<<
insert into admins (email) values ('GANTI@email.kamu') on conflict do nothing;

-- 3) Fungsi pengecekan admin (membaca email dari token login)
create or replace function is_admin() returns boolean
language sql security definer stable set search_path = public as $$
  select exists (
    select 1 from admins
    where lower(email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  );
$$;

-- 4) Hanya admin yang boleh menambah / mengubah / menghapus
do $$
declare t text;
begin
  foreach t in array array['projects','activities','certificates','profile'] loop
    execute format('drop policy if exists "admin write" on %I', t);
    execute format(
      'create policy "admin write" on %I for all to authenticated using (is_admin()) with check (is_admin())', t);
  end loop;
end $$;
