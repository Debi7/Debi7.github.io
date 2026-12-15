# Comments on Remark42

Written 2026-12-15, on the branch `remark42-comments`, at the owner's word. The comments under a post and under a video
used to come from Disqus. On this branch they come from Remark42. This file says what Remark42 is, what changed in the
code, how to run it on this machine, what the club needs before the published site can show comments again, and how
to take the whole change back.

## 0. Where things stand

- On this machine everything works. A local Remark42 server runs in Docker, `npm run dev` shows the comments block on
  every post and video page, a reader can sign in with a name, post a comment and answer one. Section 4 has the two
  commands.
- On the published site nothing is shown yet. The site has no Remark42 server on the internet to ask, so the address
  of that server in `src/config.ts` is empty, and while it is empty the pages are built without a comments block.
  Section 6 lists what the club has to set up, and the block appears after one line of `src/config.ts` is filled in.
- Nothing was lost on the way. Disqus held no comment of this site: its feed of the latest comments for the site name
  `biolocation-club` was empty on 2026-12-15, and the name the code used since 2026-11-23, `biolocation`, did not
  exist in Disqus at all (section 12).

## 1. What Remark42 is, and how it differs from Disqus

A comment engine is the program that keeps the comments of a site: it stores them, shows them under a page and lets a
reader write one.

Disqus is a comment engine that runs on the computers of the Disqus company. A site puts a few lines of code on its
pages, and Disqus does the rest. The site pays for that with dependence: the comments live in another company's
database, Disqus decides how the block looks and what it shows next to the comments, and when Disqus does not know the
site, as happened here, the page can do nothing about it.

Remark42 is a comment engine that the owner of a site runs on a computer of their own. It costs nothing, and its code
is public under the MIT licence. It is one program, the server, which does two jobs:

- it keeps the comments, in a single file on the disk of the computer it runs on;
- it hands out the widget. The widget is the block a reader sees under an article: the text box, the sign-in button
  and the list of comments. The browser loads the widget from the Remark42 server and shows it inside a frame. A frame
  is a small web page shown inside another page.

So the trade is this. With Disqus the club needs no server and controls nothing. With Remark42 the club controls
everything, and has to keep one small server running.

One consequence matters for this project. The site is published on GitHub Pages, which only hands out ready files
and runs no program. The Remark42 server therefore cannot live there, and has to run somewhere else. Section 6 is
about that.

## 2. What is in the repository

On the side of the site:

- `src/components/Remark42.astro` is the comments block of a page: the button "Показать комментарии", the element
  the widget is put into, and a line of text for a reader whose browser has JavaScript switched off. It replaced
  `src/components/Disqus.astro`, which is deleted.
- `src/scripts/remark42.ts` is the script behind that block. It loads the widget when the button is pressed for the
  first time, hides and shows the block on later presses, and tells the widget when the reader switches the site
  between the light and the dark theme.
- `src/config.ts`, the key `remark42`, holds the four settings: the address of the server for the published site
  (`host`), the address of the server on this machine (`devHost`), the name of this site inside the server
  (`siteId`) and the language of the widget (`locale`).
- `src/env.d.ts` describes for TypeScript the two names the widget uses in the browser, `remark_config` and
  `REMARK42`.
- `src/pages/posts/[slug].astro` and `src/pages/video/[slug].astro` put the block on the page, as they did with the
  Disqus one.
- `src/layouts/Base.astro` no longer loads Disqus's comment-count script on every page. Nothing used it.

On the side of the server, in the folder `remark42/`:

- `compose.dev.yml` starts Remark42 on this machine, for development. Nothing has to be prepared for it.
- `compose.yml` starts Remark42 on the club's server, for the published site. It reads its secrets from a file `.env`
  beside it.
- `.env.example` is the template of that `.env` file, with every setting explained.
- `custom.css` is the stylesheet that gives the widget the look of the Disqus block. The Remark42 server hands it to
  the widget; both compose files mount it into the server.

A compose file is a description for Docker Compose of which program to run and with which settings. Docker runs a
program in a container, a sealed copy of the program with everything it needs, so that nothing has to be installed on
the machine except Docker itself.

## 3. How a page shows comments

1. The page is built with the button and an empty element whose id is `remark42`. Nothing is asked of the comment
   server while the reader only reads the article.
2. The reader presses "Показать комментарии". The script writes the settings into the browser's `remark_config`: the
   address of the server, the name of the site, the address of the page, the theme and the language. Then it adds the
   server's file `/web/embed.mjs` to the page.
3. That file is Remark42's own. It puts a frame into the element and shows the widget in it.
4. The widget asks the server for the comments of this page and shows them.

Remark42 tells one page from another by the page's address. The routes pass the address of the page on the published
site, built from `postUrl()` or `videoUrl()` and the site's address in `astro.config.mjs`. The same article therefore
has the same comments wherever it is opened, and a comment written on the dev server would land under the published
address if both talked to the same Remark42. They do not: the dev server talks to the Remark42 on this machine.

On a paid video the button stays hidden until the page has confirmed that the reader is signed in to the site. This is
the owner's rule of 2026-09-28 for Disqus, carried over unchanged. It hides the button and nothing more: the comment
server answers anyone who asks it directly.

When the widget's file cannot be fetched, because the server is down or the reader's network blocks it, the block
shows "Комментарии сейчас недоступны. Попробуйте открыть страницу позже." in the page's own colours. Disqus used to
fail with a dark line of text on a dark page.

## 4. Running it on this machine

What is needed: Docker with Docker Compose. On this machine Docker runs inside WSL, so the two commands below are
typed in a WSL terminal, in the folder of the repository (`/mnt/c/Projects/klub_biolocation_astro`).

1. Start the comment server:

   ```
   docker compose -f remark42/compose.dev.yml up -d
   ```

   The first start downloads the Remark42 image, about 150 MB. To check that the server is up, open
   `http://localhost:7791/web/` in a browser: it is Remark42's own demo page.

2. Start the site as usual, `npm run dev`, and open it as `http://localhost:4321/`. Open any post, press "Показать
   комментарии", press "Войти", type a name and confirm. Write a comment.

3. To stop the comment server:

   ```
   docker compose -f remark42/compose.dev.yml down
   ```

   The test comments stay for the next start. Add `-v` at the end to delete them as well.

Three things to know:

- Open the site as `localhost`, not as `127.0.0.1`. The widget is a frame on `http://localhost:7791`, and it keeps a
  reader signed in with a cookie of that frame. A cookie is a small piece of data a site asks the browser to keep. Over
  plain `http` the browser keeps such a cookie only when the page and the frame are on the same host name. The
  Remark42 documentation says the same from its side: a widget on another site gets no session of its own over plain
  http. The published site is on `https`, where this limit does not apply (section 10).
- The server limits how often one address may sign in and post. Three sign-ins within a few seconds got the answer
  429, "You have reached maximum request limit", during the tests. A person typing by hand does not reach the limit.
- The log of the dev server starts with "failed to chown /srv to app:app". The server tries to take ownership of all
  its files at the start, and the stylesheet is mounted read-only, so that one step is refused. It is harmless: the
  server starts and serves the stylesheet.

## 5. The look: what was copied from Disqus

The owner asked for the look to stay as close to Disqus as it can. On 2026-12-15 the Disqus block was opened on a post
page in headless Edge, in the light and in the dark theme, and the sizes, fonts and colours inside it were read off.
The look of a single comment and of a reply was read the same way from a public thread of the Disqus blog. Then
`remark42/custom.css` was written to give the Remark42 widget the same values, and the two were compared on
screenshots.

Two facts about Disqus explain most of the result. Disqus took its font from the site: it switches to Georgia when the
page around it is set in a serif face. Disqus also took its accent colour from the site: the colour of the page's
links. So the Disqus block on this site looked the way it did largely because of the site, and the same two values
are now written into `custom.css`.

What matches, with the Disqus reading it was taken from:

- The page around the block. The button, its labels "Показать комментарии" and "Скрыть комментарии", its frame and
  the spacing are the same markup as before.
- The font: Georgia, 15px text on a 20px line.
- The accent colour: rgb(21, 93, 252) in the light theme and rgb(96, 165, 250) in the dark one.
- No background of its own: the block is transparent and shows the site's panel in both themes.
- The header: a bold title at the left, the reader's name at the right after a sign-in, and a 2px line under them.
- The text box: white, a 2px border, corners rounded by 16px, 69px tall; in the dark theme a faint light fill with a
  light border.
- The tile to the left of the text box: 52px, corners rounded by 16px, the letter G in the accent colour for a guest,
  the reader's own picture after a sign-in.
- A comment: a 52px picture with corners rounded by 16px at the left; the name in the accent colour, bold; the time
  under the name in small grey type; the text; then the votes and "Ответить" in one quiet line.
- A reply: it starts 62px to the right, under the text of the comment it answers, with no line down the side.
- The line "Прокомментируйте первым." on a page without comments.
- The footer: a 2px line and the name of the engine at the right, in small bold type.

What does not match, and cannot be made to by a stylesheet. A stylesheet changes how the parts of a page look. It
cannot add a part that the widget does not have.

- Disqus had a row of six reactions above the comments, "What do you think?". Remark42 has no reactions for a page,
  only votes on a comment.
- Disqus counted the comments in its header, "0 Комментариев". The widget has no count in its page, so the header
  reads "Комментарии".
- Disqus showed round icons of the sign-in services and a name field under the text box. Remark42 has one button,
  "Войти", which opens a small panel with the same choices.
- Disqus offered three sort orders as tabs. Remark42 offers eight as a drop-down list, and its default order is
  "Обновленные недавно" where Disqus had "Лучшие".
- Disqus wrote "16 days ago". Remark42 writes the date and the time.
- A reader without a picture got a letter tile in Disqus. Remark42 draws a small pattern of squares for such a reader.
- Disqus had "Поделиться", a heart, and the links "Подписаться" and "О защите персональных данных" in its footer.
  Remark42 has none of them in the same places. Its own offer to follow a thread by RSS is switched off, because
  Disqus had nothing like it.

`custom.css` lives on the comment server, not in the site. If the server is started without it, the widget works and
looks like plain Remark42: a grey panel, a teal button and a sans-serif font.

## 6. What the published site needs

Four things have to exist before the published site can show comments. The first three are the club's to arrange; the
fourth is one line of code.

1. A machine that is always on and reachable from the internet, with Docker on it. Any small Linux server will do: the
   program is one container, and the whole of its data is one folder. The server planned for the self-hosted version
   of the site (`.specify/consilium/2026-10-09-self-hosted-rewrite.md`) is a natural place for it.
2. An address for the comment server, with https. For example `https://comments.example.org`, where `example.org` is
   a domain the club owns. Https is not optional: the published site is on https, and a browser refuses to load an
   http frame into an https page. The usual way to get https is a reverse proxy, a program that receives the readers'
   requests, holds the certificate and passes the requests on to Remark42. The Remark42 documentation has a ready
   configuration for nginx and for Reproxy (its pages "Configure with Nginx" and "Configure with Reproxy").
3. The folder `remark42/` of this repository on that machine, with a file `.env` made from `.env.example`. Then, in
   that folder:

   ```
   docker compose up -d
   ```

   `.env` holds two required settings: `REMARK_URL`, the address from step 2, and `SECRET`, a long random string that
   signs the readers' sessions. It also says how readers sign in (section 7). `compose.yml` adds the rest: the name
   of the site and the list of sites that may show the widget, which is the published site's address.

4. The address from step 2 in `src/config.ts`, as `site.remark42.host`:

   ```ts
   remark42: {
     host: "https://comments.example.org",
   ```

   After the next build of the site every post and video page has the comments block.

What `compose.yml` has been checked for: with a test `.env` the server started, took the settings, served
`custom.css`, wrote its data into `./var`, and answered with the header that lets only its own pages and
`https://debi7.github.io` show the widget. What has not been checked, because it needs the real machine: the reverse
proxy and the certificate.

One more setting belongs to the real server. Behind a reverse proxy the server sees every request as coming from the
proxy. `TRUSTED_PROXY` in `.env` tells it which proxy to believe about the reader's real address. Without it the
server still works, prints a warning at the start, and its limit on how often one address may post can be got around.

## 7. How readers sign in

Remark42 does not let a reader comment before signing in. Which ways of signing in exist is decided in `.env`, and at
least one has to be on. Each line below names the setting and what the club has to have for it. The names are from
the Remark42 documentation, page "Authorization"; only the first way was tried here.

- Anonymous: `AUTH_ANON=true`. Nothing else is needed. A reader types a name of 3 to 64 characters. Such a reader is
  the name together with the address they came from, so the same name from another network is another reader, who
  cannot edit the earlier comments. An anonymous reader cannot upload pictures or follow replies, and cannot vote
  unless two more settings are on. This is the easiest way to start, and the one most open to spam.
- Telegram: `AUTH_TELEGRAM=true` and `TELEGRAM_TOKEN`. The club creates a bot with @BotFather and puts the bot's token
  into `.env`. A reader signs in by sending the bot a message.
- Email: `AUTH_EMAIL_ENABLE=true`, `AUTH_EMAIL_FROM`, and the `SMTP_HOST`, `SMTP_PORT`, `SMTP_USERNAME`,
  `SMTP_PASSWORD` and `SMTP_TLS` of a mail account that can send. A reader types a name and an address and gets a
  letter with a link that signs them in.
- Accounts of other services: Yandex (`AUTH_YANDEX_CID`, `AUTH_YANDEX_CSEC`), GitHub (`AUTH_GITHUB_CID`,
  `AUTH_GITHUB_CSEC`), Google and several more. For each the club registers an application at that service and gets
  an id and a secret; the service is told the address `<REMARK_URL>/auth/<service>/callback`.

The readers of the comments are not the members of the site. Signing in to Remark42 has nothing to do with the
sign-in of the site itself (Clerk): they are two separate systems with two separate lists of people.

## 8. Moderation

An admin can delete a comment, block a reader, pin a comment and close a page for new comments, all from the widget
itself: the controls appear under each comment for an admin.

- Who is an admin is decided by `ADMIN_SHARED_ID` in `.env`: the user ids of the admins, separated by commas. To learn
  an id, sign in to the widget and click your own name; the panel that opens shows the id under the name. An admin
  should sign in one of the ways that give a lasting id. The id of an anonymous reader is made from the name and the
  address the reader comes from (section 7), so it changes with the network. Whether the server accepts such an id as
  an admin at all was not checked.
- Since version 1.19 a comment that carries a link is held until an admin approves it. The setting is
  `PREMODERATION`, and its values are `links` (the default), `first`, `all` and `none`. `.env.example` sets `none`,
  because a server without an admin has nobody to approve anything. Once there is an admin, `links` is the sensible
  value.

## 9. Looking after the server

- Backups. The server writes a backup of the comments once a day into `./var/backup`, as a file named
  `backup-biolocation-<date>.gz`, and keeps the ten newest. The folder `./var` is the whole state of the server: the
  comments, the readers' pictures and these backups. Copying that folder off the machine from time to time is the
  backup of everything.
- A new version of Remark42. Both compose files name the version, `v1.19.0`. `custom.css` is written against the
  names that version gives to the parts of the widget. The documentation promises that a release which renames one
  says so in its notes. So: read the notes of the new release, change the version in both files, start the dev
  server, and look at the widget in both themes before touching the real server.
- A change to `custom.css`. The widget fetches the file again when it has changed. On the server, after a `git pull`
  that changed it, run `docker compose up -d --force-recreate`: a single file mounted into a container follows the
  file it started with, and `git pull` replaces the file with a new one.
- Old comments from Disqus. There were none to move. Should that ever be needed, Disqus exports a site's comments as
  one file (its admin, Setup, Export), and Remark42 reads that file with
  `docker exec -it remark42 remark42 import -p disqus -f /srv/var/<file>.xml.gz -s biolocation`. The command needs the
  setting `ADMIN_PASSWD` on the server for as long as it runs, and it replaces the comments already there. The page
  "Migration from Disqus/WordPress/Commento to Remark42" has the steps. This was not tried here.

## 10. Limits to know about

- The widget and the site are on different domains. The published site is `debi7.github.io`, and the comment server
  will be somewhere else. A browser treats a frame from another domain with suspicion and may refuse to keep its
  cookies. Remark42 1.19 is built for this case: over https it keeps the session of a framed widget in a kind of
  cookie that browsers keep for one embedding site only. Its documentation, page "Configure Instance on a different
  domain", lists what was measured: every way of signing in works and survives a reload in Chrome, Firefox and
  Safari with their default settings. It does not work in Firefox with "block all third-party cookies" switched on,
  and in Safari with "Block all cookies" switched on. None of this was measured here: it needs the real server.
- A domain of the club's own would remove the question. If the site lived on `example.org` and the comments on
  `comments.example.org`, the two would be one site for the browser.
- Anonymous sign-in invites spam. The server limits how often one address may post, and an admin can block a reader,
  but there is no check that a human is typing.
- The comments are public. Anyone can read a page's comments from the server directly, the comments of a paid video
  included. The same was true of Disqus.
- One more server to keep alive. When it is down, the pages work and say that the comments are unavailable.

## 11. Taking the change back

The work is on its own branch so that it can be undone as a whole. After the branch has been merged into `main`:

- To take back everything the branch brought, revert the merge commit:

  ```
  git revert -m 1 <the merge commit>
  ```

  This brings back `Disqus.astro`, the Disqus setting in `src/config.ts` and the count script, and removes the
  folder `remark42/`, this file and `AGENTS.md`.

- To take back only Remark42 and keep `AGENTS.md`, revert the commits of the branch that touch the comments, newest
  first. `git log --oneline main` shows them; the commit that adds `AGENTS.md` is a separate one and stays. After
  that, delete from `AGENTS.md` the two passages that would point at files that are gone: item 5 of "Read first" and
  the entry about Remark42 at the end of "Decisions and pitfalls already settled".

Either way Disqus comes back in the state it was in: asking for a site named `biolocation`, which Disqus does not
know. To have working Disqus comments again, `src/config.ts` then needs the name `biolocation-club`, or a site named
`biolocation` has to be registered at Disqus.

A revert does not touch a running Remark42 server or its data. Stop it with `docker compose down`; the comments stay
in `./var`.

## 12. What was measured on 2026-12-15

- Disqus, before the change. On the published site and on the dev server the Disqus block failed on every one of 22
  tries with "We were unable to load Disqus". Disqus answered a question about the site name `biolocation` exactly as
  it answers about a name that does not exist. The name `biolocation-club`, which `src/config.ts` held until commit
  `3d7629f` of 2026-11-23, loaded. Its feed of latest comments was empty.
- The widget on the dev server, in headless Edge: the block appears after the button is pressed; a guest signed in
  with a name through the widget's own panel, posted a comment, and the comment appeared; a reply form opens under the
  comment it answers; the switch of the site's theme changes the widget's theme without a reload.
- The look: screenshots of the Disqus block and of the Remark42 block in the light and in the dark theme, as a guest
  and as a signed-in reader, with comments and without, with an open reply form, with a folded thread, and at a
  phone's width.
- The built site: with an empty `host` no page carries the block or any mention of Disqus. With a host set, built
  into a scratch folder, every post and video page carries the block, the two paid videos carry it hidden, the
  widget loads from the built files, and the script is 4.4 KB with nothing of the content of the site in it.
- `astro check`: no errors. `npm run build`: 174 pages. `npm run check:pages`: passed. `prettier --check .` reports
  the same files as on `main` and none of this branch.

The documentation used: Remark42 1.19.0, pages "Installation", "Command-Line Interface parameters", "Frontend
Configuration", "Custom styles", "Authorization", "Configure Instance on a different domain", "Configure with Nginx",
"Automatic and Manual Backup", "Migration from Disqus/WordPress/Commento to Remark42", "API", and the notes of
release 1.19.0; Docker, the Compose file reference; Astro 4.16, "Scripts and Event Handling" and "Using environment
variables". All of them through the local documentation servers `remark42-docs`, `docker-docs` and `astro-docs`.

## 13. Open questions for the owner

- Where will the comment server run, and under which address? Everything else waits for this.
- Which ways of signing in should readers have? Anonymous is ready; Telegram, email and the accounts of other
  services each need something from the club (section 7).
- Who moderates?
- Should the sort order open on "Лучшие", as Disqus did, instead of Remark42's "Обновленные недавно"? It is one
  setting of the widget, `default_sort`.
