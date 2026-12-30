# CloneTube

A YouTube-style video platform where every video file is private. Creators upload,
edit and publish. Viewers browse, search and watch. The server decides who can play
each video, and gives out short-lived signed links only to people who may watch it.

This is a portfolio project. It is not affiliated with YouTube.

**Live demo:** <https://clonetube-orcin.vercel.app>

![CloneTube home page with a search bar and two video cards, one marked Members only](docs/screenshots/home.png)

*The home page lists published videos, newest first.*

![Watch page playing "A quick tour of CloneTube", with player controls below the picture and an Up next list on the right](docs/screenshots/watch.png)

*The watch page plays a video through signed links.*

| Signed out | Signed in with the demo account |
| --- | --- |
| ![Members-only video while signed out: a blurred, darkened picture with a lock and a "Sign in to watch" button](docs/screenshots/locked.png) | ![The same members-only video while signed in as demo: a clear picture with a play button](docs/screenshots/member.png) |
| *Signed out, the video is locked.* | *Signed in, the same video is ready to play.* |

![Creator studio listing two published videos with their status, length and upload date, and an Upload videos button](docs/screenshots/studio.png)

*The studio is where creators upload and manage their videos.*

## How it was made

It started from [a Tech With Tim tutorial](https://www.youtube.com/watch?v=misjUj4Q_ho)
and was built with [Claude Code](https://claude.com/claude-code), Anthropic's coding agent,
one milestone at a time.

## What it does

**Viewers**

- Browse published videos, newest first, and search them by title.
- Watch in 360p or 720p with adaptive streaming, hover previews on the seek bar and
  a mini-player that follows you down the page.
- See members-only videos as locked cards. Signing in unlocks them.

**Creators**

- Every account has a channel name, but only accounts the site's owner has allowed can
  create. All others can only watch.
- Upload MP4, MOV, M4V or WebM files up to 100 MB, with progress, cancel and retry.
  Uploads start as drafts.
- Edit the title and description, pick a thumbnail frame, publish, make a video
  members-only, or delete it.

## Built with

| Part | Used for |
| --- | --- |
| Next.js 16 (App Router), React 19, TypeScript | The site and its server code |
| Tailwind CSS 4 | Styling |
| Supabase | Accounts, Postgres database and access rules |
| ImageKit | Video storage, streaming, thumbnails and the player |
| Vitest | Tests |

## How signed streaming works

A video's plain address isn't enough to play it. The player has to ask this site's
server to sign each address first.

```mermaid
sequenceDiagram
    participant P as Player (browser)
    participant S as /api/sign (server)
    participant D as Supabase
    participant I as ImageKit

    P->>S: Video id and the address it needs
    S->>D: Who is this, and what are this video's settings?
    D-->>S: Verified user (or none) and the video
    alt May watch, and the address belongs to this video
        S-->>P: Signed link with an expiry time
        P->>I: Open the signed link
        I-->>P: Video stream
    else Anything else
        S-->>P: 404, "This video isn't available."
    end
```

The rules, in [`lib/watch.ts`](lib/watch.ts) and [`lib/imagekit.ts`](lib/imagekit.ts):

- **Drafts** play only for their owner.
- **Members-only videos** play for anyone who is signed in.
- **Only three addresses** can be signed for a video: its stream at the set quality
  levels, its hover previews and its poster. The original file is never signed.
- **Links expire** after the video's length plus 30 minutes, and never last more than
  6 hours. If the length is unknown, they last one hour.

## Security decisions

- **The browser's claims don't count.** The browser says which video and address it
  wants. The user comes from the verified session, everything about the video comes
  from the database, and the server signs an address it built itself.
- **Every refusal looks the same.** A draft, a missing video and a locked video all
  get the same 404, so the reply doesn't reveal that a draft exists.
- **The database has its own rules.** Row level security limits people to changing
  their own rows and hides other people's drafts, even if someone skips the site and
  calls Supabase directly. A file's location can't be changed once it is saved, and
  must be inside its owner's folder.
- **Accounts can only watch unless allowed.** The list of creators is in a private part
  of the database that the site's visitors can't read or change. The server checks it
  before every upload, save, edit, publish, thumbnail change and delete. The database
  checks it again for every change to a video, playlist or channel. If the server can't
  check, the answer is no.
- **The shared demo account can be locked.** People who share a password could
  otherwise change it and lock everyone else out. A locked account can't change its
  password, email, phone or account details.
- **Uploads can't be redirected.** The browser uploads straight to ImageKit with a
  token that lasts 10 minutes. The token fixes the folder, file name, privacy and
  overwrite settings. The server then checks with ImageKit that the file is private,
  is a video and is in the right folder before saving it.
- **Deletes are checked.** Before deleting a file, the server confirms that it is the
  file belonging to that video.
- **No Supabase secret key.** The server uses the signed-in person's own session, so
  the database rules always apply. The ImageKit private key is used only on the server.

## Tests

`npm test` runs 60 tests. They use made-up keys and a stand-in for the network, so
nothing reaches Supabase or ImageKit.

- **Signing** ([`tests/sign.test.ts`](tests/sign.test.ts)) runs the real `/api/sign`
  route. Among other things, it checks that:
  - a signed-out visitor can't get any link to a members-only video, including with a
    made-up session or through another video's id
  - drafts are signed only for their owner, and refused exactly like missing videos
  - the original file, other quality levels and other videos' addresses are refused,
    even for the owner
  - signatures are correct and links expire when they should
- **Watch-only accounts** ([`tests/watch-only.test.ts`](tests/watch-only.test.ts))
  checks that:
  - the server refuses uploading, saving, editing, publishing, thumbnail changes and
    deleting for a watch-only account, even on a video it owns
  - the same is refused when signed out, or when the access check fails
  - a watch-only account can't open the studio, but can play members-only videos
  - the sign-in page shows a demo login only when both settings are filled in
- **Search** ([`tests/search.test.ts`](tests/search.test.ts)) checks that it asks only
  for published videos, and that symbols in a search can't act as wildcards or add
  filters.
- **Pages** ([`tests/pages.test.ts`](tests/pages.test.ts)) checks that the watch page's
  title is the video's title, that a hidden draft is treated like a missing video, and
  that the sign-up page has no form.

There are no automated tests yet for the database's own rules, sending a real file to
ImageKit, or how the pages look and behave in a browser.

## Run it yourself

You need Node.js 20.9 or newer, a [Supabase](https://supabase.com) project and an
[ImageKit](https://imagekit.io) account.

1. **Install.**

   ```bash
   npm install
   ```

2. **Set up the database.** In a new Supabase project, open the SQL Editor and run
   these two files in order:
   1. [`supabase/migrations/0001_init.sql`](supabase/migrations/0001_init.sql)
   2. [`supabase/migrations/0002_watch_only_accounts.sql`](supabase/migrations/0002_watch_only_accounts.sql)

3. **Turn off new sign-ups** in Supabase's Authentication settings. The site's sign-up
   page only says they are off. This setting is what refuses new accounts.

4. **Turn on "Restrict unsigned videos" in ImageKit. Don't skip this.** In ImageKit's
   [video settings](https://imagekit.io/dashboard/settings/videos), restrict **all**
   unsigned video requests. It is off by default. Marking files as private is not
   enough: without this setting, a private video's hover previews can be opened
   without a signature.

5. **Add your keys.** Copy the example file, then fill in `.env.local`. Git ignores it.

   ```bash
   cp .env.example .env.local
   ```

   | Name | Where to find it |
   | --- | --- |
   | `NEXT_PUBLIC_SUPABASE_URL` | Supabase project settings |
   | `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase API keys. The public one, never the secret one |
   | `NEXT_PUBLIC_IMAGEKIT_ID` | The last part of your ImageKit URL endpoint |
   | `NEXT_PUBLIC_IMAGEKIT_PUBLIC_KEY` | ImageKit API keys |
   | `IMAGEKIT_PRIVATE_KEY` | ImageKit API keys. **Secret** |
   | `DEMO_EMAIL`, `DEMO_PASSWORD` | Optional. See [Add a demo account](#add-a-demo-account) |

6. **Start it**, then open <http://localhost:3000>.

   ```bash
   npm run dev
   ```

7. **Create your account.** In Supabase, under Authentication > Users, add a user that is
   already confirmed. The part of its email before the @ becomes the channel name. Then
   allow it to create, as described below. New accounts can only watch.

Other commands: `npm run lint`, `npm test` and `npm run build`.

### Allow a creator

Run this in the Supabase SQL Editor with the account's email. It should report one row.

```sql
insert into private.account_access (user_id, can_create)
select id, true from auth.users where email = 'CREATOR-EMAIL'
on conflict (user_id) do update set can_create = true;
```

To make the account watch-only again, delete its row:

```sql
delete from private.account_access
where user_id = (select id from auth.users where email = 'CREATOR-EMAIL');
```

### Add a demo account

This is one login that many people can share. It can only watch.

1. In Supabase, under Authentication > Users, add a user that is already confirmed. Use
   an email address you own and a password you use nowhere else.
2. Lock it in the SQL Editor. It should report one row.

   ```sql
   insert into private.account_access (user_id, can_create, is_locked)
   select id, false, true from auth.users where email = 'DEMO-EMAIL'
   on conflict (user_id) do update set can_create = false, is_locked = true;
   ```

3. To show the login on the sign-in page, set `DEMO_EMAIL` and `DEMO_PASSWORD` in
   `.env.local` or your hosting site's settings. **Every visitor will see them**, so
   anyone can then watch members-only videos. Leave either one empty to hide them.

The lock also applies to you. To change the demo password, delete the user in Supabase,
add it again and repeat these steps.

## Known limits

- **A signed link can be shared until it expires.** Signing controls who can get a
  link, not who uses it afterwards.
- **"Members-only" means signed in.** There is no approval or payment. The title and
  thumbnail stay visible to everyone.
- **A creator can skip the upload check.** A creator can add a database row directly
  through Supabase, without the server checking the file. The row can only point inside
  their own folder.
- **Someone using the demo account can sign everyone else out of it.** They can sign
  straight back in.
- **The first play of a new video can be slow** while ImageKit prepares it. The player
  keeps trying for about five minutes.
- **The player is a beta release**, pinned to an exact version. React Strict Mode is
  off because it breaks the player in development.
- **Playlists aren't built.** The database tables exist, but no pages use them.
- **The home and search pages load every match at once**, without pages.
- There is no password reset, and there are no captions, comments, likes,
  subscriptions, view counts or watch history.

## What I'd do next

1. Test the database rules automatically against a real Postgres database.
2. Build playlists.
3. Load the home and search pages in parts.
4. Add captions, password reset and watch history.
