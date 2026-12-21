import React from "react";
import { cn } from "@/lib/utils";

interface DarkfoxLogoProps {
  className?: string;
  size?: "sm" | "md" | "lg";
  variant?: "light" | "dark";
  subtitle?: string;
}

export function DarkfoxLogo({
  className,
  size = "md",
  variant = "dark",
  subtitle,
}: DarkfoxLogoProps) {
  const iconSize = size === "sm" ? 26 : size === "lg" ? 36 : 30;
  const textSize =
    size === "sm" ? "text-base" : size === "lg" ? "text-xl" : "text-lg";

  return (
    <div className={cn("inline-flex items-center gap-2.5 select-none", className)}>
      <svg
        width={iconSize}
        height={iconSize}
        viewBox="0 0 36 36"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <rect
          width="36"
          height="36"
          rx="9"
          fill={variant === "dark" ? "#18181b" : "#ffffff"}
        />
        {/* Minimal geometric fox head */}
        <path
          d="M9 11L14.5 15.5H21.5L27 11L25.5 21.5L18 27.5L10.5 21.5L9 11Z"
          fill={variant === "dark" ? "#ffffff" : "#18181b"}
        />
        <path
          d="M14.5 15.5L18 21L21.5 15.5H14.5Z"
          fill="#d97706"
        />
        <circle cx="14.2" cy="19.2" r="1.1" fill={variant === "dark" ? "#18181b" : "#ffffff"} />
        <circle cx="21.8" cy="19.2" r="1.1" fill={variant === "dark" ? "#18181b" : "#ffffff"} />
      </svg>
      <div className="flex flex-col leading-none">
        <span
          className={cn(
            "font-semibold tracking-tight",
            textSize,
            variant === "dark" ? "text-zinc-900" : "text-white"
          )}
        >
          DARKFOX<span className="text-amber-600">.IN</span>
        </span>
        {subtitle && (
          <span
            className={cn(
              "text-[10px] font-medium uppercase tracking-wider mt-0.5",
              variant === "dark" ? "text-zinc-500" : "text-zinc-400"
            )}
          >
            {subtitle}
          </span>
        )}
      </div>
    </div>
  );
}
