"use client";

import { useState, useEffect } from "react";
import { useRouter, useParams } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import type { Unit, ScenarioType } from "@/types";
import { SCENARIO_LABEL } from "@/lib/constants";
import Button from "@/components/ui/Button";
import Card from "@/components/ui/Card";
import { Upload, Music, Plus, Trash2 } from "lucide-react";

interface QuestionForm {
  question_text: string;
  options: { option_text: string; is_correct: boolean }[];
}

export default function UnitFormPage() {
  const router = useRouter();
  const params = useParams();
  const unitId = params.id as string;
  const isEdit = unitId !== "new";

  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  const [title, setTitle] = useState("");
  const [scenarioType, setScenarioType] = useState<ScenarioType>("debugging");
  const [description, setDescription] = useState("");
  const [maxRecordSeconds, setMaxRecordSeconds] = useState(90);
  const [prompt, setPrompt] = useState("");
  const [transcript, setTranscript] = useState("");
  const [audioFile, setAudioFile] = useState<File | null>(null);
  const [audioPath, setAudioPath] = useState("");
  const [questions, setQuestions] = useState<QuestionForm[]>([]);

  useEffect(() => {
    if (isEdit) fetchUnit();
  }, [unitId]);

  const fetchUnit = async () => {
    setLoading(true);
    const supabase = createClient();

    const { data: unit } = await supabase
      .from("units")
      .select("*")
      .eq("id", unitId)
      .single();

    if (!unit) {
      router.push("/units");
      return;
    }

    setTitle(unit.title);
    setScenarioType(unit.scenario_type);
    setDescription(unit.description);
    setMaxRecordSeconds(unit.max_record_seconds);
    setPrompt(unit.prompt);
    setTranscript(unit.transcript || "");
    setAudioPath(unit.audio_path);

    const { data: questionsData } = await supabase
      .from("questions")
      .select("*, question_options(*)")
      .eq("unit_id", unitId)
      .order("order_index");

    if (questionsData) {
      setQuestions(
        questionsData.map((q) => ({
          question_text: q.question_text,
          options: q.question_options.map((o: { option_text: string; is_correct: boolean }) => ({
            option_text: o.option_text,
            is_correct: o.is_correct,
          })),
        }))
      );
    }

    setLoading(false);
  };

  const handleAudioUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 10 * 1024 * 1024) return;
    setAudioFile(file);
  };

  const addQuestion = () => {
    if (questions.length >= 3) return;
    setQuestions([
      ...questions,
      {
        question_text: "",
        options: [
          { option_text: "", is_correct: false },
          { option_text: "", is_correct: false },
          { option_text: "", is_correct: false },
          { option_text: "", is_correct: false },
        ],
      },
    ]);
  };

  const removeQuestion = (index: number) => {
    setQuestions(questions.filter((_, i) => i !== index));
  };

  const handleSave = async (publish: boolean) => {
    if (!title.trim() || !prompt.trim()) return;
    if (!isEdit && !audioFile) return;

    setSaving(true);
    const supabase = createClient();

    try {
      let finalAudioPath = audioPath;
      if (audioFile) {
        const ext = audioFile.name.split(".").pop();
        const path = `scenarios/${unitId}.${ext}`;
        await supabase.storage.from("scenarios").upload(path, audioFile, { upsert: true });
        finalAudioPath = path;
      }

      const unitData = {
        title: title.trim(),
        scenario_type: scenarioType,
        description: description.trim(),
        prompt: prompt.trim(),
        transcript: transcript.trim() || null,
        audio_path: finalAudioPath,
        max_record_seconds: maxRecordSeconds,
        is_published: publish,
      };

      if (isEdit) {
        await supabase.from("units").update(unitData).eq("id", unitId);
      } else {
        const { data: maxOrder } = await supabase
          .from("units")
          .select("order_index")
          .order("order_index", { ascending: false })
          .limit(1)
          .single();

        await supabase.from("units").insert({
          ...unitData,
          order_index: (maxOrder?.order_index ?? -1) + 1,
        });
      }

      if (isEdit) {
        await supabase.from("questions").delete().eq("unit_id", unitId);
      }

      if (questions.length > 0) {
        for (let i = 0; i < questions.length; i++) {
          const q = questions[i];
          const { data: questionData } = await supabase
            .from("questions")
            .insert({ unit_id: unitId, question_text: q.question_text, order_index: i })
            .select()
            .single();

          if (questionData) {
            const optionsToSave = q.options
              .filter((o) => o.option_text.trim())
              .map((o, idx) => ({
                question_id: questionData.id,
                option_text: o.option_text,
                is_correct: o.is_correct,
                order_index: idx,
              }));

            await supabase.from("question_options").insert(optionsToSave);
          }
        }
      }

      router.push("/units");
    } catch (err) {
      console.error("Save error:", err);
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl pb-24">
      <h1 className="mb-6 text-xl font-semibold text-slate-900">
        {isEdit ? "Edit unit" : "Buat unit baru"}
      </h1>

      <div className="space-y-6">
        <Card>
          <h2 className="mb-4 text-lg font-semibold text-slate-900">Informasi unit</h2>
          <div className="space-y-4">
            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">Judul unit</label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Contoh: Bug Report Call"
                className="h-12 w-full rounded-xl border border-slate-300 px-4 focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/30"
              />
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">Tipe skenario</label>
              <select
                value={scenarioType}
                onChange={(e) => setScenarioType(e.target.value as ScenarioType)}
                className="h-12 w-full rounded-xl border border-slate-300 px-4 focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/30"
              >
                {Object.entries(SCENARIO_LABEL).map(([value, label]) => (
                  <option key={value} value={value}>{label}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">Deskripsi konteks</label>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Jelaskan skenario dalam bahasa Indonesia..."
                rows={3}
                className="w-full resize-none rounded-xl border border-slate-300 px-4 py-3 focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/30"
              />
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">Batas rekam (detik)</label>
              <input
                type="number"
                value={maxRecordSeconds}
                onChange={(e) => setMaxRecordSeconds(Number(e.target.value))}
                min={30}
                max={300}
                className="h-12 w-full rounded-xl border border-slate-300 px-4 focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/30"
              />
            </div>
          </div>
        </Card>

        <Card>
          <h2 className="mb-4 text-lg font-semibold text-slate-900">Audio skenario</h2>
          {audioPath && !audioFile ? (
            <div className="flex items-center gap-3 rounded-xl bg-slate-50 p-3">
              <Music size={18} className="text-primary" />
              <span className="text-sm text-slate-600">{audioPath}</span>
              <label className="ml-auto cursor-pointer">
                <span className="text-sm text-primary hover:underline">Ganti audio</span>
                <input type="file" accept=".mp3,.m4a,.wav" onChange={handleAudioUpload} className="hidden" />
              </label>
            </div>
          ) : (
            <label className="flex h-32 cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-300 transition-colors hover:border-primary">
              <Upload size={28} className="mb-2 text-slate-400" />
              <span className="text-sm text-slate-500">
                {audioFile ? audioFile.name : "Klik untuk upload audio"}
              </span>
              <span className="mt-1 text-xs text-slate-400">MP3, M4A, WAV (maks 10MB)</span>
              <input type="file" accept=".mp3,.m4a,.wav" onChange={handleAudioUpload} className="hidden" />
            </label>
          )}
        </Card>

        <Card>
          <h2 className="mb-4 text-lg font-semibold text-slate-900">Transkrip (opsional)</h2>
          <textarea
            value={transcript}
            onChange={(e) => setTranscript(e.target.value)}
            placeholder="Tulis transkrip audio dalam bahasa Inggris..."
            rows={5}
            className="w-full resize-none rounded-xl border border-slate-300 px-4 py-3 font-mono text-sm focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/30"
          />
        </Card>

        <Card>
          <h2 className="mb-4 text-lg font-semibold text-slate-900">Prompt speaking</h2>
          <textarea
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder="You are the developer. Respond to the client..."
            rows={4}
            className="w-full resize-none rounded-xl border border-slate-300 px-4 py-3 focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/30"
          />
          <p className="mt-2 text-xs text-slate-400">
            Prompt ditampilkan ke mahasiswa sebelum merekam
          </p>
        </Card>

        <Card>
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-lg font-semibold text-slate-900">Soal pemahaman (opsional)</h2>
            <Button variant="ghost" onClick={addQuestion} disabled={questions.length >= 3}>
              <Plus size={16} className="mr-1" />
              Tambah soal
            </Button>
          </div>

          {questions.length === 0 && (
            <p className="py-4 text-center text-sm text-slate-500">
              Belum ada soal. Klik &quot;Tambah soal&quot; untuk menambahkan.
            </p>
          )}

          <div className="space-y-6">
            {questions.map((q, qi) => (
              <div key={qi} className="space-y-3 rounded-xl border border-slate-200 p-4">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium text-slate-500">Soal {qi + 1}</span>
                  <button onClick={() => removeQuestion(qi)} className="p-1 text-slate-400 hover:text-red-600">
                    <Trash2 size={16} />
                  </button>
                </div>

                <textarea
                  value={q.question_text}
                  onChange={(e) => {
                    const newQuestions = [...questions];
                    newQuestions[qi].question_text = e.target.value;
                    setQuestions(newQuestions);
                  }}
                  placeholder="Tulis pertanyaan..."
                  rows={2}
                  className="w-full resize-none rounded-lg border border-slate-300 px-3 py-2 text-sm focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/30"
                />

                <div className="space-y-2">
                  {q.options.map((o, oi) => (
                    <div key={oi} className="flex items-center gap-2">
                      <input
                        type="radio"
                        name={`correct-${qi}`}
                        checked={o.is_correct}
                        onChange={() => {
                          const newQuestions = [...questions];
                          newQuestions[qi].options = newQuestions[qi].options.map((opt, idx) => ({
                            ...opt,
                            is_correct: idx === oi,
                          }));
                          setQuestions(newQuestions);
                        }}
                        className="h-4 w-4 text-primary"
                      />
                      <input
                        type="text"
                        value={o.option_text}
                        onChange={(e) => {
                          const newQuestions = [...questions];
                          newQuestions[qi].options[oi].option_text = e.target.value;
                          setQuestions(newQuestions);
                        }}
                        placeholder={`Opsi ${oi + 1}`}
                        className="h-9 flex-1 rounded-lg border border-slate-300 px-3 text-sm focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/30"
                      />
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>

      <div className="sticky bottom-0 border-t border-slate-200 bg-white p-4">
        <div className="flex gap-3">
          <Button variant="secondary" className="flex-1" onClick={() => handleSave(false)} loading={saving}>
            Simpan sebagai draft
          </Button>
          <Button className="flex-1" onClick={() => handleSave(true)} loading={saving}>
            Simpan & publish
          </Button>
        </div>
      </div>
    </div>
  );
}
