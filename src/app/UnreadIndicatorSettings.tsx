import { SettingsGroup } from "../shared/design-system/ui/SettingsGroup";
import { InlineHeader } from "../shared/design-system/ui/Header";
import { ToastNotice } from "../shared/design-system/ui/Toast";
import { useSyncExternalStore } from "react";
import type { UnreadIndicator } from "../features/notifications/indicator";
import { Button } from "../shared/design-system/ui/Button";
import { usePermissionCheck } from "./usePermissionCheck";

export function UnreadIndicatorSettings({
  indicator,
  active = true,
}: {
  indicator: UnreadIndicator;
  active?: boolean;
}) {
  const state = useSyncExternalStore(indicator.subscribe, indicator.snapshot);
  const [checking, checkPermission] = usePermissionCheck(indicator.refresh);
  if (!indicator.available) return null;
  // Windows needs no permission, so it has nothing to request or re-check.
  const surface = indicator.taskbar ? "taskbar" : "Dock";
  const title = indicator.taskbar ? "Taskbar" : "Dock";
  return (
    <div className="space-y-3">
      <InlineHeader title={`${title} unread badge`} />
      <SettingsGroup layout="form">
        <p className="text-body-sm text-subtle">
          {state.permission === "unavailable"
            ? "Dock badges require a bundled macOS app and aren’t available from the development server."
            : "Shows a dot for unread activity in the selected community. It doesn’t show a message count."}
        </p>
        {state.permission !== "unavailable" && (
          <p role="status" className="text-body-sm text-muted">
            {state.requesting
              ? "Waiting for system permission…"
              : {
                  default:
                    "Allow notifications and badges to show the unread dot.",
                  setup: "Set up Dock badges to show the unread dot.",
                  enabled: `Buzz can show ${surface} badges.`,
                  disabled:
                    "Dock badges are off. Turn them on in macOS System Settings.",
                  denied:
                    "Notifications are off. Turn them on in macOS System Settings.",
                }[state.permission]}
          </p>
        )}
        {state.permission !== "unavailable" && (
          <div className="flex flex-wrap gap-2">
            {(state.permission === "default" ||
              state.permission === "setup") && (
              <Button
                type="button"
                disabled={state.requesting}
                onClick={() => void indicator.request()}
              >
                {state.permission === "setup"
                  ? "Set up Dock badges"
                  : "Allow notifications and badges"}
              </Button>
            )}
            {!indicator.taskbar && (
              <Button
                type="button"
                disabled={state.requesting}
                loading={checking}
                onClick={checkPermission}
              >
                Check Dock permission
              </Button>
            )}
          </div>
        )}
      </SettingsGroup>
      {active && state.error && (
        <ToastNotice
          title={`${title} badge unavailable`}
          description={state.error}
        />
      )}
    </div>
  );
}
