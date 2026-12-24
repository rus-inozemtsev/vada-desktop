/** Languages of the window. */
export type Language = "be" | "en" | "ru";

/** Texts of the window in one language. */
export interface Texts {
  account: string;
  add: string;
  addBookmark: string;
  address: string;
  all: string;
  cancel: string;
  changeShortcut: string;
  openIn: string;
  openInBrowser: string;
  checkUpdates: string;
  deleteData: string;
  deleteDataHint: string;
  deleteDataTitle: string;
  deleted: string;
  undo: string;
  updateAvailable: string;
  clearSearch: string;
  emptyFolder: string;
  notFound: string;
  localBadge: string;
  syncedBadge: string;
  waitingBadge: string;
  edit: string;
  emptyHint: string;
  exists: string;
  failed: string;
  folder: string;
  folders: string;
  invalidUrl: string;
  keys: {
    account: string;
    close: string;
    done: string;
    move: string;
    open: string;
    search: string;
    switchList: string;
  };
  launchAtLogin: string;
  localOnly: string;
  menuBar: string;
  more: string;
  name: string;
  newFolder: string;
  noFolder: string;
  notWritten: string;
  parent: string;
  pressShortcut: string;
  remove: string;
  save: string;
  search: string;
  settings: string;
  shortcut: string;
  shortcuts: string;
  signIn: string;
  signOut: string;
  subfolder: string;
  synced: string;
  topLevel: string;
  update: string;
  waiting: string;
  website: string;
}

/** Texts in each language. */
export const messages: Record<Language, Texts> = {
  en: {
    account: "Account",
    add: "Create",
    addBookmark: "New bookmark",
    address: "Address",
    all: "All bookmarks",
    cancel: "Cancel",
    changeShortcut: "Change",
    openIn: "Open in",
    openInBrowser: "Open in another browser",
    checkUpdates: "Check for updates",
    deleteData: "Delete the data",
    deleteDataHint:
      "The bookmarks on this Mac will be deleted for good, and you will be signed out. The bookmarks in your account will stay there.",
    deleteDataTitle: "Delete the data on this Mac?",
    deleted: "Deleted",
    undo: "Undo",
    updateAvailable: "A new version is available",
    clearSearch: "Clear the search",
    emptyFolder: "Nothing here yet. Create a bookmark or drag one here.",
    notFound: "Nothing found",
    localBadge: "Only on this Mac",
    syncedBadge: "In sync with your account",
    waitingBadge: "Waiting for a connection",
    edit: "Edit",
    emptyHint:
      "Open a page in a browser and press the shortcut. The page will appear here.",
    exists: "This bookmark already exists.",
    failed: "Something went wrong. Please try again.",
    folder: "Folder",
    folders: "Folders",
    invalidUrl: "Check the address: it has to start with http or https.",
    keys: {
      account: "Sign in or out",
      close: "Clear the search or hide the window",
      done: "Done",
      move: "Move through the list",
      open: "Open",
      search: "Search",
      switchList: "Go to the folders or the bookmarks",
    },
    launchAtLogin: "Open at login",
    localOnly:
      "Your bookmarks are on this Mac only. Sign in to have them on all your devices.",
    menuBar:
      "Vada also lives in the menu bar: look for the wave of cross-stitches at the top of the screen.",
    more: "Show more",
    name: "Name",
    newFolder: "New folder",
    noFolder: "No folder",
    notWritten:
      "The bookmarks were not saved to the disk. Check the free space.",
    parent: "Inside folder",
    pressShortcut: "Press a new shortcut",
    remove: "Delete",
    save: "Save",
    search: "Search all bookmarks",
    settings: "Settings",
    shortcut: "Save the open page",
    shortcuts: "Keys",
    signIn: "Sign in",
    signOut: "Sign out",
    subfolder: "Folder inside",
    synced: "Your bookmarks are in your account and on this Mac.",
    topLevel: "At the top level",
    update: "Update",
    waiting:
      "No connection to the account. The changes are on this Mac and will be sent later.",
    website: "Open the website",
  },
  be: {
    account: "Акаўнт",
    add: "Стварыць",
    addBookmark: "Новая закладка",
    address: "Адрас",
    all: "Усе закладкі",
    cancel: "Скасаваць",
    changeShortcut: "Змяніць",
    openIn: "Адкрыць у",
    openInBrowser: "Адкрыць у іншым браўзеры",
    checkUpdates: "Праверыць абнаўленні",
    deleteData: "Выдаліць даныя",
    deleteDataHint:
      "Закладкі на гэтым Mac выдаляцца назаўсёды, а вы выйдзеце з акаўнта. Закладкі ў акаўнце застануцца.",
    deleteDataTitle: "Выдаліць даныя з гэтага Mac?",
    deleted: "Выдалена",
    undo: "Вярнуць",
    updateAvailable: "Даступная новая версія",
    clearSearch: "Ачысціць пошук",
    emptyFolder: "Тут пакуль пуста. Стварыце закладку або перацягніце яе сюды.",
    notFound: "Нічога не знайшлося",
    localBadge: "Толькі на гэтым Mac",
    syncedBadge: "У акаўнце і на Mac",
    waitingBadge: "Чакае сувязі з акаўнтам",
    edit: "Змяніць",
    emptyHint:
      "Адкрыйце старонку ў браўзеры і націсніце спалучэнне. Яна з’явіцца тут.",
    exists: "Такая закладка ўжо ёсць.",
    failed: "Не атрымалася. Паспрабуйце яшчэ раз.",
    folder: "Папка",
    folders: "Папкі",
    invalidUrl: "Праверце адрас: ён павінен пачынацца з http або https.",
    keys: {
      account: "Увайсці або выйсці",
      close: "Ачысціць пошук або схаваць акно",
      done: "Гатова",
      move: "Рухацца па спісе",
      open: "Адкрыць",
      search: "Пошук",
      switchList: "Перайсці да папак або закладак",
    },
    launchAtLogin: "Запускаць пры ўваходзе ў сістэму",
    localOnly:
      "Закладкі захоўваюцца толькі на гэтым Mac. Увайдзіце, каб яны былі на ўсіх прыладах.",
    menuBar:
      "Vada жыве і ў радку меню: шукайце хвалю з крыжыкаў уверсе экрана.",
    more: "Паказаць яшчэ",
    name: "Назва",
    newFolder: "Новая папка",
    noFolder: "Без папкі",
    notWritten: "Закладкі не запісаліся на дыск. Праверце вольнае месца.",
    parent: "Унутры папкі",
    pressShortcut: "Націсніце новае спалучэнне",
    remove: "Выдаліць",
    save: "Захаваць",
    search: "Пошук па ўсіх закладках",
    settings: "Налады",
    shortcut: "Захаваць адкрытую старонку",
    shortcuts: "Клавішы",
    signIn: "Увайсці",
    signOut: "Выйсці",
    subfolder: "Папка ўнутры",
    synced: "Закладкі захоўваюцца ў акаўнце і на гэтым Mac.",
    topLevel: "На верхнім узроўні",
    update: "Абнавіць",
    waiting:
      "Няма сувязі з акаўнтам. Змены захаваныя на гэтым Mac і адправяцца пазней.",
    website: "Адкрыць сайт",
  },
  ru: {
    account: "Аккаунт",
    add: "Создать",
    addBookmark: "Новая закладка",
    address: "Адрес",
    all: "Все закладки",
    cancel: "Отмена",
    changeShortcut: "Изменить",
    openIn: "Открыть в",
    openInBrowser: "Открыть в другом браузере",
    checkUpdates: "Проверить обновления",
    deleteData: "Удалить данные",
    deleteDataHint:
      "Закладки на этом Mac удалятся насовсем, а вы выйдете из аккаунта. Закладки в аккаунте останутся.",
    deleteDataTitle: "Удалить данные с этого Mac?",
    deleted: "Удалено",
    undo: "Вернуть",
    updateAvailable: "Доступна новая версия",
    clearSearch: "Очистить поиск",
    emptyFolder: "Здесь пока пусто. Создайте закладку или перетащите её сюда.",
    notFound: "Ничего не нашлось",
    localBadge: "Только на этом Mac",
    syncedBadge: "В аккаунте и на Mac",
    waitingBadge: "Ждёт связи с аккаунтом",
    edit: "Изменить",
    emptyHint:
      "Откройте страницу в браузере и нажмите сочетание. Она появится здесь.",
    exists: "Такая закладка уже есть.",
    failed: "Не получилось. Попробуйте ещё раз.",
    folder: "Папка",
    folders: "Папки",
    invalidUrl: "Проверьте адрес: он должен начинаться с http или https.",
    keys: {
      account: "Войти или выйти",
      close: "Очистить поиск или спрятать окно",
      done: "Готово",
      move: "Двигаться по списку",
      open: "Открыть",
      search: "Поиск",
      switchList: "Перейти к папкам или закладкам",
    },
    launchAtLogin: "Запускать при входе в систему",
    localOnly:
      "Закладки хранятся только на этом Mac. Войдите, чтобы они были на всех устройствах.",
    menuBar:
      "Vada живёт и в строке меню: ищите волну из крестиков вверху экрана.",
    more: "Показать ещё",
    name: "Название",
    newFolder: "Новая папка",
    noFolder: "Без папки",
    notWritten: "Закладки не записались на диск. Проверьте свободное место.",
    parent: "Внутри папки",
    pressShortcut: "Нажмите новое сочетание",
    remove: "Удалить",
    save: "Сохранить",
    search: "Поиск по всем закладкам",
    settings: "Настройки",
    shortcut: "Сохранить открытую страницу",
    shortcuts: "Клавиши",
    signIn: "Войти",
    signOut: "Выйти",
    subfolder: "Папка внутри",
    synced: "Закладки хранятся в аккаунте и на этом Mac.",
    topLevel: "На верхнем уровне",
    update: "Обновить",
    waiting:
      "Нет связи с аккаунтом. Изменения сохранены на этом Mac и отправятся позже.",
    website: "Открыть сайт",
  },
};

/** Returns the text of an error for the user. */
export function errorText(texts: Texts, code: string): string {
  switch (code) {
    case "invalid_url":
      return texts.invalidUrl;
    case "bookmark_exists":
      return texts.exists;
    case "not_written":
      return texts.notWritten;
    default:
      return texts.failed;
  }
}
