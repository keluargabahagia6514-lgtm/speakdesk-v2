"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import type { Profile, UnitWithStatus } from "@/types";
import { STATUS_LABEL } from "@/lib/constants";
import Badge from "@/components/ui/Badge";
import Card from "@/components/ui/Card";
import {
  Bug,
  Kanban,
  ServerCrash,
  Users,
  GitPullRequest,
} from "lucide-react";

const scenarioIcons: Record<string, React.ReactNode> = {
  debugging: <Bug size={18} />,
  project_update: <Kanban size={18} />,
  error_report: <ServerCrash size={18} />,
  client_meeting: <Users size={18} />,
  code_review: <GitPullRequest size={18} />,
};

export default function DashboardPage() {
  const router = useRouter();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [units, setUnits] = useState<UnitWithStatus[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      router.replace("/login");
      return;
    }

    const { data: profileData } = await supabase
      .from("profiles")
      .select("id, full_name, nim, role")
      .eq("id", user.id)
      .single();

    if (!profileData) {
      router.replace("/login");
      return;
    }

    setProfile(profileData as Profile);

    const { data: unitsData } = await supabase
      .from("units")
      .select("*")
      .eq("is_published", true)
      .order("order_index");

    if (!unitsData) {
      setLoading(false);
      return;
    }

    const { data: attemptsData } = await supabase
      .from("attempts")
      .select("*, reviews(*)")
      .eq("student_id", user.id);

    const unitsWithStatus: UnitWithStatus[] = unitsData.map((unit) => {
      const attempt = attemptsData?.find((a) => a.unit_id === unit.id);
      let card_status: UnitWithStatus["card_status"] = "not_started";
      let total_score = null;

      if (attempt) {
        if (attempt.status === "reviewed" && attempt.reviews?.[0]) {
          card_status = "reviewed";
          total_score = attempt.reviews[0].total_score;
        } else if (attempt.status === "submitted") {
          card_status = "waiting_review";
        } else {
          card_status = "in_progress";
        }
      }

      return { ...unit, card_status, total_score };
    });

    setUnits(unitsWithStatus);
    setLoading(false);
  };

  const getFirstName = (name: string) => name.split(" ")[0];

  const getProgress = () => {
    const completed = units.filter((u) => u.card_status === "reviewed").length;
    return {
      completed,
      total: units.length,
      percentage: units.length > 0 ? Math.round((completed / units.length) * 100) : 0,
    };
  };

  const getBadgeVariant = (status: UnitWithStatus["card_status"]) => {
    switch (status) {
      case "not_started":
        return "default";
      case "in_progress":
        return "primary";
      case "waiting_review":
        return "warning";
      case "reviewed":
        return "success";
    }
  };

  if (loading) {
    return (
      <div className="space-y-4">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="h-24 animate-pulse rounded-2xl bg-slate-200" />
        ))}
      </div>
    );
  }

  const progress = getProgress();

  return (
    <div className="space-y-6">
      {/* Greeting */}
      <div>
        <h1 className="text-xl font-semibold text-slate-900">
          Halo, {profile ? getFirstName(profile.full_name) : ""}
        </h1>
        <p className="text-sm text-slate-500">
          Lanjutkan latihanmu hari ini
        </p>
      </div>

      {/* Progress Card */}
      {units.length > 0 && (
        <Card>
          <div className="mb-3 flex items-center justify-between">
            <span className="text-sm font-medium text-slate-600">
              Progres belajar
            </span>
            <span className="text-sm font-semibold text-primary">
              {progress.completed} dari {progress.total} unit selesai
            </span>
          </div>
          <div className="h-3 w-full overflow-hidden rounded-full bg-slate-100">
            <div
              className="h-full rounded-full bg-primary transition-all duration-500"
              style={{ width: `${progress.percentage}%` }}
            />
          </div>
          <p className="mt-2 text-right text-xs text-slate-400">
            {progress.percentage}%
          </p>
        </Card>
      )}

      {/* Empty State */}
      {units.length === 0 && (
        <Card className="py-12 text-center">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-primary-50">
            <Kanban size={28} className="text-primary" />
          </div>
          <h2 className="text-lg font-semibold text-slate-900">
            Belum ada unit tersedia
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Dosen belum mempublikasikan unit. Cek kembali nanti.
          </p>
        </Card>
      )}

      {/* Unit List */}
      <div className="space-y-3">
        {units.map((unit) => (
          <div
            key={unit.id}
            onClick={() => router.push(`/unit/${unit.id}`)}
            className={`cursor-pointer rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition-shadow hover:shadow-md ${unit.card_status === "not_started" ? "ring-2 ring-primary/20" : ""}`}
          >
            <div className="flex items-center gap-4">
              <div className="flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-full bg-primary-50 text-primary">
                {scenarioIcons[unit.scenario_type] || <Bug size={18} />}
              </div>

              <div className="min-w-0 flex-1">
                <h3 className="truncate font-semibold text-slate-900">
                  {unit.title}
                </h3>
                <p className="mt-0.5 text-sm text-slate-500">
                  {Math.round(unit.max_record_seconds / 60)} menit · respons lisan
                </p>
              </div>

              <div className="flex flex-col items-end gap-1">
                <Badge status={unit.card_status} />
                {unit.card_status === "reviewed" && unit.total_score !== null && (
                  <span className="text-sm font-semibold text-success">
                    {unit.total_score}/16
                  </span>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
