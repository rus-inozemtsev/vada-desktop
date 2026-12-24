//! @see https://docs.rs/objc2-foundation/latest/objc2_foundation/struct.NSLocale.html

use std::sync::LazyLock;

use objc2_foundation::NSLocale;

/// Texts of the app in one language.
pub struct Texts {
    /// Code of the language.
    pub language: &'static str,
    pub save_page: &'static str,
    pub open: &'static str,
    pub settings: &'static str,
    pub check_updates: &'static str,
    pub install_update: &'static str,
    pub quit: &'static str,
    pub about: &'static str,
    pub help: &'static str,
    pub docs: &'static str,
    /// Address of the documentation in the language.
    pub docs_url: &'static str,
    pub hide: &'static str,
    pub hide_others: &'static str,
    pub show_all: &'static str,
    pub edit: &'static str,
    pub undo: &'static str,
    pub redo: &'static str,
    pub cut: &'static str,
    pub copy: &'static str,
    pub paste: &'static str,
    pub select_all: &'static str,
    pub window: &'static str,
    pub minimize: &'static str,
    pub full_screen: &'static str,
    pub close_window: &'static str,
    pub saved: &'static str,
    pub already_saved: &'static str,
    pub signed_in: &'static str,
    pub signed_out: &'static str,
    pub up_to_date: &'static str,
    pub no_browser: &'static str,
    pub no_page: &'static str,
    pub no_automation_access: &'static str,
    pub no_accessibility_access: &'static str,
    pub sign_in_first: &'static str,
    pub sign_in_cancelled: &'static str,
    pub offline: &'static str,
    pub failed: &'static str,
    pub invalid_shortcut: &'static str,
    pub busy_shortcut: &'static str,
}

const BE: Texts = Texts {
    language: "be",
    save_page: "Дадаць старонку ў закладкі",
    open: "Адкрыць",
    settings: "Налады",
    check_updates: "Праверыць абнаўленні",
    install_update: "Усталяваць абнаўленне",
    quit: "Завяршыць Vada",
    about: "Пра Vada",
    help: "Даведка",
    docs: "Дакументацыя",
    docs_url: "https://plotno.by/be/docs/vada",
    hide: "Схаваць Vada",
    hide_others: "Схаваць астатнія",
    show_all: "Паказаць усе",
    edit: "Праўка",
    undo: "Адмяніць",
    redo: "Паўтарыць",
    cut: "Выразаць",
    copy: "Капіяваць",
    paste: "Уставіць",
    select_all: "Вылучыць усё",
    window: "Акно",
    minimize: "Згарнуць",
    full_screen: "На ўвесь экран",
    close_window: "Закрыць акно",
    saved: "Захавана",
    already_saved: "Ужо ў закладках",
    signed_in: "Вы ўвайшлі",
    signed_out: "Вы выйшлі",
    up_to_date: "Абнаўленняў няма",
    no_browser: "Спачатку адкрыйце браўзер",
    no_page: "Няма старонкі",
    no_automation_access: "Дазвольце доступ: Аўтаматызацыя",
    no_accessibility_access: "Дазвольце доступ: Універсальны доступ",
    sign_in_first: "Спачатку ўвайдзіце",
    sign_in_cancelled: "Уваход не завершаны",
    offline: "Няма злучэння",
    failed: "Не атрымалася",
    invalid_shortcut: "Патрэбныя літара або лічба і хаця б дзве клавішы з ⌃ ⌥ ⇧ ⌘.",
    busy_shortcut: "Гэта спалучэнне занятае. Паспрабуйце іншае.",
};

const RU: Texts = Texts {
    language: "ru",
    save_page: "Добавить страницу в закладки",
    open: "Открыть",
    settings: "Настройки",
    check_updates: "Проверить обновления",
    install_update: "Установить обновление",
    quit: "Завершить Vada",
    about: "О Vada",
    help: "Справка",
    docs: "Документация",
    docs_url: "https://plotno.by/ru/docs/vada",
    hide: "Скрыть Vada",
    hide_others: "Скрыть остальные",
    show_all: "Показать все",
    edit: "Правка",
    undo: "Отменить",
    redo: "Повторить",
    cut: "Вырезать",
    copy: "Копировать",
    paste: "Вставить",
    select_all: "Выбрать все",
    window: "Окно",
    minimize: "Свернуть",
    full_screen: "Во весь экран",
    close_window: "Закрыть окно",
    saved: "Сохранено",
    already_saved: "Уже в закладках",
    signed_in: "Вы вошли",
    signed_out: "Вы вышли",
    up_to_date: "Обновлений нет",
    no_browser: "Сначала откройте браузер",
    no_page: "Нет страницы",
    no_automation_access: "Разрешите доступ: Автоматизация",
    no_accessibility_access: "Разрешите доступ: Универсальный доступ",
    sign_in_first: "Сначала войдите",
    sign_in_cancelled: "Вход не завершён",
    offline: "Нет соединения",
    failed: "Не получилось",
    invalid_shortcut: "Нужны буква или цифра и хотя бы две клавиши из ⌃ ⌥ ⇧ ⌘.",
    busy_shortcut: "Это сочетание занято. Попробуйте другое.",
};

const EN: Texts = Texts {
    language: "en",
    save_page: "Save this page",
    open: "Open",
    settings: "Settings",
    check_updates: "Check for updates",
    install_update: "Install the update",
    quit: "Quit Vada",
    about: "About Vada",
    help: "Help",
    docs: "Docs",
    docs_url: "https://plotno.by/docs/vada",
    hide: "Hide Vada",
    hide_others: "Hide Others",
    show_all: "Show All",
    edit: "Edit",
    undo: "Undo",
    redo: "Redo",
    cut: "Cut",
    copy: "Copy",
    paste: "Paste",
    select_all: "Select All",
    window: "Window",
    minimize: "Minimize",
    full_screen: "Full Screen",
    close_window: "Close Window",
    saved: "Saved",
    already_saved: "Already saved",
    signed_in: "Signed in",
    signed_out: "Signed out",
    up_to_date: "Up to date",
    no_browser: "Open a browser first",
    no_page: "No page to save",
    no_automation_access: "Allow access in Automation",
    no_accessibility_access: "Allow access in Accessibility",
    sign_in_first: "Sign in first",
    sign_in_cancelled: "Not signed in",
    offline: "No connection",
    failed: "Something went wrong",
    invalid_shortcut: "Use a letter or a digit with at least two of ⌃ ⌥ ⇧ ⌘.",
    busy_shortcut: "This shortcut is taken. Try another one.",
};

/// Returns the texts for the first supported language from the list.
fn select(languages: impl IntoIterator<Item = String>) -> &'static Texts {
    languages
        .into_iter()
        .find_map(|language| match language.split('-').next() {
            Some("be") => Some(&BE),
            Some("ru") => Some(&RU),
            Some("en") => Some(&EN),
            _ => None,
        })
        .unwrap_or(&EN)
}

/// Texts in the preferred language of the user.
pub static TEXTS: LazyLock<&'static Texts> = LazyLock::new(|| {
    select(
        NSLocale::preferredLanguages()
            .iter()
            .map(|language| language.to_string()),
    )
});

#[cfg(test)]
mod tests {
    use super::select;

    #[test]
    fn selects_the_first_supported_language() {
        let find = |codes: &[&str]| select(codes.iter().map(|code| code.to_string())).language;
        assert_eq!(find(&["pl-PL", "be-BY", "en-US"]), "be");
        assert_eq!(find(&["pl-PL"]), "en");
    }
}
