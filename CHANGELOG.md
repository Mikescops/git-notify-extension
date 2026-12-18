# Changelog

## Unreleased

### Added

- Keyboard shortcuts to open the popup (`Ctrl+Shift+G`) and refresh GitLab data (`Ctrl+Shift+U`); remap them in the browser shortcut settings.
- Optional account nickname in Options. Test connection now shows the logged-in GitLab username.
- Confirmation before removing an account.
- Optional host permission for the configured GitLab origin, requested from Options.
- Search on the to-do list.

### Changed

- Merge request badges use `detailed_merge_status` instead of deprecated `merge_status`.
- Token tooltip and README now say `api` is needed to mark to-dos as done, while `read_api` is enough to list data.
- New accounts hide items from archived projects by default. Issues follow the same setting as merge requests.
- Options text fields, including the token, save on blur.
- Failed GitLab slices keep the last good inbox and slow the poll after 429/5xx responses.
- Test connection succeeds when the token and host work, even if a later list such as to-dos returns 500.
- Pick reviewer caps groups, members, and group merge requests at 5 pages of 100, matching the rest of the inbox.

### Fixed

- Merge requests from different projects no longer collapse when they share the same `iid`.
- Storage failures no longer look like an empty inbox.
- Relative GitLab avatar URLs are prefixed with the account host.
- Overlapping alarm and manual refreshes no longer race the same account storage.
- MR, issue, and to-do rows no longer wrap nested controls in Primer ActionList items.

## 3.0.0

### Breaking

- Settings now live in IndexedDB (localforage) instead of `browser.storage.local`. Existing 2.x token, host, and options are migrated into the first account on upgrade.
- Multiple GitLab accounts are supported. Merge requests, issues, and to-dos are merged across accounts.
- New accounts hide draft merge requests from **To Review** unless the account checkbox is on (2.x defaulted to showing them).
- Default refresh interval is 60 seconds (2.x options UI defaulted to 40).

### Added

- Multi-account Options UI with per-account token, host, GitLab CE, drafts, path prefix, and Test connection.
- Optional per-account setting to hide merge requests from archived projects.
- Reviewer comment and requested-changes marks on merge request avatars.
- System light and dark theme (Primer 38).
- Rewritten to-do list with clearer copy and a **Done** control.
- GitHub-flavored markdown in MR and issue descriptions (lists, tables, task lists, code, blockquotes).
- Compact error banners instead of a stack dump.
- Empty inbox copy: “You're all caught up”.
- Vitest unit tests and Playwright Chromium e2e with screenshot artifacts.

### Fixed

- Fetch failures no longer look like an empty inbox.
- Accounts without a UUID are backfilled so mark-as-done and per-account storage keep working.
- Description markdown is parsed then sanitized (scripts, `javascript:` links, and iframes are stripped).
- Pick reviewer, footer host, path prefix, and draft-in-To-Review follow the account that owns each row.

### Known issues

- Firefox remains MV2 and is not covered by Playwright (Chromium MV3 only).
