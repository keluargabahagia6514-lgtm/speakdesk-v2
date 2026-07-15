# AGENTS.md — Instruksi untuk AI Coding Agent (SpeakDesk)

Kamu mengerjakan SpeakDesk: aplikasi web microlearning listening & technical
speaking bahasa Inggris untuk mahasiswa Ilmu Komputer, berbasis skenario
dunia kerja IT.

## Alur inti
- Mahasiswa: login → dashboard unit → dengarkan audio skenario (boleh replay)
  → kuis PG (opsional) → rekam respons lisan (maks per unit,
  `units.max_record_seconds`) → submit → lihat hasil penilaian.
- Dosen: kelola unit (CRUD + upload audio + soal) → review rekaman + rubrik
  4 dimensi (skor 1–4) → rekap → ekspor CSV.

## Stack (JANGAN diganti)
Next.js 14 App Router + TypeScript strict + Tailwind CSS +
Supabase (@supabase/ssr) + lucide-react. Tanpa library lain.

## Yang SUDAH JADI — pakai, JANGAN tulis ulang
- `lib/supabase/client.ts`, `lib/supabase/server.ts` (+ `getSessionProfile()`),
  `middleware.ts` — auth & session
- `components/audio/Recorder.tsx` — perekam lengkap (state machine, izin mic,
  auto-stop, retry upload). Cukup panggil dengan props
  `{ maxSeconds, attemptId, onSubmit, onSubmitted }`.
- `components/audio/AudioPlayer.tsx` — player dengan replay, seek, kecepatan,
  callback `onFirstPlay/onReplay/onEnded`
- `components/ui/{Button,Card,Badge}.tsx`
- `lib/logger.ts` (logEvent), `lib/constants.ts` (COPY, STATUS_LABEL,
  SCENARIO_LABEL, RUBRIC), `app/api/logs/route.ts`
- `db/schema.sql` (tabel + RLS), `db/seed.sql`, `types/index.ts`

## Aturan wajib
1. Kerjakan HANYA task yang diminta; jangan mengubah file di luar task.
2. Nama tabel/kolom HARUS sesuai `db/schema.sql` — jangan menebak.
3. Semua teks UI bahasa Indonesia; gunakan `COPY` dan label dari
   `lib/constants.ts`, jangan mengarang teks baru.
4. TypeScript strict, tanpa `any`. Import tipe dari `@/types`.
5. Tulis file lengkap — dilarang `// ...` atau kode terpotong.
6. Styling hanya Tailwind + warna custom: primary, primary-50, recording,
   success, warning.
7. Jangan mengembalikan `is_correct` ke client sebelum soal dijawab.
8. Audio & rekaman diakses via signed URL
   (`supabase.storage.from(bucket).createSignedUrl`), bukan URL publik.
9. Setiap perubahan: pastikan `npm run build` lulus.
10. Placeholder halaman berisi komentar `// TODO T-xxx` — itu nomor task
    pada task list yang diberikan user. Ikuti spesifikasi task tersebut.

## Buckets Supabase Storage
- `scenarios` — audio skenario (upload oleh dosen)
- `recordings` — rekaman mahasiswa, path: `recordings/{studentId}/{attemptId}.webm`

## Mode otonom (Hermes / Claude Code / Codex)
- Daftar pekerjaan lengkap ada di `TASKS.md`. Kerjakan berurutan mulai T-101
  (T-001..T-003 sudah selesai di starter ini; bagian Supabase dashboard
  dilakukan manusia).
- Setelah SETIAP task: jalankan `npm run build`, pastikan lulus, cocokkan
  hasil dengan "Acceptance" pada task, lalu commit dengan pesan
  `feat: T-xxx <judul task>`. Jangan lanjut ke task berikutnya jika build gagal.
- Jika sebuah task butuh keputusan yang tidak ada di TASKS.md/AGENTS.md,
  pilih opsi paling sederhana yang memenuhi acceptance, dan catat keputusan
  itu di file `DECISIONS.md`.
- Jangan pernah menjalankan perintah destruktif (drop table, rm -rf,
  force push) dan jangan menyentuh file .env.

## Desain
Sebelum menulis UI apa pun, baca `DESIGN.md` dan golden reference
`app/(auth)/login/page.tsx`. Semua aturan di DESIGN.md bersifat wajib.
