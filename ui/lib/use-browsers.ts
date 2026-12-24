/**
 * @see https://react.dev/reference/react/useEffect
 */
import { useEffect, useState } from "react";
import { type Browser, getBrowsers } from "@/lib/native";

/** Returns the installed browsers and updates them when the window gets the focus. */
export function useBrowsers(): Browser[] {
  const [browsers, setBrowsers] = useState<Browser[]>([]);

  useEffect(() => {
    const load = async () => {
      setBrowsers(await getBrowsers());
    };
    const listener = () => void load();
    listener();
    window.addEventListener("focus", listener);
    return () => window.removeEventListener("focus", listener);
  }, []);

  return browsers;
}
