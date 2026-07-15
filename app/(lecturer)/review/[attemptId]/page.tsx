"use client";

import { useState, useEffect } from "react";
import { useRouter, useParams } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import type { Attempt, Unit, Review, Profile } from "@/types";
import { RUBRIC } from "@/lib/constants";
import Button from "@/components/ui/Button";
import Card from "@/components/ui/Card";
import AudioPlayer from "@/components/audio/AudioPlayer";

export default function ReviewDetailPage() {
  const router = useRouter();
  const params = useParams();
  const attemptId = params.attemptId as string;

  const [attempt, setAttempt] = useState<Attempt | null>(null);
  const [unit, setUnit] = useState<Unit | null>(null);
  const [student, setStudent] = useState<Profile | null>(null);
  const [existingReview, setExistingReview] = useState<Review | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [scores, setScores] = useState({
    score_comprehension: 0,
    score_vocabulary: 0,
    score_fluency: 0,
    score_task: 0,
  });
  const [comment, setComment] = useState("");

  useEffect(() => {
    fetchData();
  }, [attemptId]);

  const fetchData = async () => {
    const supabase = createClient();

    const { data: attemptData } = await supabase
      .from("attempts")
      .select("*")
      .eq("id", attemptId)
      .single();

    if (!attemptData) {
      router.replace("/review");
      return;
    }

    setAttempt(attemptData as Attempt);

    const { data: unitData } = await supabase
      .from("units")
      .select("*")
      .eq("id", attemptData.unit_id)
      .single();

    setUnit(unitData as Unit);

    const { data: studentData } = await supabase
      .from("profiles")
      .select("id, full_name, nim, role")
      .eq("id", attemptData.student_id)
      .single();

    setStudent(studentData as Profile);

    const { data: reviewData } = await supabase
      .from("reviews")
      .select("*")
      .eq("attempt_id", attemptId)
      .single();

    if (reviewData) {
      setExistingReview(reviewData as Review);
      setScores({
        score_comprehension: reviewData.score_comprehension,
        score_vocabulary: reviewData.score_vocabulary,
        score_fluency: reviewData.score_fluency,
        score_task: reviewData.score_task,
      });
      setComment(reviewData.comment || "");
    }

    setLoading(false);
  };

  const handleScoreChange = (key: string, value: number) => {
    setScores((prev) => ({ ...prev, [key]: value }));
  };

  const totalScore = scores.score_comprehension + scores.score_vocabulary + scores.score_fluency + scores.score_task;
  const isComplete = Object.values(scores).every((s) => s > 0);

  const handleSave = async () => {
    if (!isComplete) return;

    setSaving(true);
    const supabase = createClient();

    const reviewData = {
      attempt_id: attemptId,
      ...scores,
      total_score: totalScore,
      comment: comment.trim(),
      reviewed_at: new Date().toISOString(),
    };

    if (existingReview) {
      await supabase.from("reviews").update(reviewData).eq("attempt_id", attemptId);
    } else {
      await supabase.from("reviews").insert(reviewData);
    }

    await supabase.from("attempts").update({ status: "reviewed" }).eq("id", attemptId);

    setSaving(false);

    const { data: nextSubmission } = await supabase
      .from("attempts")
      .select("id")
      .eq("status", "submitted")
      .neq("id", attemptId)
      .order("submitted_at", { ascending: true })
      .limit(1)
      .single();

    if (nextSubmission) {
      router.push(`/review/${nextSubmission.id}`);
    } else {
      router.push("/review");
    }
  };

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
      </div>
    );
  }

  if (!attempt || !unit || !student) return null;

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-5">
      <div className="space-y-4 lg:col-span-3">
        <Card>
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="font-semibold text-slate-900">{student.full_name}</h2>
              <p className="text-sm text-slate-500">NIM: {student.nim}</p>
            </div>
            <div className="text-right">
              <p className="text-sm font-medium text-slate-600">{unit.title}</p>
              <p className="text-xs text-slate-400">
                {new Date(attempt.submitted_at!).toLocaleDateString("id-ID")}
              </p>
            </div>
          </div>

          <AudioPlayer src={`recordings/${attempt.student_id}/${attempt.id}.webm`} showSpeed />

          <div className="mt-4 flex items-center gap-4 text-sm text-slate-500">
            <span>Replay audio: {attempt.replay_count}x</span>
            <span>Rekam ulang: {attempt.record_retry_count}x</span>
          </div>
        </Card>

        <Card>
          <details>
            <summary className="cursor-pointer text-sm font-medium text-slate-600 hover:text-slate-900">
              Lihat prompt & transkrip skenario
            </summary>
            <div className="mt-3 space-y-3">
              <div>
                <p className="mb-1 text-xs text-slate-400">Prompt</p>
                <p className="text-sm text-slate-700">{unit.prompt}</p>
              </div>
              {unit.transcript && (
                <div>
                  <p className="mb-1 text-xs text-slate-400">Transkrip</p>
                  <p className="font-mono text-sm text-slate-700">{unit.transcript}</p>
                </div>
              )}
            </div>
          </details>
        </Card>
      </div>

      <div className="space-y-4 lg:col-span-2">
        <Card>
          <h2 className="mb-4 text-lg font-semibold text-slate-900">Rubrik penilaian</h2>

          <div className="space-y-6">
            {RUBRIC.map((rubric) => (
              <div key={rubric.key}>
                <div className="mb-2">
                  <p className="text-sm font-medium text-slate-900">{rubric.label}</p>
                  <p className="text-xs text-slate-400">{rubric.en}</p>
                </div>
                <div className="flex gap-2">
                  {[1, 2, 3, 4].map((value) => (
                    <button
                      key={value}
                      onClick={() => handleScoreChange(rubric.key, value)}
                      className={`flex-1 rounded-xl border-2 py-3 text-center transition-colors ${
                        scores[rubric.key as keyof typeof scores] === value
                          ? "border-primary bg-primary-50 text-primary"
                          : "border-slate-200 hover:border-slate-300"
                      }`}
                    >
                      <span className="text-lg font-semibold">{value}</span>
                    </button>
                  ))}
                </div>
                {scores[rubric.key as keyof typeof scores] > 0 && (
                  <p className="mt-1 text-xs text-slate-500">
                    {rubric.descriptors[scores[rubric.key as keyof typeof scores] - 1]}
                  </p>
                )}
              </div>
            ))}
          </div>

          <div className="mt-6 rounded-xl bg-slate-50 p-3">
            <p className="text-sm text-slate-600">
              Total: <span className="text-lg font-bold text-primary">{totalScore}</span> / 16
            </p>
          </div>
        </Card>

        <Card>
          <label className="mb-2 block text-sm font-medium text-slate-700">
            Komentar untuk mahasiswa
          </label>
          <textarea
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            placeholder="Berikan feedback konstruktif..."
            rows={4}
            className="w-full resize-none rounded-xl border border-slate-300 px-4 py-3 focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/30"
          />
        </Card>

        <div className="sticky bottom-0 border-t border-slate-200 bg-white p-4 lg:static lg:border-0 lg:p-0">
          <Button size="lg" onClick={handleSave} loading={saving} disabled={!isComplete}>
            Simpan penilaian
          </Button>
        </div>
      </div>
    </div>
  );
}
