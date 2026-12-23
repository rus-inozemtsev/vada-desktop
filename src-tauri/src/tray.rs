//! @see https://v2.tauri.app/learn/system-tray/
//! @see https://docs.rs/tauri/latest/tauri/tray/struct.TrayIcon.html#method.set_title
//! @see https://docs.rs/tauri/latest/tauri/menu/struct.MenuItem.html#method.set_text

use std::{thread::sleep, time::Duration};

use tauri::{
    AppHandle, Manager, Wry, include_image,
    menu::{MenuBuilder, MenuItem, MenuItemBuilder},
    tray::TrayIconBuilder,
};

use crate::{account, get_shortcut, open_bookmarks, save_page, toggle_account};

/// Identifier of the tray icon.
const TRAY_ID: &str = "main";

/// Time during which a message stays next to the tray icon.
const MESSAGE_DURATION: Duration = Duration::from_millis(1500);

/// Menu item that signs the user in or out.
struct AccountItem(MenuItem<Wry>);

/// Returns the text of the account item.
fn account_label() -> &'static str {
    if account::is_signed_in() {
        "Sign out"
    } else {
        "Sign in"
    }
}

/// Adds the app icon with its menu to the system menu bar.
pub fn create(app: &AppHandle) -> tauri::Result<()> {
    let save = MenuItemBuilder::new("Save this page")
        .accelerator(get_shortcut().to_string())
        .handler(|item: &MenuItem<Wry>, _event| save_page(item.app_handle()))
        .build(app)?;
    let open = MenuItemBuilder::new("Open bookmarks")
        .handler(|item: &MenuItem<Wry>, _event| open_bookmarks(item.app_handle()))
        .build(app)?;
    let account = MenuItemBuilder::new(account_label())
        .handler(|item: &MenuItem<Wry>, _event| toggle_account(item.app_handle()))
        .build(app)?;
    let menu = MenuBuilder::new(app)
        .items(&[&save, &open])
        .separator()
        .item(&account)
        .quit_with_text("Quit Vada")
        .build()?;
    app.manage(AccountItem(account));
    TrayIconBuilder::with_id(TRAY_ID)
        .icon_templated(include_image!("icons/tray.png"))
        .tooltip("Vada")
        .menu(&menu)
        .build(app)?;
    Ok(())
}

/// Updates the text of the account item.
pub fn refresh_account(app: &AppHandle) {
    let item = &app.state::<AccountItem>().0;
    if let Err(error) = item.set_text(account_label()) {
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
