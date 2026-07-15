"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import type { Unit } from "@/types";
import { SCENARIO_LABEL } from "@/lib/constants";
import Button from "@/components/ui/Button";
import Badge from "@/components/ui/Badge";
import Card from "@/components/ui/Card";
import { Plus, Edit, Trash2, Music } from "lucide-react";
import { logEvent } from "@/lib/logger";

export default function UnitsPage() {
  const router = useRouter();
  const [units, setUnits] = useState<Unit[]>([]);
  const [loading, setLoading] = useState(true);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  useEffect(() => {
    fetchUnits();
  }, []);

  const fetchUnits = async () => {
    const supabase = createClient();
    const { data, error } = await supabase
      .from("units")
      .select("*")
      .order("order_index", { ascending: true });

    if (!error && data) {
      setUnits(data as Unit[]);
    }
    setLoading(false);
  };

  const handleTogglePublish = async (unit: Unit) => {
    const supabase = createClient();
    const { error } = await supabase
      .from("units")
      .update({ is_published: !unit.is_published })
      .eq("id", unit.id);

    if (!error) {
      setUnits((prev) =>
        prev.map((u) =>
          u.id === unit.id ? { ...u, is_published: !u.is_published } : u
        )
      );
    }
  };

  const handleDelete = async (unit: Unit) => {
    if (!confirm("Unit dan semua data attempt terkait akan terhapus. Lanjutkan?")) {
      return;
    }

    setDeletingId(unit.id);
    const supabase = createClient();
    const { error } = await supabase.from("units").delete().eq("id", unit.id);

    if (!error) {
      setUnits((prev) => prev.filter((u) => u.id !== unit.id));
    }
    setDeletingId(null);
  };

  if (loading) {
    return (
      <div className="space-y-4">
        {[1, 2, 3].map((i) => (
          <div key={i} className="h-24 animate-pulse rounded-2xl bg-slate-200" />
        ))}
      </div>
    );
  }

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-xl font-semibold text-slate-900">Kelola Unit</h1>
        <Button onClick={() => router.push("/units/new")}>
          <Plus size={16} className="mr-2" />
          Unit baru
        </Button>
      </div>

      {units.length === 0 && (
        <Card className="py-12 text-center">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-primary-50">
            <Music size={28} className="text-primary" />
          </div>
          <h2 className="text-lg font-semibold text-slate-900">
            Belum ada unit
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Buat unit pertama untuk memulai.
          </p>
          <Button className="mt-4" onClick={() => router.push("/units/new")}>
            Buat unit
          </Button>
        </Card>
      )}

      {units.length > 0 && (
        <div className="space-y-3">
          {units.map((unit) => (
            <Card key={unit.id}>
              <div className="flex items-center gap-4">
                <div className="min-w-0 flex-1">
                  <div className="mb-1 flex items-center gap-2">
                    <h3 className="truncate font-semibold text-slate-900">
                      {unit.title}
                    </h3>
                    <span className={`inline-block rounded-full px-2.5 py-1 text-xs font-medium ${unit.is_published ? "bg-green-50 text-success" : "bg-slate-100 text-slate-600"}`}>
                      {unit.is_published ? "Published" : "Draft"}
                    </span>
                  </div>
                  <div className="flex items-center gap-4 text-sm text-slate-500">
                    <span>{SCENARIO_LABEL[unit.scenario_type]}</span>
                    <span>{unit.max_record_seconds}dtk</span>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => handleTogglePublish(unit)}
                    className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                      unit.is_published ? "bg-primary" : "bg-slate-300"
                    }`}
                  >
                    <span
                      className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                        unit.is_published ? "translate-x-6" : "translate-x-1"
                      }`}
                    />
                  </button>

                  <button
                    onClick={() => router.push(`/units/${unit.id}/edit`)}
                    className="rounded-lg p-2 text-slate-400 transition-colors hover:bg-primary-50 hover:text-primary"
                  >
                    <Edit size={16} />
                  </button>

                  <button
                    onClick={() => handleDelete(unit)}
                    disabled={deletingId === unit.id}
                    className="rounded-lg p-2 text-slate-400 transition-colors hover:bg-red-50 hover:text-red-600 disabled:opacity-50"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
