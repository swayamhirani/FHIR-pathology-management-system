import React from "react";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";

interface StatCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  icon: React.ComponentType<{ className?: string }>;
  tone?: "navy" | "blue" | "success" | "warning" | "error";
  className?: string;
}

const ICON_TONE: Record<NonNullable<StatCardProps["tone"]>, string> = {
  navy: "bg-[#12345B]/10 text-[#12345B]",
  blue: "bg-blue-50 text-[#2563EB]",
  success: "bg-emerald-50 text-[#16A36A]",
  warning: "bg-amber-50 text-[#E9A23B]",
  error: "bg-red-50 text-[#DC4C4C]",
};

export function StatCard({
  title,
  value,
  subtitle,
  icon: Icon,
  tone = "blue",
  className,
}: StatCardProps) {
  return (
    <Card className={cn("border-[#E5EAF1] bg-white shadow-xs py-5 gap-0", className)}>
      <CardContent className="px-5 flex items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="text-xs font-medium uppercase tracking-wider text-[#64748B]">
            {title}
          </p>
          <p className="mt-2 text-2xl font-semibold tracking-tight text-[#172B4D]">
            {value}
          </p>
          {subtitle && (
            <p className="mt-1 text-xs text-[#64748B] truncate">{subtitle}</p>
          )}
        </div>
        <div
          className={cn(
            "flex h-10 w-10 shrink-0 items-center justify-center rounded-lg",
            ICON_TONE[tone]
          )}
        >
          <Icon className="h-5 w-5" />
        </div>
      </CardContent>
    </Card>
  );
}
