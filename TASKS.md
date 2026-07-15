# TASK LIST DETAIL — Aplikasi SpeakDesk
## Workplace-Based Microlearning: Listening & Technical Speaking

> **Cara pakai:** Kirim bagian "KONTEKS PROYEK" + "DESIGN SYSTEM" ke AI di setiap sesi, lalu kirim task satu per satu (atau per fase). Setiap task sudah berisi acceptance criteria agar hasil AI bisa diverifikasi.

---

# KONTEKS PROYEK (paste ini di awal setiap sesi AI)

```
Kamu adalah developer untuk aplikasi web "SpeakDesk" — media pembelajaran
microlearning berbasis dunia kerja untuk melatih listening & technical
speaking bahasa Inggris mahasiswa Ilmu Komputer.

STACK:
- Next.js 14+ (App Router, TypeScript)
- Tailwind CSS
- Supabase: PostgreSQL + Auth (email/password) + Storage
- Deploy: Vercel
- Perekaman audio: MediaRecorder API (webm/opus), fallback audio/mp4 untuk Safari

ROLE PENGGUNA: student, lecturer, validator (read-only seperti lecturer)

ALUR INTI MAHASISWA:
Login → Dashboard unit → Pilih unit → Dengarkan audio skenario (boleh replay)
→ Kuis pemahaman (2-3 soal PG, opsional per unit) → Baca prompt → Rekam
respons lisan (maks 90 dtk, boleh rekam ulang, hanya rekaman final disimpan)
→ Submit → Dosen menilai dengan rubrik 4 dimensi (skor 1-4) → Mahasiswa
melihat hasil & komentar.

ALUR DOSEN:
Kelola unit (CRUD + upload audio + soal) → Review submission (dengar rekaman,
isi rubrik, komentar) → Rekap nilai → Ekspor CSV data penelitian.

BAHASA UI: Indonesia. Konten skenario: English.
TARGET UTAMA: Chrome Android (mobile-first), lalu desktop.
Data aktivitas (play, replay, retry rekam, durasi) dicatat ke activity_logs
untuk keperluan penelitian.
```

**Skema database:** gunakan skema SQL pada dokumen planning (tabel: profiles, units, questions, question_options, attempts, quiz_answers, recordings, reviews, activity_logs). Lampirkan file SQL tersebut saat mengerjakan task database.

---

# DESIGN SYSTEM (paste bersama konteks untuk task UI)

## Warna
```
Primary   : #1D4ED8 (biru-700)  — tombol utama, header, link
Primary-50: #EFF6FF             — background badge/hover
Recording : #DC2626 (merah-600) — tombol & indikator rekam
Success   : #16A34A (hijau-600) — status selesai/dinilai
Warning   : #D97706 (amber-600) — status menunggu penilaian
Neutral   : #0F172A teks utama, #64748B teks sekunder,
            #F1F5F9 background halaman, #FFFFFF kartu
Border    : #E2E8F0
```

## Tipografi
```
Font: Inter (next/font/google)
H1: 24px/semibold (judul halaman)
H2: 18px/semibold (judul kartu/section)
Body: 15px/regular, line-height 1.6
Small: 13px (metadata, timestamp)
Konten English (prompt/transkrip): 16px agar mudah dibaca
```

## Spacing & Layout
```
Container mobile: px-4, max-w-md di tengah untuk halaman belajar
Container dosen (desktop): max-w-6xl
Kartu: rounded-2xl, shadow-sm, border, p-4
Jarak antar section: space-y-4 / space-y-6
Touch target minimum: 44x44px
Bottom action bar sticky di halaman belajar (tombol utama selalu terlihat)
```

## Komponen dasar (buat sekali, reuse)
```
<Button>        varian: primary / secondary / danger / ghost; ukuran md & lg
<Card>          wrapper kartu standar
<Badge>         status: Belum dikerjakan (abu) / Dikerjakan (biru) /
                Menunggu penilaian (amber) / Selesai dinilai (hijau)
<AudioPlayer>   play/pause, progress bar seek, waktu, tombol replay,
                kecepatan 0.75x/1x
<Recorder>      tombol rekam besar, timer, indikator level mic, preview,
                rekam ulang
<RubricForm>    4 dimensi x skala 1-4 (radio besar) + textarea komentar
<EmptyState>    ilustrasi/icon + teks + aksi
<Toast>         notifikasi sukses/gagal
<ConfirmDialog> konfirmasi aksi penting (submit, hapus)
```

## Prinsip interaksi
- Satu aksi utama per layar; tombol utama full-width di bottom bar (mobile)
- Setiap aksi async: loading state di tombol (spinner + disabled)
- Setiap error: pesan bahasa Indonesia yang jelas + saran tindakan
- Setiap halaman punya skeleton loading, bukan layar putih

---

# FASE 0 — SETUP PROYEK

## T-001 · Inisialisasi proyek
**Prompt untuk AI:** "Buat proyek Next.js 14 App Router + TypeScript + Tailwind. Setup struktur folder berikut..."
- Buat proyek: `create-next-app` dengan TS, Tailwind, ESLint, App Router, alias `@/`
- Struktur folder:
  ```
  /app/(auth)/login
  /app/(student)/dashboard, /app/(student)/unit/[id], /app/(student)/result/[attemptId]
  /app/(lecturer)/units, /units/new, /units/[id]/edit
  /app/(lecturer)/review, /review/[attemptId]
  /app/(lecturer)/recap, /app/(lecturer)/export
  /app/api/...
  /components/ui, /components/audio, /components/forms
  /lib (supabase.ts, auth.ts, logger.ts, csv.ts, constants.ts)
  /db (schema.sql, seed.sql)
  /types (index.ts)
  ```
- Setup font Inter, warna design system ke `tailwind.config`
- File `.env.example`: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`

**Acceptance:** `npm run dev` jalan, halaman placeholder tampil, Tailwind aktif dengan warna custom.

## T-002 · Skema database + RLS
- Jalankan `schema.sql` (9 tabel sesuai planning)
- Buat storage bucket: `scenarios` (read via signed URL), `recordings` (privat)
- RLS policies:
  - `profiles`: user baca miliknya; lecturer baca semua
  - `units`: student baca yang `is_published = true`; lecturer full
  - `attempts`, `quiz_answers`, `recordings`: student CRUD miliknya; lecturer baca semua
  - `reviews`: lecturer tulis; student baca review atas attempt miliknya
  - `activity_logs`: insert semua role; baca hanya lecturer
- `seed.sql`: 1 akun dosen, 3 akun mahasiswa dummy, 2 unit dummy dengan 2 soal PG

**Acceptance:** query sebagai student tidak bisa membaca data student lain (uji via SQL editor dengan `set role`).

## T-003 · Klien Supabase & tipe data
- `lib/supabase.ts`: client browser + server (service role hanya di server)
- `types/index.ts`: interface `Profile, Unit, Question, Attempt, Recording, Review` sesuai skema
- Helper `getSessionProfile()` — ambil user + role, redirect ke `/login` jika kosong

**Acceptance:** helper dipakai di satu halaman contoh dan berhasil membedakan role.

---

# FASE 1 — AUTENTIKASI & LAYOUT

## T-101 · Halaman Login (S-01)
**UI detail:**
- Layout: tengah vertikal, `max-w-sm`, background `#F1F5F9`
- Kartu putih rounded-2xl berisi:
  - Logo/nama "SpeakDesk" (H1, warna primary) + subjudul kecil "Latihan Listening & Speaking Dunia Kerja IT"
  - Input Email/NIM (label di atas, height 48px, rounded-xl, border, focus ring primary)
  - Input Password + ikon mata (toggle show/hide)
  - Tombol "Masuk" primary lg full-width; saat loading: spinner + teks "Memproses..."
  - Error state: banner merah muda di atas form, teks mis. "Email atau password salah"
- Logika: login Supabase Auth → ambil role dari `profiles` → redirect: student → `/dashboard`, lecturer/validator → `/units`

**Acceptance:** login benar redirect sesuai role; salah tampil error; refresh tetap login (session persist); user login tidak bisa akses `/login` lagi.

## T-102 · Layout & proteksi route per role
**UI detail:**
- **Layout student (mobile-first):**
  - Header sticky: kiri nama app (bold, primary), kanan avatar inisial → menu dropdown (Nama, NIM, tombol "Keluar")
  - Konten `max-w-md mx-auto px-4 pb-24`
- **Layout lecturer (desktop-first):**
  - Sidebar kiri 240px (desktop) / bottom tab (mobile): menu Unit, Review, Rekap, Ekspor — ikon lucide + label, item aktif background primary-50 + teks primary
  - Header: judul halaman + breadcrumb sederhana
- Middleware: cek session + role; student yang buka route lecturer → redirect `/dashboard` + toast "Tidak memiliki akses"

**Acceptance:** ketiga role hanya bisa membuka area masing-masing; logout kembali ke login.

---

# FASE 2 — MANAJEMEN KONTEN DOSEN

## T-201 · Daftar Unit dosen (S-07 tab Unit)
**UI detail:**
- Header halaman: H1 "Kelola Unit" + tombol primary "+ Unit Baru" (kanan)
- Tabel (desktop) / kartu (mobile), kolom: No urut (drag handle ↑↓ opsional → cukup tombol naik/turun), Judul, Tipe skenario (badge), Durasi audio, Jumlah soal, Status (toggle switch Published), Aksi (Edit ✏️ / Hapus 🗑 dengan ConfirmDialog "Unit dan semua data attempt terkait akan terhapus")
- EmptyState jika kosong: "Belum ada unit. Buat unit pertama untuk mulai."

**Acceptance:** toggle publish langsung tersimpan (optimistic update + toast); hapus meminta konfirmasi; urutan tersimpan ke `order_index`.

## T-202 · Form Buat/Edit Unit (S-09)
**UI detail — form satu halaman, section berurutan:**
1. **Informasi Unit** (Card): Input Judul (mis. "Bug Report Call"), Select Tipe skenario (Debugging / Project Update / Error Report / Client Meeting / Code Review), Textarea Deskripsi konteks (Indonesia, 2-3 kalimat), Input angka "Batas rekam (detik)" default 90
2. **Audio Skenario** (Card): dropzone upload (klik/drag), terima mp3/m4a/wav maks 10MB → setelah upload tampil `<AudioPlayer>` preview + tombol "Ganti audio"; simpan ke bucket `scenarios/{unitId}.{ext}`; tampilkan durasi terdeteksi
3. **Transkrip (opsional)** (Card): textarea monospace English
4. **Prompt Speaking** (Card): textarea English, placeholder contoh: "You are the developer. Respond to the client: explain the possible cause and what you will do next." + hint teks kecil "Prompt ditampilkan ke mahasiswa sebelum merekam"
5. **Soal Pemahaman (opsional)** (Card): repeater — tiap soal: textarea pertanyaan + 4 input opsi + radio "kunci jawaban"; tombol "＋ Tambah soal" (maks 3), tombol hapus per soal
- Bottom bar sticky: "Simpan sebagai Draft" (secondary) + "Simpan & Publish" (primary)
- Validasi: judul, audio, prompt wajib; soal jika diisi wajib punya kunci

**Acceptance:** buat & edit berjalan; audio dapat dipreview setelah simpan; validasi error tampil per-field di bawah input.

## T-203 · Signed URL & proteksi audio
- API `GET /api/units/:id` mengembalikan signed URL audio (masa berlaku 1 jam) — file tidak dapat diakses via URL publik langsung
- Rekaman mahasiswa di bucket `recordings` hanya via signed URL yang diberikan ke pemilik/dosen

**Acceptance:** copy URL storage langsung dari network tab → akses ditolak setelah kedaluwarsa; user lain tidak bisa akses rekaman bukan miliknya.

---

# FASE 3 — ALUR BELAJAR MAHASISWA

## T-301 · Dashboard Mahasiswa (S-02)
**UI detail:**
- Salam: "Halo, {nama depan} 👋" (H1) + subteks "Lanjutkan latihanmu hari ini"
- **Kartu progres** di atas: progress bar primary + teks "3 dari 5 unit selesai" + persentase
- **Daftar unit** (vertikal, space-y-3), tiap kartu:
  - Kiri: ikon tipe skenario dalam lingkaran primary-50 (lucide: Bug / Kanban / ServerCrash / Users / GitPullRequest)
  - Tengah: Judul unit (H2), baris kecil "🎧 ±{durasi audio} menit · 🎤 respons lisan"
  - Kanan: `<Badge>` status
  - Status "Selesai dinilai": tampilkan skor "14/16" warna hijau di bawah badge
  - Seluruh kartu tappable → halaman unit; kartu unpublished tidak pernah muncul
- Urutan: sesuai `order_index`; unit belum dikerjakan diberi highlight ring tipis primary
- Skeleton: 4 kartu abu saat loading; EmptyState jika belum ada unit published

**Acceptance:** status badge akurat untuk 4 kondisi; skor tampil hanya jika reviewed; pull-to-refresh/refresh memperbarui status.

## T-302 · Halaman Unit — Stepper & tahap Listening (S-03)
**UI detail:**
- **Stepper horizontal** di bawah header, 3 langkah: ① Dengarkan → ② Kuis (skip jika unit tanpa soal) → ③ Bicara. Langkah aktif: lingkaran primary; selesai: centang hijau; belum: abu.
- **Tahap Listening:**
  - Card konteks: label kecil "SKENARIO" + judul unit + deskripsi konteks (Indonesia)
  - `<AudioPlayer>` besar: tombol play 64px di tengah, progress bar seekable, waktu `01:12 / 02:30`, tombol "↻ Putar ulang", pilihan kecepatan 0.75x / 1x (chip toggle)
  - Teks hint: "Dengarkan baik-baik. Kamu boleh memutar ulang sebelum lanjut."
  - Bottom bar: tombol "Lanjut →" primary lg — **disabled sampai audio selesai diputar minimal 1x penuh**
- Event log: `play_audio` (pertama kali), `replay` (setiap ulang, increment `attempts.replay_count`)
- Saat halaman dibuka pertama kali: buat/lanjutkan `attempt` (status `in_progress`)

**Acceptance:** tombol lanjut terbuka hanya setelah audio tuntas; replay_count tercatat benar; kembali ke halaman melanjutkan attempt yang sama (tidak dobel).

## T-303 · Tahap Kuis (S-04)
**UI detail:**
- Satu soal per layar: label "Soal 1 dari 3", pertanyaan (16px English), 4 opsi sebagai kartu pilihan full-width (radio besar, tap seluruh kartu; terpilih: border+bg primary-50)
- Tombol "Jawab" → feedback instan: opsi benar ber-border hijau + ikon ✓, jika salah opsi yang dipilih merah + tampil jawaban benar; teks feedback "Benar!" / "Kurang tepat"
- Tombol berubah "Soal berikutnya →"; soal terakhir → "Lanjut ke Speaking →"
- Ringkasan mini sebelum lanjut: "Skor pemahaman: 2/3"
- Jawaban tersimpan ke `quiz_answers` per soal (tahan refresh)

**Acceptance:** refresh di tengah kuis melanjutkan dari soal berikutnya yang belum dijawab; skor tersimpan benar.

## T-304 · Tahap Speaking — Recorder (S-05) ⭐ komponen paling kritis
**UI detail:**
- Card Prompt: label "TUGASMU" + teks prompt English (16px) + collapse "Lihat konteks lagi" (deskripsi skenario)
- **`<Recorder>` state machine:**
  1. `idle`: tombol mic bulat 80px merah, teks "Tekan untuk mulai merekam", subteks "Maksimal 90 detik"
  2. `requesting`: minta permission; jika ditolak → panel panduan per-browser ("Buka ikon gembok → izinkan mikrofon") + tombol "Coba lagi"
  3. `recording`: tombol jadi kotak stop merah berdenyut (animate-pulse), timer besar `00:34`, bar level mic sederhana (Web Audio API analyser), auto-stop di batas detik dengan toast "Waktu habis, rekaman dihentikan"
  4. `preview`: `<AudioPlayer>` kecil untuk dengar ulang + dua tombol: "🔁 Rekam ulang" (ghost, ConfirmDialog "Rekaman sebelumnya akan dihapus") dan "Kirim Jawaban" (primary lg)
  5. `uploading`: progress bar persen; gagal → tombol "Coba kirim lagi" (retry, tidak kehilangan rekaman — blob tetap di memori)
  6. `submitted`: layar konfirmasi
- Teknis: MediaRecorder `audio/webm;codecs=opus` (cek `isTypeSupported`, fallback `audio/mp4`); upload via signed upload URL ke `recordings/{studentId}/{attemptId}.webm`; catat `record_retry_count`; hanya rekaman final dikirim
- Layar submitted: ikon ✓ hijau besar, "Jawaban terkirim!", teks "Dosen akan menilai jawabanmu. Cek kembali nanti di dashboard.", tombol "Kembali ke Dashboard"

**Acceptance:** TC-06 s.d. TC-10 lulus (rekam, rekam ulang, batas durasi, izin ditolak, koneksi lambat); attempt berubah `submitted` + `submitted_at` terisi hanya setelah upload sukses.

## T-305 · Halaman Hasil (S-06)
**UI detail:**
- Header: judul unit + tanggal submit
- **Kartu skor total**: angka besar "14" / kecil "/16", ring progress melingkar warna hijau/amber/merah (≥12 hijau, 8–11 amber, <8 merah)
- **Rincian rubrik**: 4 baris — nama dimensi (Indonesia + English kecil), 4 titik skala terisi sesuai skor, angka di kanan
- **Komentar dosen**: Card dengan avatar inisial dosen + teks komentar
- **Rekamanmu**: `<AudioPlayer>` kecil untuk mendengar rekaman sendiri
- Jika belum dinilai (buka dari dashboard status menunggu): EmptyState jam pasir "Menunggu penilaian dosen"

**Acceptance:** hanya pemilik attempt yang bisa membuka; data cocok dengan review di DB.

---

# FASE 4 — REVIEW DOSEN & DATA

## T-401 · Daftar Submission (S-07 tab Review)
**UI detail:**
- Filter bar: Select Unit (semua/…), Tab status: "Perlu dinilai (n)" default / "Sudah dinilai" — badge angka merah pada tab perlu dinilai
- Tabel: Mahasiswa (nama + NIM), Unit, Waktu submit (relatif: "2 jam lalu"), Skor kuis, Status, tombol "Nilai →" primary sm
- Urutkan submit terlama di atas (antrian); pagination 20/halaman

**Acceptance:** filter & tab bekerja kombinasi; angka badge akurat.

## T-402 · Halaman Penilaian (S-08)
**UI detail — dua kolom desktop (kiri 60/kanan 40), stack di mobile:**
- **Kiri:** info mahasiswa & unit (Card), `<AudioPlayer>` rekaman mahasiswa dengan kecepatan 0.75x/1x/1.25x, di bawahnya collapse "Prompt & transkrip skenario" untuk rujukan, statistik kecil: replay audio {n}x · rekam ulang {n}x · skor kuis {x}/{y}
- **Kanan:** `<RubricForm>` — 4 dimensi, tiap dimensi: judul + deskripsi 1 baris + 4 tombol radio besar berlabel 1–4 (deskriptor singkat muncul saat dipilih, mis. 4 = "Respons akurat dan lengkap"); textarea "Komentar untuk mahasiswa" (placeholder mendorong feedback konstruktif); total skor live "Total: 13/16"
- Tombol "Simpan Penilaian" primary lg → toast sukses → otomatis buka submission berikutnya yang belum dinilai (tombol "Berikutnya →" juga tersedia)

**Acceptance:** keempat dimensi wajib; simpan mengubah status attempt `reviewed`; navigasi berikutnya melewati yang sudah dinilai.

## T-403 · Rekap Nilai
**UI detail:** tabel matriks — baris mahasiswa, kolom unit, sel berisi skor total (warna sesuai ambang) atau "–"; kolom rata-rata di kanan; pencarian nama/NIM; sel klik → halaman penilaian terkait.

**Acceptance:** angka konsisten dengan halaman review.

## T-404 · Ekspor CSV Penelitian
- Halaman sederhana: pilih rentang tanggal + tombol "Unduh CSV"
- Kolom: kode_responden (anonim, mis. R01 — mapping NIM→kode konsisten), unit, replay_count, retry_count, skor_kuis, skor tiap dimensi, total, durasi_rekaman, waktu_mulai, waktu_submit, waktu_dinilai
- File kedua (opsional, tombol terpisah): log aktivitas mentah

**Acceptance:** CSV terbuka rapi di Excel (UTF-8 BOM, delimiter `;` opsional untuk locale ID); NIM tidak muncul di file anonim.

---

# FASE 5 — LOGGING, POLISH & DEPLOY

## T-501 · Activity logger
- `lib/logger.ts`: `logEvent(event, attemptId?, meta?)` → `POST /api/logs`; fire-and-forget dengan `navigator.sendBeacon` fallback
- Event minimal: `login, open_unit, play_audio, replay, quiz_answer, start_record, stop_record, retry_record, submit, view_result`

**Acceptance:** satu sesi belajar penuh menghasilkan rangkaian log lengkap dan berurutan.

## T-502 · Polish global
- Skeleton semua halaman; Toast global; halaman 404 & error ramah (Indonesia)
- Meta title per halaman; favicon; PWA manifest sederhana (ikon + nama, agar bisa "Add to Home Screen")
- Audit Lighthouse mobile: performance & accessibility ≥ 90 di halaman unit

## T-503 · Deploy
- Vercel: env vars, domain; Supabase: RLS re-check, backup harian aktif
- Smoke test production: login, satu alur belajar penuh, satu penilaian, satu ekspor
- Buat `README.md`: cara setup lokal, env, seed, arsitektur singkat

---

# LAMPIRAN A — Copywriting UI (Indonesia)

| Konteks | Teks |
|---|---|
| Tombol utama | Masuk · Lanjut → · Kirim Jawaban · Simpan Penilaian |
| Status badge | Belum dikerjakan · Sedang dikerjakan · Menunggu penilaian · Selesai dinilai |
| Konfirmasi submit | "Kirim jawaban ini? Kamu tidak bisa mengubahnya setelah terkirim." |
| Konfirmasi rekam ulang | "Rekaman sebelumnya akan dihapus. Lanjutkan?" |
| Izin mic ditolak | "SpeakDesk butuh akses mikrofon untuk merekam jawabanmu. Buka pengaturan situs (ikon 🔒 di address bar) lalu izinkan Mikrofon." |
| Upload gagal | "Koneksi terputus. Rekamanmu masih aman — coba kirim lagi." |
| Sukses submit | "Jawaban terkirim! Dosen akan menilai jawabanmu." |

# LAMPIRAN B — Deskriptor Rubrik (untuk RubricForm)

| Dimensi | 1 | 2 | 3 | 4 |
|---|---|---|---|---|
| Comprehension accuracy | Respons tidak terkait isi audio | Sebagian kecil sesuai | Sebagian besar sesuai | Akurat & lengkap |
| Technical vocabulary | Hampir tanpa istilah teknis | Istilah terbatas/kurang tepat | Istilah cukup & umumnya tepat | Istilah kaya & tepat konteks |
| Fluency & clarity | Sulit dipahami, jeda panjang | Terbata namun bisa diikuti | Cukup lancar, jelas | Lancar & sangat jelas |
| Task fulfillment | Tidak menjawab tugas prompt | Menjawab sebagian | Menjawab hampir seluruh tugas | Tugas terpenuhi sepenuhnya |

# LAMPIRAN C — Urutan Pengiriman ke AI (disarankan)

1. Konteks Proyek + Design System + T-001 → verifikasi jalan
2. T-002 + T-003 (lampirkan schema.sql)
3. T-101 → T-102 (screenshot hasil, cek dengan acceptance)
4. T-201 → T-202 → T-203
5. T-301 → T-302 → T-303
6. **T-304 dikirim sendirian** (paling kompleks — minta AI fokus state machine recorder + tulis unit test kecil untuk transisi state)
7. T-305 → T-401 → T-402 → T-403 → T-404
8. T-501 → T-502 → T-503

Tips: setiap task selesai, minta AI "jelaskan file apa saja yang diubah dan cara mengujinya secara manual" — memudahkan verifikasi terhadap acceptance criteria.
