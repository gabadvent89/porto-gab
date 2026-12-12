-- Jalankan di Supabase: SQL Editor > New query > Run
create table if not exists projects (
  id bigint generated always as identity primary key,
  sort_order int default 0,
  name text not null, category text not null, role text, year text, stack text,
  description text, live_url text, repo_url text, highlight text
);
create table if not exists activities (
  id bigint generated always as identity primary key,
  sort_order int default 0,
  period text, title text not null, points text[] default '{}'
);
create table if not exists certificates (
  id bigint generated always as identity primary key,
  sort_order int default 0,
  name text not null, issuer_date text
);

-- Publik hanya boleh MEMBACA; menulis lewat dashboard Supabase
alter table projects enable row level security;
alter table activities enable row level security;
alter table certificates enable row level security;
create policy "public read" on projects for select using (true);
create policy "public read" on activities for select using (true);
create policy "public read" on certificates for select using (true);

insert into projects (sort_order,name,category,role,year,stack,description,live_url,repo_url,highlight) values
(1,'Proyek Satu','Fullstack','Fullstack Developer','2026','Next.js · Supabase','Ganti dengan deskripsi proyek Anda.','https://contoh.vercel.app','https://github.com/username/repo','Hasil utama proyek'),
(2,'Proyek Dua','UI/UX','UI/UX Designer','2025','Figma · Prototyping','Ganti dengan deskripsi proyek Anda.',null,null,'SUS 90 · 96% task completion');
insert into activities (sort_order,period,title,points) values
(1,'2026','[Nama Kegiatan]',array['[Peran]','[Hasil]']);
insert into certificates (sort_order,name,issuer_date) values
(1,'[Nama Sertifikat]','[Penerbit] · 2026');
