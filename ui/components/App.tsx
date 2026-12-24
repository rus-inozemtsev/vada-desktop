/**
 * @see https://v2.tauri.app/develop/calling-frontend/
 * @see https://react.dev/reference/react/useEffectEvent
 * @see https://v2.tauri.app/reference/javascript/api/namespacewindow/#isfullscreen
 */
import { listen } from "@tauri-apps/api/event";
import { getCurrentWindow } from "@tauri-apps/api/window";
import { useEffect, useEffectEvent, useState } from "react";
import { Manager } from "@/components/Manager";
import { SettingsDialog } from "@/components/SettingsDialog";
import { runAction } from "@/lib/actions";
import { appMessages } from "@/lib/app-messages";
import { loadLibrary } from "@/lib/library";
import { getState, type State } from "@/lib/native";

/** Hash of the page address that opens the settings. */
const SETTINGS_HASH = "#settings";

/** Opens the settings if no other window is open. */
function openSettings(): void {
  if (!document.querySelector("dialog[open]")) {
    runAction("openSettings");
  }
}

/** Window with the bookmarks and the settings. */
export function App({ initialState }: { initialState: State }) {
  const [state, setState] = useState(initialState);
  const texts = appMessages(state.language);

  const refresh = async () => {
    const [next] = await Promise.all([getState(), loadLibrary()]);
    setState(next);
  };

  const handleChange = useEffectEvent(() => void refresh());

  useEffect(() => {
    if (window.location.hash === SETTINGS_HASH) {
      openSettings();
    }
    const listeners = [
      listen("state-changed", () => handleChange()),
      listen("settings-requested", () => openSettings()),
    ];
    const openByKey = (event: KeyboardEvent) => {
      if (event.metaKey && event.code === "Comma") {
        event.preventDefault();
        openSettings();
      }
    };
    document.addEventListener("keydown", openByKey);
    return () => {
      document.removeEventListener("keydown", openByKey);
      for (const listener of listeners) {
        void listener.then((stop) => stop());
      }
    };
  }, []);

  useEffect(() => {
    const { dataset } = document.documentElement;
    const showFocus = () => {
      if (document.hasFocus()) {
        delete dataset.window;
      } else {
        dataset.window = "inactive";
      }
    };
    const showSize = async () => {
      if (await getCurrentWindow().isFullscreen()) {
        dataset.fullscreen = "";
      } else {
        delete dataset.fullscreen;
      }
    };
    const resize = () => void showSize();
    showFocus();
    resize();
    window.addEventListener("focus", showFocus);
    window.addEventListener("blur", showFocus);
    window.addEventListener("resize", resize);
    return () => {
      window.removeEventListener("focus", showFocus);
      window.removeEventListener("blur", showFocus);
      window.removeEventListener("resize", resize);
    };
  }, []);

  return (
    <>
      <Manager state={state} texts={texts} />
      <SettingsDialog state={state} texts={texts} onChange={refresh} />
    </>
  );
}
