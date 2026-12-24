//! @see https://docs.rs/objc2-app-kit/latest/objc2_app_kit/struct.NSWorkspace.html
//! @see https://docs.rs/objc2-app-kit/latest/objc2_app_kit/struct.NSBitmapImageRep.html
//! @see https://developer.apple.com/documentation/foundation/nsuseractivitytypebrowsingweb
//! @see https://ss64.com/mac/open.html
//! @see https://docs.rs/base64/latest/base64/

use std::{path::PathBuf, process::Command};

use base64::{Engine, engine::general_purpose::STANDARD};
use objc2::AnyThread;
use objc2_app_kit::{NSBitmapImageFileType, NSBitmapImageRep, NSWorkspace};
use objc2_foundation::{NSArray, NSBundle, NSDictionary, NSPoint, NSRect, NSSize, NSString, NSURL};
use serde::Serialize;

/// Address for which the system lists the apps.
const WEB_ADDRESS: &str = "https://";

/// Activity that browsers declare to continue the reading from another device.
const BROWSING_ACTIVITY: &str = "NSUserActivityTypeBrowsingWeb";

/// Type of the web pages that browsers open from files.
const PAGE_TYPE: &str = "public.html";

/// Side of an icon in pixels.
const ICON_SIZE: f64 = 64.0;

/// Installed browser.
#[derive(Serialize)]
pub struct Browser {
    /// Bundle identifier.
    pub id: String,
    pub name: String,
    /// Address of the picture with the icon.
    icon: String,
    #[serde(skip)]
    path: PathBuf,
}

/// Returns a list of strings from the information of an app.
fn read_strings(bundle: &NSBundle, key: &str) -> Vec<String> {
    bundle
        .objectForInfoDictionaryKey(&NSString::from_str(key))
        .and_then(|value| value.downcast::<NSArray>().ok())
        .map(|items| {
            items
                .iter()
                .filter_map(|item| Some(item.downcast::<NSString>().ok()?.to_string()))
                .collect()
        })
        .unwrap_or_default()
}

/// Returns true if an app declares that it opens web pages from files.
fn opens_pages(bundle: &NSBundle) -> bool {
    bundle
        .objectForInfoDictionaryKey(&NSString::from_str("CFBundleDocumentTypes"))
        .and_then(|value| value.downcast::<NSArray>().ok())
        .is_some_and(|types| {
            types
                .iter()
                .filter_map(|item| item.downcast::<NSDictionary>().ok())
                .filter_map(|item| item.objectForKey(&NSString::from_str("LSItemContentTypes")))
                .filter_map(|value| value.downcast::<NSArray>().ok())
                .flat_map(|names| names.to_vec())
                .filter_map(|name| name.downcast::<NSString>().ok())
                .any(|name| name.to_string() == PAGE_TYPE)
        })
}

/// Draws the icon of an app and returns it as the address of a picture.
fn read_icon(workspace: &NSWorkspace, path: &NSString) -> Option<String> {
    let mut frame = NSRect::new(NSPoint::ZERO, NSSize::new(ICON_SIZE, ICON_SIZE));
    let icon = workspace.iconForFile(path);
    // SAFETY: the frame lives until the end of the call, and there are no hints.
    let image = unsafe { icon.CGImageForProposedRect_context_hints(&mut frame, None, None) }?;
    let bitmap = NSBitmapImageRep::initWithCGImage(NSBitmapImageRep::alloc(), &image);
    // SAFETY: the dictionary of the properties is empty.
    let data = unsafe {
        bitmap.representationUsingType_properties(NSBitmapImageFileType::PNG, &NSDictionary::new())
    }?;
    Some(format!(
        "data:image/png;base64,{}",
        STANDARD.encode(data.to_vec())
    ))
}

/// Returns the installed browsers.
///
/// - asks the system for the apps that open web addresses
/// - keeps the apps that declare web browsing or open web pages from files
/// - keeps one copy of each app
/// - sorts the browsers by name
pub fn list() -> Vec<Browser> {
    let workspace = NSWorkspace::sharedWorkspace();
    let Some(address) = NSURL::URLWithString(&NSString::from_str(WEB_ADDRESS)) else {
        return Vec::new();
    };
    let mut browsers: Vec<Browser> = Vec::new();
    for url in workspace.URLsForApplicationsToOpenURL(&address) {
        let browser = NSBundle::bundleWithURL(&url)
            .filter(|bundle| {
                read_strings(bundle, "NSUserActivityTypes")
                    .iter()
                    .any(|activity| activity == BROWSING_ACTIVITY)
                    || opens_pages(bundle)
            })
            .and_then(|bundle| {
                let path = url.path()?;
                Some(Browser {
                    id: bundle.bundleIdentifier()?.to_string(),
                    name: PathBuf::from(path.to_string())
                        .file_stem()?
                        .to_string_lossy()
                        .into_owned(),
                    icon: read_icon(&workspace, &path)?,
                    path: path.to_string().into(),
                })
            });
        if let Some(browser) = browser
            && browsers.iter().all(|other| other.id != browser.id)
        {
            browsers.push(browser);
        }
    }
    browsers.sort_by_key(|browser| browser.name.to_lowercase());
    browsers
}

/// Opens a web address in a browser.
///
/// - finds the browser by its bundle identifier
/// - refuses the addresses that do not belong to the web
/// - returns false if the page is not opened
pub fn open(id: &str, url: &str) -> bool {
    let is_web = url.starts_with("https://") || url.starts_with("http://");
    is_web
        && list()
            .into_iter()
            .find(|browser| browser.id == id)
            .is_some_and(|browser| {
                Command::new("/usr/bin/open")
                    .arg("-a")
                    .args([browser.path.as_os_str(), url.as_ref()])
                    .status()
                    .is_ok_and(|status| status.success())
            })
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn finds_safari_with_its_icon() {
        let browsers = list();
        for browser in &browsers {
            println!("{} {} {}", browser.id, browser.name, browser.icon.len());
        }
        let safari = browsers
            .iter()
            .find(|browser| browser.id == "com.apple.Safari")
            .unwrap();
        assert!(safari.icon.starts_with("data:image/png;base64,iVBOR"));
    }

    #[test]
    fn opens_only_web_addresses() {
        assert!(!open("com.apple.Safari", "file:///etc/hosts"));
        assert!(!open("test.unknown", "https://a.test"));
    }
}
