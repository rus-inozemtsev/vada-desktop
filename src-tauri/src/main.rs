//! @see https://v2.tauri.app/plugin/global-shortcut/
//! @see https://docs.rs/tauri/latest/tauri/struct.App.html#method.set_activation_policy
//! @see https://ss64.com/mac/open.html

mod account;
mod bookmarks;
mod browser;
mod callback;
mod clipboard;
mod config;
mod error;
mod http;
mod keyboard;
mod keychain;
mod tray;

use std::{process::Command, sync::Mutex, thread};

use tauri::{ActivationPolicy, AppHandle};
use tauri_plugin_global_shortcut::{
    Builder, Code, GlobalShortcutExt, Modifiers, Shortcut, ShortcutState,
};

use crate::{bookmarks::Saved, error::SaveError};

/// Lock that is held while a page is being read.
static READING: Mutex<()> = Mutex::new(());

/// Returns the global shortcut that saves the page.
fn get_shortcut() -> Shortcut {
    Shortcut::new(
        Some(Modifiers::CONTROL | Modifiers::ALT | Modifiers::SUPER),
        Code::KeyD,
    )
}

/// Opens an address in the default browser.
fn open_url(url: &str) -> Result<(), SaveError> {
    let status = Command::new("/usr/bin/open")
        .arg(url)
        .status()
        .map_err(SaveError::other)?;
    if status.success() {
        Ok(())
    } else {
        Err(SaveError::other("the browser did not open"))
    }
}

/// Runs an action on a background thread and shows its result in the menu bar.
///
/// - runs the action
/// - updates the account item of the menu
/// - shows the message of the action or the reason of the failure
fn run(
    app: &AppHandle,
    action: impl FnOnce() -> Result<Option<&'static str>, SaveError> + Send + 'static,
) {
    let app = app.clone();
    thread::spawn(move || {
        let result = action();
        tray::refresh_account(&app);
        match result {
            Ok(Some(message)) => tray::show_message(&app, message),
            Ok(None) => {}
            Err(error) => {
                if let SaveError::Failed(details) = &error {
                    eprintln!("The action failed: {details}");
                }
                tray::show_message(&app, &error.to_string());
            }
        }
    });
}

/// Saves the page that is open in the active browser.
///
/// - does nothing if a page is already being read
/// - reads the page
/// - sends it to the service, after a sign-in if the user is signed out
fn save_page(app: &AppHandle) {
    run(app, || {
        let page = {
            let Ok(_guard) = READING.try_lock() else {
                return Ok(None);
            };
            browser::read_page()?
        };
        let saved = match bookmarks::save(&page) {
            Err(SaveError::SignedOut) => {
                account::sign_in(open_url)?;
                bookmarks::save(&page)
            }
            result => result,
        }?;
        Ok(Some(match saved {
            Saved::Added => "Saved",
            Saved::Existing => "Already saved",
        }))
    });
}

/// Opens the website with the bookmarks.
fn open_bookmarks(app: &AppHandle) {
    run(app, || open_url(config::VADA_URL).map(|_| None));
}

/// Signs the user out, or in if the user is signed out.
fn toggle_account(app: &AppHandle) {
    run(app, || {
        if account::is_signed_in() {
            account::sign_out().map(|_| Some("Signed out"))
        } else {
            account::sign_in(open_url).map(|_| Some("Signed in"))
        }
    });
}

fn main() {
    tauri::Builder::default()
        .plugin(Builder::new().build())
        .setup(|app| {
            app.set_activation_policy(ActivationPolicy::Accessory);
            tray::create(app.handle())?;
            let shortcut = get_shortcut();
            let registration =
                app.global_shortcut()
                    .on_shortcut(shortcut, |app, _shortcut, event| {
                        if event.state() == ShortcutState::Pressed {
                            save_page(app);
                        }
                    });
            if let Err(error) = registration {
                eprintln!("Global shortcut {shortcut} is not available: {error}");
            }
            Ok(())
        })
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
