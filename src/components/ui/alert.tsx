import * as React from "react";
import { AlertCircle, CheckCircle2, Info } from "lucide-react";
import { cn } from "@/lib/utils";

type AlertVariant = "info" | "success" | "error" | "warning";

const styles: Record<AlertVariant, { wrap: string; icon: React.ReactNode }> = {
  info: {
    wrap: "border-blue-200 bg-blue-50/70 text-blue-950",
    icon: <Info className="h-4 w-4 text-blue-600" />,
  },
  success: {
    wrap: "border-success/20 bg-success/10 text-foreground",
    icon: <CheckCircle2 className="h-4 w-4 text-success" />,
  },
  error: {
    wrap: "border-destructive/20 bg-destructive/10 text-foreground",
    icon: <AlertCircle className="h-4 w-4 text-destructive" />,
  },
  warning: {
    wrap: "border-warning/30 bg-warning/10 text-foreground",
    icon: <AlertCircle className="h-4 w-4 text-warning" />,
  },
};

export function Alert({
  variant = "info",
  title,
  children,
  className,
}: {
  variant?: AlertVariant;
  title?: string;
  children?: React.ReactNode;
  className?: string;
}) {
  const style = styles[variant];
  return (
    <div
      role={variant === "error" ? "alert" : "status"}
      className={cn(
        "flex items-start gap-3 rounded-lg border px-4 py-3 text-sm",
        style.wrap,
        className,
      )}
    >
      <span className="mt-0.5 shrink-0">{style.icon}</span>
      <div className="min-w-0 space-y-1">
        {title ? <p className="font-medium">{title}</p> : null}
        {children ? <div className="text-sm opacity-90">{children}</div> : null}
      </div>
    </div>
  );
}
