# Vada for Mac

A bookmark manager that saves the page open in the browser with a shortcut. It works offline and without an account. With an account of [Vada](https://github.com/rus-inozemtsev/vada) the same bookmarks are on all devices and at <https://vada.plotno.by>. A bookmark opens in the default browser or in any other installed one. It is built with [Tauri](https://v2.tauri.app) and lives in the Dock and in the menu bar.

## Use

Press `⌃⌥⌘L` in a browser. The page is in your bookmarks at once.

Open the app again, or choose Open bookmarks in its menu, to see the window with the folders, the search and the bookmarks. `?` shows the keys of the window: every action has one. `⌘,` opens the settings:

- the account
- the shortcut: a letter or a digit with at least two modifier keys
- the theme: dark, light, or the one of the system
- the launch at login

[plotno-updater](https://github.com/rus-inozemtsev/plotno-updater) looks for new versions in the background and offers to install them. `⌘U` installs a new version and `⌥⌘U` hides the offer.

| Browser                                                  | How the app reads the page                         | Permission    |
| -------------------------------------------------------- | -------------------------------------------------- | ------------- |
| Safari, Chrome, Edge, Brave, Arc, Opera, Vivaldi, Yandex | AppleScript                                        | Automation    |
| Firefox and others                                       | Presses `⌘L` and `⌘C`, then restores the clipboard | Accessibility |

macOS asks for a permission the first time it is needed. You can change it later in System Settings, Privacy & Security.

The app signs in through the system browser with OAuth and PKCE. The refresh token is in the keychain. The sign-in, the global shortcut and the installation come from [plotno-desktop](https://github.com/rus-inozemtsev/plotno-desktop), which all apps share.

## Data

The bookmarks are in `~/Library/Application Support/by.plotno.vada/bookmarks.json`. The app never needs the network to read or change them.

After a sign-in the app exchanges changes with the service: at launch, after each change, when the window gets the focus and at a regular interval. The first exchange adds the local bookmarks to the account without duplicates. After a sign-out the bookmarks stay on the computer.

## Development

The interface is shared with the website, so keep the repository [vada](https://github.com/rus-inozemtsev/vada) in the neighboring folder and run `bun install` in `vada/web`. A release takes only the published version of it. `scripts/build-ui.ts` takes the components and the rules from `vada/web`. A file in `ui` takes the place of the file with the same path there:

| File                | Difference from the website                           |
| ------------------- | ----------------------------------------------------- |
| `lib/library.ts`    | The bookmarks come from the app, not from IndexedDB   |
| `lib/operations.ts` | The app applies the changes                           |
| `lib/removal.ts`    | A deletion waits until the user can no longer undo it |
| `lib/location.ts`   | The open section is in the memory, not in the address |

```bash
bun install
bun tauri dev
```

`VADA_URL` and `VADA_AUTH_URL` set other addresses of the services when the app is built.

`bun icons` generates the icons from the ornament in `scripts/icons.ts`.

## Checks

`bun install` sets up a pre-commit hook that checks the scripts with the tools of Bun and the format of the Rust code. Run the same checks by hand:

```bash
bun run check && bun run test
```

Run in `src-tauri`:

```bash
cargo clippy --all-targets -- -D warnings && cargo test
```

## License

[PolyForm Strict License 1.0.0](LICENSE) with [additional permissions](ADDITIONAL-PERMISSIONS.md).

## Release

The release uses the Developer ID certificate in the login keychain and the variables `APPLE_SIGNING_IDENTITY`, `APPLE_API_ISSUER`, `APPLE_API_KEY`, `APPLE_API_KEY_PATH`, `TAURI_SIGNING_PRIVATE_KEY` and `TAURI_SIGNING_PRIVATE_KEY_PASSWORD` from `~/.tauri/vada-desktop.env`. The last two sign the updates. Installed apps accept only updates with this key, so keep a copy of it.

1. Change `version` in `package.json` and in `src-tauri/Cargo.toml` and commit it.
2. Run `bun release:build`. It builds, signs and notarizes the app.
3. Run `bun release:publish`. It creates the release on GitHub, and installed apps find it there.
