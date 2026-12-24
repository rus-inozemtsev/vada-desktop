//! @see https://doc.rust-lang.org/std/macro.option_env.html

/// Public address of Vada. It is also the resource for which access tokens are issued.
pub const VADA_URL: &str = match option_env!("VADA_URL") {
    Some(url) => url,
    None => "https://vada.plotno.by",
};

/// Path of the bookmark manager on the website.
pub const APP_PATH: &str = "/app";

/// Address of the auth API. It is also the issuer of the tokens.
pub const AUTH_URL: &str = match option_env!("VADA_AUTH_URL") {
    Some(url) => url,
    None => "https://auth.plotno.by/api/auth",
};

/// Identifier of the app in the auth service.
pub const CLIENT_ID: &str = "vada-desktop";
