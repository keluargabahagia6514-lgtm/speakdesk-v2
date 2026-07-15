"use client";

import { useState, useEffect } from "react";
import { useRouter, useParams } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import type { Attempt, Review, Unit } from "@/types";
import { RUBRIC } from "@/lib/constants";
import Card from "@/components/ui/Card";
import Button from "@/components/ui/Button";
import AudioPlayer from "@/components/audio/AudioPlayer";
import { Clock } from "lucide-react";

export default function ResultPage() {
  const router = useRouter();
  const params = useParams();
  const attemptId = params.attemptId as string;

  const [attempt, setAttempt] = useState<Attempt | null>(null);
  const [review, setReview] = useState<Review | null>(null);
  const [unit, setUnit] = useState<Unit | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchData();
  }, [attemptId]);

  const fetchData = async () => {
    const supabase = createClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
      router.replace("/login");
      return;
    }

    const { data: attemptData } = await supabase
      .from("attempts")
      .select("*")
      .eq("id", attemptId)
      .eq("student_id", user.id)
      .single();

    if (!attemptData) {
      router.replace("/dashboard");
      return;
    }

    setAttempt(attemptData as Attempt);

    const { data: unitData } = await supabase
      .from("units")
      .select("*")
      .eq("id", attemptData.unit_id)
      .single();

    setUnit(unitData as Unit);

    const { data: reviewData } = await supabase
      .from("reviews")
      .select("*")
      .eq("attempt_id", attemptId)
      .single();

    if (reviewData) setReview(reviewData as Review);

    setLoading(false);
  };

  const getScoreColor = (score: number) => {
    if (score >= 12) return "text-success";
    if (score >= 8) return "text-warning";
    return "text-recording";
  };

  const getScoreRingColor = (score: number) => {
    if (score >= 12) return "stroke-success";
    if (score >= 8) return "stroke-warning";
    return "stroke-recording";
  };

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
      </div>
    );
  }

  if (!attempt || !unit) return null;

  if (attempt.status === "submitted" && !review) {
    return (
      <div className="space-y-6">
        <h1 className="text-xl font-semibold text-slate-900">{unit.title}</h1>

        <Card className="py-12 text-center">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-warning/10">
            <Clock size={28} className="text-warning" />
          </div>
          <h2 className="text-lg font-semibold text-slate-900">
            Menunggu penilaian dosen
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Dosen akan menilai jawabanmu. Cek kembali nanti.
          </p>
          <Button variant="secondary" className="mt-4" onClick={() => router.push("/dashboard")}>
            Kembali ke dashboard
          </Button>
        </Card>
      </div>
    );
  }

  if (!review) return null;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold text-slate-900">{unit.title}</h1>
        <p className="text-sm text-slate-500">
          Dinilai pada{" "}
          {new Date(review.reviewed_at).toLocaleDateString("id-ID", {
            day: "numeric",
            month: "long",
            year: "numeric",
          })}
        </p>
      </div>

      <Card className="py-8 text-center">
        <div className="relative inline-block">
          <svg className="h-32 w-32" viewBox="0 0 100 100">
            <circle cx="50" cy="50" r="45" fill="none" stroke="#E2E8F0" strokeWidth="8" />
            <circle
              cx="50"
              cy="50"
              r="45"
              fill="none"
              className={getScoreRingColor(review.total_score)}
              strokeWidth="8"
              strokeLinecap="round"
              strokeDasharray={`${(review.total_score / 16) * 283} 283`}
              transform="rotate(-90 50 50)"
            />
          </svg>
          <div className="absolute inset-0 flex items-center justify-center">
            <span className={`text-3xl font-semibold ${getScoreColor(review.total_score)}`}>
              {review.total_score}
            </span>
            <span className="ml-1 text-sm text-slate-400">/16</span>
          </div>
        </div>
      </Card>

      <Card>
        <h2 className="mb-4 text-lg font-semibold text-slate-900">Rincian rubrik</h2>
        <div className="space-y-4">
          {RUBRIC.map((rubric) => {
            const score = review[rubric.key as keyof Review] as number;
            return (
              <div key={rubric.key} className="border-b border-slate-100 pb-4 last:border-0 last:pb-0">
                <div className="mb-2 flex items-center justify-between">
                  <div>
                    <p className="font-medium text-slate-900">{rubric.label}</p>
                    <p className="text-xs text-slate-400">{rubric.en}</p>
                  </div>
                  <span className="text-lg font-semibold text-slate-900">{score}</span>
                </div>
                <div className="flex gap-2">
                  {[1, 2, 3, 4].map((s) => (
                    <div key={s} className={`h-2 flex-1 rounded-full ${s <= score ? "bg-primary" : "bg-slate-200"}`} />
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </Card>

      {review.comment && (
        <Card>
          <h2 className="mb-3 text-lg font-semibold text-slate-900">Komentar dosen</h2>
          <p className="text-sm text-slate-600">{review.comment}</p>
        </Card>
      )}

      <Card>
        <h2 className="mb-3 text-lg font-semibold text-slate-900">Rekamanmu</h2>
        <AudioPlayer src={`recordings/${attempt.student_id}/${attempt.id}.webm`} size="sm" />
      </Card>

      <div className="sticky bottom-0 border-t border-slate-200 bg-white p-4">
        <Button size="lg" onClick={() => router.push("/dashboard")}>
          Kembali ke dashboard
        </Button>
      </div>
    </div>
  );
}
