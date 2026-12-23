//! @see https://docs.rs/objc2-app-kit/latest/objc2_app_kit/struct.NSWorkspace.html
//! @see https://docs.rs/objc2-app-kit/latest/objc2_app_kit/struct.NSRunningApplication.html
//! @see https://ss64.com/mac/osascript.html

use std::process::Command;

use objc2_app_kit::NSWorkspace;
use objc2_foundation::{NSBundle, NSString, NSURL};

use serde::Serialize;

use crate::{error::SaveError, keyboard};

/// AppleScript expression that returns the address and the title of the active tab in Chromium browsers.
const CHROMIUM_TAB: &str =
    "tell active tab of front window to return (URL as text) & linefeed & title";

/// AppleScript expression that returns the address and the title of the active tab in Safari.
const SAFARI_TAB: &str = "tell front document to return (URL as text) & linefeed & name";

/// Bundle identifiers of the browsers that support AppleScript, with their tab expressions.
const SCRIPTABLE: [(&str, &str); 14] = [
    ("com.apple.Safari", SAFARI_TAB),
    ("com.apple.SafariTechnologyPreview", SAFARI_TAB),
    ("com.brave.Browser", CHROMIUM_TAB),
    ("com.google.Chrome", CHROMIUM_TAB),
    ("com.google.Chrome.beta", CHROMIUM_TAB),
    ("com.google.Chrome.canary", CHROMIUM_TAB),
    ("com.google.Chrome.dev", CHROMIUM_TAB),
    ("com.microsoft.edgemac", CHROMIUM_TAB),
    ("com.operasoftware.Opera", CHROMIUM_TAB),
    ("com.operasoftware.OperaGX", CHROMIUM_TAB),
    ("com.vivaldi.Vivaldi", CHROMIUM_TAB),
    ("company.thebrowser.Browser", CHROMIUM_TAB),
    ("org.chromium.Chromium", CHROMIUM_TAB),
    ("ru.yandex.desktop.yandex-browser", CHROMIUM_TAB),
];

/// Largest number of characters in the title of a bookmark.
const MAX_TITLE_LENGTH: usize = 500;

/// Code of the AppleScript error about a missing automation permission.
const NOT_AUTHORIZED: &str = "(-1743)";

/// Code of the AppleScript error about a missing window or tab.
const NO_OBJECT: &str = "(-1719)";

/// Open page of a browser.
#[derive(Debug, PartialEq, Serialize)]
pub struct Page {
    /// Address of the page.
    pub url: String,
    /// Title of the page.
    pub title: String,
}

impl Page {
    /// Creates a page if the address belongs to the web.
    pub fn new(url: &str, title: &str) -> Result<Self, SaveError> {
        let url = url.trim();
        if !url.starts_with("http://") && !url.starts_with("https://") {
            return Err(SaveError::NoPage);
        }
        Ok(Self {
            url: url.into(),
            title: title.trim().chars().take(MAX_TITLE_LENGTH).collect(),
        })
    }
}

/// Way to read the active tab.
#[derive(Debug, PartialEq)]
enum Source {
    /// Browser that answers AppleScript requests.
    Script {
        bundle_id: &'static str,
        tab: &'static str,
    },
    /// Browser that is controlled with key presses.
    Keyboard { pid: i32, name: String },
}

/// Finds the entry of a scriptable browser by its bundle identifier.
fn find_scriptable(bundle_id: &str) -> Option<Source> {
    SCRIPTABLE
        .iter()
        .find(|(id, _)| *id == bundle_id)
        .map(|&(bundle_id, tab)| Source::Script { bundle_id, tab })
}

/// Detects the browser that the user is working in.
///
/// - takes the active app
/// - returns the AppleScript source if the app is a known scriptable browser
/// - returns the keyboard source if the app can open web links
/// - returns an error for any other app
fn detect() -> Result<Source, SaveError> {
    let workspace = NSWorkspace::sharedWorkspace();
    let app = workspace
        .frontmostApplication()
        .ok_or(SaveError::NoBrowser)?;
    let bundle_id = app.bundleIdentifier().ok_or(SaveError::NoBrowser)?;
    if let Some(source) = find_scriptable(&bundle_id.to_string()) {
        return Ok(source);
    }

    let link = NSURL::URLWithString(&NSString::from_str("https://")).ok_or(SaveError::NoBrowser)?;
    let is_browser = workspace
        .URLsForApplicationsToOpenURL(&link)
        .iter()
        .filter_map(|url| NSBundle::bundleWithURL(&url)?.bundleIdentifier())
        .any(|id| id == bundle_id);
    if !is_browser {
        return Err(SaveError::NoBrowser);
    }
    Ok(Source::Keyboard {
        pid: app.processIdentifier(),
        name: app
            .localizedName()
            .map(|name| name.to_string())
            .unwrap_or_default(),
    })
}

/// Reads the active tab with AppleScript.
///
/// - runs a script addressed to the browser
/// - returns the address and the title
/// - returns an error if access is denied or there is no web page
fn read_tab(bundle_id: &str, tab: &str) -> Result<Page, SaveError> {
    let script = format!("tell application id \"{bundle_id}\" to {tab}");
    let output = Command::new("/usr/bin/osascript")
        .args(["-e", &script])
        .output()
        .map_err(SaveError::other)?;
    if !output.status.success() {
        let message = String::from_utf8_lossy(&output.stderr).trim().to_string();
        return Err(if message.contains(NOT_AUTHORIZED) {
            SaveError::NoAutomationAccess
        } else if message.contains(NO_OBJECT) {
            SaveError::NoPage
        } else {
            SaveError::Failed(message)
        });
    }
    let answer = String::from_utf8_lossy(&output.stdout);
    let (url, title) = answer.split_once('\n').unwrap_or((&answer, ""));
    Page::new(url, title)
}

/// Reads the page that is open in the active browser.
///
/// - detects the browser
/// - asks a scriptable browser for the page
/// - controls any other browser with key presses
pub fn read_page() -> Result<Page, SaveError> {
    match detect()? {
        Source::Script { bundle_id, tab } => read_tab(bundle_id, tab),
        Source::Keyboard { pid, name } => keyboard::read_page(pid, &name),
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn finds_browsers_by_exact_bundle_id() {
        assert_eq!(
            find_scriptable("com.google.Chrome"),
            Some(Source::Script {
                bundle_id: "com.google.Chrome",
                tab: CHROMIUM_TAB
            })
        );
        assert_eq!(
            find_scriptable("com.apple.Safari"),
            Some(Source::Script {
                bundle_id: "com.apple.Safari",
                tab: SAFARI_TAB
            })
        );
        assert_eq!(find_scriptable("org.mozilla.firefox"), None);
        assert_eq!(find_scriptable("com.google.Chrome.app.abc"), None);
    }

    #[test]
    fn accepts_only_web_pages() {
        let page = Page::new(" https://a.test/ ", " A ").unwrap();
        assert_eq!(
            (page.url.as_str(), page.title.as_str()),
            ("https://a.test/", "A")
        );
        assert!(Page::new("chrome://settings", "").is_err());
        assert!(Page::new("missing value", "").is_err());
    }

    #[test]
    #[ignore = "reads the front window of Chrome"]
    fn reads_chrome() {
        let page = read_tab("com.google.Chrome", CHROMIUM_TAB).unwrap();
        assert!(!page.title.is_empty());
    }
}
