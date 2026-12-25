import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";

import { Icon } from "./Icon";

const ToastContext = createContext<(message: string) => void>(() => {});

export function useToast() {
  return useContext(ToastContext);
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<{ id: number; message: string } | null>(null);
  const show = useCallback((message: string) => setToast({ id: Date.now(), message }), []);

  useEffect(() => {
    if (!toast) {
      return;
    }
    const timer = window.setTimeout(() => setToast(null), 3500);
    return () => window.clearTimeout(timer);
  }, [toast]);

  return (
    <ToastContext.Provider value={show}>
      {children}
      <div
        role="status"
        className="pointer-events-none fixed inset-x-0 bottom-24 z-50 flex justify-center px-4 lg:bottom-8"
      >
        {toast ? (
          <p className="flex items-center gap-2 rounded-md bg-ink px-4 py-3 text-sm font-medium text-white shadow-lg">
            <Icon name="check" />
            {toast.message}
          </p>
        ) : null}
      </div>
    </ToastContext.Provider>
  );
}
