import { useToast } from "./useToast";
import { useSession } from "./useSession";
import { useFinancialData } from "./useFinancialData";
import { useSheets } from "./useSheets";

/** Composes the app's stateful hooks into one controller passed to the shell. */
export function useAppController() {
  const { toast, showToast } = useToast();
  const session = useSession(showToast);
  const finance = useFinancialData(session.data, session.dataRef, session.setData, showToast);
  const sheets = useSheets(finance, showToast);

  return { toast, showToast, session, finance, sheets };
}

export type AppController = ReturnType<typeof useAppController>;
