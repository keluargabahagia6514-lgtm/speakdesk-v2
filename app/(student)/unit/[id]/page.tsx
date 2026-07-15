"use client";

import { useState, useEffect } from "react";
import { useRouter, useParams } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import type { Unit, Question, Attempt } from "@/types";
import Button from "@/components/ui/Button";
import Card from "@/components/ui/Card";
import AudioPlayer from "@/components/audio/AudioPlayer";
import Recorder from "@/components/audio/Recorder";
import { Check, ChevronRight } from "lucide-react";
import { logEvent } from "@/lib/logger";

type Step = "listening" | "quiz" | "speaking";

export default function UnitPage() {
  const router = useRouter();
  const params = useParams();
  const unitId = params.id as string;

  const [unit, setUnit] = useState<Unit | null>(null);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [attempt, setAttempt] = useState<Attempt | null>(null);
  const [loading, setLoading] = useState(true);
  const [currentStep, setCurrentStep] = useState<Step>("listening");
  const [listeningDone, setListeningDone] = useState(false);

  useEffect(() => {
    fetchData();
  }, [unitId]);

  const fetchData = async () => {
    const supabase = createClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
      router.replace("/login");
      return;
    }

    const { data: unitData, error: unitError } = await supabase
      .from("units")
      .select("*")
      .eq("id", unitId)
      .eq("is_published", true)
      .single();

    if (unitError || !unitData) {
      router.replace("/dashboard");
      return;
    }

    setUnit(unitData as Unit);

    const { data: questionsData } = await supabase
      .from("questions")
      .select("*, options:question_options(*)")
      .eq("unit_id", unitId)
      .order("order_index");

    if (questionsData) {
      setQuestions(questionsData as Question[]);
    }

    const { data: existingAttempt } = await supabase
      .from("attempts")
      .select("*")
      .eq("unit_id", unitId)
      .eq("student_id", user.id)
      .single();

    if (existingAttempt) {
      setAttempt(existingAttempt as Attempt);
      if (existingAttempt.listening_done) {
        setListeningDone(true);
        setCurrentStep(questionsData && questionsData.length > 0 ? "quiz" : "speaking");
      }
    } else {
      const { data: newAttempt } = await supabase
        .from("attempts")
        .insert({
          unit_id: unitId,
          student_id: user.id,
          status: "in_progress",
          listening_done: false,
          replay_count: 0,
          record_retry_count: 0,
        })
        .select()
        .single();

      if (newAttempt) setAttempt(newAttempt as Attempt);
    }

    setLoading(false);
  };

  const handleAudioComplete = async () => {
    setListeningDone(true);
    logEvent("play_audio", attempt?.id);
    if (attempt) {
      const supabase = createClient();
      await supabase.from("attempts").update({ listening_done: true }).eq("id", attempt.id);
    }
  };

  const handleReplay = async () => {
    logEvent("replay", attempt?.id);
    if (attempt) {
      const supabase = createClient();
      await supabase
        .from("attempts")
        .update({ replay_count: attempt.replay_count + 1 })
        .eq("id", attempt.id);
      setAttempt({ ...attempt, replay_count: attempt.replay_count + 1 });
    }
  };

  const handleNextStep = () => {
    if (currentStep === "listening") {
      setCurrentStep(questions.length > 0 ? "quiz" : "speaking");
    } else if (currentStep === "quiz") {
      setCurrentStep("speaking");
    }
  };

  const handleSubmitRecording = async () => {
    if (!attempt) return;
    const supabase = createClient();
    await supabase
      .from("attempts")
      .update({ status: "submitted", submitted_at: new Date().toISOString() })
      .eq("id", attempt.id);
    logEvent("submit", attempt.id);
    router.replace(`/result/${attempt.id}`);
  };

  const steps: { key: Step; label: string; number: number }[] = [
    { key: "listening", label: "Dengarkan", number: 1 },
    ...(questions.length > 0 ? [{ key: "quiz" as Step, label: "Kuis", number: 2 }] : []),
    { key: "speaking", label: "Bicara", number: questions.length > 0 ? 3 : 2 },
  ];

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
      </div>
    );
  }

  if (!unit) return null;

  return (
    <div className="space-y-6">
      {/* Stepper */}
      <div className="flex items-center justify-center gap-2">
        {steps.map((step, index) => {
          const isActive = currentStep === step.key;
          const isCompleted =
            (step.key === "listening" && listeningDone) ||
            (step.key === "quiz" && currentStep === "speaking");

          return (
            <div key={step.key} className="flex items-center">
              <div
                className={`flex h-8 w-8 items-center justify-center rounded-full text-sm font-semibold ${
                  isCompleted ? "bg-success text-white" : isActive ? "bg-primary text-white" : "bg-slate-200 text-slate-500"
                }`}
              >
                {isCompleted ? <Check size={16} /> : step.number}
              </div>
              <span className={`ml-2 text-sm font-medium ${isActive ? "text-primary" : "text-slate-500"}`}>
                {step.label}
              </span>
              {index < steps.length - 1 && <ChevronRight size={16} className="mx-3 text-slate-300" />}
            </div>
          );
        })}
      </div>

      {/* Listening Step */}
      {currentStep === "listening" && (
        <div className="space-y-4">
          <Card>
            <p className="mb-2 text-xs uppercase tracking-wide text-slate-400">Skenario</p>
            <h2 className="text-lg font-semibold text-slate-900">{unit.title}</h2>
            <p className="mt-2 text-sm text-slate-600">{unit.description}</p>
          </Card>

          <Card>
            <AudioPlayer
              src={unit.audio_path}
              showSpeed
              onFirstPlay={() => setListeningDone(true)}
              onReplay={handleReplay}
              onEnded={handleAudioComplete}
            />
          </Card>

          <p className="text-center text-sm text-slate-500">
            Dengarkan baik-baik. Kamu boleh memutar ulang sebelum lanjut.
          </p>

          <div className="sticky bottom-0 border-t border-slate-200 bg-white p-4">
            <Button size="lg" disabled={!listeningDone} onClick={handleNextStep}>
              Lanjut
            </Button>
          </div>
        </div>
      )}

      {/* Quiz Step */}
      {currentStep === "quiz" && attempt && (
        <QuizStep
          questions={questions}
          attemptId={attempt.id}
          onComplete={handleNextStep}
        />
      )}

      {/* Speaking Step */}
      {currentStep === "speaking" && attempt && (
        <div className="space-y-4">
          <Card>
            <p className="mb-2 text-xs uppercase tracking-wide text-slate-400">Tugasmu</p>
            <p className="text-base text-slate-900">{unit.prompt}</p>
          </Card>

          <Recorder
            maxSeconds={unit.max_record_seconds}
            attemptId={attempt.id}
            onSubmit={handleSubmitRecording}
            onSubmitted={() => {}}
          />
        </div>
      )}
    </div>
  );
}

function QuizStep({
  questions,
  attemptId,
  onComplete,
}: {
  questions: Question[];
  attemptId: string;
  onComplete: () => void;
}) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState<string | null>(null);
  const [showFeedback, setShowFeedback] = useState(false);
  const [answers, setAnswers] = useState<{ questionId: string; optionId: string; isCorrect: boolean }[]>([]);

  const currentQuestion = questions[currentIndex];
  const isLastQuestion = currentIndex === questions.length - 1;

  const handleAnswer = async () => {
    if (!selectedOption) return;

    const option = currentQuestion.options?.find((o) => o.id === selectedOption);
    const isCorrect = option?.is_correct || false;

    const supabase = createClient();
    await supabase.from("quiz_answers").upsert({
      attempt_id: attemptId,
      question_id: currentQuestion.id,
      selected_option_id: selectedOption,
      is_correct: isCorrect,
    });

    setAnswers([...answers, { questionId: currentQuestion.id, optionId: selectedOption, isCorrect }]);
    setShowFeedback(true);
    logEvent("quiz_answer", attemptId);
  };

  const handleNext = () => {
    if (isLastQuestion) {
      onComplete();
    } else {
      setCurrentIndex(currentIndex + 1);
      setSelectedOption(null);
      setShowFeedback(false);
    }
  };

  const correctCount = answers.filter((a) => a.isCorrect).length;

  return (
    <div className="space-y-4">
      <p className="text-sm text-slate-500">
        Soal {currentIndex + 1} dari {questions.length}
      </p>

      <Card>
        <p className="mb-4 text-base text-slate-900">{currentQuestion.question_text}</p>

        <div className="space-y-3">
          {currentQuestion.options?.map((option) => {
            const isSelected = selectedOption === option.id;
            const isCorrect = showFeedback && option.is_correct;
            const isWrong = showFeedback && isSelected && !option.is_correct;

            return (
              <button
                key={option.id}
                onClick={() => !showFeedback && setSelectedOption(option.id)}
                disabled={showFeedback}
                className={`w-full rounded-xl border-2 p-4 text-left transition-colors ${
                  isCorrect ? "border-success bg-green-50" : isWrong ? "border-recording bg-red-50" : isSelected ? "border-primary bg-primary-50" : "border-slate-200 hover:border-slate-300"
                }`}
              >
                <div className="flex items-center gap-3">
                  <div
                    className={`flex h-6 w-6 items-center justify-center rounded-full border-2 ${
                      isCorrect ? "border-success bg-success" : isWrong ? "border-recording bg-recording" : isSelected ? "border-primary bg-primary" : "border-slate-300"
                    }`}
                  >
                    {(isSelected || isCorrect) && <Check size={12} className="text-white" />}
                  </div>
                  <span className="text-sm">{option.option_text}</span>
                </div>
              </button>
            );
          })}
        </div>

        {showFeedback && (
          <div className={`mt-4 rounded-lg p-3 ${answers[answers.length - 1]?.isCorrect ? "bg-green-50 text-green-700" : "bg-red-50 text-red-700"}`}>
            <p className="text-sm font-medium">
              {answers[answers.length - 1]?.isCorrect ? "Benar!" : "Kurang tepat"}
            </p>
          </div>
        )}
      </Card>

      {isLastQuestion && showFeedback && (
        <Card className="text-center">
          <p className="mb-2 text-sm text-slate-500">Skor pemahaman</p>
          <p className="text-2xl font-semibold text-primary">
            {correctCount}/{questions.length}
          </p>
        </Card>
      )}

      <div className="sticky bottom-0 border-t border-slate-200 bg-white p-4">
        {!showFeedback ? (
          <Button size="lg" disabled={!selectedOption} onClick={handleAnswer}>
            Jawab
          </Button>
        ) : (
          <Button size="lg" onClick={handleNext}>
            {isLastQuestion ? "Lanjut ke speaking" : "Soal berikutnya"}
          </Button>
        )}
      </div>
    </div>
  );
}
