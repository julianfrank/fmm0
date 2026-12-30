import { useCallback, useState } from "react";

/** Transient status toast shown at the bottom of the shell. */
export function useToast() {
  const [toast, setToast] = useState<string | null>(null);

  const showToast = useCallback((message: string) => {
    setToast(message);
    setTimeout(() => setToast(null), 2400);
  }, []);

  return { toast, showToast };
}
