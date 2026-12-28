// src/components/settings/SettingsTab.tsx
// Composes the independent Settings cards; each owns its own local state.

import type { SettingsTabProps } from "./types";
import { useOpenRouterKey } from "./useOpenRouterKey";
import { ProfileCard } from "./ProfileCard";
import { OpenRouterKeyCard } from "./OpenRouterKeyCard";
import { AIProvidersCard } from "./AiProvidersCard";
import { ExportCard } from "./ExportCard";
import { PasswordCard } from "./PasswordCard";
import { SessionCard } from "./SessionCard";

export function SettingsTab({
  profile,
  data,
  orKey,
  orModel,
  nvidiaKey,
  nvidiaModel,
  primaryProvider,
  onRename,
  onSetOrKey,
  onSetOrModel,
  onChangePassword,
  onLock,
  onEraseAll,
  onSetNvidiaKey,
  onSetNvidiaModel,
  onSetPrimaryProvider,
}: SettingsTabProps) {
  const ai = useOpenRouterKey(orKey, orModel, onSetOrKey, onSetOrModel);

  return (
    <div className="page settings">
      <div className="section-head">
        <div>
          <h2>Settings</h2>
          <p>Your name, your key, your vault.</p>
        </div>
      </div>

      <ProfileCard profile={profile} onRename={onRename} />
      <OpenRouterKeyCard orKey={orKey} ai={ai} />
      <AIProvidersCard
        data={data}
        nvidiaKey={nvidiaKey}
        nvidiaModel={nvidiaModel}
        primaryProvider={primaryProvider}
        onSetNvidiaKey={onSetNvidiaKey}
        onSetNvidiaModel={onSetNvidiaModel}
        onSetPrimaryProvider={onSetPrimaryProvider}
      />
      <PasswordCard onChangePassword={onChangePassword} />
      <SessionCard onLock={onLock} onEraseAll={onEraseAll} />
      <ExportCard data={data} />
    </div>
  );
}
