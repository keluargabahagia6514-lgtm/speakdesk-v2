"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import Button from "@/components/ui/Button";
import Card from "@/components/ui/Card";
import { Download, FileText } from "lucide-react";

export default function ExportPage() {
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [exporting, setExporting] = useState(false);

  const handleExport = async (type: "scores" | "activities") => {
    if (!startDate || !endDate) return;

    setExporting(true);
    const supabase = createClient();

    try {
      if (type === "scores") {
        const { data, error } = await supabase
          .from("attempts")
          .select("*, profiles(nim), units(title), reviews(*)")
          .gte("submitted_at", startDate)
          .lte("submitted_at", endDate + "T23:59:59")
          .in("status", ["submitted", "reviewed"]);

        if (error) throw error;

        const headers = [
          "kode_responden", "unit", "replay_count", "retry_count",
          "skor_pemahaman", "skor_kosakata", "skor_kelancaran", "skor_tugas",
          "total", "waktu_submit", "waktu_dinilai",
        ];

        const rows = data?.map((attempt, index) => {
          const review = attempt.reviews?.[0];
          return [
            `R${String(index + 1).padStart(2, "0")}`,
            attempt.units?.title || "",
            attempt.replay_count,
            attempt.record_retry_count,
            review?.score_comprehension || "",
            review?.score_vocabulary || "",
            review?.score_fluency || "",
            review?.score_task || "",
            review?.total_score || "",
            attempt.submitted_at || "",
            review?.reviewed_at || "",
          ];
        });

        const csv = [headers.join(";"), ...(rows?.map((r) => r.join(";")) || [])].join("\n");
        downloadCsv(csv, `speakdesk-scores-${startDate}-${endDate}.csv`);
      } else {
        const { data, error } = await supabase
          .from("activity_logs")
          .select("*")
          .gte("created_at", startDate)
          .lte("created_at", endDate + "T23:59:59")
          .order("created_at");

        if (error) throw error;

        const headers = ["timestamp", "event", "attempt_id", "metadata"];
        const rows = data?.map((log) => [
          log.created_at,
          log.event,
          log.attempt_id || "",
          JSON.stringify(log.metadata || {}),
        ]);

        const csv = [headers.join(";"), ...(rows?.map((r) => r.join(";")) || [])].join("\n");
        downloadCsv(csv, `speakdesk-activities-${startDate}-${endDate}.csv`);
      }
    } catch (err) {
      console.error("Export error:", err);
    } finally {
      setExporting(false);
    }
  };

  const downloadCsv = (csv: string, filename: string) => {
    const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div>
      <h1 className="mb-6 text-xl font-semibold text-slate-900">
        Ekspor data
      </h1>

      <div className="max-w-xl space-y-6">
        <Card>
          <h2 className="mb-4 text-lg font-semibold text-slate-900">
            Rentang tanggal
          </h2>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">
                Dari
              </label>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="h-12 w-full rounded-xl border border-slate-300 px-4 focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/30"
              />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">
                Sampai
              </label>
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="h-12 w-full rounded-xl border border-slate-300 px-4 focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/30"
              />
            </div>
          </div>
        </Card>

        <Card>
          <h2 className="mb-4 text-lg font-semibold text-slate-900">
            Unduh CSV
          </h2>
          <div className="space-y-3">
            <Button
              size="lg"
              onClick={() => handleExport("scores")}
              loading={exporting}
              disabled={!startDate || !endDate}
            >
              <FileText size={18} className="mr-2" />
              Unduh data skor (anonim)
            </Button>
            <Button
              variant="secondary"
              size="lg"
              onClick={() => handleExport("activities")}
              loading={exporting}
              disabled={!startDate || !endDate}
            >
              <Download size={18} className="mr-2" />
              Unduh log aktivitas
            </Button>
          </div>
          <p className="mt-3 text-xs text-slate-400">
            Data skor menggunakan kode responden anonim (R01, R02, ...) untuk menjaga privasi mahasiswa.
          </p>
        </Card>
      </div>
    </div>
  );
}
