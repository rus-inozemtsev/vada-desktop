//! @see https://github.com/rus-inozemtsev/plotno-desktop
//! @see https://github.com/rus-inozemtsev/vada#synchronization
//! @see https://docs.rs/ureq/latest/ureq/struct.RequestBuilder.html
//! @see https://doc.rust-lang.org/std/sync/mpsc/struct.Receiver.html#method.recv_timeout

use std::{
    sync::{
        Mutex, OnceLock, PoisonError,
        mpsc::{RecvTimeoutError, Sender, channel},
    },
    thread,
    time::Duration,
};

use plotno_desktop::{account::parse_user_id, http::CLIENT};
use serde::Serialize;
use tauri::AppHandle;

use crate::{
    account::{self, ACCOUNT},
    config::VADA_URL,
    error::SaveError,
    library::{self, Changes, Contents},
    profile, tray, window,
};

/// Interval between exchanges when nothing changes on this computer.
const INTERVAL: Duration = Duration::from_secs(5 * 60);

/// Largest size of an answer in bytes.
const MAX_ANSWER_SIZE: u64 = 256 * 1024 * 1024;

/// Channel that starts an exchange.
static REQUESTS: OnceLock<Sender<()>> = OnceLock::new();

/// State of the exchange with the service.
#[derive(Clone, Copy, Debug, PartialEq, Serialize)]
#[serde(rename_all = "camelCase")]
pub enum Status {
    /// The latest exchange succeeded.
    Synced,
    /// An exchange is in progress.
    Syncing,
    /// The service cannot be reached.
    Offline,
    /// The latest exchange failed for another reason.
    Failed,
}

/// Current state of the exchange.
static STATUS: Mutex<Status> = Mutex::new(Status::Syncing);

/// Returns the state of the exchange.
pub fn status() -> Status {
    *STATUS.lock().unwrap_or_else(PoisonError::into_inner)
}

/// Replaces the state of the exchange and updates the window.
fn set_status(app: &AppHandle, status: Status) {
    *STATUS.lock().unwrap_or_else(PoisonError::into_inner) = status;
    window::refresh(app);
}

/// Asks the background thread to exchange the changes with the service.
pub fn request() {
    if let Some(requests) = REQUESTS.get() {
        let _ = requests.send(());
    }
}

/// Exchanges the changes with the service in the background.
///
/// - runs an exchange at launch, on a request and at every interval
/// - skips the exchange if the user is signed out
/// - updates the menu and the window
pub fn start(app: &AppHandle) {
    let app = app.clone();
    let (sender, receiver) = channel();
    if REQUESTS.set(sender).is_err() {
        return;
    }
    thread::spawn(move || {
        loop {
            if account::is_signed_in() {
                set_status(&app, Status::Syncing);
                let result = exchange();
                if let Err(error) = &result {
                    eprintln!("Failed to exchange the bookmarks: {error:?}");
                }
                tray::refresh(&app);
                set_status(
                    &app,
                    match result {
                        Ok(()) => Status::Synced,
                        Err(SaveError::Offline) => Status::Offline,
                        Err(_) => Status::Failed,
                    },
                );
            }
            if receiver.recv_timeout(INTERVAL) == Err(RecvTimeoutError::Disconnected) {
                return;
            }
            while receiver.try_recv().is_ok() {}
        }
    });
}

/// Sends the changes to the service and returns the status with the answer.
fn send(token: &str, changes: &Changes) -> Result<(u16, Option<Contents>), SaveError> {
    let mut answer = CLIENT
        .post(format!("{VADA_URL}/api/sync"))
        .header("authorization", format!("Bearer {token}"))
        .send_json(changes)?;
    let status = answer.status().as_u16();
    let contents = (status == 200)
        .then(|| {
            answer
                .body_mut()
                .with_config()
                .limit(MAX_ANSWER_SIZE)
                .read_json()
        })
        .transpose()?;
    Ok((status, contents))
}

/// Makes the bookmarks on this computer and in the account the same.
///
/// - sends the changes of this computer
/// - repeats the request with a new access token if the service rejects the current one
/// - replaces the local data with the answer
/// - starts again if the local data has changed during the request
fn exchange() -> Result<(), SaveError> {
    let mut is_token_new = false;
    loop {
        let token = account::access_token()?;
        let user_id = parse_user_id(&token)?;
        profile::update(&user_id, &token)?;
        let (changes, revision) = library::lock().changes_for(&user_id)?;
        match send(&token, &changes)? {
            (200, Some(contents)) => {
                if library::lock().accept(contents, revision)? {
                    return profile::mark_synced(&user_id);
                }
            }
            (401, _) if !is_token_new => {
                ACCOUNT.expire_access_token(&token);
                is_token_new = true;
            }
            (401, _) => return Err(SaveError::SignedOut),
            (status, _) => return Err(SaveError::Failed(format!("sync status {status}"))),
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    #[ignore = "needs the service and an auth server that signs in without a user"]
    fn moves_local_bookmarks_to_the_account() {
        let path = std::env::temp_dir().join(format!("vada-{}.json", uuid::Uuid::new_v4()));
        library::open(path.clone()).unwrap();
        profile::open(path.with_extension("profile.json")).unwrap();
        let folder = library::lock().add_folder("Offline", None).unwrap();
        library::lock()
            .add_bookmark("https://example.com/offline", "Offline", Some(folder))
            .unwrap();
        assert!(matches!(exchange(), Err(SaveError::SignedOut)));
        ACCOUNT
            .sign_in("en", |page| {
                let page = page.to_string();
                std::thread::spawn(move || ureq::get(&page).call().unwrap());
                Ok::<_, SaveError>(())
            })
            .unwrap();
        exchange().unwrap();
        let profile = profile::load();
        assert!(profile.user.email.is_some() && profile.synced_at.is_some());
        ACCOUNT.expire_access_token(&ACCOUNT.access_token().unwrap());
        exchange().unwrap();
        let library = library::lock();
        assert!(!library.has_changes());
        let is_saved = |url| {
            library
                .contents()
                .bookmarks
                .iter()
                .any(|item| item.url == url)
        };
        assert!(is_saved("https://example.com/offline"));
        account::sign_out().unwrap();
        assert_eq!(profile::load(), profile::Profile::default());
        assert!(is_saved("https://example.com/offline"));
    }
}
