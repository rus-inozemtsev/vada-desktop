//! @see https://github.com/rus-inozemtsev/plotno-desktop
//! @see https://doc.rust-lang.org/std/fmt/trait.Display.html

use std::fmt;

use plotno_desktop::error::Error;

use crate::messages::TEXTS;

/// Reason why a page was not saved.
#[derive(Debug)]
pub enum SaveError {
    /// The active app is not a browser.
    NoBrowser,
    /// The browser has no open web page.
    NoPage,
    /// The user has not allowed the app to control the browser.
    NoAutomationAccess,
    /// The user has not allowed the app to press keys.
    NoAccessibilityAccess,
    /// The user is not signed in.
    SignedOut,
    /// The user did not finish the sign-in.
    SignInCancelled,
    /// The service cannot be reached.
    Offline,
    /// Any other failure, with its description.
    Failed(String),
}

impl SaveError {
    /// Wraps an unexpected error.
    pub fn other(error: impl fmt::Display) -> Self {
        Self::Failed(error.to_string())
    }
}

impl From<Error> for SaveError {
    fn from(error: Error) -> Self {
        match error {
            Error::SignedOut => Self::SignedOut,
            Error::SignInCancelled => Self::SignInCancelled,
            Error::Offline => Self::Offline,
            Error::Failed(details) => Self::Failed(details),
        }
    }
}

impl From<ureq::Error> for SaveError {
    fn from(error: ureq::Error) -> Self {
        Error::from(error).into()
    }
}

impl fmt::Display for SaveError {
    /// Writes a short text that fits in the menu bar.
    fn fmt(&self, formatter: &mut fmt::Formatter<'_>) -> fmt::Result {
        formatter.write_str(match self {
            Self::NoBrowser => TEXTS.no_browser,
            Self::NoPage => TEXTS.no_page,
            Self::NoAutomationAccess => TEXTS.no_automation_access,
            Self::NoAccessibilityAccess => TEXTS.no_accessibility_access,
            Self::SignedOut => TEXTS.sign_in_first,
            Self::SignInCancelled => TEXTS.sign_in_cancelled,
            Self::Offline => TEXTS.offline,
            Self::Failed(_) => TEXTS.failed,
        })
    }
}
