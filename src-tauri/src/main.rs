//! @see https://github.com/rus-inozemtsev/plotno-desktop
//! @see https://github.com/rus-inozemtsev/plotno-updater#other-restarts
//! @see https://v2.tauri.app/plugin/autostart/
//! @see https://v2.tauri.app/plugin/window-state/
//! @see https://docs.rs/tauri/latest/tauri/enum.RunEvent.html
//! @see https://ss64.com/mac/open.html

mod account;
mod browser;
mod browsers;
mod clipboard;
mod config;
mod error;
mod keyboard;
mod library;
mod menu;
mod messages;
mod profile;
mod shortcut;
mod sync;
mod tray;
mod window;

use std::{
    process::{self, Command},
    sync::Mutex,
    thread,
};

use plotno_desktop::{installer, shortcuts};
use plotno_updater::relaunch::open_after_exit;
use tauri::{AppHandle, Manager, RunEvent};
use tauri_plugin_autostart::MacosLauncher;
use tauri_plugin_window_state::StateFlags;

use crate::{
    account::ACCOUNT,
    error::SaveError,
    library::{ChangeError, Saved},
    messages::TEXTS,
};

/// Argument with which the system starts the app at login.
const LOGIN_ARGUMENT: &str = "--login";

/// Name of the file with the bookmarks.
const LIBRARY_FILE: &str = "bookmarks.json";

/// Name of the file with the name and the email of the user.
const PROFILE_FILE: &str = "profile.json";

/// Settings of the updates.
const UPDATES: plotno_updater::Options = plotno_updater::Options {
    windows: &[window::LABEL],
    language: || TEXTS.language,
    show_window: window::show,
    website: None,
};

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
/// - adds it to the bookmarks on this computer
/// - starts an exchange with the service
fn save_page(app: &AppHandle) {
    run(app, || {
        let page = {
            let Ok(_guard) = READING.try_lock() else {
                return Ok(None);
            };
            browser::read_page()?
        };
        let saved = library::lock()
            .add_bookmark(&page.url, &page.title, None)
            .map_err(|error| match error {
                ChangeError::InvalidUrl => SaveError::NoPage,
                ChangeError::NotWritten(error) => error,
                error => SaveError::Failed(format!("{error:?}")),
            })?;
        sync::request();
        Ok(Some(match saved {
            Saved::Added => TEXTS.saved,
            Saved::Existing => TEXTS.already_saved,
        }))
    });
}

/// Opens an address in the default browser and shows a failure in the menu bar.
fn open_page(app: &AppHandle, url: String) {
    run(app, move || open_url(&url).map(|_| None));
}

/// Opens the documentation in the language of the user.
fn open_docs(app: &AppHandle) {
    open_page(app, TEXTS.docs_url.into());
}

/// Signs the user out, or in if the user is signed out.
fn toggle_account(app: &AppHandle) {
    run(app, || {
        if account::is_signed_in() {
            account::sign_out().map(|_| Some(TEXTS.signed_out))
        } else {
            ACCOUNT.sign_in(TEXTS.language, open_url)?;
            sync::request();
            Ok(Some(TEXTS.signed_in))
        }
    });
}

fn main() {
    plotno_updater::attach(tauri::Builder::default(), UPDATES)
        .plugin(tauri_plugin_autostart::init(
            MacosLauncher::LaunchAgent,
            Some(vec![LOGIN_ARGUMENT]),
        ))
        .plugin(
            tauri_plugin_window_state::Builder::new()
                .with_state_flags(StateFlags::SIZE | StateFlags::POSITION | StateFlags::MAXIMIZED)
                .build(),
        )
        .invoke_handler(tauri::generate_handler![
            window::get_state,
            window::set_shortcut,
            window::set_launch_at_login,
            window::run_action,
            window::get_contents,
            window::change_contents,
            window::hold_change,
            window::delete_data,
            window::open_bookmark,
            window::get_browsers,
            window::open_in_browser,
        ])
        .setup(|app| {
            let app = app.handle();
            if installer::move_to_applications(app, TEXTS.language, open_after_exit) {
                process::exit(0);
            }
            library::open(app.path().app_data_dir()?.join(LIBRARY_FILE))
                .map_err(|error| format!("{error:?}"))?;
            profile::open(app.path().app_data_dir()?.join(PROFILE_FILE))
                .map_err(|error| format!("{error:?}"))?;
            shortcuts::start(app, &shortcut::OPTIONS)?;
            menu::create(app)?;
            tray::create(app)?;
            sync::start(app);
            if !std::env::args().any(|argument| argument == LOGIN_ARGUMENT) {
                window::show(app);
                installer::offer_removal(app, TEXTS.language);
            }
            Ok(())
        })
        .build(tauri::generate_context!())
        .expect("error while building tauri application")
        .run(|app, event| match event {
            RunEvent::Exit => window::apply_held_change(),
            RunEvent::Reopen { .. } => window::show(app),
            RunEvent::ExitRequested {
                api, code: None, ..
            } => api.prevent_exit(),
            _ => {}
        });
}
