# SpeakDesk — Starter

Media microlearning listening & technical speaking (skenario dunia kerja IT).

## Setup
1. `npm install`
2. Buat project di supabase.com → jalankan `db/schema.sql` di SQL Editor
3. Buat storage bucket `scenarios` dan `recordings` (private)
4. Buat user di Authentication → sesuaikan UUID di `db/seed.sql` → jalankan
5. Salin `.env.example` menjadi `.env.local`, isi URL & anon key dari
   Project Settings → API
6. `npm run dev` → buka http://localhost:3000

## Yang sudah jadi vs yang dikerjakan AI
Lihat `AGENTS.md`. Halaman dengan komentar `// TODO T-xxx` dikerjakan
per task sesuai task list.
