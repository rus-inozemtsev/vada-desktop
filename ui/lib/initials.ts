/**
 * Returns the letters for the circle of a user.
 *
 * - takes the first letters of the first two words of the name
 * - takes the first letter of the email if there is no name
 */
export function initials(name: string | null, email: string | null): string {
  const words = name?.split(/\s+/).filter(Boolean).slice(0, 2) ?? [];
  return (words.length > 0 ? words : [email ?? ""])
    .map((word) => Array.from(word)[0] ?? "")
    .join("")
    .toUpperCase();
}
