//! @see https://doc.rust-lang.org/std/fmt/trait.Display.html

use std::fmt;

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

impl fmt::Display for SaveError {
    /// Writes a short text that fits in the menu bar.
    fn fmt(&self, formatter: &mut fmt::Formatter<'_>) -> fmt::Result {
        formatter.write_str(match self {
            Self::NoBrowser => "Open a browser first",
            Self::NoPage => "No page to save",
            Self::NoAutomationAccess => "Allow access in Automation",
            Self::NoAccessibilityAccess => "Allow access in Accessibility",
            Self::SignedOut => "Sign in first",
            Self::SignInCancelled => "Not signed in",
            Self::Offline => "No connection",
            Self::Failed(_) => "Something went wrong",
        })
    }
}
