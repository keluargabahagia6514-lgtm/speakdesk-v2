"use client";

import { useState, useEffect } from "react";
import { createClient } from "@/lib/supabase/client";
import type { Unit } from "@/types";
import Card from "@/components/ui/Card";
import { Search } from "lucide-react";

interface StudentScore {
  student_id: string;
  student_name: string;
  student_nim: string;
  scores: Record<string, number | null>;
  average: number | null;
}

export default function RecapPage() {
  const [units, setUnits] = useState<Unit[]>([]);
  const [students, setStudents] = useState<StudentScore[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    const supabase = createClient();

    const { data: unitsData } = await supabase
      .from("units")
      .select("*")
      .order("order_index");

    if (unitsData) setUnits(unitsData as Unit[]);

    const { data: studentsData } = await supabase
      .from("profiles")
      .select("id, full_name, nim")
      .eq("role", "student")
      .order("full_name");

    if (!studentsData) {
      setLoading(false);
      return;
    }

    const { data: attemptsData } = await supabase
      .from("attempts")
      .select("*, reviews(*)")
      .in("status", ["submitted", "reviewed"]);

    const studentScores: StudentScore[] = studentsData.map((student) => {
      const scores: Record<string, number | null> = {};
      let totalSum = 0;
      let totalCount = 0;

      unitsData?.forEach((unit) => {
        const attempt = attemptsData?.find(
          (a) => a.student_id === student.id && a.unit_id === unit.id
        );
        if (attempt?.reviews?.[0]) {
          scores[unit.id] = attempt.reviews[0].total_score;
          totalSum += attempt.reviews[0].total_score;
          totalCount++;
        } else {
          scores[unit.id] = null;
        }
      });

      return {
        student_id: student.id,
        student_name: student.full_name,
        student_nim: student.nim || "-",
        scores,
        average: totalCount > 0 ? Math.round((totalSum / totalCount) * 10) / 10 : null,
      };
    });

    setStudents(studentScores);
    setLoading(false);
  };

  const filteredStudents = students.filter((s) => {
    if (!search) return true;
    const searchLower = search.toLowerCase();
    return (
      s.student_name.toLowerCase().includes(searchLower) ||
      s.student_nim.toLowerCase().includes(searchLower)
    );
  });

  const getScoreColor = (score: number | null) => {
    if (score === null) return "text-slate-300";
    if (score >= 12) return "text-success";
    if (score >= 8) return "text-warning";
    return "text-recording";
  };

  const getScoreBg = (score: number | null) => {
    if (score === null) return "bg-slate-50";
    if (score >= 12) return "bg-green-50";
    if (score >= 8) return "bg-amber-50";
    return "bg-red-50";
  };

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
      </div>
    );
  }

  return (
    <div>
      <h1 className="mb-6 text-xl font-semibold text-slate-900">
        Rekap nilai
      </h1>

      <div className="relative mb-6">
        <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Cari nama atau NIM..."
          className="h-12 w-full rounded-xl border border-slate-300 pl-11 pr-4 focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/30"
        />
      </div>

      <Card className="overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="border-b border-slate-200">
              <th className="sticky left-0 bg-white px-4 py-3 text-left text-sm font-medium text-slate-500">
                Mahasiswa
              </th>
              {units.map((unit) => (
                <th key={unit.id} className="min-w-[80px] px-4 py-3 text-center text-sm font-medium text-slate-500">
                  {unit.title.substring(0, 10)}...
                </th>
              ))}
              <th className="px-4 py-3 text-center text-sm font-medium text-slate-500">
                Rata-rata
              </th>
            </tr>
          </thead>
          <tbody>
            {filteredStudents.map((student) => (
              <tr key={student.student_id} className="border-b border-slate-100 hover:bg-slate-50">
                <td className="sticky left-0 bg-white px-4 py-3">
                  <p className="text-sm font-medium text-slate-900">{student.student_name}</p>
                  <p className="text-xs text-slate-400">{student.student_nim}</p>
                </td>
                {units.map((unit) => {
                  const score = student.scores[unit.id];
                  return (
                    <td key={unit.id} className={`px-4 py-3 text-center ${getScoreBg(score)}`}>
                      <span className={`font-semibold ${getScoreColor(score)}`}>
                        {score !== null ? score : "–"}
                      </span>
                    </td>
                  );
                })}
                <td className="px-4 py-3 text-center">
                  {student.average !== null ? (
                    <span className="font-semibold text-primary">{student.average}</span>
                  ) : (
                    <span className="text-slate-300">–</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {filteredStudents.length === 0 && (
          <div className="py-8 text-center text-slate-500">
            Tidak ada data ditemukan
          </div>
        )}
      </Card>
    </div>
  );
}
