/**
 * @see https://react.dev/reference/react-dom/client/createRoot
 */
import { createRoot } from "react-dom/client";
import { App } from "@/components/App";
import { getContents, getState } from "@/lib/native";

const [state, contents] = await Promise.all([getState(), getContents()]);
document.documentElement.lang = state.language;

const root = document.querySelector("#root");
if (!root) {
  throw new Error("Element #root is missing");
}
createRoot(root).render(
  <App initialState={state} initialContents={contents} />,
);
