"use client";

export type LogEvent =
  | "login"
  | "open_unit"
  | "play_audio"
  | "replay"
  | "quiz_answer"
  | "start_record"
  | "stop_record"
  | "retry_record"
  | "submit"
  | "view_result";

/** Catat aktivitas penelitian. Fire-and-forget — tidak pernah mengganggu UI. */
export function logEvent(
  event: LogEvent,
  attemptId?: string,
  meta?: Record<string, unknown>
): void {
  try {
    const body = JSON.stringify({
      event,
      attempt_id: attemptId ?? null,
      meta: meta ?? null,
    });
    const sent =
      typeof navigator !== "undefined" &&
      typeof navigator.sendBeacon === "function" &&
      navigator.sendBeacon(
        "/api/logs",
        new Blob([body], { type: "application/json" })
      );
    if (!sent) {
      void fetch("/api/logs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body,
        keepalive: true,
      }).catch(() => {});
    }
  } catch {
    // sengaja diabaikan
  }
}
