-- LAGU LATAR: jalankan di Supabase > SQL Editor > New query > Run (setelah photo.sql)
alter table profile add column if not exists music_url text;

-- LINK SPOTIFY (diisi dari /admin > Profil)
alter table profile add column if not exists spotify_url text;
