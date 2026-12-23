# Vada for Mac

A menu bar app that saves the page open in the browser to the bookmarks of [Vada](https://github.com/rus-inozemtsev/vada). It is built with [Tauri](https://v2.tauri.app) and lives in the menu bar: the bookmarks open at <https://vada.plotno.by>.

## Use

Press `⌃⌥⌘L` in a browser. The first time, the app opens the sign-in page and saves the page after you sign in.

Open the app again, or choose Settings in its menu, to see the window with these settings:

- the shortcut: a letter or a digit with at least two modifier keys
- the launch at login

The window works without a mouse: `Tab` moves between the controls, `Space` presses them and `Esc` closes the window.

The app looks for new versions in the background and offers to install them.

| Browser                                                  | How the app reads the page                         | Permission    |
| -------------------------------------------------------- | -------------------------------------------------- | ------------- |
| Safari, Chrome, Edge, Brave, Arc, Opera, Vivaldi, Yandex | AppleScript                                        | Automation    |
| Firefox and others                                       | Presses `⌘L` and `⌘C`, then restores the clipboard | Accessibility |

macOS asks for a permission the first time it is needed. You can change it later in System Settings, Privacy & Security.

The app signs in through the system browser with OAuth and PKCE. The refresh token is in the keychain.

## Development

```bash
bun install
bun tauri dev
```

`VADA_URL` and `VADA_AUTH_URL` set other addresses of the services when the app is built.

`bun icons` generates the icons from the ornament in `scripts/icons.ts`.

## Checks

`bun install` sets up a pre-commit hook that checks the scripts with the tools of Bun and the format of the Rust code. Run the same checks by hand:

```bash
bun run check
```

Run in `src-tauri`:

```bash
cargo clippy --all-targets -- -D warnings && cargo test
```

## Release

The release uses the Developer ID certificate in the login keychain and the variables `APPLE_SIGNING_IDENTITY`, `APPLE_API_ISSUER`, `APPLE_API_KEY`, `APPLE_API_KEY_PATH`, `TAURI_SIGNING_PRIVATE_KEY` and `TAURI_SIGNING_PRIVATE_KEY_PASSWORD` from `~/.tauri/vada-desktop.env`. The last two sign the updates. Installed apps accept only updates with this key, so keep a copy of it.

1. Change `version` in `package.json` and in `src-tauri/Cargo.toml` and commit it.
2. Run `bun release:build`. It builds, signs and notarizes the app.
3. Run `bun release:publish`. It creates the release on GitHub, and installed apps find it there.
