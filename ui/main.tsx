/**
 * @see https://react.dev/reference/react-dom/client/createRoot
 */
import { createRoot } from "react-dom/client";
import { App } from "@/components/App";
import { loadLibrary } from "@/lib/library";
import { getState } from "@/lib/native";
import { restoreSidebar } from "@/lib/sidebar";
import { startTheme } from "@/lib/window-theme";

startTheme();
restoreSidebar();

const [state] = await Promise.all([getState(), loadLibrary()]);
document.documentElement.lang = state.language;

const root = document.querySelector("#root");
if (!root) {
  throw new Error("Element #root is missing");
}
createRoot(root).render(<App initialState={state} />);
