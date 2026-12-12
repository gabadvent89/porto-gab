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

## Mengubah profil
Edit blok `PROFILE` di `app/Portfolio.tsx` (nama, bio, kontak, tools).
