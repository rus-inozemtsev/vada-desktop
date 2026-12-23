//! @see https://docs.rs/core-graphics/latest/core_graphics/event/struct.CGEvent.html
//! @see https://docs.rs/objc2-application-services/latest/objc2_application_services/fn.AXIsProcessTrustedWithOptions.html

use std::{
    ptr::{NonNull, null},
    thread::sleep,
    time::{Duration, Instant},
};

use core_graphics::{
    event::{CGEvent, CGEventFlags, CGKeyCode, KeyCode},
    event_source::{CGEventSource, CGEventSourceStateID},
};
use objc2_application_services::{
    AXError, AXIsProcessTrustedWithOptions, AXUIElement, kAXTrustedCheckOptionPrompt,
};
use objc2_core_foundation::{CFBoolean, CFDictionary, CFRetained, CFString, CFType};

use crate::{browser::Page, clipboard, error::SaveError};

/// Time that the browser gets to move the focus to the address bar.
const FOCUS_DELAY: Duration = Duration::from_millis(120);

/// Longest wait for the browser to change the clipboard.
const COPY_TIMEOUT: Duration = Duration::from_secs(1);

/// Interval between checks of the clipboard.
const POLL_INTERVAL: Duration = Duration::from_millis(20);

/// Checks the accessibility permission. The system shows its request if it is not granted.
fn has_access() -> bool {
    let options = CFDictionary::from_slices(
        &[unsafe { kAXTrustedCheckOptionPrompt }],
        &[CFBoolean::new(true)],
    );
    unsafe { AXIsProcessTrustedWithOptions(Some(options.as_opaque())) }
}

/// Sends a key press with the given modifiers to a process.
fn press(pid: i32, key: CGKeyCode, flags: CGEventFlags) -> Result<(), SaveError> {
    for is_down in [true, false] {
        let source = CGEventSource::new(CGEventSourceStateID::Private)
            .map_err(|_| SaveError::other("cannot create an event source"))?;
        let event = CGEvent::new_keyboard_event(source, key, is_down)
            .map_err(|_| SaveError::other("cannot create a key event"))?;
        event.set_flags(flags);
        event.post_to_pid(pid);
    }
    Ok(())
}

/// Waits until the clipboard differs from the given version.
fn wait_for_copy(version: isize) -> Result<(), SaveError> {
    let start = Instant::now();
    while clipboard::version() == version {
        if start.elapsed() > COPY_TIMEOUT {
            return Err(SaveError::NoPage);
        }
        sleep(POLL_INTERVAL);
    }
    Ok(())
}

/// Reads the title of the focused window of a process.
fn read_window_title(pid: i32) -> Option<String> {
    /// Reads an attribute of an accessibility element.
    fn read(element: &AXUIElement, name: &'static str) -> Option<CFRetained<CFType>> {
        let mut value: *const CFType = null();
        let status = unsafe {
            element
                .copy_attribute_value(&CFString::from_static_str(name), NonNull::from(&mut value))
        };
        if status != AXError::Success {
            return None;
        }
        NonNull::new(value.cast_mut()).map(|value| unsafe { CFRetained::from_raw(value) })
    }

    let app = unsafe { AXUIElement::new_application(pid) };
    let window = read(&app, "AXFocusedWindow")?
        .downcast::<AXUIElement>()
        .ok()?;
    let title = read(&window, "AXTitle")?.downcast::<CFString>().ok()?;
    Some(title.to_string())
}

/// Removes the name of the browser from the end of a window title.
fn strip_browser_name<'a>(title: &'a str, browser: &str) -> &'a str {
    [" \u{2014} ", " - "]
        .iter()
        .filter_map(|separator| title.rsplit_once(separator))
        .find(|(_, suffix)| suffix.contains(browser))
        .map_or(title, |(page, _)| page)
}

/// Reads the active tab with the keyboard shortcuts of the browser.
///
/// - checks the accessibility permission
/// - reads the title of the window
/// - moves the focus to the address bar, copies its text and closes the suggestions
/// - restores the previous contents of the clipboard
pub fn read_page(pid: i32, browser: &str) -> Result<Page, SaveError> {
    if !has_access() {
        return Err(SaveError::NoAccessibilityAccess);
    }
    let title = read_window_title(pid).unwrap_or_default();
    let snapshot = clipboard::save();
    let version = clipboard::version();
    press(pid, KeyCode::ANSI_L, CGEventFlags::CGEventFlagCommand)?;
    sleep(FOCUS_DELAY);
    press(pid, KeyCode::ANSI_C, CGEventFlags::CGEventFlagCommand)?;
    let copied = wait_for_copy(version).map(|_| clipboard::read_text().unwrap_or_default());
    press(pid, KeyCode::ESCAPE, CGEventFlags::CGEventFlagNull)?;
    if copied.is_ok() {
        clipboard::restore(snapshot);
    }
    Page::new(&copied?, strip_browser_name(&title, browser))
}

#[cfg(test)]
mod tests {
    use super::strip_browser_name;

    #[test]
    fn strips_only_the_browser_name() {
        assert_eq!(
            strip_browser_name("A \u{2014} B \u{2014} Mozilla Firefox", "Firefox"),
            "A \u{2014} B"
        );
        assert_eq!(strip_browser_name("A - B", "Firefox"), "A - B");
    }
}
