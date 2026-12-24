//! @see https://github.com/rus-inozemtsev/plotno-desktop#sign-in

use plotno_desktop::{
    account::{Account, Options},
    error::Error,
};

use crate::{
    config::{AUTH_URL, VADA_URL},
    error::SaveError,
    profile,
};

/// Account of the user on this computer.
pub static ACCOUNT: Account = Account::new(Options {
    app: "Vada",
    is_dark: false,
    auth_url: AUTH_URL,
    client_id: "vada-desktop",
    resource: VADA_URL,
    keychain_service: "by.plotno.vada",
});

/// Deletes the profile if the sign-in has ended, and converts the result of a request.
fn check<T>(result: Result<T, Error>) -> Result<T, SaveError> {
    if matches!(result, Err(Error::SignedOut)) {
        profile::clear()?;
    }
    result.map_err(Into::into)
}

/// Returns a valid access token.
pub fn access_token() -> Result<String, SaveError> {
    check(ACCOUNT.access_token())
}

/// Returns the identifier of the user.
pub fn user_id() -> Result<String, SaveError> {
    check(ACCOUNT.user_id())
}

/// Returns true if the app has a refresh token.
pub fn is_signed_in() -> bool {
    ACCOUNT.is_signed_in().unwrap_or(false)
}

/// Signs the user out.
///
/// - deletes the profile
/// - deletes the tokens and revokes the refresh token
/// - deletes the profile that a synchronization saved in the meantime
pub fn sign_out() -> Result<(), SaveError> {
    if let Err(error) = profile::clear() {
        eprintln!("Failed to delete the profile: {error:?}");
    }
    ACCOUNT.sign_out()?;
    profile::clear()
}
