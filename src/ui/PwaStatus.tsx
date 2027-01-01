// src/ui/PwaStatus.tsx
import { useEffect, useState } from "react";
import { useRegisterSW } from "virtual:pwa-register/react";

interface BeforeInstallPromptEvent extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
}

export function PwaStatus() {
  const [installEvent, setInstallEvent] = useState<BeforeInstallPromptEvent | null>(null);
  const [installed, setInstalled] = useState(false);

  const {
    needRefresh: [needRefresh],
    updateServiceWorker,
  } = useRegisterSW({
    onRegisteredSW(_swUrl, registration) {
      // periodic check (once per hour) when hosted
      if (registration) {
        setInterval(
          () => {
            void registration.update();
          },
          60 * 60 * 1000,
        );
      }
    },
  });

  useEffect(() => {
    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      setInstallEvent(e as BeforeInstallPromptEvent);
    };
    const onInstalled = () => {
      setInstalled(true);
      setInstallEvent(null);
    };
    window.addEventListener("beforeinstallprompt", onBeforeInstall);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onBeforeInstall);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  const canInstall = !!installEvent && !installed;

  if (!canInstall && !needRefresh) return null;

  return (
    <div className="pwa-status" aria-live="polite">
      {needRefresh && (
        <div className="pwa-banner" role="status">
          <span>Update available.</span>
          <div className="pwa-banner-actions">
            <button
              type="button"
              className="btn btn-primary btn-small"
              onClick={() => void updateServiceWorker(true)}
            >
              Refresh
            </button>
          </div>
        </div>
      )}
      {canInstall && (
        <button
          type="button"
          className="btn btn-secondary btn-small pwa-install-btn"
          onClick={async () => {
            const ev = installEvent;
            if (!ev) return;
            await ev.prompt();
            const choice = await ev.userChoice;
            if (choice.outcome === "accepted") {
              setInstallEvent(null);
            }
          }}
        >
          Install app
        </button>
      )}
    </div>
  );
}
