import type { Profile } from "../../types";

export interface StatusMessage {
  kind: "ok" | "err" | "info";
  text: string;
}

export interface SettingsTabProps {
  profile: Profile;
  orKey: string | null;
  orModel: string | null;
  onRename: (name: string) => void;
  onSetOrKey: (key: string | null) => void;
  onSetOrModel: (model: string | null) => void;
  onChangePassword: (oldPw: string, newPw: string) => Promise<void>;
  onLock: () => void;
  onEraseAll: () => void;
}
