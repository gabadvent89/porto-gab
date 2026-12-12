# Portofolio Next.js + Supabase + Vercel

## 1. Supabase (database)
1. Buat project di https://supabase.com
2. SQL Editor > New query > tempel isi `supabase/schema.sql` > Run
3. Project Settings > API: salin **Project URL** dan **anon public key**
4. Edit data lewat Table Editor (tabel `projects`, `activities`, `certificates`)

## 2. Jalankan lokal
```
cp .env.example .env.local   # isi URL dan anon key
npm install
npm run dev
```
Tanpa `.env.local`, situs tetap jalan memakai data contoh.

## 3. Deploy ke Vercel
1. Upload folder ini ke GitHub (repo baru)
2. vercel.com > Add New > Project > pilih repo > Framework: Next.js
3. Environment Variables: `NEXT_PUBLIC_SUPABASE_URL` dan `NEXT_PUBLIC_SUPABASE_ANON_KEY`
4. Deploy. Perubahan data di Supabase tampil dalam ±60 detik.

## 4. Mode Admin (edit langsung dari web)
Halaman `/admin` untuk mengedit profil, proyek, kegiatan, dan sertifikat tanpa membuka Supabase.
1. Supabase > Authentication > Users > **Add user** (buat email + password kamu, centang Auto Confirm).
2. Supabase > Authentication > Sign In / Providers > matikan **Allow new users to sign up**.
3. Buka `supabase/admin.sql`, ganti `GANTI@email.kamu` dengan email di langkah 1, lalu jalankan di SQL Editor.
4. Buka `https://domainkamu.vercel.app/admin`, login, dan edit. Perubahan langsung tampil di situs.
Keamanan: hak menulis dijaga di database (RLS + fungsi `is_admin()`), jadi hanya email yang ada di tabel `admins` yang bisa mengubah data.
