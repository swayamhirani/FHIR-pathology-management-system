import React from "react";
import { cn } from "@/lib/utils";

interface PatientAvatarProps {
  name?: string | null;
  size?: "sm" | "md" | "lg";
  tone?: "navy" | "blue" | "teal";
  className?: string;
}

export function getInitials(name?: string | null): string {
  if (!name) return "U";
  const parts = name
    .replace(/^Dr\.\s+/i, "")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return "U";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function PatientAvatar({
  name,
  size = "md",
  tone = "navy",
  className,
}: PatientAvatarProps) {
  const sizeClass =
    size === "sm"
      ? "h-8 w-8 text-xs"
      : size === "lg"
      ? "h-12 w-12 text-base"
      : "h-10 w-10 text-sm";

  const toneClass =
    tone === "blue"
      ? "bg-blue-50 text-[#2563EB] border-blue-200"
      : tone === "teal"
      ? "bg-emerald-50 text-[#16A36A] border-emerald-200"
      : "bg-[#12345B] text-white border-[#12345B]";

  return (
    <div
      className={cn(
        "inline-flex shrink-0 items-center justify-center rounded-full border font-semibold select-none",
        sizeClass,
        toneClass,
        className
      )}
      aria-label={name || "User avatar"}
    >
      {getInitials(name)}
    </div>
  );
}
