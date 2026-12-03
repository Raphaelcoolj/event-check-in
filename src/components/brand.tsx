import Link from "next/link";
import { CheckCircle2 } from "lucide-react";
import { cn } from "@/lib/utils";

export function BrandMark({
  className,
  tone = "primary",
}: {
  className?: string;
  tone?: "primary" | "light";
}) {
  return (
    <span
      className={cn(
        "relative flex h-8 w-8 items-center justify-center overflow-hidden rounded-lg",
        tone === "primary"
          ? "bg-primary text-primary-foreground"
          : "bg-white text-primary",
        className,
      )}
      aria-hidden="true"
    >
      <span
        className={cn(
          "absolute -right-1.5 -top-1.5 h-3.5 w-3.5 rounded-full border",
          tone === "primary"
            ? "border-primary-foreground/30"
            : "border-primary/20",
        )}
      />
      <CheckCircle2 className="h-4 w-4" />
    </span>
  );
}

export function Brand({
  href = "/",
  tone = "primary",
  subtitle = "Event control",
  className,
}: {
  href?: string;
  tone?: "primary" | "light";
  subtitle?: string;
  className?: string;
}) {
  return (
    <Link
      href={href}
      className={cn("group flex items-center gap-2.5", className)}
      aria-label="Access home"
    >
      <BrandMark tone={tone} />
      <span className="leading-none">
        <span
          className={cn(
            "block text-[15px] font-semibold tracking-tight",
            tone === "light" ? "text-white" : "text-foreground",
          )}
        >
          Access
        </span>
        <span
          className={cn(
            "mt-1 block text-[9px] font-medium uppercase tracking-[0.2em]",
            tone === "light" ? "text-white/50" : "text-muted-foreground",
          )}
        >
          {subtitle}
        </span>
      </span>
    </Link>
  );
}
