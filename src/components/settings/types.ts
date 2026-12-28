import type { FinancialData, Profile } from "../../types";

export interface StatusMessage {
  kind: "ok" | "err" | "info";
  text: string;
}

export interface SettingsTabProps {
  profile: Profile;
  data: FinancialData;
  orKey: string | null;
  orModel: string | null;
  nvidiaKey?: string | null;
  nvidiaModel?: string | null;
  primaryProvider?: "openrouter" | "nvidia" | null;
  onRename: (name: string) => void;
  onSetOrKey: (key: string | null) => void;
  onSetOrModel: (model: string | null) => void;
  onSetNvidiaKey: (key: string | null) => void;
  onSetNvidiaModel: (model: string | null) => void;
  onSetPrimaryProvider: (provider: "openrouter" | "nvidia" | null) => void;
  onChangePassword: (oldPw: string, newPw: string) => Promise<void>;
  onLock: () => void;
  onEraseAll: () => void;
}
