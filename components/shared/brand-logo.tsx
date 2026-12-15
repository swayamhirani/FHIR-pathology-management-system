import React from "react";
import { cn } from "@/lib/utils";

interface BrandLogoProps {
  variant?: "light" | "dark";
  size?: "sm" | "md" | "lg";
  showSubtitle?: boolean;
  className?: string;
}

export function BrandLogo({
  variant = "light",
  size = "md",
  showSubtitle = true,
  className,
}: BrandLogoProps) {
  const iconDimensions =
    size === "sm" ? "h-8 w-8" : size === "lg" ? "h-11 w-11" : "h-9 w-9";
  const titleSize =
    size === "sm" ? "text-sm" : size === "lg" ? "text-xl" : "text-base";

  const isDarkBg = variant === "dark";

  return (
    <div className={cn("inline-flex items-center gap-2.5 select-none", className)}>
      <svg
        viewBox="0 0 64 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={cn(iconDimensions, "shrink-0")}
        aria-hidden="true"
      >
        <rect
          width="64"
          height="64"
          rx="14"
          fill={isDarkBg ? "#2563EB" : "#12345B"}
        />
        <path
          d="M27 16C27 14.8954 27.8954 14 29 14H35C36.1046 14 37 14.8954 37 16V27H48C49.1046 27 50 27.8954 50 29V35C50 36.1046 49.1046 37 48 37H37V48C37 49.1046 36.1046 50 35 50H29C27.8954 50 27 49.1046 27 48V37H16C14.8954 37 14 36.1046 14 35V29C14 27.8954 14.8954 27 16 27H27V16Z"
          fill={isDarkBg ? "rgba(255,255,255,0.25)" : "#2563EB"}
        />
        <circle cx="32" cy="32" r="5" fill="#FFFFFF" />
        <circle cx="20" cy="20" r="3" fill="#93C5FD" />
        <circle cx="44" cy="20" r="3" fill="#93C5FD" />
        <circle cx="44" cy="44" r="3" fill="#93C5FD" />
        <path
          d="M22.2 22.2L28.5 28.5M41.8 22.2L35.5 28.5M41.8 41.8L35.5 35.5"
          stroke="#DBEAFE"
          strokeWidth="2"
          strokeLinecap="round"
        />
      </svg>

      <div className="flex flex-col leading-none">
        <span
          className={cn(
            "font-bold tracking-tight",
            titleSize,
            isDarkBg ? "text-white" : "text-[#12345B]"
          )}
        >
          FHIR Pathology
        </span>
        {showSubtitle && (
          <span
            className={cn(
              "mt-0.5 text-[10px] font-semibold uppercase tracking-[0.08em]",
              isDarkBg ? "text-blue-200" : "text-[#64748B]"
            )}
          >
            HL7 R4 Clinical LIMS
          </span>
        )}
      </div>
    </div>
  );
}
