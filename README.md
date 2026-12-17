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

## Accounts and roles

- **Username and password only.** No email is needed. Behind the scenes each username gets a private login address (`name@users.wwhs.pro`) that is never shown and never receives mail. Because there's no email, passwords can't be reset. Older accounts made with an email can still log in with that email.
- **Admin:** the `wwhs_admin` account. The rules recognise it by its login, so nobody else can become admin, and usernames containing "admin" are reserved. The admin can do everything a moderator can, plus use the **Admin panel** (`#/admin`):
  - see site stats and a 14-day activity chart
  - make or remove moderators
  - pause a person's posting (1 day, 7 days, or until lifted), clear warnings, or remove everything they posted
  - pause all posting site-wide (moderators can still post)
  - show a banner across the top of every page
  - add extra blocked words to the filter
- **Sign in / sign up** is a full-screen page. Sign-up checks that the username is free as you type and shows password strength.
- **Rules step:** sign-up's second step shows the community rules once, and the student taps **I agree**. Anyone who hasn't agreed (including older accounts) is sent there before they can use the Hub, and the server won't take their posts or comments until they do. The rules aren't repeated around the site after that; they're still in the sidebar under **Rules**.
- **Your classes:** right after the rules step, students list their periods with the class and teacher for each (they can skip and do it later from Settings). Classes and teachers are picked from built-in lists (about 220 classes, each with an emoji, and the teachers from the staff directory). Common misspellings snap to the right name. A moderator can add a missing class or teacher by typing it on the same page. The schedule itself is private to the student.
- **Moderators** handle reports, flagged posts, images, announcements and the school tools. Only the admin can promote people.

## What's in it

- **Boards, posts, comments and votes**, with reports, a moderator queue, a banned-word filter and image approval.
- **Slurs are marked for review.** A post or comment with a slur, even one disguised with numbers, symbols, stretched or spaced-out letters, shows a **Marked for review** badge, only its author can see it, and it appears in the moderator queue labelled **Slur**. The composer warns before posting.
- **Class and teacher tags:** a post can be tagged with up to 4 classes or teachers. The home page has a **My classes** feed that shows posts tagged with your classes and teachers, and an **Everything** feed. Each tag has its own page (`#/t/...`); moderators can remove a name they added from there. The built-in lists are at the top of the script (`CLASS_DATA`, `TEACHER_DATA`).
- **Boards are managed by moderators** from **Staff tools → Boards** (`#/staff/boards`): add, rename, change the emoji or description, reorder, mark a board as mods-only for posting, or delete it. Deleting a board keeps its posts in the archive. Until a moderator changes something, the built-in boards are used.
- **Staff tools** (`#/staff`) is one page with the mod queue, the admin panel (admin only), boards, announcements, calendar, schedule, links and setup. On a phone it opens from the shield in the header, the card at the top of the **Boards** tab, or your profile.
- **Announcements:** moderators post them and can pin one to the top of the home page. Every announcement opens its own page (`#/a/...`) with the full text, clickable links, share, and (for moderators) edit, pin and delete.
- **Dates:** every calendar date opens its own page (`#/d/...`) with a countdown, **Add to my calendar** (.ics download), share, and nearby dates. The home page shows the next few dates under **Coming up**.
- **Notifications:** anyone signed in can turn them on per device (home page card, Activity, Settings or `#/notifications`, which also has setup steps for iPhone, Android and computers). Moderators send them from **Staff tools → Send a notification**, from the **Also send a notification** box when posting an announcement (on by default), or with **Notify everyone** on an announcement or date page. They arrive even when the app is closed. Everything sent is also saved in everyone's Activity (`#/n/...`), so nobody misses it if a phone doesn't get it. On iPhone/iPad, notifications only work after adding WWHS Hub to the Home Screen (iOS 16.4+); that's Apple's rule.
- **Editing posts:** authors get one edit of the title and text, within an hour of posting; the post then shows **Edited**. They can also move a post to a different board up to 3 times. Moderators can move any post.
- **Saved posts:** anyone signed in can save a post; the list is private (`#/saved`).
- **Activity:** the bell in the header counts new comments on your posts, replies to your comments and new announcements (`#/activity`).
- **Pin and lock:** moderators can pin a post to the top of its board or lock it so students can't comment.
- **Search** also finds boards, classes, teachers, people, announcements and dates.
- **Archive:** every post, grouped by month, with a board filter.
- **School tools.** Moderators fill these in from each page; nothing is pre-filled.
  - **Schedule Tracker:** the bell schedule with a live countdown for the current class.
  - **Student Links:** Canvas, Skyward and other resources. Only `https://` links are accepted.
  - **Campus Calendar:** holidays, early releases, exams and other dates.
  - **WWHS Events:** the spirit weeks, club meetings, games and events from the calendar.
  - **Photo Portal:** images from posts, shown only after a moderator approves them.

The schedule, links, calendar and events can be viewed without an account. Everything else needs one.

## What the server enforces (in `database.rules.json`)

- Reading anything except the school tools (schedule, links, calendar) requires an account. Only moderators can change the tools or post announcements.
- One post per minute per person.
- Only moderators can remove content, approve images, see reports or see flagged posts. Only the admin can change roles or site settings, and nobody can warn or pause the admin.
- When the admin pauses posting, the server refuses new posts and comments from everyone except moderators.
- Students can only create, delete or restore their own posts and comments, and can't edit what they wrote.
- Images stay hidden from other students until a moderator approves them.
- Each student's class schedule can only be read by that student. Only moderators can add class or teacher names beyond the built-in lists (`catalog/`). Tags must be valid class or teacher names.
- Only moderators can add, change or delete boards (`boards/`), pin or lock posts, or post on a mods-only board. Nobody but moderators can comment on a locked post.
- Only moderators can send notifications or read the list of devices (`push/`); each person can only add or remove their own devices. Only moderators can create alerts (`alerts/`).
- Post edits: one per post, only in the first hour, always marked with `editedAt` (which can't be removed). Board changes by the author: at most 3, counted in `boardMoves` (which can't be reset).
- Saved posts (`saved/`) can only be read and changed by their owner.
- Posting and commenting need an agreement to the rules on record (`agreed/`).
- Usernames are unique. Emails are never shown to other users.
- Accounts with 3 warnings can't post for 24 hours.

The banned-word filter runs in the browser and holds matching posts and comments for review. Because it runs on the student's device, a determined student could skip it. Reports and moderators are the backstop.

## Notifications setup (optional)

As hosted on GitHub Pages (wwhs.pro), there is no server, so a notification reaches everyone **who has WWHS Hub open** right away (a system notification plus a pop-up), and everyone else in Activity. Reaching phones with the app **closed** needs `api/notify.js` running on a server such as Vercel, with one secret:

1. Vercel → this project → **Settings → Environment Variables**.
2. Add `VAPID_PRIVATE_KEY` with the private key (kept out of this repo on purpose), for Production and Preview.
3. **Deployments** → the newest one → **Redeploy**.

The matching public key is in `index.html` and `api/notify.js` (`VAPID_PUBLIC_KEY`). If you ever change the key pair, everyone has to turn notifications on again.

## Testing locally

Run the Firebase emulators (`firebase emulators:start --only auth,database`), serve this folder on port 8080, then open `http://localhost:8080/?emulator`. Nothing touches the real database.
