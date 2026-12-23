//! @see https://v2.tauri.app/learn/system-tray/
//! @see https://docs.rs/tauri/latest/tauri/tray/struct.TrayIcon.html#method.set_title
//! @see https://docs.rs/tauri/latest/tauri/menu/struct.MenuItem.html#method.set_text

use std::{thread::sleep, time::Duration};

use tauri::{
    AppHandle, Manager, Wry, include_image,
    menu::{MenuBuilder, MenuItem, MenuItemBuilder},
    tray::TrayIconBuilder,
};

use crate::{
    account, install_update, messages::TEXTS, open_bookmarks, save_page, shortcut, toggle_account,
    updates, window,
};

/// Identifier of the tray icon.
const TRAY_ID: &str = "main";

/// Time during which a message stays next to the tray icon.
const MESSAGE_DURATION: Duration = Duration::from_millis(1500);

/// Menu items that change while the app is running.
struct ChangingItems {
    save: MenuItem<Wry>,
    account: MenuItem<Wry>,
    update: MenuItem<Wry>,
}

/// Creates a menu item with an action.
fn create_item(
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
    let items = ChangingItems {
        save: create_item(app, TEXTS.save_page, save_page)?,
        account: create_item(app, TEXTS.sign_in, toggle_account)?,
        update: create_item(app, TEXTS.check_updates, install_update)?,
    };
    let menu = MenuBuilder::new(app)
        .item(&items.save)
        .item(&create_item(app, TEXTS.open_bookmarks, open_bookmarks)?)
        .separator()
        .item(&items.account)
        .item(&create_item(app, TEXTS.settings, window::show)?)
        .item(&items.update)
        .separator()
        .quit_with_text(TEXTS.quit)
        .build()?;
    app.manage(items);
    TrayIconBuilder::with_id(TRAY_ID)
        .icon_templated(include_image!("icons/tray.png"))
        .tooltip("Vada")
        .menu(&menu)
        .build(app)?;
    refresh(app);
    Ok(())
}

/// Updates the menu items that depend on the state of the app.
pub fn refresh(app: &AppHandle) {
    let items = app.state::<ChangingItems>();
    let account = if account::is_signed_in() {
        TEXTS.sign_out
    } else {
        TEXTS.sign_in
    };
    let update = if updates::is_available() {
        TEXTS.install_update
    } else {
        TEXTS.check_updates
    };
    let result = items
        .account
        .set_text(account)
        .and_then(|_| items.update.set_text(update))
        .and_then(|_| {
            items
                .save
                .set_accelerator(Some(shortcut::current(app).to_string()))
        });
    if let Err(error) = result {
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
