import type { UnitCardStatus } from "@/types";
import { STATUS_LABEL } from "@/lib/constants";

const styles: Record<UnitCardStatus, string> = {
  not_started: "bg-slate-100 text-slate-600",
  in_progress: "bg-primary-50 text-primary",
  waiting_review: "bg-amber-50 text-warning",
  reviewed: "bg-green-50 text-success",
};

export default function Badge({ status }: { status: UnitCardStatus }) {
  return (
    <span
      className={`inline-block rounded-full px-2.5 py-1 text-xs font-medium ${styles[status]}`}
    >
      {STATUS_LABEL[status]}
    </span>
  );
}
