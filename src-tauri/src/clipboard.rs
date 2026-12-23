//! @see https://docs.rs/objc2-app-kit/latest/objc2_app_kit/struct.NSPasteboard.html
//! @see https://docs.rs/objc2-app-kit/latest/objc2_app_kit/struct.NSPasteboardItem.html

use objc2::{rc::Retained, runtime::ProtocolObject};
use objc2_app_kit::{NSPasteboard, NSPasteboardItem, NSPasteboardTypeString};
use objc2_foundation::NSArray;

/// Contents of the clipboard in all their formats.
pub struct Snapshot(Vec<Retained<NSPasteboardItem>>);

/// Copies the current contents of the clipboard.
pub fn save() -> Snapshot {
    let items = NSPasteboard::generalPasteboard()
        .pasteboardItems()
        .map(|items| items.to_vec())
        .unwrap_or_default();
    Snapshot(
        items
            .iter()
            .map(|item| {
                let copy = NSPasteboardItem::new();
                for kind in item.types().iter() {
                    if let Some(data) = item.dataForType(&kind) {
                        copy.setData_forType(&data, &kind);
                    }
                }
                copy
            })
            .collect(),
    )
}

/// Replaces the contents of the clipboard with the saved ones.
pub fn restore(Snapshot(items): Snapshot) {
    let pasteboard = NSPasteboard::generalPasteboard();
    pasteboard.clearContents();
    let objects: Vec<_> = items
        .into_iter()
        .map(ProtocolObject::from_retained)
        .collect();
    if !objects.is_empty() {
        pasteboard.writeObjects(&NSArray::from_retained_slice(&objects));
    }
}

/// Returns the text of the clipboard.
pub fn read_text() -> Option<String> {
    let kind = unsafe { NSPasteboardTypeString };
    NSPasteboard::generalPasteboard()
        .stringForType(kind)
        .map(|text| text.to_string())
}

/// Returns the number that the system increases with each change of the clipboard.
pub fn version() -> isize {
    NSPasteboard::generalPasteboard().changeCount()
}
