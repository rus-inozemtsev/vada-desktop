/**
 * Generates the icons of the app from the "Vada" ornament.
 *
 * - draws the app icon with three waves and the tray icon with one wave
 * - converts both pictures to the formats that Tauri needs
 *
 * @see https://v2.tauri.app/develop/icons/
 * @see https://bun.sh/docs/runtime/shell
 * @see https://bun.sh/docs/runtime/file-io
 */
import { $ } from "bun";

const ICONS_DIR = "src-tauri/icons";

/** Row of the cross in each column of the app icon wave. */
const APP_WAVE = [0, 1, 2, 1, 0, 1, 2, 1, 0];

/** Row of the cross in each column of the tray icon wave. */
const TRAY_WAVE = [0, 1, 2, 1, 0, 1, 2];

/** Position, size and line width of a drawing made of crosses. */
interface Stitch {
  left: number;
  top: number;
  step: number;
  size: number;
}

/**
 * Builds the path of a wave made of crosses.
 *
 * - places one cross in each column on the row given by the wave
 * - returns the path data of all crosses
 */
function drawWave(wave: number[], { left, top, step, size }: Stitch): string {
  return wave
    .map((row, column) => {
      const x = left + column * step;
      const y = top + row * step;
      return `M${x} ${y}l${size} ${size}m0 ${-size}l${-size} ${size}`;
    })
    .join("");
}

const appWaves = [0, 3, 6]
  .map((row) =>
    drawWave(APP_WAVE, { left: 188, top: 188 + row * 75, step: 75, size: 48 }),
  )
  .join("");
const appIcon = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024"><rect x="100" y="100" width="824" height="824" rx="185" fill="#74d4ff"/><path d="${appWaves}" stroke="#052f4a" stroke-width="22" stroke-linecap="round" fill="none"/></svg>`;

const trayWave = drawWave(TRAY_WAVE, { left: 3, top: 14, step: 6, size: 4 });
const trayIcon = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 44 44"><path d="${trayWave}" stroke="#000" stroke-width="2" stroke-linecap="round" fill="none"/></svg>`;

await Bun.write(`${ICONS_DIR}/icon.svg`, appIcon);
await Bun.write(`${ICONS_DIR}/tray.svg`, trayIcon);
await $`bun tauri icon ${ICONS_DIR}/icon.svg --output ${ICONS_DIR}`;
await $`bun tauri icon ${ICONS_DIR}/tray.svg --output ${ICONS_DIR} --png 44`;
await $`mv ${ICONS_DIR}/44x44.png ${ICONS_DIR}/tray.png`;
await $`rm -rf ${ICONS_DIR}/android ${ICONS_DIR}/ios`;
