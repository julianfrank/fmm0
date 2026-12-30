import { useEffect, useRef, useState } from "react";
import { storage } from "../../core/storage";
import type { FinancialData } from "../../core/types";
import type { Screen } from "../types";

/** Vault lifecycle: check for existing data, unlock/setup, lock and wipe. */
export function useSession(showToast: (message: string) => void) {
  const [screen, setScreen] = useState<Screen>("loading");
  const [data, setData] = useState<FinancialData | null>(null);
  // Synchronous mirror of `data` shared with useFinancialData so consecutive
  // commits in one event compose against the latest state.
  const dataRef = useRef<FinancialData | null>(null);

  useEffect(() => {
    storage
      .exists()
      .then((exists) => {
        setScreen(exists ? "unlock" : "setup");
      })
      .catch(() => setScreen("setup"));
  }, []);

  const handleAuthenticated = (d: FinancialData) => {
    dataRef.current = d;
    setData(d);
    setScreen("ready");
  };

  const handleLock = () => {
    storage.lock();
    dataRef.current = null;
    setData(null);
    setScreen("unlock");
    showToast("Locked. Your vault is encrypted.");
  };

  const handleEraseAll = async () => {
    try {
      await storage.wipe();
      dataRef.current = null;
      setData(null);
      setScreen("setup");
      showToast("All data erased.");
    } catch {
      showToast("Could not erase data — try again.");
    }
  };

  return { screen, data, dataRef, setData, handleAuthenticated, handleLock, handleEraseAll };
}
