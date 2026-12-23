//! @see https://github.com/rus-inozemtsev/vada#api
//! @see https://docs.rs/ureq/latest/ureq/struct.RequestBuilder.html

use crate::{
    account,
    browser::Page,
    config::VADA_URL,
    error::SaveError,
    http::{CLIENT, convert_error},
};

/// Result of saving a page.
#[derive(Debug, PartialEq)]
pub enum Saved {
    /// The page was added to the bookmarks.
    Added,
    /// The page was already in the bookmarks.
    Existing,
}

/// Sends a page to the service and returns the status of the answer.
fn send(page: &Page) -> Result<u16, SaveError> {
    let token = account::access_token()?;
    CLIENT
        .post(format!("{VADA_URL}/api/bookmarks"))
        .header("authorization", format!("Bearer {token}"))
        .send_json(page)
        .map(|answer| answer.status().as_u16())
        .map_err(convert_error)
}

/// Adds a page to the bookmarks of the user.
///
/// - sends the page to the service
/// - repeats the request with a new access token if the service rejects the current one
pub fn save(page: &Page) -> Result<Saved, SaveError> {
    let mut status = send(page)?;
    if status == 401 {
        account::expire_access_token();
        status = send(page)?;
    }
    match status {
        201 => Ok(Saved::Added),
        200 => Ok(Saved::Existing),
        401 => Err(SaveError::SignedOut),
        status => Err(SaveError::Failed(format!("bookmark status {status}"))),
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    #[ignore = "needs the service and an auth server that signs in without a user"]
    fn signs_in_and_saves_a_page() {
        account::sign_in(|page| {
            let page = page.to_string();
            std::thread::spawn(move || ureq::get(&page).call().unwrap());
            Ok(())
        })
        .unwrap();
        assert!(account::is_signed_in());
        let page = Page::new("https://example.com/desktop", "Desktop").unwrap();
        assert_eq!(save(&page).unwrap(), Saved::Added);
        account::expire_access_token();
        assert_eq!(save(&page).unwrap(), Saved::Existing);
        account::sign_out().unwrap();
        assert!(matches!(save(&page), Err(SaveError::SignedOut)));
    }
}
