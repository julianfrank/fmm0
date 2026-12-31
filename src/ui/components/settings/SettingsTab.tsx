// src/components/settings/SettingsTab.tsx
// Composes the independent Settings cards; each owns its own local state.

import type { SettingsTabProps } from "./types";
import { ProfileCard } from "./ProfileCard";
import { AppearanceCard } from "./AppearanceCard";
import { CoachAiCard } from "./CoachAiCard";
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
  aiVerification,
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
      <CoachAiCard
        orKey={orKey}
        orModel={orModel}
        primaryProvider={primaryProvider}
        aiVerification={aiVerification}
        settings={settings}
        browserAi={browserAi}
        onSetOrKey={onSetOrKey}
        onSetOrModel={onSetOrModel}
        onSetPrimaryProvider={onSetPrimaryProvider}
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
