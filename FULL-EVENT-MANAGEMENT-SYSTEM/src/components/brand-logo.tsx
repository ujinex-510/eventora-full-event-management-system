import Link from "next/link";
import { cn } from "@/lib/utils";

export function BrandLogo({
  inverted = false,
  size = "md",
  href = "/",
}: {
  inverted?: boolean;
  size?: "sm" | "md" | "lg";
  href?: string;
}) {
  const iconSize = size === "sm" ? 28 : size === "lg" ? 40 : 34;

  const content = (
    <span className="inline-flex items-center gap-2.5 select-none">
      <svg
        width={iconSize}
        height={iconSize}
        viewBox="0 0 40 40"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <rect width="40" height="40" rx="11" fill="#1D356D" />
        <path
          d="M8 20C8 13.3726 13.3726 8 20 8H32V16C26.4772 16 22 20.4772 22 26V32H20C13.3726 32 8 26.6274 8 20Z"
          fill="#52366F"
        />
        <path
          d="M15 21.5L20 14L27 21.5L22 27.5L15 21.5Z"
          fill="#86396E"
        />
        <circle cx="25.5" cy="14.5" r="4.5" fill="#C23E73" />
      </svg>
      <span className="flex flex-col leading-none">
        <span
          className={cn(
            "font-extrabold tracking-tight",
            size === "sm" ? "text-base" : size === "lg" ? "text-xl" : "text-lg",
            inverted ? "text-white" : "text-[#1D356D]"
          )}
        >
          EVENTORA
        </span>
        <span
          className={cn(
            "text-[10px] font-semibold tracking-[0.18em] uppercase mt-0.5",
            inverted ? "text-white/70" : "text-[#86396E]"
          )}
        >
          SmartFlow
        </span>
      </span>
    </span>
  );

  if (!href) return content;
  return (
    <Link href={href} className="inline-flex items-center focus:outline-none">
      {content}
    </Link>
  );
}
