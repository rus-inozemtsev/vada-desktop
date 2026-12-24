import type { ErrorTexts } from "@/lib/error-text";
import type { Locale } from "@/lib/locales";
import { type ManagerMessages, managerMessages } from "@/lib/manager-messages";

/** Texts that only the Mac app has. */
interface AppTexts {
  changeShortcut: string;
  openIn: string;
  openInBrowser: string;
  checkUpdates: string;
  deleteData: string;
  deleteDataHint: string;
  deleteLocalDataHint: string;
  deleteDataTitle: string;
  localBadge: string;
  syncedBadge: string;
  waitingBadge: string;
  emptyHint: string;
  keys: {
    account: string;
    close: string;
  };
  launchAtLogin: string;
  menuBar: string;
  notWritten: string;
  pressShortcut: string;
  shortcut: string;
  signIn: string;
  sync: {
    title: string;
    synced: string;
    syncing: string;
    offline: string;
    failed: string;
    offlineReason: string;
    failedReason: string;
    server: string;
    last: string;
    never: string;
    now: string;
    retry: string;
    local: string;
  };
  update: string;
  docs: string;
  website: string;
}

/** Texts of the window in one language. */
export type Texts = Omit<ManagerMessages, keyof AppTexts> &
  Omit<AppTexts, "keys"> &
  ErrorTexts & { keys: ManagerMessages["keys"] & AppTexts["keys"] };

/** Texts of the Mac app in each language. */
const appTexts: Record<Locale, AppTexts> = {
  en: {
    changeShortcut: "Change",
    openIn: "Open in",
    openInBrowser: "Open in another browser",
    checkUpdates: "Check for updates",
    deleteData: "Delete the data",
    deleteDataHint:
      "The bookmarks on this Mac will be deleted for good, and you will be signed out. The bookmarks in your account will stay there.",
    deleteLocalDataHint:
      "The bookmarks and folders on this Mac will be deleted for good.",
    deleteDataTitle: "Delete the data on this Mac?",
    localBadge: "Only on this Mac",
    syncedBadge: "In sync with your account",
    waitingBadge: "Waiting for a connection",
    emptyHint:
      "Open a page in a browser and press the shortcut. The page will appear here.",
    keys: {
      account: "Sign in or out",
      close: "Clear the search or hide the window",
    },
    launchAtLogin: "Open at login",
    menuBar:
      "Vada also lives in the menu bar: look for the wave of cross-stitches at the top of the screen.",
    notWritten:
      "The bookmarks were not saved to the disk. Check the free space.",
    pressShortcut: "Press a new shortcut",
    shortcut: "Save the open page",
    signIn: "Sign in",
    sync: {
      title: "Sync",
      synced: "Synced",
      syncing: "Syncing…",
      offline: "No connection",
      failed: "Could not sync",
      offlineReason:
        "There is no connection to the server. The changes are on this Mac and will be sent later.",
      failedReason:
        "The server answered with an error. The changes are on this Mac and will be sent later.",
      server: "Server",
      last: "Last sync",
      never: "Not yet",
      now: "Sync now",
      retry: "Try again",
      local: "The data is only on this Mac",
    },
    update: "Update",
    docs: "Docs",
    website: "Open the website",
  },
  be: {
    changeShortcut: "Змяніць",
    openIn: "Адкрыць у",
    openInBrowser: "Адкрыць у іншым браўзеры",
    checkUpdates: "Праверыць абнаўленні",
    deleteData: "Выдаліць даныя",
    deleteDataHint:
      "Закладкі на гэтым Mac выдаляцца назаўсёды, а вы выйдзеце з акаўнта. Закладкі ў акаўнце застануцца.",
    deleteLocalDataHint: "Закладкі і папкі на гэтым Mac выдаляцца назаўсёды.",
    deleteDataTitle: "Выдаліць даныя з гэтага Mac?",
    localBadge: "Толькі на гэтым Mac",
    syncedBadge: "У акаўнце і на Mac",
    waitingBadge: "Чакае сувязі з акаўнтам",
    emptyHint:
      "Адкрыйце старонку ў браўзеры і націсніце спалучэнне. Яна з’явіцца тут.",
    keys: {
      account: "Увайсці або выйсці",
      close: "Ачысціць пошук або схаваць акно",
    },
    launchAtLogin: "Запускаць пры ўваходзе ў сістэму",
    menuBar:
      "Vada жыве і ў радку меню: шукайце хвалю з крыжыкаў уверсе экрана.",
    notWritten: "Закладкі не запісаліся на дыск. Праверце вольнае месца.",
    pressShortcut: "Націсніце новае спалучэнне",
    shortcut: "Захаваць адкрытую старонку",
    signIn: "Увайсці",
    sync: {
      title: "Сінхранізацыя",
      synced: "Сінхранізавана",
      syncing: "Сінхранізуем…",
      offline: "Няма сувязі",
      failed: "Не атрымалася сінхранізаваць",
      offlineReason:
        "Няма сувязі з серверам. Змены захаваныя на гэтым Mac і будуць адпраўленыя пазней.",
      failedReason:
        "Сервер адказаў памылкай. Змены захаваныя на гэтым Mac і будуць адпраўленыя пазней.",
      server: "Сервер",
      last: "Апошняя сінхранізацыя",
      never: "Яшчэ не было",
      now: "Сінхранізаваць зараз",
      retry: "Паспрабаваць яшчэ раз",
      local: "Даныя толькі на гэтым Mac",
    },
    update: "Абнавіць",
    docs: "Дакументацыя",
    website: "Адкрыць сайт",
  },
  ru: {
    changeShortcut: "Изменить",
    openIn: "Открыть в",
    openInBrowser: "Открыть в другом браузере",
    checkUpdates: "Проверить обновления",
    deleteData: "Удалить данные",
    deleteDataHint:
      "Закладки на этом Mac удалятся насовсем, а вы выйдете из аккаунта. Закладки в аккаунте останутся.",
    deleteLocalDataHint: "Закладки и папки на этом Mac удалятся насовсем.",
    deleteDataTitle: "Удалить данные с этого Mac?",
    localBadge: "Только на этом Mac",
    syncedBadge: "В аккаунте и на Mac",
    waitingBadge: "Ждёт связи с аккаунтом",
    emptyHint:
      "Откройте страницу в браузере и нажмите сочетание. Она появится здесь.",
    keys: {
      account: "Войти или выйти",
      close: "Очистить поиск или спрятать окно",
    },
    launchAtLogin: "Запускать при входе в систему",
    menuBar:
      "Vada живёт и в строке меню: ищите волну из крестиков вверху экрана.",
    notWritten: "Закладки не записались на диск. Проверьте свободное место.",
    pressShortcut: "Нажмите новое сочетание",
    shortcut: "Сохранить открытую страницу",
    signIn: "Войти",
    sync: {
      title: "Синхронизация",
      synced: "Синхронизировано",
      syncing: "Синхронизируем…",
      offline: "Нет связи",
      failed: "Не удалось синхронизировать",
      offlineReason:
        "Нет связи с сервером. Изменения сохранены на этом Mac и уйдут позже.",
      failedReason:
        "Сервер ответил ошибкой. Изменения сохранены на этом Mac и уйдут позже.",
      server: "Сервер",
      last: "Последняя синхронизация",
      never: "Ещё не было",
      now: "Синхронизировать сейчас",
      retry: "Попробовать ещё раз",
      local: "Данные только на этом Mac",
    },
    update: "Обновить",
    docs: "Документация",
    website: "Открыть сайт",
  },
};

/** Returns the common texts of the bookmark manager together with the texts of the Mac app. */
export function appMessages(language: Locale): Texts {
  const common = managerMessages[language];
  const own = appTexts[language];
  return { ...common, ...own, keys: { ...common.keys, ...own.keys } };
}
