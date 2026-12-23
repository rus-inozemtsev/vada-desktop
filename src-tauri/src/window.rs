//! @see https://v2.tauri.app/develop/calling-rust/
//! @see https://docs.rs/tauri/latest/tauri/webview/struct.WebviewWindowBuilder.html
//! @see https://v2.tauri.app/plugin/autostart/

use serde::Serialize;
use tauri::{AppHandle, Emitter, Manager, WebviewUrl, WebviewWindowBuilder};
use tauri_plugin_autostart::ManagerExt;

use crate::{
    account, install_update, messages::TEXTS, messages::Texts, open_bookmarks, shortcut,
    toggle_account, updates,
};

/// Label of the settings window.
const LABEL: &str = "main";

/// Event about a change of the state.
const STATE_EVENT: &str = "state-changed";

/// Size of the window in logical pixels.
const SIZE: (f64, f64) = (440.0, 560.0);

/// Data that the window shows.
#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct State {
    texts: &'static Texts,
    shortcut: String,
    is_signed_in: bool,
    is_launched_at_login: bool,
    has_update: bool,
    version: String,
}

/// Opens the window or brings it to the front.
pub fn show(app: &AppHandle) {
    let result = match app.get_webview_window(LABEL) {
        Some(window) => window.show().and_then(|_| window.set_focus()),
        None => WebviewWindowBuilder::new(app, LABEL, WebviewUrl::default())
            .title("Vada")
            .inner_size(SIZE.0, SIZE.1)
            .resizable(false)
            .maximizable(false)
            .center()
            .build()
            .and_then(|window| window.set_focus()),
    };
    if let Err(error) = result {
        eprintln!("Failed to open the window: {error}");
    }
}

/// Closes the window.
fn close(app: &AppHandle) {
    if let Some(Err(error)) = app.get_webview_window(LABEL).map(|window| window.close()) {
        eprintln!("Failed to close the window: {error}");
    }
}

/// Tells the window to load the state again.
pub fn refresh(app: &AppHandle) {
    if let Err(error) = app.emit(STATE_EVENT, ()) {
        eprintln!("Failed to update the window: {error}");
    }
}

/// Returns the data for the window.
#[tauri::command(async)]
pub fn get_state(app: AppHandle) -> State {
    State {
        texts: *TEXTS,
        shortcut: shortcut::current_label(&app),
        is_signed_in: account::is_signed_in(),
        is_launched_at_login: app.autolaunch().is_enabled().unwrap_or(false),
        has_update: updates::is_available(),
        version: app.package_info().version.to_string(),
    }
}

/// Replaces the shortcut and returns the text of the error if it fails.
#[tauri::command(async)]
pub fn set_shortcut(app: AppHandle, shortcut: &str) -> Result<(), String> {
    shortcut::change(&app, shortcut)
}

/// Turns the launch at login on or off.
#[tauri::command(async)]
pub fn set_launch_at_login(app: AppHandle, is_enabled: bool) -> Result<(), String> {
    let launcher = app.autolaunch();
    if is_enabled {
        launcher.enable()
    } else {
        launcher.disable()
    }
    .map_err(|error| {
        eprintln!("Failed to change the launch at login: {error}");
        TEXTS.failed.into()
    })
}

/// Runs an action of the window.
#[tauri::command]
pub fn run_action(app: AppHandle, action: &str) {
    match action {
        "account" => toggle_account(&app),
        "bookmarks" => open_bookmarks(&app),
        "close" => close(&app),
        "update" => install_update(&app),
        _ => eprintln!("Unknown action: {action}"),
    }
}
