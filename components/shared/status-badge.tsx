import React from "react";
import {
  CheckCircle2,
  Clock,
  AlertTriangle,
  XCircle,
  FlaskConical,
  Activity,
} from "lucide-react";
import { cn } from "@/lib/utils";

type StatusTone = "success" | "warning" | "error" | "info" | "neutral";

interface StatusConfig {
  label: string;
  tone: StatusTone;
  Icon: React.ComponentType<{ className?: string }>;
}

const STATUS_MAP: Record<string, StatusConfig> = {
  completed: { label: "Completed", tone: "success", Icon: CheckCircle2 },
  final: { label: "Final", tone: "success", Icon: CheckCircle2 },
  active: { label: "Active", tone: "info", Icon: Activity },
  accepted: { label: "Accepted", tone: "info", Icon: CheckCircle2 },
  booked: { label: "Booked", tone: "info", Icon: CheckCircle2 },
  confirmed: { label: "Confirmed", tone: "success", Icon: CheckCircle2 },
  scheduled: { label: "Scheduled", tone: "info", Icon: Clock },
  processed: { label: "Ordered", tone: "info", Icon: CheckCircle2 },
  available: { label: "Available", tone: "success", Icon: FlaskConical },
  collected: { label: "Collected", tone: "info", Icon: FlaskConical },
  "in-progress": { label: "In Progress", tone: "info", Icon: FlaskConical },
  processing: { label: "Processing", tone: "info", Icon: FlaskConical },
  pending: { label: "Pending", tone: "warning", Icon: Clock },
  requested: { label: "Requested", tone: "warning", Icon: Clock },
  preliminary: { label: "Preliminary", tone: "warning", Icon: Clock },
  rejected: { label: "Rejected", tone: "error", Icon: XCircle },
  cancelled: { label: "Cancelled", tone: "error", Icon: XCircle },
  unavailable: { label: "Unavailable", tone: "error", Icon: XCircle },
  normal: { label: "Normal", tone: "success", Icon: CheckCircle2 },
  n: { label: "Normal", tone: "success", Icon: CheckCircle2 },
  borderline: { label: "Borderline", tone: "warning", Icon: AlertTriangle },
  abnormal: { label: "Abnormal", tone: "warning", Icon: AlertTriangle },
  h: { label: "High", tone: "warning", Icon: AlertTriangle },
  l: { label: "Low", tone: "warning", Icon: AlertTriangle },
  critical: { label: "Critical", tone: "error", Icon: AlertTriangle },
  severe: { label: "Severe", tone: "error", Icon: AlertTriangle },
  moderate: { label: "Moderate", tone: "warning", Icon: AlertTriangle },
  mild: { label: "Mild", tone: "success", Icon: CheckCircle2 },
  urgent: { label: "Urgent", tone: "error", Icon: AlertTriangle },
  stat: { label: "STAT", tone: "error", Icon: AlertTriangle },
  routine: { label: "Routine", tone: "neutral", Icon: Clock },
  paid: { label: "Paid", tone: "success", Icon: CheckCircle2 },
  unpaid: { label: "Payment Pending", tone: "warning", Icon: Clock },
};

const TONE_CLASSES: Record<StatusTone, string> = {
  success: "bg-emerald-50 text-[#16A36A] border-emerald-200",
  warning: "bg-amber-50 text-[#B45309] border-amber-200",
  error: "bg-red-50 text-[#DC4C4C] border-red-200",
  info: "bg-blue-50 text-[#2563EB] border-blue-200",
  neutral: "bg-slate-100 text-[#64748B] border-slate-200",
};

interface StatusBadgeProps {
  status?: string | null;
  label?: string;
  className?: string;
}

export function StatusBadge({ status, label, className }: StatusBadgeProps) {
  const raw = (status || "unknown").trim();
  const normalized = raw.toLowerCase();
  const matched =
    STATUS_MAP[normalized] ||
    (normalized.includes("critical")
      ? STATUS_MAP.critical
      : normalized.includes("abnormal")
      ? STATUS_MAP.abnormal
      : normalized.includes("normal")
      ? STATUS_MAP.normal
      : null);

  const tone: StatusTone = matched ? matched.tone : "neutral";
  const Icon = matched ? matched.Icon : Clock;
  const displayText =
    label || matched?.label || raw.charAt(0).toUpperCase() + raw.slice(1);

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-md border px-2.5 py-0.5 text-xs font-medium whitespace-nowrap",
        TONE_CLASSES[tone],
        className
      )}
    >
      <Icon className="h-3.5 w-3.5 shrink-0" />
      {displayText}
    </span>
  );
}
