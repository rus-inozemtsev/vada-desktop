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
  deleteBookmark: string;
  deleteFolder: string;
  edit: string;
  empty: string;
  emptyHint: string;
  exists: string;
  failed: string;
  folder: string;
  folders: string;
  invalidUrl: string;
  keys: {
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
  notFound: string;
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
    add: "Add",
    addBookmark: "New bookmark",
    address: "Address",
    all: "All bookmarks",
    cancel: "Cancel",
    changeShortcut: "Change",
    deleteBookmark: "Delete this bookmark? You cannot undo this.",
    deleteFolder:
      "Delete this folder? Its bookmarks and folders will move one level up.",
    edit: "Edit",
    empty: "Nothing here yet.",
    emptyHint: "Open a page in a browser and press",
    exists: "This bookmark already exists.",
    failed: "Something went wrong. Please try again.",
    folder: "Folder",
    folders: "Folders",
    invalidUrl: "Check the address: it has to start with http or https.",
    keys: {
      close: "Close the window",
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
    notFound: "Nothing found.",
    notWritten:
      "The bookmarks were not saved to the disk. Check the free space.",
    parent: "Inside folder",
    pressShortcut: "Press a new shortcut",
    remove: "Delete",
    save: "Save",
    search: "Search all bookmarks",
    settings: "Settings",
    shortcut: "Save the open page",
    shortcuts: "Keyboard shortcuts",
    signIn: "Sign in",
    signOut: "Sign out",
    subfolder: "Folder inside",
    synced: "Your bookmarks are in your account and on this Mac.",
    topLevel: "At the top level",
    update: "Install the update",
    waiting:
      "No connection to the account. The changes are on this Mac and will be sent later.",
    website: "Open the website",
  },
  be: {
    account: "Акаўнт",
    add: "Дадаць",
    addBookmark: "Новая закладка",
    address: "Адрас",
    all: "Усе закладкі",
    cancel: "Скасаваць",
    changeShortcut: "Змяніць",
    deleteBookmark: "Выдаліць закладку? Вярнуць яе будзе нельга.",
    deleteFolder:
      "Выдаліць папку? Закладкі і папкі з яе пяройдуць на ўзровень вышэй.",
    edit: "Змяніць",
    empty: "Тут пакуль пуста.",
    emptyHint: "Адкрыйце старонку ў браўзеры і націсніце",
    exists: "Такая закладка ўжо ёсць.",
    failed: "Не атрымалася. Паспрабуйце яшчэ раз.",
    folder: "Папка",
    folders: "Папкі",
    invalidUrl: "Праверце адрас: ён павінен пачынацца з http або https.",
    keys: {
      close: "Закрыць акно",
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
    notFound: "Нічога не знайшлося.",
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
    update: "Усталяваць абнаўленне",
    waiting:
      "Няма сувязі з акаўнтам. Змены захаваныя на гэтым Mac і адправяцца пазней.",
    website: "Адкрыць сайт",
  },
  ru: {
    account: "Аккаунт",
    add: "Добавить",
    addBookmark: "Новая закладка",
    address: "Адрес",
    all: "Все закладки",
    cancel: "Отмена",
    changeShortcut: "Изменить",
    deleteBookmark: "Удалить закладку? Вернуть её будет нельзя.",
    deleteFolder:
      "Удалить папку? Закладки и папки из неё перейдут на уровень выше.",
    edit: "Изменить",
    empty: "Здесь пока пусто.",
    emptyHint: "Откройте страницу в браузере и нажмите",
    exists: "Такая закладка уже есть.",
    failed: "Не получилось. Попробуйте ещё раз.",
    folder: "Папка",
    folders: "Папки",
    invalidUrl: "Проверьте адрес: он должен начинаться с http или https.",
    keys: {
      close: "Закрыть окно",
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
    notFound: "Ничего не нашлось.",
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
    update: "Установить обновление",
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
