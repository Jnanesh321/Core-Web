
"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";

import {
  Toast,
  type ToastItem,
  type ToastOptions,
} from "@/components/ui/Toast";

interface ToastContextValue {
  toast: (options: ToastOptions) => void;
}

const ToastContext = createContext<ToastContextValue | undefined>(undefined);

export function ToastProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const timers = useRef<Map<string, ReturnType<typeof setTimeout>>>(
    new Map(),
  );

  const dismissToast = useCallback((id: string) => {
    const timer = timers.current.get(id);

    if (timer) {
      clearTimeout(timer);
      timers.current.delete(id);
    }

    setToasts((current) =>
      current.filter((item) => item.id !== id),
    );
  }, []);

  const showToast = useCallback(
    (options: ToastOptions) => {
      const id =
        typeof crypto !== "undefined" && "randomUUID" in crypto
          ? crypto.randomUUID()
          : `${Date.now()}-${Math.random()}`;

      const newToast: ToastItem = {
        ...options,
        id,
      };

      // Keep only the three most recent notifications.
      setToasts((current) => [...current, newToast].slice(-3));

      const duration = options.durationMs ?? 5000;

      if (duration > 0) {
        const timer = setTimeout(() => {
          dismissToast(id);
        }, duration);

        timers.current.set(id, timer);
      }
    },
    [dismissToast],
  );

  // Clear timers belonging to notifications no longer displayed.
  useEffect(() => {
    const activeIds = new Set(toasts.map((item) => item.id));

    timers.current.forEach((timer, id) => {
      if (!activeIds.has(id)) {
        clearTimeout(timer);
        timers.current.delete(id);
      }
    });
  }, [toasts]);

  // Clear every remaining timer when the provider unmounts.
  useEffect(() => {
    const activeTimers = timers.current;

    return () => {
      activeTimers.forEach((timer) => clearTimeout(timer));
      activeTimers.clear();
    };
  }, []);

  return (
    <ToastContext.Provider value={{ toast: showToast }}>
      {children}

      <div
        aria-label="Notifications"
        className="pointer-events-none fixed inset-x-0 bottom-4 z-[100] mx-auto flex w-full max-w-md flex-col-reverse gap-3 px-4 sm:bottom-auto sm:left-auto sm:right-4 sm:top-4 sm:mx-0 sm:px-0"
      >
        {toasts.map((item) => (
          <div key={item.id} className="pointer-events-auto">
            <Toast toast={item} onDismiss={dismissToast} />
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast(): ToastContextValue {
  const context = useContext(ToastContext);

  if (!context) {
    throw new Error("useToast must be used within a ToastProvider");
  }

  return context;
}
