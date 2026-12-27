import { useEffect, useState } from "react";
import { storage } from "../utils/storage";
import type { FinancialData } from "../types";
import type { Screen } from "./types";

/** Vault lifecycle: check for existing data, unlock/setup, lock and wipe. */
export function useSession(showToast: (message: string) => void) {
  const [screen, setScreen] = useState<Screen>("loading");
  const [data, setData] = useState<FinancialData | null>(null);

  useEffect(() => {
    storage
      .exists()
      .then((exists) => {
        setScreen(exists ? "unlock" : "setup");
      })
      .catch(() => setScreen("setup"));
  }, []);

  const handleAuthenticated = (d: FinancialData) => {
    setData(d);
    setScreen("ready");
  };

  const handleLock = () => {
    storage.lock();
    setData(null);
    setScreen("unlock");
    showToast("Locked. Your vault is encrypted.");
  };

  const handleEraseAll = async () => {
    try {
      await storage.wipe();
      setData(null);
      setScreen("setup");
      showToast("All data erased.");
    } catch {
      showToast("Could not erase data — try again.");
    }
  };

  return { screen, data, setData, handleAuthenticated, handleLock, handleEraseAll };
}
