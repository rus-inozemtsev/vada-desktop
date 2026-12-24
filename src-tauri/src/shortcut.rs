//! @see https://github.com/rus-inozemtsev/plotno-desktop#global-shortcuts

use plotno_desktop::shortcuts::{self, Action, Error, Options, Storage};
use tauri::AppHandle;

use crate::{messages::TEXTS, save_page, tray};

/// Id of the action with the shortcut.
pub const ID: &str = "shortcut";

/// Settings of the global shortcut.
pub static OPTIONS: Options = Options {
    actions: &[Action {
        id: ID,
        key: "KeyL",
        run: save_page,
    }],
    storage: Storage::File("settings.json"),
    is_space_allowed: false,
    is_control_or_option_required: false,
};

/// Replaces the shortcut and shows it in the menu. Returns the text of the error if it fails.
pub fn change(app: &AppHandle, text: &str) -> Result<(), String> {
    shortcuts::change(app, ID, text).map_err(|error| match error {
        Error::NotAllowed => TEXTS.invalid_shortcut.to_string(),
        Error::Taken | Error::UsedByAction => TEXTS.busy_shortcut.to_string(),
        Error::Failed(details) => {
            eprintln!("Failed to change the shortcut: {details}");
            TEXTS.failed.to_string()
        }
    })?;
    tray::refresh(app);
    Ok(())
}
