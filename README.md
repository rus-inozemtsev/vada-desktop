# Vada for Mac

A menu bar app that saves the page open in the browser to the bookmarks of [Vada](https://github.com/rus-inozemtsev/vada). It is built with [Tauri](https://v2.tauri.app) and has no windows: the bookmarks open at <https://vada.plotno.by>.

## Use

Press `⌃⌥⌘D` in a browser. The first time, the app opens the sign-in page and saves the page after you sign in.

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

The release uses the Developer ID certificate in the login keychain and the variables `APPLE_SIGNING_IDENTITY`, `APPLE_API_ISSUER`, `APPLE_API_KEY` and `APPLE_API_KEY_PATH` from `~/.tauri/sontsa-desktop.env`.

1. Change `version` in `package.json` and commit it.
2. Run `bun release:build`. It builds, signs and notarizes the app.
3. Run `bun release:publish`. It creates the release on GitHub.
