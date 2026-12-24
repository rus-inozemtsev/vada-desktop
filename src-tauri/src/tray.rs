//! @see https://github.com/rus-inozemtsev/plotno-desktop
//! @see https://v2.tauri.app/learn/system-tray/
//! @see https://docs.rs/tauri/latest/tauri/tray/struct.TrayIcon.html#method.set_title
//! @see https://docs.rs/tauri/latest/tauri/menu/struct.MenuItem.html#method.set_text

use std::{thread::sleep, time::Duration};

use plotno_desktop::shortcuts;
use tauri::{
    AppHandle, Manager, Wry, include_image,
    menu::{MenuBuilder, MenuItem, MenuItemBuilder},
    tray::TrayIconBuilder,
};

use crate::{messages::TEXTS, save_page, shortcut, window};

/// Identifier of the tray icon.
const TRAY_ID: &str = "main";

/// Time during which a message stays next to the tray icon.
const MESSAGE_DURATION: Duration = Duration::from_millis(1500);

/// Menu item that shows the shortcut.
struct SaveItem(MenuItem<Wry>);

/// Creates a menu item with an action.
pub fn create_item(
    app: &AppHandle,
    text: &str,
    action: fn(&AppHandle),
) -> tauri::Result<MenuItem<Wry>> {
    MenuItemBuilder::new(text)
        .handler(move |item: &MenuItem<Wry>, _event| action(item.app_handle()))
        .build(app)
}

/// Adds the app icon with its menu to the system menu bar.
pub fn create(app: &AppHandle) -> tauri::Result<()> {
    let save = create_item(app, TEXTS.save_page, save_page)?;
    let menu = MenuBuilder::new(app)
        .item(&save)
        .item(&create_item(app, TEXTS.open, window::show)?)
        .item(&create_item(app, TEXTS.settings, window::show_settings)?)
        .item(&create_item(
            app,
            TEXTS.check_updates,
            plotno_updater::check,
        )?)
        .separator()
        .quit_with_text(TEXTS.quit)
        .build()?;
    app.manage(SaveItem(save));
    TrayIconBuilder::with_id(TRAY_ID)
        .icon_templated(include_image!("icons/tray.png"))
        .tooltip("Vada")
        .menu(&menu)
        .build(app)?;
    refresh(app);
    Ok(())
}

/// Shows the current shortcut in the menu.
pub fn refresh(app: &AppHandle) {
    let shortcut = shortcuts::accelerator(app, shortcut::ID);
    if let Err(error) = app.state::<SaveItem>().0.set_accelerator(shortcut) {
        eprintln!("Failed to update the menu: {error}");
    }
}

/// Shows a message next to the tray icon and removes it after a delay.
pub fn show_message(app: &AppHandle, message: &str) {
    let Some(tray) = app.tray_by_id(TRAY_ID) else {
        return;
    };
    let result = tray.set_title(Some(message)).and_then(|_| {
        sleep(MESSAGE_DURATION);
        tray.set_title(None::<&str>)
    });
    if let Err(error) = result {
        eprintln!("Failed to show a message in the menu bar: {error}");
    }
}
