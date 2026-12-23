//! @see https://v2.tauri.app/plugin/autostart/
//! @see https://docs.rs/tauri/latest/tauri/enum.RunEvent.html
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
mod messages;
mod shortcut;
mod tray;
mod updates;
mod window;

use std::{process::Command, sync::Mutex, thread};

use tauri::{ActivationPolicy, AppHandle, RunEvent};
use tauri_plugin_autostart::MacosLauncher;

use crate::{bookmarks::Saved, error::SaveError, messages::TEXTS};

/// Argument with which the system starts the app at login.
const LOGIN_ARGUMENT: &str = "--login";

/// Lock that is held while a page is being read.
static READING: Mutex<()> = Mutex::new(());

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
/// - updates the menu and the window
/// - shows the message of the action or the reason of the failure
fn run(
    app: &AppHandle,
    action: impl FnOnce() -> Result<Option<&'static str>, SaveError> + Send + 'static,
) {
    let app = app.clone();
    thread::spawn(move || {
        let result = action();
        tray::refresh(&app);
        window::refresh(&app);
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
            Saved::Added => TEXTS.saved,
            Saved::Existing => TEXTS.already_saved,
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
            account::sign_out().map(|_| Some(TEXTS.signed_out))
        } else {
            account::sign_in(open_url).map(|_| Some(TEXTS.signed_in))
        }
    });
}

/// Installs a new version if there is one.
fn install_update(app: &AppHandle) {
    let updated = app.clone();
    run(app, move || updates::install(&updated));
}

fn main() {
    tauri::Builder::default()
        .plugin(tauri_plugin_global_shortcut::Builder::new().build())
        .plugin(tauri_plugin_updater::Builder::new().build())
        .plugin(tauri_plugin_autostart::init(
            MacosLauncher::LaunchAgent,
            Some(vec![LOGIN_ARGUMENT]),
        ))
        .invoke_handler(tauri::generate_handler![
            window::get_state,
            window::set_shortcut,
            window::set_launch_at_login,
            window::run_action
        ])
        .setup(|app| {
            app.set_activation_policy(ActivationPolicy::Accessory);
            let app = app.handle();
            shortcut::start(app);
            tray::create(app)?;
            updates::watch(app);
            if !std::env::args().any(|argument| argument == LOGIN_ARGUMENT) {
                window::show(app);
            }
            Ok(())
        })
        .build(tauri::generate_context!())
        .expect("error while building tauri application")
        .run(|app, event| match event {
            RunEvent::Reopen { .. } => window::show(app),
            RunEvent::ExitRequested {
                api, code: None, ..
            } => api.prevent_exit(),
            _ => {}
        });
}
