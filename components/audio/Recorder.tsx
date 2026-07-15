"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { Mic, RefreshCcw, Send, Square } from "lucide-react";
import Button from "@/components/ui/Button";
import Card from "@/components/ui/Card";
import { COPY } from "@/lib/constants";
import { logEvent } from "@/lib/logger";

export type RecorderState =
  | "idle"
  | "requesting"
  | "denied"
  | "recording"
  | "preview"
  | "uploading"
  | "upload_error"
  | "submitted";

interface RecorderProps {
  maxSeconds: number;
  attemptId: string;
  onSubmit: (
    blob: Blob,
    durationSec: number,
    retryCount: number,
    mimeType: string
  ) => Promise<void>;
  onSubmitted?: () => void;
}

function pickMimeType(): string {
  if (typeof MediaRecorder === "undefined") return "";
  const candidates = ["audio/webm;codecs=opus", "audio/webm", "audio/mp4"];
  for (const c of candidates) {
    if (MediaRecorder.isTypeSupported(c)) return c;
  }
  return "";
}

function fmt(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export default function Recorder({
  maxSeconds,
  attemptId,
  onSubmit,
  onSubmitted,
}: RecorderProps) {
  const [state, setState] = useState<RecorderState>("idle");
  const [seconds, setSeconds] = useState(0);
  const [retryCount, setRetryCount] = useState(0);
  const [blob, setBlob] = useState<Blob | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string>("");

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<BlobPart[]>([]);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const mimeRef = useRef<string>("");
  const secondsRef = useRef(0);

  const cleanupTimer = () => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
  };

  const stopStream = () => {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
  };

  useEffect(() => {
    return () => {
      cleanupTimer();
      stopStream();
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const stopRecording = useCallback(() => {
    cleanupTimer();
    const mr = mediaRecorderRef.current;
    if (mr && mr.state !== "inactive") mr.stop();
    logEvent("stop_record", attemptId, { seconds: secondsRef.current });
  }, [attemptId]);

  const startRecording = useCallback(async () => {
    setState("requesting");
    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch {
      setState("denied");
      return;
    }
    streamRef.current = stream;
    const mimeType = pickMimeType();
    mimeRef.current = mimeType;
    chunksRef.current = [];

    const mr = mimeType
      ? new MediaRecorder(stream, { mimeType })
      : new MediaRecorder(stream);
    mediaRecorderRef.current = mr;

    mr.ondataavailable = (e) => {
      if (e.data.size > 0) chunksRef.current.push(e.data);
    };
    mr.onstop = () => {
      const result = new Blob(chunksRef.current, {
        type: mimeRef.current || "audio/webm",
      });
      setBlob(result);
      setPreviewUrl((old) => {
        if (old) URL.revokeObjectURL(old);
        return URL.createObjectURL(result);
      });
      stopStream();
      setState("preview");
    };

    mr.start(1000);
    setSeconds(0);
    secondsRef.current = 0;
    setState("recording");
    logEvent("start_record", attemptId);

    timerRef.current = setInterval(() => {
      secondsRef.current += 1;
      setSeconds(secondsRef.current);
      if (secondsRef.current >= maxSeconds) {
        stopRecording();
      }
    }, 1000);
  }, [attemptId, maxSeconds, stopRecording]);

  const retryRecording = useCallback(() => {
    if (!window.confirm(COPY.confirmRetry)) return;
    setBlob(null);
    chunksRef.current = [];
    setSeconds(0);
    secondsRef.current = 0;
    setRetryCount((c) => c + 1);
    logEvent("retry_record", attemptId);
    void startRecording();
  }, [attemptId, startRecording]);

  const handleSubmit = useCallback(async () => {
    if (!blob) return;
    if (!window.confirm(COPY.confirmSubmit)) return;
    setState("uploading");
    try {
      await onSubmit(blob, seconds, retryCount, mimeRef.current || blob.type);
      logEvent("submit", attemptId, { duration: seconds, retry: retryCount });
      setState("submitted");
      onSubmitted?.();
    } catch {
      setState("upload_error");
    }
  }, [attemptId, blob, onSubmit, onSubmitted, retryCount, seconds]);

  // ---------- RENDER ----------
  if (state === "denied") {
    return (
      <Card className="space-y-3 text-center">
        <p className="text-sm text-slate-700">{COPY.micDenied}</p>
        <Button size="lg" onClick={() => void startRecording()}>
          Coba lagi
        </Button>
      </Card>
    );
  }

  if (state === "recording") {
    return (
      <div className="flex flex-col items-center gap-4 py-4">
        <div className="text-4xl font-bold tabular-nums text-slate-900">
          {fmt(seconds)}
        </div>
        <p className="text-sm text-recording">
          Merekam... (maks {fmt(maxSeconds)})
        </p>
        <button
          type="button"
          onClick={stopRecording}
          aria-label="Berhenti merekam"
          className="flex h-20 w-20 animate-pulse items-center justify-center rounded-full bg-recording text-white shadow-lg"
        >
          <Square size={28} fill="currentColor" />
        </button>
        <p className="text-xs text-slate-500">Tekan untuk berhenti</p>
      </div>
    );
  }

  if (state === "preview" || state === "uploading" || state === "upload_error") {
    return (
      <div className="space-y-4">
        <Card>
          <p className="mb-2 text-sm font-medium text-slate-700">
            Dengarkan rekamanmu ({fmt(seconds)})
          </p>
          <audio controls src={previewUrl} className="w-full" />
        </Card>
        {state === "upload_error" && (
          <div className="rounded-xl bg-red-50 p-3 text-sm text-red-700">
            {COPY.uploadFailed}
          </div>
        )}
        <div className="flex flex-col gap-2">
          <Button
            size="lg"
            loading={state === "uploading"}
            onClick={() => void handleSubmit()}
          >
            <Send size={18} />
            {state === "upload_error" ? "Coba kirim lagi" : "Kirim Jawaban"}
          </Button>
          <Button
            variant="ghost"
            size="lg"
            disabled={state === "uploading"}
            onClick={retryRecording}
          >
            <RefreshCcw size={18} /> Rekam ulang
          </Button>
        </div>
      </div>
    );
  }

  if (state === "submitted") {
    return (
      <Card className="py-8 text-center">
        <p className="text-lg font-semibold text-success">{COPY.submitted}</p>
      </Card>
    );
  }

  // idle / requesting
  return (
    <div className="flex flex-col items-center gap-4 py-4">
      <button
        type="button"
        onClick={() => void startRecording()}
        disabled={state === "requesting"}
        aria-label="Mulai merekam"
        className="flex h-20 w-20 items-center justify-center rounded-full bg-recording text-white shadow-lg hover:bg-red-700 disabled:opacity-60"
      >
        <Mic size={32} />
      </button>
      <div className="text-center">
        <p className="font-medium text-slate-800">
          {state === "requesting"
            ? "Meminta izin mikrofon..."
            : "Tekan untuk mulai merekam"}
        </p>
        <p className="text-xs text-slate-500">Maksimal {fmt(maxSeconds)}</p>
      </div>
    </div>
  );
}
