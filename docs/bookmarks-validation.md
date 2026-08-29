# Bookmark validation notes

Bookmarks are private member shortcuts. Every list, save, and remove operation is bound to the authenticated user ID on the server; the client never supplies an owner ID.

A report is bookmarkable only when its category is not `checkpoint_concern`, its review status is `verified`, and its visibility is `community_after_review`. The database helper and list query enforce those conditions so restricted, pending, rejected, review-only, and private reports do not become saved-report entries.

The `reportBookmarks` table has a unique constraint on `(userId, signalId)`. Repeating a save is therefore idempotent through `onDuplicateKeyUpdate`; removing a bookmark deletes only the requesting member’s row for that report.

Automated coverage checks authenticated-user binding for list/save/remove, repeated-save routing, invalid IDs, and the shared eligibility policy. Desktop and mobile previews were checked after adding the report-result bookmark controls and Saved Reports card. The final release checkpoint should be created after an authenticated browser session exercises save and remove while a search term and category filter are active.
