import { useState } from "react";
import type { Profile } from "../../../core/types";

export function ProfileCard({
  profile,
  onRename,
}: {
  profile: Profile;
  onRename: (name: string) => void;
}) {
  const [name, setName] = useState(profile.name);
  const [nameMsg, setNameMsg] = useState<string | null>(null);

  const handleNameSave = () => {
    if (!name.trim()) {
      setNameMsg("Name cannot be empty.");
      return;
    }
    onRename(name.trim());
    setNameMsg("Name updated.");
  };

  return (
    <section className="card">
      <h3>Profile</h3>
      <div className="field">
        <label htmlFor="profile-name">Your name</label>
        <input
          id="profile-name"
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
      </div>
      <button className="btn btn-primary" onClick={handleNameSave}>
        Save name
      </button>
      {nameMsg && <p className="form-msg">{nameMsg}</p>}
    </section>
  );
}
