import type { ScenarioType, UnitCardStatus } from "@/types";

export const COPY = {
  loginError: "Email atau password salah",
  micDenied:
    "SpeakDesk butuh akses mikrofon untuk merekam jawabanmu. Buka pengaturan situs (ikon gembok di address bar) lalu izinkan Mikrofon.",
  uploadFailed: "Koneksi terputus. Rekamanmu masih aman — coba kirim lagi.",
  confirmSubmit:
    "Kirim jawaban ini? Kamu tidak bisa mengubahnya setelah terkirim.",
  confirmRetry: "Rekaman sebelumnya akan dihapus. Lanjutkan?",
  submitted: "Jawaban terkirim! Dosen akan menilai jawabanmu.",
  timeUp: "Waktu habis, rekaman dihentikan",
} as const;

export const STATUS_LABEL: Record<UnitCardStatus, string> = {
  not_started: "Belum dikerjakan",
  in_progress: "Sedang dikerjakan",
  waiting_review: "Menunggu penilaian",
  reviewed: "Selesai dinilai",
};

export const SCENARIO_LABEL: Record<ScenarioType, string> = {
  debugging: "Debugging",
  project_update: "Project Update",
  error_report: "Error Report",
  client_meeting: "Client Meeting",
  code_review: "Code Review",
};

export const RUBRIC = [
  {
    key: "score_comprehension",
    label: "Ketepatan Pemahaman",
    en: "Comprehension accuracy",
    descriptors: [
      "Respons tidak terkait isi audio",
      "Sebagian kecil sesuai",
      "Sebagian besar sesuai",
      "Akurat & lengkap",
    ],
  },
  {
    key: "score_vocabulary",
    label: "Kosakata Teknis",
    en: "Technical vocabulary",
    descriptors: [
      "Hampir tanpa istilah teknis",
      "Istilah terbatas/kurang tepat",
      "Istilah cukup & umumnya tepat",
      "Istilah kaya & tepat konteks",
    ],
  },
  {
    key: "score_fluency",
    label: "Kelancaran & Kejelasan",
    en: "Fluency & clarity",
    descriptors: [
      "Sulit dipahami, jeda panjang",
      "Terbata namun bisa diikuti",
      "Cukup lancar, jelas",
      "Lancar & sangat jelas",
    ],
  },
  {
    key: "score_task",
    label: "Pemenuhan Tugas",
    en: "Task fulfillment",
    descriptors: [
      "Tidak menjawab tugas prompt",
      "Menjawab sebagian",
      "Menjawab hampir seluruh tugas",
      "Tugas terpenuhi sepenuhnya",
    ],
  },
] as const;
