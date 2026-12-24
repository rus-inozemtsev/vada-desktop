//! @see https://github.com/rus-inozemtsev/plotno-desktop
//! @see https://v2.tauri.app/develop/calling-rust/
//! @see https://docs.rs/tauri/latest/tauri/webview/struct.WebviewWindowBuilder.html
//! @see https://v2.tauri.app/plugin/autostart/

use plotno_desktop::shortcuts;
use serde::{Deserialize, Serialize};
use std::sync::{Mutex, PoisonError};

use tauri::{
    AppHandle, Emitter, LogicalPosition, Manager, Theme, TitleBarStyle, WebviewUrl,
    WebviewWindowBuilder, WindowEvent, window::Color,
};
use tauri_plugin_autostart::ManagerExt;
use uuid::Uuid;

use crate::{
    account,
    browsers::{self, Browser},
    config::{APP_PATH, VADA_URL},
    library::{self, ChangeError, Contents, Saved},
    messages::TEXTS,
    open_docs, open_page,
    profile::{self, Profile, User},
    shortcut, sync, toggle_account, tray,
};

/// Label of the window.
pub const LABEL: &str = "main";

/// Event about a change of the state or of the bookmarks.
const STATE_EVENT: &str = "state-changed";

/// Event that opens the settings in the window.
const SETTINGS_EVENT: &str = "settings-requested";

/// Address of the page that shows the bookmarks.
const BOOKMARKS_PAGE: &str = "index.html";

/// Address of the page that shows the bookmarks with the open settings.
const SETTINGS_PAGE: &str = "index.html#settings";

/// Size of the window in logical pixels.
const SIZE: (f64, f64) = (1080.0, 720.0);

/// Smallest size of the window in logical pixels.
const MIN_SIZE: (f64, f64) = (640.0, 420.0);

/// Position of the window buttons in logical pixels.
const BUTTONS_POSITION: (f64, f64) = (16.0, 24.0);

/// Color of the window before the page is drawn.
const BACKGROUND: Color = Color(0xff, 0xf7, 0xed, 0xff);

/// Deletion that is applied if the window or the app closes before the user can undo it.
static HELD_CHANGE: Mutex<Option<Change>> = Mutex::new(None);

/// State of the app that the window shows.
#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct State {
    language: &'static str,
    shortcut: String,
    is_signed_in: bool,
    /// State of the exchange with the service.
    sync: sync::Status,
    /// Address of the service without the scheme.
    server: &'static str,
    #[serde(flatten)]
    user: User,
    /// Number of milliseconds between the Unix epoch and the latest successful exchange.
    synced_at: Option<u64>,
    is_launched_at_login: bool,
    version: String,
}

/// Change of the bookmarks that the user makes in the window.
#[derive(Clone, Deserialize, PartialEq)]
#[serde(
    tag = "kind",
    rename_all = "camelCase",
    rename_all_fields = "camelCase"
)]
pub enum Change {
    AddBookmark {
        url: String,
        title: String,
        folder_id: Option<Uuid>,
    },
    EditBookmark {
        id: Uuid,
        url: String,
        title: String,
        folder_id: Option<Uuid>,
    },
    DeleteBookmark {
        id: Uuid,
    },
    AddFolder {
        name: String,
        parent_id: Option<Uuid>,
    },
    EditFolder {
        id: Uuid,
        name: String,
        parent_id: Option<Uuid>,
    },
    DeleteFolder {
        id: Uuid,
    },
}

/// Opens the window on a page or brings it to the front.
fn open(app: &AppHandle, page: &str) {
    let result = match app.get_webview_window(LABEL) {
        Some(window) => window
            .unminimize()
            .and_then(|_| window.show())
            .and_then(|_| window.set_focus()),
        None => WebviewWindowBuilder::new(app, LABEL, WebviewUrl::App(page.into()))
            .title("Vada")
            .inner_size(SIZE.0, SIZE.1)
            .min_inner_size(MIN_SIZE.0, MIN_SIZE.1)
            .title_bar_style(TitleBarStyle::Overlay)
            .hidden_title(true)
            .traffic_light_position(LogicalPosition::new(BUTTONS_POSITION.0, BUTTONS_POSITION.1))
            .background_color(BACKGROUND)
            .theme(Some(Theme::Light))
            .disable_drag_drop_handler()
            .center()
            .build()
            .and_then(|window| {
                let closing = window.clone();
                window.on_window_event(move |event| match event {
                    WindowEvent::Focused(true) => sync::request(),
                    WindowEvent::CloseRequested { api, .. }
                        if !closing.is_fullscreen().unwrap_or(false) =>
                    {
                        api.prevent_close();
                        hide(closing.app_handle());
                    }
                    WindowEvent::Destroyed => apply_held_change(),
                    _ => {}
                });
                window.set_focus()
            }),
    };
    if let Err(error) = result {
        eprintln!("Failed to open the window: {error}");
    }
}

/// Hides the window unless it fills the screen.
fn hide(app: &AppHandle) {
    if let Some(window) = app.get_webview_window(LABEL)
        && !window.is_fullscreen().unwrap_or(false)
        && let Err(error) = window.hide()
    {
        eprintln!("Failed to hide the window: {error}");
    }
}

/// Applies the deletion that the window has not finished.
pub fn apply_held_change() {
    let change = HELD_CHANGE
        .lock()
        .unwrap_or_else(PoisonError::into_inner)
        .take();
    if let Some(change) = change
        && let Err(error) = apply(change)
    {
        eprintln!("Failed to finish the deletion: {error}");
    }
}

/// Opens the window with the bookmarks.
pub fn show(app: &AppHandle) {
    open(app, BOOKMARKS_PAGE);
}

/// Opens the window with the settings.
pub fn show_settings(app: &AppHandle) {
    let is_open = app.get_webview_window(LABEL).is_some();
    open(app, SETTINGS_PAGE);
    if is_open && let Err(error) = app.emit(SETTINGS_EVENT, ()) {
        eprintln!("Failed to open the settings: {error}");
    }
}

/// Tells the window to load the state and the bookmarks again.
pub fn refresh(app: &AppHandle) {
    if let Err(error) = app.emit(STATE_EVENT, ()) {
        eprintln!("Failed to update the window: {error}");
    }
}

/// Returns the state of the app.
#[tauri::command(async)]
pub fn get_state(app: AppHandle) -> State {
    let is_signed_in = account::is_signed_in();
    let profile = if is_signed_in {
        profile::load()
    } else {
        Profile::default()
    };
    State {
        language: TEXTS.language,
        shortcut: shortcuts::label(&app, shortcut::ID).unwrap_or_default(),
        is_signed_in,
        sync: sync::status(),
        server: VADA_URL
            .split_once("://")
            .map_or(VADA_URL, |(_, host)| host),
        user: profile.user,
        synced_at: profile.synced_at,
        is_launched_at_login: app.autolaunch().is_enabled().unwrap_or(false),
        version: app.package_info().version.to_string(),
    }
}

/// Returns all folders and bookmarks.
#[tauri::command(async)]
pub fn get_contents() -> Contents {
    library::lock().contents().clone()
}

/// Applies a change of the bookmarks.
///
/// - changes the bookmarks on this computer
/// - starts an exchange with the service
/// - returns the identifier of a new folder
/// - returns the code of the error if the change is not allowed
fn apply(change: Change) -> Result<Option<Uuid>, &'static str> {
    let mut library = library::lock();
    let result = match change {
        Change::AddBookmark {
            url,
            title,
            folder_id,
        } => match library.add_bookmark(&url, &title, folder_id) {
            Ok(Saved::Added) => Ok(None),
            Ok(Saved::Existing) => Err(ChangeError::BookmarkExists),
            Err(error) => Err(error),
        },
        Change::EditBookmark {
            id,
            url,
            title,
            folder_id,
        } => library
            .edit_bookmark(id, &url, &title, folder_id)
            .map(|_| None),
        Change::DeleteBookmark { id } => library.delete_bookmark(id).map(|_| None),
        Change::AddFolder { name, parent_id } => library.add_folder(&name, parent_id).map(Some),
        Change::EditFolder {
            id,
            name,
            parent_id,
        } => library.edit_folder(id, &name, parent_id).map(|_| None),
        Change::DeleteFolder { id } => library.delete_folder(id).map(|_| None),
    };
    drop(library);
    sync::request();
    result.map_err(|error| match error {
        ChangeError::InvalidUrl => "invalid_url",
        ChangeError::BookmarkExists => "bookmark_exists",
        ChangeError::Rejected => "rejected",
        ChangeError::NotWritten(error) => {
            eprintln!("Failed to write the bookmarks: {error:?}");
            "not_written"
        }
    })
}

/// Applies a change of the bookmarks and forgets it if it was held.
#[tauri::command(async)]
pub fn change_contents(change: Change) -> Result<Option<Uuid>, &'static str> {
    let mut held = HELD_CHANGE.lock().unwrap_or_else(PoisonError::into_inner);
    if held.as_ref() == Some(&change) {
        *held = None;
    }
    drop(held);
    apply(change)
}

/// Remembers a deletion until the user can no longer undo it.
#[tauri::command]
pub fn hold_change(change: Option<Change>) {
    *HELD_CHANGE.lock().unwrap_or_else(PoisonError::into_inner) = change;
}

/// Deletes the bookmarks from this computer and signs the user out.
#[tauri::command(async)]
pub fn delete_data(app: AppHandle) -> Result<(), &'static str> {
    let is_signed_out = !account::is_signed_in() || account::sign_out().is_ok();
    if !is_signed_out && account::is_signed_in() {
        return Err("internal");
    }
    library::lock().clear().map_err(|error| {
        eprintln!("Failed to delete the bookmarks: {error:?}");
        "not_written"
    })?;
    tray::refresh(&app);
    Ok(())
}

/// Opens a bookmark in the default browser.
#[tauri::command(async)]
pub fn open_bookmark(app: AppHandle, id: Uuid) {
    if let Some(url) = find_address(id) {
        open_page(&app, url);
    }
}

/// Returns the address of a bookmark.
fn find_address(id: Uuid) -> Option<String> {
    library::lock()
        .contents()
        .bookmarks
        .iter()
        .find(|bookmark| bookmark.id == id)
        .map(|bookmark| bookmark.url.clone())
}

/// Returns the installed browsers.
#[tauri::command(async)]
pub fn get_browsers() -> Vec<Browser> {
    browsers::list()
}

/// Opens a bookmark in one of the installed browsers and returns the code of the error if it fails.
#[tauri::command(async)]
pub fn open_in_browser(id: Uuid, browser: &str) -> Result<(), &'static str> {
    find_address(id)
        .filter(|url| browsers::open(browser, url))
        .map(|_| ())
        .ok_or("internal")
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

/// Runs an action of the settings.
#[tauri::command]
pub fn run_action(app: AppHandle, action: &str) {
    match action {
        "account" => toggle_account(&app),
        "hide" => hide(&app),
        "sync" => sync::request(),
        "docs" => open_docs(&app),
        "website" => open_page(&app, format!("{VADA_URL}{APP_PATH}")),
        "update" => plotno_updater::check(&app),
        _ => eprintln!("Unknown action: {action}"),
    }
}
