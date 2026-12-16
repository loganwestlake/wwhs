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
- **Announcements:** moderators post them and can pin one to the top of the home page.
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
- Posting and commenting need an agreement to the rules on record (`agreed/`).
- Usernames are unique. Emails are never shown to other users.
- Accounts with 3 warnings can't post for 24 hours.

The banned-word filter runs in the browser and holds matching posts and comments for review. Because it runs on the student's device, a determined student could skip it. Reports and moderators are the backstop.

## Testing locally

Run the Firebase emulators (`firebase emulators:start --only auth,database`), serve this folder on port 8080, then open `http://localhost:8080/?emulator`. Nothing touches the real database.
