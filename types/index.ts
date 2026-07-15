export type Role = "student" | "lecturer" | "validator";
export type AttemptStatus = "in_progress" | "submitted" | "reviewed";
export type ScenarioType =
  | "debugging"
  | "project_update"
  | "error_report"
  | "client_meeting"
  | "code_review";

export interface Profile {
  id: string;
  full_name: string;
  nim: string | null;
  role: Role;
}

export interface Unit {
  id: string;
  title: string;
  scenario_type: ScenarioType;
  description: string;
  prompt: string;
  audio_path: string;
  transcript: string | null;
  order_index: number;
  is_published: boolean;
  max_record_seconds: number;
}

export interface Question {
  id: string;
  unit_id: string;
  question_text: string;
  order_index: number;
  options: QuestionOption[];
}

export interface QuestionOption {
  id: string;
  option_text: string;
  is_correct?: boolean; // JANGAN kirim ke client sebelum soal dijawab
}

export interface Attempt {
  id: string;
  unit_id: string;
  student_id: string;
  status: AttemptStatus;
  listening_done: boolean;
  replay_count: number;
  record_retry_count: number;
  submitted_at: string | null;
}

export interface Review {
  attempt_id: string;
  score_comprehension: number;
  score_vocabulary: number;
  score_fluency: number;
  score_task: number;
  total_score: number;
  comment: string;
  reviewed_at: string;
}

export type UnitCardStatus =
  | "not_started"
  | "in_progress"
  | "waiting_review"
  | "reviewed";

export interface UnitWithStatus extends Unit {
  card_status: UnitCardStatus;
  total_score: number | null;
}
