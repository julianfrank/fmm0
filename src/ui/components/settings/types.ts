import type { FinancialData, Profile } from "../../../core/types";
import type { AppController, AiVerificationStatus } from "../../../core/controller";

export interface StatusMessage {
  kind: "ok" | "err" | "info";
  text: string;
}

export interface SettingsTabProps {
  profile: Profile;
  data: FinancialData;
  orKey: string | null;
  orModel: string | null;
  primaryProvider?: "openrouter" | "browser-ai" | null;
  aiVerification: AiVerificationStatus;
  settings: AppController["settings"];
  browserAi: AppController["browserAi"];
  importExport: AppController["importExport"];
  onRename: (name: string) => void;
  onSetOrKey: (key: string | null) => void;
  onSetOrModel: (model: string | null) => void;
  onSetPrimaryProvider: (provider: "openrouter" | "browser-ai" | null) => void;
  onChangePassword: (oldPw: string, newPw: string) => Promise<void>;
  onLock: () => void;
  onEraseAll: () => void;
  onImportData: (raw: unknown, password: string) => Promise<void>;
  onRenameMember: (memberId: string, friendlyName: string) => Promise<void>;
  onMergeMembers: (sourceId: string, targetId: string, friendlyName?: string) => Promise<void>;
}
