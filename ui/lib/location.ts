/**
 * Open section of the window. It takes the place of the addresses of the website.
 */
import { createStore } from "@/lib/store";
import type { Section } from "@/lib/types";

const section = createStore<Section>("all");

/** Returns the open section. */
export const currentSection = section.get;

/** Remembers the open section. */
export const writeSection = section.set;

/** Calls the listener when another section opens. */
export const subscribeToSection = section.subscribe;
