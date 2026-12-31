import { Icon } from "../Icon";
import { useTheme } from "../../useTheme";
import type { ThemeMode } from "../../theme";

const OPTIONS: {
  mode: ThemeMode;
  label: string;
  icon: "sun" | "moon" | "sun-horizon" | "monitor";
  title: string;
}[] = [
  { mode: "light", label: "Light", icon: "sun", title: "Light" },
  { mode: "dark", label: "Dark", icon: "moon", title: "Dark" },
  { mode: "auto", label: "Auto", icon: "sun-horizon", title: "Auto (sunrise/sunset)" },
  { mode: "system", label: "System", icon: "monitor", title: "System (device setting)" },
];

export function AppearanceCard() {
  const { mode, setMode } = useTheme();

  return (
    <div className="card settings-card">
      <h3>Appearance</h3>
      <p className="muted small">Choose how Family Money Manager looks.</p>
      <div className="theme-segment" role="radiogroup" aria-label="Theme mode">
        {OPTIONS.map((opt) => {
          const active = mode === opt.mode;
          return (
            <button
              key={opt.mode}
              type="button"
              role="radio"
              aria-checked={active}
              aria-label={opt.title}
              title={opt.title}
              className={active ? "theme-segment-btn active" : "theme-segment-btn"}
              onClick={() => void setMode(opt.mode)}
            >
              <Icon name={opt.icon} size={18} />
              <span className="theme-segment-label">{opt.label}</span>
            </button>
          );
        })}
      </div>
      <p className="muted small theme-mode-note">
        {mode === "auto"
          ? "Auto follows sunrise and sunset. If location is unavailable, it uses 7:00 PM to 7:00 AM."
          : mode === "system"
            ? "System follows your device appearance setting."
            : `Using ${mode} mode.`}
      </p>
    </div>
  );
}
