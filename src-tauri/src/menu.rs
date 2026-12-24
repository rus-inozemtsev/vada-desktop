//! @see https://v2.tauri.app/learn/window-menu/
//! @see https://docs.rs/tauri/latest/tauri/menu/struct.SubmenuBuilder.html

use tauri::{
    AppHandle,
    menu::{MenuBuilder, SubmenuBuilder},
};

use crate::{messages::TEXTS, open_docs, tray::create_item, window};

/// Creates the menu of the app in the language of the user.
pub fn create(app: &AppHandle) -> tauri::Result<()> {
    let settings = create_item(app, TEXTS.settings, window::show_settings)?;
    settings.set_accelerator(Some("Cmd+,"))?;
    let main = SubmenuBuilder::new(app, "Vada")
        .about_with_text(TEXTS.about, None)
        .item(&create_item(
            app,
            TEXTS.check_updates,
            plotno_updater::check,
        )?)
        .separator()
        .item(&settings)
        .separator()
        .hide_with_text(TEXTS.hide)
        .hide_others_with_text(TEXTS.hide_others)
        .show_all_with_text(TEXTS.show_all)
        .separator()
        .quit_with_text(TEXTS.quit)
        .build()?;
    let edit = SubmenuBuilder::new(app, TEXTS.edit)
        .undo_with_text(TEXTS.undo)
        .redo_with_text(TEXTS.redo)
        .separator()
        .cut_with_text(TEXTS.cut)
        .copy_with_text(TEXTS.copy)
        .paste_with_text(TEXTS.paste)
        .select_all_with_text(TEXTS.select_all)
        .build()?;
    let window = SubmenuBuilder::new(app, TEXTS.window)
        .minimize_with_text(TEXTS.minimize)
        .fullscreen_with_text(TEXTS.full_screen)
        .close_window_with_text(TEXTS.close_window)
        .build()?;
    let help = SubmenuBuilder::new(app, TEXTS.help)
        .item(&create_item(app, TEXTS.docs, open_docs)?)
        .build()?;
    let menu = MenuBuilder::new(app)
        .items(&[&main, &edit, &window, &help])
        .build()?;
    app.set_menu(menu)?;
    Ok(())
}
