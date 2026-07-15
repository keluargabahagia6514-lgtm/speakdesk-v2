"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import type { Unit } from "@/types";
import Button from "@/components/ui/Button";
import Card from "@/components/ui/Card";
import Badge from "@/components/ui/Badge";
import { Clock, CheckCircle } from "lucide-react";

interface Submission {
  id: string;
  student_name: string;
  student_nim: string;
  unit_title: string;
  submitted_at: string;
  status: "submitted" | "reviewed";
}

export default function ReviewPage() {
  const router = useRouter();
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [units, setUnits] = useState<Unit[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterUnit, setFilterUnit] = useState<string>("all");
  const [filterStatus, setFilterStatus] = useState<"pending" | "reviewed">("pending");

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    const supabase = createClient();

    const { data: unitsData } = await supabase
      .from("units")
      .select("*")
      .order("title");

    if (unitsData) setUnits(unitsData as Unit[]);

    const { data: attemptsData } = await supabase
      .from("attempts")
      .select("*, profiles(full_name, nim), units(title)")
      .in("status", ["submitted", "reviewed"])
      .order("submitted_at", { ascending: true });

    if (attemptsData) {
      const subs: Submission[] = attemptsData.map((a) => ({
        id: a.id,
        student_name: a.profiles?.full_name || "Unknown",
        student_nim: a.profiles?.nim || "-",
        unit_title: a.units?.title || "Unknown",
        submitted_at: a.submitted_at,
        status: a.status as "submitted" | "reviewed",
      }));
      setSubmissions(subs);
    }

    setLoading(false);
  };

  const filteredSubmissions = submissions.filter((sub) => {
    if (filterUnit !== "all" && sub.unit_title !== filterUnit) return false;
    if (filterStatus === "pending" && sub.status !== "submitted") return false;
    if (filterStatus === "reviewed" && sub.status !== "reviewed") return false;
    return true;
  });

  const pendingCount = submissions.filter((s) => s.status === "submitted").length;

  const getRelativeTime = (dateStr: string) => {
    const date = new Date(dateStr);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 60) return `${diffMins} menit lalu`;
    if (diffHours < 24) return `${diffHours} jam lalu`;
    return `${diffDays} hari lalu`;
  };

  if (loading) {
    return (
      <div className="space-y-4">
        {[1, 2, 3].map((i) => (
          <div key={i} className="h-20 animate-pulse rounded-2xl bg-slate-200" />
        ))}
      </div>
    );
  }

  return (
    <div>
      <h1 className="mb-6 text-xl font-semibold text-slate-900">
        Review submission
      </h1>

      <div className="mb-6 flex flex-wrap gap-3">
        <select
          value={filterUnit}
          onChange={(e) => setFilterUnit(e.target.value)}
          className="h-10 rounded-xl border border-slate-300 px-4 text-sm focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/30"
        >
          <option value="all">Semua unit</option>
          {units.map((unit) => (
            <option key={unit.id} value={unit.title}>
              {unit.title}
            </option>
          ))}
        </select>

        <div className="flex overflow-hidden rounded-xl border border-slate-300">
          <button
            onClick={() => setFilterStatus("pending")}
            className={`flex items-center gap-2 px-4 py-2 text-sm font-medium ${
              filterStatus === "pending" ? "bg-primary text-white" : "bg-white text-slate-600 hover:bg-slate-50"
            }`}
          >
            Perlu dinilai
            {pendingCount > 0 && (
              <span className="rounded-full bg-recording px-1.5 py-0.5 text-xs text-white">
                {pendingCount}
              </span>
            )}
          </button>
          <button
            onClick={() => setFilterStatus("reviewed")}
            className={`px-4 py-2 text-sm font-medium ${
              filterStatus === "reviewed" ? "bg-primary text-white" : "bg-white text-slate-600 hover:bg-slate-50"
            }`}
          >
            Sudah dinilai
          </button>
        </div>
      </div>

      {filteredSubmissions.length === 0 && (
        <Card className="py-12 text-center">
          <CheckCircle size={48} className="mx-auto mb-4 text-success" />
          <h2 className="text-lg font-semibold text-slate-900">
            {filterStatus === "pending" ? "Tidak ada submission yang perlu dinilai" : "Belum ada submission yang dinilai"}
          </h2>
        </Card>
      )}

      <div className="space-y-3">
        {filteredSubmissions.map((sub) => (
          <Card key={sub.id}>
            <div className="flex items-center justify-between">
              <div>
                <p className="font-medium text-slate-900">{sub.student_name}</p>
                <p className="text-sm text-slate-500">NIM: {sub.student_nim}</p>
              </div>
              <div className="text-right">
                <p className="text-sm text-slate-600">{sub.unit_title}</p>
                <p className="flex items-center gap-1 text-xs text-slate-400">
                  <Clock size={12} />
                  {getRelativeTime(sub.submitted_at)}
                </p>
              </div>
            </div>
            <div className="mt-3 flex items-center justify-between">
              <Badge status={sub.status === "submitted" ? "waiting_review" : "reviewed"} />
              <Button onClick={() => router.push(`/review/${sub.id}`)}>
                Nilai
              </Button>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
