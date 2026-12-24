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
import { messages } from "@/lib/messages";
import { type Contents, getContents, getState, type State } from "@/lib/native";

/** Hash of the page address that opens the settings. */
const SETTINGS_HASH = "#settings";

/** Properties of the window. */
interface AppProps {
  initialState: State;
  initialContents: Contents;
}

/** Window with the bookmarks and the settings. */
export function App({ initialState, initialContents }: AppProps) {
  const [state, setState] = useState(initialState);
  const [contents, setContents] = useState(initialContents);
  const [isSettingsOpen, setIsSettingsOpen] = useState(
    window.location.hash === SETTINGS_HASH,
  );
  const texts = messages[state.language];

  const refresh = async () => {
    const [nextState, nextContents] = await Promise.all([
      getState(),
      getContents(),
    ]);
    setState(nextState);
    setContents(nextContents);
  };

  const handleChange = useEffectEvent(() => void refresh());
  const openSettings = useEffectEvent(() => {
    if (!document.querySelector("dialog[open]")) {
      setIsSettingsOpen(true);
    }
  });

  useEffect(() => {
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
      <Manager
        contents={contents}
        state={state}
        texts={texts}
        onChange={refresh}
        onOpenSettings={() => setIsSettingsOpen(true)}
      />
      {isSettingsOpen && (
        <SettingsDialog
          state={state}
          texts={texts}
          onChange={refresh}
          onClose={() => setIsSettingsOpen(false)}
        />
      )}
    </>
  );
}
