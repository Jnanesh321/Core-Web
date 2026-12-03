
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
    color: "text-fg",
    border: "border-l-fg",
  },
  error: {
    icon: AlertCircle,
    color: "text-fg",
    border: "border-l-fg",
  },
  info: {
    icon: Info,
    color: "text-fg",
    border: "border-l-fg",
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
        "border border-line border-l-4",
        style.border,
        "bg-card p-4",
      ].join(" ")}
    >
      <Icon
        size={21}
        className={`${style.color} mt-0.5 shrink-0`}
        aria-hidden="true"
      />

      <div className="min-w-0 flex-1">
        <p className="text-xs font-semibold uppercase text-fg">
          {toast.type === "success" ? "Success" : toast.type === "error" ? "Error" : "Info"}
        </p>
        <p className="text-sm font-semibold text-fg">
          {toast.title}
        </p>

        {toast.description && (
          <p className="mt-1 text-sm text-fg2">
            {toast.description}
          </p>
        )}
      </div>

      <button
        type="button"
        onClick={() => onDismiss(toast.id)}
        aria-label="Dismiss notification"
        className="flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-lg border border-transparent text-fg2 transition-colors hover:border-line hover:bg-card-hover hover:text-fg"
      >
        <X size={18} aria-hidden="true" />
      </button>
    </div>
  );
}
