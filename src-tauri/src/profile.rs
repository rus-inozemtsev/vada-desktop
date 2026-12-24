//! Name and email of the signed-in user and the time of the latest synchronization.
//!
//! @see https://openid.net/specs/openid-connect-core-1_0.html#UserInfo
//! @see https://better-auth.com/docs/plugins/oauth-provider

use std::{
    fs, io,
    path::PathBuf,
    sync::OnceLock,
    time::{SystemTime, UNIX_EPOCH},
};

use serde::{Deserialize, Serialize};

use crate::{
    config::AUTH_URL,
    error::SaveError,
    http::{CLIENT, convert_error},
};

/// File with the profile.
static PATH: OnceLock<PathBuf> = OnceLock::new();

/// Signed-in user as the auth service describes them.
#[derive(Clone, Debug, Default, PartialEq, Serialize, Deserialize)]
pub struct User {
    pub name: Option<String>,
    pub email: Option<String>,
}

/// Contents of the file that exists while the user is signed in.
#[derive(Clone, Debug, Default, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Profile {
    user_id: String,
    pub user: User,
    /// Number of milliseconds between the Unix epoch and the latest successful synchronization.
    pub synced_at: Option<u64>,
}

/// Sets the file with the profile.
pub fn open(path: PathBuf) -> Result<(), SaveError> {
    PATH.set(path)
        .map_err(|_| SaveError::other("the profile is already open"))
}

/// Returns the saved profile, or an empty one if there is none.
pub fn load() -> Profile {
    PATH.get()
        .and_then(|path| fs::read(path).ok())
        .and_then(|file| serde_json::from_slice(&file).ok())
        .unwrap_or_default()
}

/// Writes the profile to the file.
fn save(profile: &Profile) -> Result<(), SaveError> {
    let Some(path) = PATH.get() else {
        return Ok(());
    };
    let text = serde_json::to_vec(profile).map_err(SaveError::other)?;
    fs::write(path, text).map_err(SaveError::other)
}

/// Deletes the profile from this computer.
pub fn clear() -> Result<(), SaveError> {
    match PATH.get().map(fs::remove_file) {
        Some(Err(error)) if error.kind() != io::ErrorKind::NotFound => Err(SaveError::other(error)),
        _ => Ok(()),
    }
}

/// Requests the name and the email of the user.
fn request_user(token: &str) -> Result<User, SaveError> {
    let mut answer = CLIENT
        .get(format!("{AUTH_URL}/oauth2/userinfo"))
        .header("authorization", format!("Bearer {token}"))
        .call()
        .map_err(convert_error)?;
    match answer.status().as_u16() {
        200 => answer.body_mut().read_json().map_err(convert_error),
        status => Err(SaveError::Failed(format!("userinfo status {status}"))),
    }
}

/// Prepares the profile of the user who is signed in.
///
/// - starts an empty profile if the saved one belongs to another user
/// - requests the name and the email if they are not saved
/// - leaves them empty if the request fails, so that the next synchronization repeats it
pub fn update(user_id: &str, token: &str) -> Result<(), SaveError> {
    let mut profile = load();
    if profile.user_id == user_id && profile.user.email.is_some() {
        return Ok(());
    }
    if profile.user_id != user_id {
        profile = Profile {
            user_id: user_id.into(),
            ..Profile::default()
        };
    }
    match request_user(token) {
        Ok(user) => profile.user = user,
        Err(error) => eprintln!("Failed to load the name of the user: {error:?}"),
    }
    save(&profile)
}

/// Remembers that the synchronization of the user has just succeeded.
pub fn mark_synced() -> Result<(), SaveError> {
    let mut profile = load();
    let time = SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map_err(SaveError::other)?;
    profile.synced_at = Some(time.as_millis() as u64);
    save(&profile)
}
