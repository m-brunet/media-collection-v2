# Accounts and personal data

Status: Task 5 product decisions complete. This document records business behavior and acceptance examples, not authentication implementation choices.

## Installation and first administrator

One installation contains one shared library and exactly one protected Admin: the first user. There is no public registration/sign-up feature.

The application's first launch must immediately present a form to define the administrator password before normal use. This is installation setup, not a public registration flow. The administrator chooses its username and password in this form. Setup is accepted only in the Media Collection desktop window (Electron), not from any browser, including one on the same computer; browsers are asked to finish setup in the app window, so nobody else can claim the library first. Technically, the desktop process creates a random secret at each launch and attaches it only to its own window's setup requests.

The protected Admin cannot be modified or deleted by other accounts, and cannot deactivate, delete, or demote itself. Its existing self-service username/password editing remains allowed. Only Admin creates users and chooses their Guest/Owner role, manages other accounts, or resets application data. Roles are fixed at creation: no later upgrade or demotion, including by Admin. This supersedes earlier proposals allowing Admin to change roles.

## Later account creation

Only Admin creates later accounts through the interface and chooses Guest or Owner at creation. Do not introduce another registration route or assume a product-level default role. Admin sets a temporary password; the user must replace it at first login before normal use. When Admin resets another user's password, the same temporary-password and mandatory-change flow applies. No email is involved. This is distinct from the first-launch Admin form and from a user's ordinary change of their own password.

The Admin can also sign a phone in to Leaf without typing the password, by scanning the QR code of a server address (except the HTTP internet address); see [mobile](overview-activity-mobile.md#signing-a-phone-in-with-the-address-qr-code).

Accounts have usernames/passwords, not email, real-name, or civility fields. Usernames keep the letter case chosen for them and sign-in requires that exact spelling, like passwords; outer spaces are ignored. Two accounts cannot have usernames that differ only by letter case. Users may manage their own username/password. Guests cannot change shared books and have no personal notes or reading-status display. They may be household friends in real life, but accounts and lending receivers have no application link.

In the Libris desktop window only, the sign-in form remembers the last username and offers "Keep me signed in on this computer" (off by default, the choice is remembered too). Kept, the session lasts 30 days without use instead of 24 hours, and works only in that window; signing out, a password change, a deactivation or the Admin recovery still end it. Browsers and Leaf keep the 24-hour session and remember nothing. (Decided by the user on 2026-12-14.)

Each user may independently choose English or French without changing other users' language preference.

Task 6 clarification: Guests cannot access the mobile interface, including shopping. Their approved desktop read access and self-account management remain unchanged. Mobile is for Owners/Admin only.

## Deactivation, reactivation and deletion

Only Admin may deactivate an account; Owners/Guests cannot deactivate themselves. Deactivation keeps the user record. End its existing sessions immediately and prevent further login. Keep the record for audit attribution as long as the account stays deactivated. Its username remains reserved, so a different account cannot take it while the account is deactivated. The protected Admin cannot be deactivated.

Admin may reactivate an account with its original fixed role. Retain its reading statuses and private notes so it regains its own access; reactivation must not make notes readable by another account. Guests still have no reading/notes interface. There are no role-transition workflows.

Admin may then delete a deactivated Owner or Guest account for good; an active account must be deactivated first, and the protected Admin cannot be deleted. User management offers Delete only on deactivated accounts and asks for confirmation, saying the deletion cannot be undone and, for an Owner, that their reading statuses and private notes are deleted too. Deletion removes the user record with its reading statuses, private notes and pending phone sign-in codes, and releases the username for a new account. Audit records the account performed stay, without their actor: Activity timestamp details show "Performed by a deleted user" for them. The deletion itself is recorded with the deleted account's username and role. (Decided by the user on 2026-12-03.)

The authenticated data reset in Admin settings is the explicit retention exception: remove all other users and their data along with library/audit/loan data, keeping the first Admin's current username/password. There is no pre-login factory reset that deletes Admin or returns the installation to first-user setup.

## Personal reading status and notes

Owners/Admin have personal Read/Not read state and at most one optional private free-text note per book. Notes are author-only, including against other Owners/Admin. Creation, form placement, and note deletion are defined in [book entry](book-entry.md). A collection's details page can also mark every Owned book of the collection read or not read at once, for the signed-in account only ([collections](collections.md#reading-a-whole-collection)). A batch edit of chosen books of a collection can also set their Read/Not read state, again for the signed-in account only ([collections](collections.md#batch-edit)).

A new Owner starts with every existing book Not read. Newly added books start Not read independently for every Owner/Admin. One account's change never changes another's state. Guests have no personal reading feature. Roles never change, so no reading/notes migration between roles is required.

## Username changes and reuse

An active user may rename their account. The released name may be reused by another account; deactivated accounts' current names remain reserved; a deleted account's name is released. Audit actor references, loan actions, reading state, and private notes stay with the original account identity, never with the text of its former username. Activity timestamp details continue to show the acting account's current username, not the new holder of a released name.

Product consequence: people may remember an old name differently from the current attribution. This is an accepted direction for reuse, not a requirement for historical display-name snapshots or user merging. Informing users of a rename in the appropriate existing account/audit experience must not expose private note contents.

## Local recovery

Pre-login recovery is available only locally through Electron on the host, with no HTTP recovery endpoint. It shows the protected Admin username and allows setting a new password without the old credentials or a recovery key, trusting access to the host OS account. Preserve library data and end the Admin's existing sessions. This is separate from Admin managing another user's password.

Recovery restores credentials; it does not erase data or delete/recreate the Admin. The user's earlier factory-reset reference was clarified in favor of this recovery feature, not an additional destructive action.

Task 7 adds manual backup and restore beside recovery in local pre-login Electron maintenance, not under authenticated application roles or browser routes. These actions share recovery's host OS-account trust boundary. Restore reinstates backed-up user identities/passwords and signs everyone out; if credentials are forgotten, use Admin recovery. This is distinct from the authenticated Admin-settings data reset, which still keeps the current Admin credentials. See [release expectations](../operations/release-expectations.md).

## Acceptance examples

1. First launch presents Admin password setup immediately; normal use is unavailable until completed. There is no public account registration.
2. Admin creates a later account and chooses Guest or Owner. Its temporary password requires replacement before normal use. No email is requested.
3. Admin resets another user's password: the replacement is temporary and must be changed at next login before normal use.
4. Owner/Guest edits their own username/password but cannot create/manage other users, change roles, or deactivate themselves.
5. Any account attempts a role upgrade/demotion, including Admin through user management: no role-change operation is available. Roles remain fixed.
6. Protected Admin attempts self-deactivation/deletion/demotion: blocked. Self username/password changes remain available.
7. Admin deactivates another account: end all its sessions, block login, retain identity/personal data, and reserve its username.
8. Admin reactivates that account: original fixed role and personal data remain; other accounts gain no access to its private notes.
9. Admin deletes another deactivated account after confirming: the account, its reading statuses and private notes are removed, its username can be reused, and its past actions show "Performed by a deleted user". Deleting an active account or the protected Admin is refused.
10. An active user renames themselves and another account adopts the released name: attribution and personal data stay with the original identity. Timestamp details use the acting identity's current name.
11. Create an Owner with books already in the library: all initially Not read for that Owner. Add a book later: Not read independently for each Owner/Admin. Guests see no personal reading or note feature.
12. Recover Admin credentials before login in local Electron: preserve library/users/data, set the Admin password, and end its existing sessions. External browsers/mobile have no equivalent recovery endpoint.
13. Reset data from authenticated Admin settings: remove other users and application data while keeping Admin's current username/password. No pre-login erase-all action or Admin deletion is introduced.

## Assigned follow-ups

Task 6 covers setup/login/temporary-password/self-settings/user-management/recovery screen treatment and feedback. Task 7 finalizes data-reset confirmation, backup expectations, and operational consequences. These tasks must preserve the access and retention rules here. Technical agents choose authentication/session mechanisms, storage, and authorization enforcement; no such implementation is prescribed by this product closure.

## Implementation references

[task-01-access-accountability](../plans/task-01-access-accountability.md); local recovery, backup, restore and the
data reset: [task-09-host-maintenance](../plans/task-09-host-maintenance.md). See the [global implementation plan](../plans/implementation-plan.md) for status and resume instructions.
