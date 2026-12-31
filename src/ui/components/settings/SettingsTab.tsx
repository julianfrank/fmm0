// src/components/settings/SettingsTab.tsx
// Composes the independent Settings cards; each owns its own local state.

import type { SettingsTabProps } from "./types";
import { useOpenRouterKey } from "./useOpenRouterKey";
import { ProfileCard } from "./ProfileCard";
import { AppearanceCard } from "./AppearanceCard";
import { OpenRouterKeyCard } from "./OpenRouterKeyCard";
import { BrowserAiCard } from "./BrowserAiCard";
import { ExportCard } from "./ExportCard";
import { FamilyMembersCard } from "./FamilyMembersCard";
import { ImportCard } from "./ImportCard";
import { PasswordCard } from "./PasswordCard";
import { SessionCard } from "./SessionCard";

export function SettingsTab({
  profile,
  data,
  orKey,
  orModel,
  primaryProvider,
  settings,
  browserAi,
  importExport,
  onRename,
  onSetOrKey,
  onSetOrModel,
  onSetPrimaryProvider,
  onChangePassword,
  onLock,
  onEraseAll,
  onImportData,
  onRenameMember,
  onMergeMembers,
}: SettingsTabProps) {
  const ai = useOpenRouterKey({ orKey, orModel, onSetOrKey, onSetOrModel, settings });

  return (
    <div className="page settings">
      <div className="section-head">
        <div>
          <h2>Settings</h2>
          <p>Your name, your key, your vault.</p>
        </div>
      </div>

      <ProfileCard profile={profile} onRename={onRename} />
      <AppearanceCard />
      <OpenRouterKeyCard orKey={orKey} ai={ai} />
      <BrowserAiCard
        data={data}
        primaryProvider={primaryProvider}
        onSetPrimaryProvider={onSetPrimaryProvider}
        browserAi={browserAi}
      />
      <ExportCard data={data} importExport={importExport} />
      <ImportCard onImportData={onImportData} />
      <FamilyMembersCard
        data={data}
        onRenameMember={onRenameMember}
        onMergeMembers={onMergeMembers}
      />
      <PasswordCard onChangePassword={onChangePassword} />
      <SessionCard onLock={onLock} onEraseAll={onEraseAll} />
    </div>
  );
}
