import type { Bookmark, Section } from "@/lib/native";

/**
 * Selects the bookmarks to show, the newest first.
 *
 * - with a query selects the bookmarks that have each of its words in the title or in the address
 * - without a query selects the bookmarks of the section
 */
export function selectBookmarks(
  bookmarks: Bookmark[],
  section: Section,
  query: string,
): Bookmark[] {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  return bookmarks
    .filter(({ title, url, folderId }) => {
      if (words.length > 0) {
        const texts = [title.toLowerCase(), url.toLowerCase()];
        return words.every((word) => texts.some((text) => text.includes(word)));
      }
      return section === "all" || (folderId ?? "none") === section;
    })
    .sort((a, b) => b.createdAt - a.createdAt);
}
