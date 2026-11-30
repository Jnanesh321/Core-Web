
"use client";

import { AlertCircle, CheckCircle2, Info, X } from "lucide-react";

export type ToastType = "success" | "error" | "info";

export interface ToastOptions {
  type: ToastType;
  title: string;
  description?: string;
  durationMs?: number;
}

export interface ToastItem extends ToastOptions {
  id: string;
}

interface ToastProps {
  toast: ToastItem;
  onDismiss: (id: string) => void;
}

const toastStyles: Record<ToastType, {
  icon: typeof CheckCircle2;
  color: string;
  border: string;
}> = {
  success: {
    icon: CheckCircle2,
    color: "text-success",
    border: "border-l-success",
  },
  error: {
    icon: AlertCircle,
    color: "text-danger",
    border: "border-l-danger",
  },
  info: {
    icon: Info,
    color: "text-brand-cyan",
    border: "border-l-brand-cyan",
  },
};

export function Toast({ toast, onDismiss }: ToastProps) {
  const style = toastStyles[toast.type];
  const Icon = style.icon;

  return (
    <div
      role={toast.type === "error" ? "alert" : "status"}
      aria-live={toast.type === "error" ? "assertive" : "polite"}
      className={[
        "flex w-full items-start gap-3 rounded-xl",
        "border border-border-strong border-l-4",
        style.border,
        "bg-surface-2 p-4 shadow-xl",
        "animate-in fade-in slide-in-from-bottom-2",
      ].join(" ")}
    >
      <Icon
        size={21}
        className={`${style.color} mt-0.5 shrink-0`}
        aria-hidden="true"
      />

      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold text-text-high">
          {toast.title}
        </p>

        {toast.description && (
          <p className="mt-1 text-sm text-text-muted">
            {toast.description}
          </p>
        )}
      </div>

      <button
        type="button"
        onClick={() => onDismiss(toast.id)}
        aria-label="Dismiss notification"
        className="flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-lg text-text-muted transition-colors hover:bg-surface hover:text-text-high focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue"
      >
        <X size={18} aria-hidden="true" />
      </button>
    </div>
  );
}
