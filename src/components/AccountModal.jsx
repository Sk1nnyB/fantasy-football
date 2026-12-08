import { useState } from "react";
import { LogOut, Moon } from "lucide-react";
import Modal from "./Modal";

export default function AccountModal({
  open,
  onClose,
  displayName,
  clubName,
  onSave,
  onLogout,
  theme,
  onThemeChange,
}) {
  return (
    <Modal open={open} title="Account settings" onClose={onClose}>
      {/* Mounted only while open, so the fields start from the saved values each time. */}
      <ProfileForm
        displayName={displayName}
        clubName={clubName}
        onSave={onSave}
        onClose={onClose}
      />

      <div className="account-divider" />

      <label className="account-toggle">
        <Moon size={16} />
        <span className="account-toggle-copy">
          <strong>Dark mode</strong>
          <small>Saved on this device</small>
        </span>
        <input
          type="checkbox"
          role="switch"
          checked={theme === "dark"}
          onChange={(event) => onThemeChange(event.target.checked ? "dark" : "light")}
        />
        <span className="account-switch" aria-hidden="true" />
      </label>

      <div className="account-divider" />

      <button
        type="button"
        className="account-logout"
        onClick={() => {
          onClose();
          onLogout();
        }}
      >
        <LogOut size={16} />
        <span>Log out</span>
      </button>
    </Modal>
  );
}

function ProfileForm({ displayName, clubName, onSave, onClose }) {
  const [name, setName] = useState(displayName);
  const [club, setClub] = useState(clubName);
  const [saving, setSaving] = useState(false);

  const dirty = name.trim() !== displayName || club.trim() !== clubName;

  const handleSave = async (event) => {
    event.preventDefault();
    if (!name.trim() || saving) return;
    setSaving(true);
    try {
      await onSave({ name: name.trim(), club: club.trim() });
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <form className="account-form" onSubmit={handleSave}>
      <label className="account-field">
        <span className="account-label">Display name</span>
        <input
          type="text"
          value={name}
          onChange={(event) => setName(event.target.value)}
          placeholder="Your name"
          maxLength={40}
          required
        />
      </label>

      <label className="account-field">
        <span className="account-label">Team name</span>
        <input
          type="text"
          value={club}
          onChange={(event) => setClub(event.target.value)}
          placeholder="Sunday League FC"
          maxLength={40}
        />
        <span className="account-hint">Shown on the league table</span>
      </label>

      <button
        type="submit"
        className="button-primary account-save"
        disabled={!dirty || !name.trim() || saving}
      >
        {saving ? "Saving..." : "Save changes"}
      </button>
    </form>
  );
}
