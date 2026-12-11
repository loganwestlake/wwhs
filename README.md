# WWHS Hub

A student-run, moderated discussion board for WWHS, live at **https://wwhs.pro**.

Plain HTML, CSS and JavaScript with no build step. Accounts and data are on Firebase (project `wwhs-pro`).

## Files

| File | What it is |
| --- | --- |
| `index.html` | The whole app (HTML, CSS and JavaScript, with comments throughout) |
| `database.rules.json` | Server-side security rules for the Firebase Realtime Database |
| `manifest.webmanifest`, `sw.js`, `icon-*.png` | Let students install it on their phone like an app |
| `CNAME` | Points the `wwhs.pro` domain at this site |

## One-time Firebase setup

1. **Turn on sign-in.** Firebase console → Authentication → Sign-in method → **Email/Password** → Enable → Save.
2. **Publish the security rules.** Firebase console → Realtime Database → **Rules** tab → replace everything with the contents of `database.rules.json` → **Publish**.

   Do this again whenever `database.rules.json` changes. Without these rules the database is either locked (nothing works) or wide open.

The first account that signs up becomes the moderator. Moderators can promote other users from that user's profile page.

## What the server enforces (in `database.rules.json`)

- Reading anything requires an account.
- One post per minute per person.
- Only moderators can remove content, approve images, see reports, see flagged posts, or change roles.
- Students can only create, delete or restore their own posts and comments, and can't edit what they wrote.
- Images stay hidden from other students until a moderator approves them.
- Usernames are unique. Emails are never shown to other users.
- Accounts with 3 warnings can't post for 24 hours.

The banned-word filter runs in the browser and holds matching posts and comments for review. Because it runs on the student's device, a determined student could skip it. Reports and moderators are the backstop.

## Testing locally

Run the Firebase emulators (`firebase emulators:start --only auth,database`), serve this folder on port 8080, then open `http://localhost:8080/?emulator`. Nothing touches the real database.
