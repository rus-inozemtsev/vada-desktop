//! @see https://doc.rust-lang.org/std/fs/fn.rename.html
//! @see https://serde.rs/field-attrs.html
//! @see https://docs.rs/uuid/latest/uuid/struct.Uuid.html#method.new_v4

use std::{
    collections::{HashMap, HashSet},
    fs, io,
    path::PathBuf,
    sync::{Mutex, MutexGuard, OnceLock, PoisonError},
    time::{SystemTime, UNIX_EPOCH},
};

use serde::{Deserialize, Serialize};
use url::Url;
use uuid::Uuid;

use crate::error::SaveError;

/// Longest name of a folder, in characters.
const MAX_NAME_LENGTH: usize = 200;

/// Longest title of a bookmark, in characters.
pub const MAX_TITLE_LENGTH: usize = 1000;

/// Largest number of replaced versions of an item.
const MAX_SENT: usize = 100;

/// Longest address of a bookmark, in bytes.
const MAX_URL_LENGTH: usize = 8192;

/// Folder of bookmarks.
#[derive(Clone, Debug, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Folder {
    pub id: Uuid,
    pub parent_id: Option<Uuid>,
    pub name: String,
}

/// Saved address of a page.
#[derive(Clone, Debug, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Bookmark {
    pub id: Uuid,
    pub folder_id: Option<Uuid>,
    pub url: String,
    pub title: String,
    /// Number of milliseconds between the Unix epoch and the time when the bookmark was added.
    pub created_at: u64,
}

/// All folders and bookmarks.
#[derive(Clone, Debug, Default, PartialEq, Serialize, Deserialize)]
pub struct Contents {
    pub folders: Vec<Folder>,
    pub bookmarks: Vec<Bookmark>,
}

/// Folder or bookmark that has an identifier.
trait Item: Clone + PartialEq {
    /// Returns the identifier.
    fn id(&self) -> Uuid;
}

impl Item for Folder {
    fn id(&self) -> Uuid {
        self.id
    }
}

impl Item for Bookmark {
    fn id(&self) -> Uuid {
        self.id
    }
}

/// Version of an item that this computer has replaced.
#[derive(Clone, Debug, PartialEq, Serialize, Deserialize)]
pub struct Version<T> {
    pub id: Uuid,
    pub item: T,
}

/// What this computer knows about an item that it has changed or deleted.
#[derive(Clone, Debug, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Origin<T> {
    pub id: Uuid,
    /// Item after the last exchange, or nothing for an item that was added on this computer.
    pub base: Option<T>,
    /// Identifier of the current version.
    pub version: Uuid,
    /// Versions that this computer has replaced since then.
    pub sent: Vec<Version<T>>,
    /// Tells whether the user has deleted the item and returned it.
    pub is_returned: bool,
}

impl<T> Origin<T> {
    /// Describes an item that was not changed before.
    fn new(id: Uuid, base: Option<T>) -> Self {
        Self {
            id,
            base,
            version: Uuid::new_v4(),
            sent: Vec::new(),
            is_returned: false,
        }
    }
}

/// Adds the previous versions of the changed items of one kind to their origins.
///
/// - keeps the version of the last exchange when an item changes for the first time
/// - then keeps each version that a change replaces
fn add_versions<T: Item>(
    origins: &mut HashMap<Uuid, Origin<T>>,
    before: &[T],
    after: &[T],
    previously_pending: &HashSet<Uuid>,
    changed: &HashSet<Uuid>,
) {
    let current: HashMap<Uuid, &T> = after.iter().map(|item| (item.id(), item)).collect();
    let known: HashSet<Uuid> = before.iter().map(Item::id).collect();
    for item in before {
        let id = item.id();
        let is_replaced = current.get(&id) != Some(&item);
        if previously_pending.contains(&id) {
            if let Some(origin) = origins.get_mut(&id).filter(|_| is_replaced) {
                origin.sent.push(Version {
                    id: origin.version,
                    item: item.clone(),
                });
                origin.version = Uuid::new_v4();
                if origin.sent.len() > MAX_SENT {
                    origin.sent.remove(0);
                }
            }
        } else if is_replaced || changed.contains(&id) {
            origins.insert(id, Origin::new(id, Some(item.clone())));
        }
    }
    for id in current.into_keys() {
        if changed.contains(&id) && !known.contains(&id) && !previously_pending.contains(&id) {
            origins.insert(id, Origin::new(id, None));
        }
    }
}

/// Describes the items of one kind as added on this computer.
fn describe_added<T: Item>(items: &[T]) -> HashMap<Uuid, Origin<T>> {
    items
        .iter()
        .map(|item| (item.id(), Origin::new(item.id(), None)))
        .collect()
}

/// Changes that the service has not received.
#[derive(Clone, Debug, PartialEq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Changes {
    /// Revision of the library of the service if the bookmarks on this computer are its exact copy.
    #[serde(skip_serializing_if = "Option::is_none")]
    pub revision: Option<String>,
    pub folders: Vec<Folder>,
    pub bookmarks: Vec<Bookmark>,
    pub deleted_folders: HashSet<Uuid>,
    pub deleted_bookmarks: HashSet<Uuid>,
    pub folder_origins: Vec<Origin<Folder>>,
    pub bookmark_origins: Vec<Origin<Bookmark>>,
}

/// Answer of the service to the changes.
#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Answer {
    /// Revision of the library of the service.
    revision: Option<String>,
    /// Tells whether this computer has sent the revision of the same library.
    #[serde(default)]
    is_unchanged: bool,
    /// Folders of the library. They are left out if it is unchanged.
    folders: Option<Vec<Folder>>,
    /// Bookmarks of the library. They are left out if it is unchanged.
    bookmarks: Option<Vec<Bookmark>>,
}

/// Contents of the file with the bookmarks.
#[derive(Clone, Debug, Default, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", default)]
struct Data {
    #[serde(flatten)]
    contents: Contents,
    /// Folders and bookmarks that were added or edited after the last exchange with the service.
    changed: HashSet<Uuid>,
    deleted_folders: HashSet<Uuid>,
    deleted_bookmarks: HashSet<Uuid>,
    /// Origins of the changed and deleted items by their identifiers.
    folder_origins: HashMap<Uuid, Origin<Folder>>,
    bookmark_origins: HashMap<Uuid, Origin<Bookmark>>,
    /// Identifier of the user with whose account the data was exchanged.
    user_id: Option<String>,
    /// Revision of the library of the service that the contents are a copy of.
    library_revision: Option<String>,
}

/// Result of saving a page.
#[derive(Debug, PartialEq)]
pub enum Saved {
    /// The page was added to the bookmarks.
    Added,
    /// The page was already in the bookmarks.
    Existing,
}

/// Reason why a change is not allowed.
#[derive(Debug)]
pub enum ChangeError {
    /// The address does not belong to the web.
    InvalidUrl,
    /// Another bookmark has the same address.
    BookmarkExists,
    /// The change needs an item that does not exist, or puts a folder inside itself.
    Rejected,
    /// The file was not written.
    NotWritten(SaveError),
}

impl From<SaveError> for ChangeError {
    fn from(error: SaveError) -> Self {
        Self::NotWritten(error)
    }
}

/// Bookmarks that are stored on this computer.
pub struct Library {
    path: PathBuf,
    data: Data,
    /// Number of changes since the launch.
    revision: u64,
}

/// Bookmarks of the running app.
static LIBRARY: OnceLock<Mutex<Library>> = OnceLock::new();

/// Opens the file with the bookmarks for the running app.
pub fn open(path: PathBuf) -> Result<(), SaveError> {
    let library = Library::load(path)?;
    LIBRARY
        .set(Mutex::new(library))
        .map_err(|_| SaveError::other("the bookmarks are already open"))
}

/// Locks the bookmarks of the running app.
pub fn lock() -> MutexGuard<'static, Library> {
    LIBRARY
        .get()
        .expect("the bookmarks are opened at launch")
        .lock()
        .unwrap_or_else(PoisonError::into_inner)
}

/// Converts an address to its canonical form if it belongs to the web.
fn normalize_url(text: &str) -> Result<String, ChangeError> {
    Url::parse(text.trim())
        .ok()
        .filter(|url| matches!(url.scheme(), "http" | "https"))
        .map(String::from)
        .filter(|url| url.len() <= MAX_URL_LENGTH)
        .ok_or(ChangeError::InvalidUrl)
}

/// Removes the outer spaces of a text and shortens it.
fn clean(text: &str, max_length: usize) -> String {
    text.trim().chars().take(max_length).collect()
}

/// Returns the current time in the format of the bookmarks.
fn now() -> u64 {
    SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map_or(0, |time| time.as_millis() as u64)
}

impl Data {
    /// Checks that a folder exists. The top level always exists.
    fn check_folder(&self, id: Option<Uuid>) -> Result<(), ChangeError> {
        let exists = id.is_none_or(|id| self.contents.folders.iter().any(|item| item.id == id));
        exists.then_some(()).ok_or(ChangeError::Rejected)
    }

    /// Checks whether a folder is the given one or is inside it.
    fn is_inside(&self, id: Option<Uuid>, ancestor: Uuid) -> bool {
        let parents: HashMap<Uuid, Option<Uuid>> = self
            .contents
            .folders
            .iter()
            .map(|folder| (folder.id, folder.parent_id))
            .collect();
        let mut next = id;
        for _ in 0..=parents.len() {
            match next {
                Some(id) if id == ancestor => return true,
                Some(id) => next = parents.get(&id).copied().flatten(),
                None => return false,
            }
        }
        true
    }
}

impl Library {
    /// Reads the file with the bookmarks.
    ///
    /// - starts with no bookmarks if there is no file
    /// - renames a damaged file and starts with no bookmarks
    /// - returns an error if the file cannot be read
    fn load(path: PathBuf) -> Result<Self, SaveError> {
        let data = match fs::read(&path) {
            Ok(file) => match serde_json::from_slice(&file) {
                Ok(data) => data,
                Err(error) => {
                    let copy = path.with_extension(format!("damaged-{}.json", now()));
                    eprintln!("The bookmarks are damaged, see {}: {error}", copy.display());
                    fs::rename(&path, copy).map_err(SaveError::other)?;
                    Data::default()
                }
            },
            Err(error) if error.kind() == io::ErrorKind::NotFound => Data::default(),
            Err(error) => return Err(SaveError::other(error)),
        };
        Ok(Self {
            path,
            data,
            revision: 0,
        })
    }

    /// Replaces the data.
    ///
    /// - writes the new data to a temporary file
    /// - puts it in place of the previous file
    /// - keeps the previous data if the file is not written
    fn commit(&mut self, data: Data) -> Result<(), SaveError> {
        if let Some(folder) = self.path.parent() {
            fs::create_dir_all(folder).map_err(SaveError::other)?;
        }
        let text = serde_json::to_vec(&data).map_err(SaveError::other)?;
        let draft = self.path.with_extension("tmp");
        fs::write(&draft, text)
            .and_then(|_| fs::File::open(&draft)?.sync_all())
            .and_then(|_| fs::rename(&draft, &self.path))
            .map_err(SaveError::other)?;
        self.data = data;
        self.revision += 1;
        Ok(())
    }

    /// Saves a change of the user together with the previous versions of the changed items.
    fn change(&mut self, mut data: Data) -> Result<(), SaveError> {
        let previous = &self.data;
        let pending = [
            &previous.changed,
            &previous.deleted_folders,
            &previous.deleted_bookmarks,
        ]
        .into_iter()
        .flatten()
        .copied()
        .collect();
        add_versions(
            &mut data.folder_origins,
            &previous.contents.folders,
            &data.contents.folders,
            &pending,
            &data.changed,
        );
        add_versions(
            &mut data.bookmark_origins,
            &previous.contents.bookmarks,
            &data.contents.bookmarks,
            &pending,
            &data.changed,
        );
        self.commit(data)
    }

    /// Returns all folders and bookmarks.
    pub fn contents(&self) -> &Contents {
        &self.data.contents
    }

    /// Returns true if there are changes that the service has not received.
    pub fn has_changes(&self) -> bool {
        !(self.data.changed.is_empty()
            && self.data.deleted_folders.is_empty()
            && self.data.deleted_bookmarks.is_empty())
    }

    /// Adds a bookmark if no bookmark has the same address.
    pub fn add_bookmark(
        &mut self,
        url: &str,
        title: &str,
        folder_id: Option<Uuid>,
    ) -> Result<Saved, ChangeError> {
        let url = normalize_url(url)?;
        self.data.check_folder(folder_id)?;
        if self
            .data
            .contents
            .bookmarks
            .iter()
            .any(|item| item.url == url)
        {
            return Ok(Saved::Existing);
        }
        let mut data = self.data.clone();
        let id = Uuid::new_v4();
        let title = clean(title, MAX_TITLE_LENGTH);
        data.contents.bookmarks.push(Bookmark {
            id,
            folder_id,
            title: if title.is_empty() { url.clone() } else { title },
            url,
            created_at: now(),
        });
        data.changed.insert(id);
        self.change(data)?;
        Ok(Saved::Added)
    }

    /// Replaces the address, the title and the folder of a bookmark.
    pub fn edit_bookmark(
        &mut self,
        id: Uuid,
        url: &str,
        title: &str,
        folder_id: Option<Uuid>,
    ) -> Result<(), ChangeError> {
        let url = normalize_url(url)?;
        self.data.check_folder(folder_id)?;
        let mut data = self.data.clone();
        let bookmarks = &mut data.contents.bookmarks;
        let is_kept = bookmarks
            .iter()
            .any(|item| item.id == id && item.url == url);
        if !is_kept && bookmarks.iter().any(|item| item.url == url) {
            return Err(ChangeError::BookmarkExists);
        }
        let bookmark = bookmarks
            .iter_mut()
            .find(|item| item.id == id)
            .ok_or(ChangeError::Rejected)?;
        let title = clean(title, MAX_TITLE_LENGTH);
        bookmark.title = if title.is_empty() { url.clone() } else { title };
        bookmark.url = url;
        bookmark.folder_id = folder_id;
        data.changed.insert(id);
        Ok(self.change(data)?)
    }

    /// Deletes a bookmark.
    pub fn delete_bookmark(&mut self, id: Uuid) -> Result<(), ChangeError> {
        let mut data = self.data.clone();
        data.contents.bookmarks.retain(|item| item.id != id);
        data.changed.remove(&id);
        data.deleted_bookmarks.insert(id);
        Ok(self.change(data)?)
    }

    /// Adds a folder and returns its identifier.
    pub fn add_folder(&mut self, name: &str, parent_id: Option<Uuid>) -> Result<Uuid, ChangeError> {
        let name = clean(name, MAX_NAME_LENGTH);
        self.data.check_folder(parent_id)?;
        if name.is_empty() {
            return Err(ChangeError::Rejected);
        }
        let mut data = self.data.clone();
        let id = Uuid::new_v4();
        data.contents.folders.push(Folder {
            id,
            parent_id,
            name,
        });
        data.changed.insert(id);
        self.change(data)?;
        Ok(id)
    }

    /// Replaces the name and the parent of a folder.
    pub fn edit_folder(
        &mut self,
        id: Uuid,
        name: &str,
        parent_id: Option<Uuid>,
    ) -> Result<(), ChangeError> {
        let name = clean(name, MAX_NAME_LENGTH);
        self.data.check_folder(parent_id)?;
        if name.is_empty() || self.data.is_inside(parent_id, id) {
            return Err(ChangeError::Rejected);
        }
        let mut data = self.data.clone();
        let folder = data
            .contents
            .folders
            .iter_mut()
            .find(|item| item.id == id)
            .ok_or(ChangeError::Rejected)?;
        folder.name = name;
        folder.parent_id = parent_id;
        data.changed.insert(id);
        Ok(self.change(data)?)
    }

    /// Deletes a folder and moves its contents one level up.
    pub fn delete_folder(&mut self, id: Uuid) -> Result<(), ChangeError> {
        let mut data = self.data.clone();
        let contents = &mut data.contents;
        let position = contents
            .folders
            .iter()
            .position(|item| item.id == id)
            .ok_or(ChangeError::Rejected)?;
        let parent_id = contents.folders.remove(position).parent_id;
        for folder in &mut contents.folders {
            if folder.parent_id == Some(id) {
                folder.parent_id = parent_id;
                data.changed.insert(folder.id);
            }
        }
        for bookmark in &mut contents.bookmarks {
            if bookmark.folder_id == Some(id) {
                bookmark.folder_id = parent_id;
                data.changed.insert(bookmark.id);
            }
        }
        data.changed.remove(&id);
        data.deleted_folders.insert(id);
        Ok(self.change(data)?)
    }

    /// Deletes everything from this computer without a change in the account.
    pub fn clear(&mut self) -> Result<(), SaveError> {
        self.commit(Data::default())
    }

    /// Prepares the data for the exchange with the account of a user.
    ///
    /// - does nothing if the data belongs to this account or was never exchanged
    /// - otherwise leaves out everything that the other account already has
    /// - returns the changes with the number of the current revision
    pub fn changes_for(&mut self, user_id: &str) -> Result<(Changes, u64), SaveError> {
        if self.data.user_id.as_deref() != Some(user_id) {
            let mut data = self.data.clone();
            if data.user_id.is_some() {
                let changed = &data.changed;
                data.contents
                    .folders
                    .retain(|item| changed.contains(&item.id));
                data.contents
                    .bookmarks
                    .retain(|item| changed.contains(&item.id));
                data.deleted_folders.clear();
                data.deleted_bookmarks.clear();
                data.folder_origins = describe_added(&data.contents.folders);
                data.bookmark_origins = describe_added(&data.contents.bookmarks);
                data.library_revision = None;
            }
            data.user_id = Some(user_id.into());
            self.commit(data)?;
        }
        let Data {
            contents,
            changed,
            deleted_folders,
            deleted_bookmarks,
            folder_origins,
            bookmark_origins,
            library_revision,
            ..
        } = &self.data;
        let changes = Changes {
            revision: library_revision.clone().filter(|_| !self.has_changes()),
            folders: contents
                .folders
                .iter()
                .filter(|item| changed.contains(&item.id))
                .cloned()
                .collect(),
            bookmarks: contents
                .bookmarks
                .iter()
                .filter(|item| changed.contains(&item.id))
                .cloned()
                .collect(),
            deleted_folders: deleted_folders.clone(),
            deleted_bookmarks: deleted_bookmarks.clone(),
            folder_origins: folder_origins.values().cloned().collect(),
            bookmark_origins: bookmark_origins.values().cloned().collect(),
        };
        Ok((changes, self.revision))
    }

    /// Applies the answer of the service to an exchange.
    ///
    /// - returns false if the bookmarks have changed since the given revision
    /// - keeps the contents if the library of the service is the same
    /// - otherwise replaces the contents with the answer
    /// - returns an error if the answer has neither the contents nor a known revision
    pub fn accept(&mut self, answer: Answer, revision: u64) -> Result<bool, SaveError> {
        if self.revision != revision {
            return Ok(false);
        }
        let is_same = answer.revision == self.data.library_revision;
        let is_known = is_same && answer.revision.is_some() && !self.has_changes();
        if answer.is_unchanged && is_known {
            return Ok(true);
        }
        let (Some(folders), Some(bookmarks)) = (answer.folders, answer.bookmarks) else {
            return Err(SaveError::Failed("sync answer without contents".into()));
        };
        let contents = Contents { folders, bookmarks };
        if self.has_changes() || !is_same || contents != self.data.contents {
            self.commit(Data {
                contents,
                user_id: self.data.user_id.clone(),
                library_revision: answer.revision,
                ..Data::default()
            })?;
        }
        Ok(true)
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    /// Opens an empty library in a temporary folder.
    fn create() -> Library {
        let folder = std::env::temp_dir().join(format!("vada-{}", Uuid::new_v4()));
        Library::load(folder.join("bookmarks.json")).unwrap()
    }

    /// Creates an answer of the service with the given contents.
    fn full(contents: Contents) -> Answer {
        Answer {
            revision: Some("library".into()),
            is_unchanged: false,
            folders: Some(contents.folders),
            bookmarks: Some(contents.bookmarks),
        }
    }

    #[test]
    fn keeps_bookmarks_between_launches() {
        let mut library = create();
        let folder = library.add_folder(" Work ", None).unwrap();
        let add = |library: &mut Library, url| library.add_bookmark(url, "", Some(folder));
        assert_eq!(add(&mut library, "https://a.test").unwrap(), Saved::Added);
        assert_eq!(
            add(&mut library, "https://a.test/").unwrap(),
            Saved::Existing
        );
        assert!(matches!(
            add(&mut library, "javascript:alert(1)"),
            Err(ChangeError::InvalidUrl)
        ));
        let copy = Library::load(library.path.clone()).unwrap();
        assert_eq!(copy.contents(), library.contents());
        assert_eq!(copy.contents().folders[0].name, "Work");
        assert!(copy.has_changes());
    }

    #[test]
    fn keeps_a_title_of_the_longest_length() {
        let mut library = create();
        let title = "я".repeat(MAX_TITLE_LENGTH);
        library.add_bookmark("https://a.test", "", None).unwrap();
        let id = library.contents().bookmarks[0].id;
        library
            .edit_bookmark(id, "https://a.test", &format!("{title}я"), None)
            .unwrap();
        assert_eq!(library.contents().bookmarks[0].title, title);
    }

    #[test]
    fn sets_a_damaged_file_aside() {
        let library = create();
        let folder = library.path.parent().unwrap();
        fs::create_dir_all(folder).unwrap();
        fs::write(&library.path, "{").unwrap();
        let copy = Library::load(library.path.clone()).unwrap();
        assert!(copy.contents().bookmarks.is_empty());
        assert_eq!(fs::read_dir(folder).unwrap().count(), 1);
    }

    #[test]
    fn keeps_the_tree_valid() {
        let mut library = create();
        let top = library.add_folder("top", None).unwrap();
        let middle = library.add_folder("middle", Some(top)).unwrap();
        let bottom = library.add_folder("bottom", Some(middle)).unwrap();
        library
            .add_bookmark("https://a.test", "", Some(middle))
            .unwrap();
        assert!(library.edit_folder(top, "top", Some(bottom)).is_err());
        library.delete_folder(middle).unwrap();
        let contents = library.contents();
        assert_eq!(contents.bookmarks[0].folder_id, Some(top));
        assert!(contents.folders.iter().all(|item| item.id != middle));
        assert!(
            contents
                .folders
                .iter()
                .any(|item| item.id == bottom && item.parent_id == Some(top))
        );
    }

    #[test]
    fn keeps_changes_that_are_made_during_an_exchange() {
        let mut library = create();
        library.add_bookmark("https://a.test", "", None).unwrap();
        let (changes, revision) = library.changes_for("ann").unwrap();
        assert_eq!(changes.bookmarks.len(), 1);
        library.add_bookmark("https://b.test", "", None).unwrap();
        assert!(!library.accept(full(Contents::default()), revision).unwrap());
        let (changes, revision) = library.changes_for("ann").unwrap();
        assert_eq!(changes.bookmarks.len(), 2);
        let answer = library.contents().clone();
        assert!(library.accept(full(answer), revision).unwrap());
        assert!(!library.has_changes());
    }

    #[test]
    fn keeps_previous_versions_until_the_answer() {
        let mut library = create();
        let url = "https://a.test";
        library.add_bookmark(url, "Old", None).unwrap();
        let (changes, revision) = library.changes_for("ann").unwrap();
        assert_eq!(changes.bookmark_origins[0].base, None);
        let answer = library.contents().clone();
        let base = answer.bookmarks[0].clone();
        library.accept(full(answer), revision).unwrap();
        library.edit_bookmark(base.id, url, "First", None).unwrap();
        let first = library.contents().bookmarks[0].clone();
        library.edit_bookmark(base.id, url, "Second", None).unwrap();
        let second = library.contents().bookmarks[0].clone();
        library.delete_bookmark(base.id).unwrap();
        let mut copy = Library::load(library.path.clone()).unwrap();
        let (changes, _) = copy.changes_for("ann").unwrap();
        assert_eq!(changes.bookmark_origins.len(), 1);
        assert_eq!(changes.bookmark_origins[0].base, Some(base));
        let sent = &changes.bookmark_origins[0].sent;
        let items: Vec<_> = sent.iter().map(|version| &version.item).collect();
        assert_eq!(items, [&first, &second]);
        assert!(changes.folder_origins.is_empty());
    }

    #[test]
    fn edits_one_of_two_bookmarks_with_the_same_address() {
        let mut library = create();
        library.add_bookmark("https://a.test", "Old", None).unwrap();
        let (_, revision) = library.changes_for("ann").unwrap();
        let mut answer = library.contents().clone();
        let id = Uuid::new_v4();
        let copy = Bookmark {
            id,
            ..answer.bookmarks[0].clone()
        };
        answer.bookmarks.push(copy);
        library.accept(full(answer), revision).unwrap();
        library
            .edit_bookmark(id, "https://a.test", "New", None)
            .unwrap();
        assert_eq!(library.contents().bookmarks[1].title, "New");
    }

    #[test]
    fn sends_the_revision_only_for_an_exact_copy() {
        let unchanged = |revision: &str| Answer {
            revision: Some(revision.into()),
            is_unchanged: true,
            folders: None,
            bookmarks: None,
        };
        let mut library = create();
        library.add_bookmark("https://a.test", "", None).unwrap();
        let (changes, revision) = library.changes_for("ann").unwrap();
        assert_eq!(changes.revision, None);
        assert!(library.accept(unchanged("library"), revision).is_err());
        let answer = library.contents().clone();
        library.accept(full(answer.clone()), revision).unwrap();

        let mut copy = Library::load(library.path.clone()).unwrap();
        let (changes, revision) = copy.changes_for("ann").unwrap();
        assert_eq!(changes.revision.as_deref(), Some("library"));
        assert!(copy.accept(unchanged("library"), revision).unwrap());
        assert_eq!(copy.contents(), &answer);
        assert!(copy.accept(unchanged("other"), revision).is_err());

        copy.add_bookmark("https://b.test", "", None).unwrap();
        assert_eq!(copy.changes_for("ann").unwrap().0.revision, None);
        assert_eq!(library.changes_for("bob").unwrap().0.revision, None);
    }

    #[test]
    fn clears_only_this_computer() {
        let mut library = create();
        library.add_bookmark("https://a.test", "", None).unwrap();
        let (_, revision) = library.changes_for("ann").unwrap();
        library.clear().unwrap();
        assert!(!library.accept(full(Contents::default()), revision).unwrap());
        assert!(!library.has_changes());
        assert!(library.contents().bookmarks.is_empty());
    }

    #[test]
    fn does_not_mix_accounts() {
        let mut library = create();
        library.add_bookmark("https://a.test", "", None).unwrap();
        let (_, revision) = library.changes_for("ann").unwrap();
        let answer = library.contents().clone();
        library.accept(full(answer), revision).unwrap();
        library.add_bookmark("https://b.test", "", None).unwrap();
        let (changes, _) = library.changes_for("bob").unwrap();
        assert_eq!(changes.bookmarks.len(), 1);
        assert_eq!(changes.bookmarks[0].url, "https://b.test/");
        assert_eq!(library.contents().bookmarks.len(), 1);
    }
}
