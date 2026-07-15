# DESIGN.md — Konstitusi Desain SpeakDesk
AI agent WAJIB mematuhi file ini untuk SEMUA UI. Pelanggaran = task gagal.

## Karakter
Aplikasi belajar yang tenang dan profesional — seperti tools kerja
(Linear, Notion), bukan seperti landing page marketing. Kesan: fokus,
rapi, percaya diri. Mahasiswa sedang gugup mau bicara bahasa Inggris —
UI tidak boleh menambah kebisingan.

## Golden reference
`app/(auth)/login/page.tsx` adalah contoh standar kualitas.
Sebelum membuat halaman baru, BACA file itu dan tiru polanya:
struktur, spacing, cara menangani state, cara menulis class Tailwind.

## Token (satu-satunya sumber keputusan visual)
- Warna: HANYA primary / primary-50 / recording / success / warning /
  skala slate / white. DILARANG warna lain, DILARANG gradient.
- Radius: rounded-xl (input, tombol), rounded-2xl (kartu). Tidak ada nilai lain.
- Spacing: kelipatan grid Tailwind 1/2/3/4/6/8 (4px-32px). Antar section: space-y-6.
  Dalam kartu: space-y-3 atau space-y-4. Jangan pakai nilai arbitrary ([13px]).
- Shadow: hanya shadow-sm pada kartu. Tidak ada shadow lain.
- Tipografi per layar MAKSIMAL: 1x judul (text-xl/2xl font-semibold),
  body (text-sm/base), metadata (text-xs text-slate-500). Berat font
  hanya: normal, medium, semibold. Jangan bold di mana-mana.

## Larangan keras (penyebab tampilan "junior")
1. DILARANG gradient, glassmorphism, backdrop-blur dekoratif
2. DILARANG emoji di dalam UI — gunakan ikon lucide-react ukuran 16/18/20
3. DILARANG lebih dari SATU tombol primary per layar
4. DILARANG border + shadow + background berwarna sekaligus pada satu elemen
5. DILARANG teks ALL CAPS kecuali label eyebrow text-xs tracking-wide
6. DILARANG animasi kecuali: animate-spin (loading), animate-pulse (merekam),
   transition-colors (hover)
7. DILARANG placeholder berisi instruksi panjang — gunakan label + hint terpisah
8. DILARANG memusatkan (text-center) konten yang bukan empty state / konfirmasi

## Kewajiban setiap layar
1. Hierarki: satu judul halaman, aksi utama paling menonjol, sisanya tenang
2. SEMUA state dirancang: loading (skeleton, bukan spinner satu halaman),
   kosong (EmptyState: ikon + 1 kalimat + aksi), error (pesan jelas +
   cara memperbaiki), sukses (toast/konfirmasi)
3. Focus ring terlihat: focus-visible:ring-2 ring-primary pada semua
   elemen interaktif
4. Touch target >= 44px di mobile; teks form 16px agar iOS tidak auto-zoom
5. Copywriting: kalimat aktif, spesifik, sentence case. Tombol menyebut
   aksinya ("Simpan Penilaian", bukan "Submit"/"OK"). Konsisten dengan
   lib/constants.ts

## Checklist self-review (jalankan sebelum menganggap task selesai)
- [ ] Bandingkan dengan golden reference — apakah terasa satu aplikasi?
- [ ] Hapus satu dekorasi yang tidak perlu (selalu ada satu)
- [ ] Cek di lebar 375px — tidak ada overflow horizontal
- [ ] Semua state (loading/kosong/error) sudah ada, bukan hanya happy path
