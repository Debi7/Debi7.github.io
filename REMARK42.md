# Comments on Remark42

Written 2026-12-15, on the branch `remark42-comments`, at the owner's word. The comments under a post and under a video
used to come from Disqus. On this branch they come from Remark42. This file says what Remark42 is, what changed in the
code, how to run it on this machine, what the club needs before the published site can show comments again, and how
to take the whole change back.

## 0. Where things stand

- On this machine everything works. A local Remark42 server runs in Docker Desktop for Windows, `npm run dev` shows
  the comments block on every post and video page, a reader can sign in with a name, post a comment and answer one.
  Section 4 has the commands.
- On the published site nothing is shown yet. The site has no Remark42 server on the internet to ask, so the address
  of that server in `src/config.ts` is empty, and while it is empty the pages are built without a comments block.
  The block appears after one line of `src/config.ts` is filled in.
- The next step is a hosting for the comment server. The owner said so on 2026-12-15: the colleague looks for a
  hosting that can run the container. Section 6 opens with the list of what such a hosting has to offer, written to
  be read on its own. How readers sign in, who moderates and how the comments are sorted are put off until the
  hosting is found (section 13).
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
- `scripts/comments-docker.mjs` starts and stops the comment server of this machine for `npm run dev:all`
  (section 4, "One command").

On the side of the server, in the folder `remark42/`:

- `compose.dev.yml` starts Remark42 on this machine, for development, in Docker Desktop for Windows. Nothing has to
  be prepared for it.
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

Rewritten later on 2026-12-15 at the owner's word: the comment server of this machine runs on Docker Desktop for
Windows. The first version of this section ran it on the Docker inside WSL, the Linux system that Windows can run
beside itself. Nothing in the repository depends on WSL any more.

What is needed: Docker Desktop for Windows. It is the Windows program that runs Docker and brings the two commands
used below, `docker` and `docker compose`. It has to be in its usual mode, Linux containers, because Remark42 is a
Linux program. Every command below is typed in PowerShell, for instance in the terminal of VS Code, in the folder of
the repository (`C:\Projects\klub_biolocation_astro`).

### One command

Added later on 2026-12-15, when one command was asked for in place of three:

```
npm run dev:all
```

It starts everything local work needs: the site, the three local services it already started, and since that day
the comment server as well. For the comment server it does what the steps below do by hand. When Docker is not
running, it starts it. Then it starts the Remark42 container. The site does not wait for either: it is ready
first, and the comments follow a few seconds later. Then open `http://localhost:4321/`, as in step 3 below.

Ctrl+C stops the site, the three services and the comment server. The script stops only what it started itself:

- a comment server that it started is stopped, and the comments are kept;
- a comment server that was already running, started by hand or by another `dev:all`, is left running;
- Docker that was already running is left running;
- Docker that the script started is stopped when every container still running in it belongs to this project, and is
  left running when there is a container of another program. The script then prints the names of those containers.

The last rule was settled later on 2026-12-15 at the owner's word. Docker is shared: while the site runs, another
program may start containers of its own in it, and stopping Docker would stop them too. The script asks Docker for the
running containers after it has stopped its own and right before it would stop Docker. A container belongs to this
project when it was started from `compose.dev.yml` or `compose.yml` in `remark42/`. When Docker does not answer the
question, it is left running. One thing the script cannot see: a container that another program starts in the moment
between the question and the stop. Containers that start together with Docker by themselves count as well, so on a
machine that has such containers Docker is left running.

On a machine without Docker the script prints one line of warning and starts everything else as before; the pages
then say that the comments are unavailable.

Measured on this machine, from a Docker Desktop that was off: the site answered 13 to 18 seconds after the command
and the comment server 16 to 26 seconds after it. After Ctrl+C the script ended in 2 seconds when Docker Desktop was
left running, and in 16 when it was stopped as well. The code is `scripts/comments-docker.mjs`, called from
`scripts/dev-all.mjs`.

### Windows and Linux

Added later on 2026-12-15 at the owner's word: the script finds out which system it runs on, Windows first and then
Linux, because Docker is started differently there.

- Windows. Docker is Docker Desktop, a program. The script starts it with `docker desktop start` and stops it with
  `docker desktop stop`.
- Linux. Docker is usually Docker Engine, a service: a program the system itself runs in the background. The script
  starts it with `systemctl start docker` and stops it with `systemctl stop`. If Docker Desktop for Linux is
  installed, the script uses that instead, as on Windows.
- Any other system, a Mac for instance, is treated like Windows. That was not tried.

Two things are different on Linux:

- Starting the service takes the rights of an administrator. The script cannot ask for a password, so it tries
  without one. When the system refuses, it prints the command to type, `sudo systemctl start docker`, and the site
  runs without comments. On Debian and Ubuntu the service starts with the system, so there it normally runs already.
- An ordinary user may talk to Docker only as a member of the group `docker`. When the user is not in it, the script
  says so. The Docker documentation, "Linux post-installation steps for Docker Engine", adds a user with
  `sudo usermod -aG docker $USER`; the user then has to sign out and in again.

This is about a machine somebody works on. `npm run dev:all` does not put the site on the internet. The site is
published as files (`DEPLOY.md`), and the comment server of the published site is started on its own machine by
`docker compose up -d` from `compose.yml` (section 6.3). That file is the same on every system, and the server has to
run all the time, so no script may stop its Docker.

### Without Docker

Added later on 2026-12-15 at the owner's word: the site has to start and work on a machine where Docker is not
installed, or is installed and cannot be started. It does, and nothing has to be switched over for it. Docker is
needed for one thing only, the comment server of this machine. Installing the project (`npm ci`), `npm run dev`,
`npm run dev:all`, `npm run build` and the checks do not use it.

What `npm run dev:all` does in each case. Every time it prints one line that starts with `dev:all:`, and the site
and the three local services start and run as on any other day:

- Docker is not installed. The line says "Docker is not installed here", at once.
- Docker Desktop is installed and cannot be started. The script tries once, then says "Docker Desktop did not
  start". On Linux the line is "the Docker service did not start", with the command to type.
- Docker Desktop is running, or still starting, and its engine does not answer. The script asks for two minutes,
  then says "Docker did not answer within two minutes". The site does not wait for that; it is up long before.
- Docker works and the comment server does not come up, for instance because port 7791 is taken or the image cannot
  be downloaded. The line says "the comment server did not start" and repeats the last lines Docker said.

What a visitor of the local site sees in all four cases: a post page and a video page still have the button
"Показать комментарии", and pressing it shows the line "Комментарии сейчас недоступны. Попробуйте открыть страницу
позже." in place of the widget. No comment can be read or written until a comment server runs. Everything else on
the page works. The button is not hidden beforehand, because a page asks the comment server nothing until the button
is pressed (section 3), and so it cannot know.

`npm run dev`, the site alone, never starts Docker; its pages behave the same way when no comment server runs.
Section 12 says how each case was tried.

### The same by hand

These steps are for `npm run dev`, which starts the site alone, and for looking at the comment server by itself.

1. Start Docker Desktop, if it is not running yet. Open it from the Start menu, or type:

   ```
   docker desktop start
   ```

   Then ask it how far it has got, and go on when the answer is `running`:

   ```
   docker desktop status
   ```

2. Start the comment server:

   ```
   docker compose -f remark42/compose.dev.yml up -d
   ```

   The first start downloads the Remark42 image, about 150 MB. To check that the server is up, open
   `http://localhost:7791/web/` in a browser: it is Remark42's own demo page.

3. Start the site as usual, `npm run dev`, and open it as `http://localhost:4321/`. Open any post, press "Показать
   комментарии", press "Войти", type a name and confirm. Write a comment.

4. To stop the comment server:

   ```
   docker compose -f remark42/compose.dev.yml down
   ```

   The test comments stay for the next start. Add `-v` at the end to delete them as well. Docker Desktop itself
   keeps running after that; `docker desktop stop` stops it.

Five things to know:

- Open the site as `localhost`, not as `127.0.0.1`. The widget is a frame on `http://localhost:7791`, and it keeps a
  reader signed in with a cookie of that frame. A cookie is a small piece of data a site asks the browser to keep. Over
  plain `http` the browser keeps such a cookie only when the page and the frame are on the same host name. The
  Remark42 documentation says the same from its side: a widget on another site gets no session of its own over plain
  http. The published site is on `https`, where this limit does not apply (section 10).
- When a page says "Комментарии сейчас недоступны", the comment server is not running. `docker ps` lists the
  containers that run; the dev server is the one named `remark42-dev`. Start it again with the command of step 2. It
  never comes back by itself, neither after Windows restarts nor after Docker Desktop does.
- Docker Desktop can restart by itself soon after it was started. On this machine it had not been opened for about
  five weeks. Within a minute of its start it began to install a newer version of itself, 4.102.0 in place of
  4.99.0, and about two minutes after the start it restarted. The comment server that was running at that moment was
  stopped, and the page said that the comments were unavailable. Nothing was lost: the comments were there after the
  next start.
- The test comments are not in the folder of the repository. Docker keeps them in a volume, a storage of its own,
  named `klub-remark42-dev_remark42-dev-data`. That is why `git status` stays clean, and why deleting the folder
  `remark42/` would not delete them; `down -v` does.
- The log of the dev server starts with "failed to chown /srv to app:app". The server tries to take ownership of all
  its files at the start, and the stylesheet is mounted read-only, so that one step is refused. It is harmless: the
  server starts and serves the stylesheet. `docker logs remark42-dev` shows the log.

The server also limits how often one address may sign in and post. Three sign-ins within a few seconds got the answer
429, "You have reached maximum request limit", during the tests. A person typing by hand does not reach the limit.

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
- The votes under a comment, since later on 2026-12-15, when the owner asked for thumbs: a thumb up, the score, a
  thumb down. Each thumb is 16px in a button 24px high, the number is 12px and stands 7px from a thumb, and the
  first thumb starts 8px in from the text above it, all as read off Disqus. The widget draws an arrow down, the
  number and an arrow up; `custom.css` redraws the arrows as thumbs and swaps their places. A reader who cannot vote
  on a comment, because they did not sign in or because it is their own, sees one grey thumb in front of the number
  and no buttons. A vote the reader has cast turns its thumb to the accent colour; that one is not a Disqus reading.
- A reply: it starts 62px to the right, under the text of the comment it answers, with no line down the side.
- The line "Прокомментируйте первым." on a page without comments.
- The footer: a 2px line and the name of the engine at the right, in small bold type.

One thing in `custom.css` is not a Disqus reading but the owner's word, given later on 2026-12-15 after a test
comment was deleted and stayed on the page: a comment its author deletes leaves the page at once. A reader may
delete their own comment for five minutes after writing it. The server deletes it, and a page loaded afterwards no
longer has it. The widget, though, keeps the comment in place until that reload, with the words "Комментарий удален"
for a text and with "Редактировать" and "Удалить" still under it, which looks as if nothing was deleted.
`custom.css` hides such a comment, and when it was the last one on the page it prints the line of a page without
comments. A deleted comment that has replies under it is not hidden, so that the replies keep the comment they
answer. The widget does not mark a deleted comment by a name of its own, so the rule goes by two signs in the
widget's markup that the documentation does not promise; the comment above the rule names them, and they have to be
looked at again when the version of Remark42 is raised. The rule needs a browser that knows the selector `:has()`:
Chrome and Edge from 105, Safari from 15.4, Firefox from 121. An older browser shows what the widget shows by itself.

A second rule of the same kind, the same day, also at the owner's word: one reader must not hide another. The widget
shows "Скрыть пользователя" under every comment that is not the visitor's own, when the pointer is on the line of
"Ответить". Pressing it hides that reader's comments for this visitor alone: the list is kept in the visitor's own
browser and nothing is sent to the server, so nobody else sees any difference. The widget adds the button whatever
the server's settings, so `custom.css` hides it. Under a visitor's own comment "Редактировать" and "Удалить" stay. A
moderator keeps the button among the moderator's other controls, and has the real tool for this, blocking a reader
for everybody (section 8). The rule goes by the place of the button in the markup, as the comment above it explains,
and it needs `:has()` too.

What does not match, and cannot be made to by a stylesheet. A stylesheet changes how the parts of a page look. It
cannot add a part that the widget does not have.

- Disqus had a row of six reactions above the comments, "What do you think?". Remark42 has no reactions for a page,
  only votes on a comment. Checked again later on 2026-12-15 against the documentation of Remark42: the parameters of
  the server, the options of the widget and the API name no reactions, and the one setting with "emoji" in its name
  switches on emoji in the text of a comment. A request for reactions on an article, number 1781 in the project's
  GitHub repository, was answered in 2024 with "remark42 supports two reactions with up and down arrows for voting"
  and moved to a discussion, number 1784, which was not read.
- Under a comment Disqus showed a thumb up and a thumb down, each with a count of its own, to every visitor.
  Remark42 has one number for both, the score, and gives its two buttons to a signed-in reader only (section 7,
  "Votes under a comment"). The look of the buttons was brought to Disqus later that day (the list above); two counts
  out of one number, and buttons for a visitor who did not sign in, are beyond a stylesheet.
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

The comment server has to run on a computer that is always on and that every reader's browser can reach. The club has
no such computer yet. On 2026-12-15 the owner named this the next step: the colleague looks for a hosting where the
container can be placed. A hosting is a company that rents out such a computer, or a place on one, by the month.

This section has three parts. 6.1 is the list of what the hosting has to offer, and it can be read without the rest
of this file. 6.2 names the two kinds of hosting that fit and the kinds that do not. 6.3 is the setting up, once a
hosting is chosen.

### 6.1 What the hosting has to offer

The eight points are in the order in which a cheap or free plan most often fails them. Each one says where the fact
comes from.

1. It runs a container from a public image. An image is the packed program that a container is started from. Ours is
   `ghcr.io/umputun/remark42:v1.19.0`; the Remark42 documentation lists the same version on Docker Hub as
   `umputun/remark42:v1.19.0`. It is built for two kinds of processor, amd64 and arm64 (Remark42 documentation,
   "Docker image tags"), and it takes about 150 MB (measured here).
2. It gives the container a disk that outlives the container. This is the point to ask about first. The server keeps
   everything it knows in one folder inside the container, `/srv/var`: the comments, the readers' pictures and the
   daily backups. Many hostings hand a container a temporary disk, which is emptied whenever the container is
   restarted or replaced by a new version. On such a disk every comment would be lost at the first restart. The
   hosting must offer a lasting disk, usually called a volume or persistent storage, that can be attached at
   `/srv/var`. It can be the smallest one on offer: the whole folder of the test server, with four comments and three
   pictures, took less than 100 KB (measured here).
3. It gives the server an address with https, and looks after the certificate. The address can be one the hosting
   lends, such as `something.hosting.example`, or a domain of the club's own. Https is not optional: the published
   site is on https, and a browser refuses to load an http frame into an https page. A hosting that gives only a bare
   machine fits too, but then the https is ours to set up (6.3).
4. It lets us give the program its settings as environment variables, and keeps one of them hidden. An environment
   variable is a named setting that a program receives when it starts. The hidden one is `SECRET`, the string that
   signs the readers' sessions.
5. It runs exactly one copy of the container. The comments are one database file that the running server keeps open.
   The Remark42 documentation shows the server that way: its example for Kubernetes asks for one copy and stops the
   old container before it starts a new one ("Deploy with Kubernetes"). A hosting that starts several copies to share
   the load has to let that be switched off. Whether two copies on one disk would work was not checked; nothing in
   the documentation suggests it.
6. It passes the readers' requests to port 8080 of the container. That is the port Remark42 listens on. If the
   hosting wants an address to check that the program is alive, it is `/ping` on the same port (the same example).
7. It keeps the container running all the time. A plan that puts the container to sleep while nobody visits still
   works, with two costs: the first reader after a pause waits until it wakes, and the daily backup is written only
   while it runs. The program is small. Here it started in about a second and took between 9 and 17 MB of memory
   while idle (measured); the Kubernetes example reserves 25 MB for it. The smallest plan is enough.
8. The readers can reach it. `CLOUDFLARE.md`, section 4, worked the same question out for the access service of the
   paid videos; the same care applies to the place the comments live.

The same list as questions to put to a hosting:

- Can I run a container from a public Docker image, `ghcr.io/umputun/remark42:v1.19.0`?
- Does the container get a disk that keeps its files across restarts and new deployments? How large, at what price?
- Do I get an https address? Can a domain of my own be attached later?
- Can I set environment variables, and can one of them be hidden?
- Does the container run all the time, and as one copy?
- What does the smallest plan cost a month, and how is it paid for?

### 6.2 Which kinds of hosting fit

Two kinds fit.

- A virtual server. It is a rented Linux machine on which the club is the administrator. We install Docker on it
  ourselves and start the server with `remark42/compose.yml`, which is written for exactly this case. The https is
  ours to add, with a reverse proxy (6.3). Everything needed is in this repository already. The price is more to look
  after: the machine's own updates and its firewall. The server planned for the self-hosted version of the site
  (`.specify/consilium/2026-10-09-self-hosted-rewrite.md`) would be such a machine.
- A container platform. Here the club has no machine. We name the image and type the settings into the platform's
  panel; the platform runs the container, gives it an https address and a disk. There is less to look after.
  `compose.yml` is not used there as a file. It becomes the list of what to type in: the image, the port 8080, the
  disk at `/srv/var`, the two settings it holds (`SITE` and `ALLOWED_HOSTS`) and the settings of `.env.example`.

  One thing is missing for a platform: the stylesheet. `compose.yml` hands `custom.css` to the container as a file
  from the folder beside it, and Compose can do that only on the machine where that folder is (Compose file
  reference, "volumes": a relative path on the host works only when Compose deploys to a local runtime). A platform
  has no such folder. It needs an image of our own instead: the Remark42 image with `custom.css` already inside. That
  is a description of two lines and a place to publish the image. It is not in the repository yet, because where the
  image is published depends on the platform. Without it the widget works on a platform and looks like plain
  Remark42 (section 5).

These kinds do not fit:

- a hosting that only hands out ready files, as GitHub Pages does;
- a hosting that runs short functions and gives them no disk, as the Workers of the paid videos are;
- an ordinary shared hosting for PHP sites, which runs no containers.

### 6.3 Setting it up

Four things have to exist before the published site can show comments. The first three are the club's to arrange; the
fourth is one line of code. The steps are written for a virtual server; on a container platform steps 2 and 3 are
done in the platform's panel.

1. The hosting, chosen by the list of 6.1, with Docker on it. The program is one container, and the whole of its data
   is one folder.
2. An address for the comment server, with https. For example `https://comments.example.org`, where `example.org` is
   a domain the club owns. On a virtual server the usual way to get https is a reverse proxy, a program that receives
   the readers' requests, holds the certificate and passes the requests on to Remark42. The Remark42 documentation
   has a ready configuration for nginx and for Reproxy (its pages "Configure with Nginx" and "Configure with
   Reproxy").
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

The same file was rehearsed on this Windows machine as well, under Docker Desktop, in a scratch folder on the Windows
disk. It behaved the same: the database, the pictures and the first backup appeared in `var\` beside the file, and
four test comments were still there after a restart. Two things about `.env` on Windows came out of that rehearsal.
Compose reads the file whether its lines end the Windows way or the Linux way. Compose refuses the file when it is
saved as UTF-16, with the error "unexpected character in variable name", and Windows PowerShell 5.1 writes UTF-16
whenever output is sent into a file with `>`. So on Windows make `.env` by copying the template,
`Copy-Item .env.example .env`, and fill the copy in with an editor.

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
  unless two more settings are on ("Votes under a comment" below; they are on for the server of this machine). This
  is the easiest way to start, and the one most open to spam.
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

### Votes under a comment

Added later on 2026-12-15. Remark42 has one kind of reaction: a vote for a comment, up or down. A signed-in reader
sees an arrow down, the score of the comment and an arrow up in front of "Ответить"; the score is the votes up minus
the votes down. Reactions with pictures, on a comment or on the article as a whole, as Disqus had above its comments,
do not exist in Remark42 (section 5).

The rule the owner chose that day for the server of this machine: whoever signed in may vote, and a visitor who did
not sign in may not.

- The second half needs no setting. The server takes a vote from a signed-in reader only (Remark42 documentation,
  "API": the vote request is marked "auth required").
- The first half needs two settings, because the only way to sign in on this machine is the anonymous one, a typed
  name, and by default a reader who signed in that way cannot vote. `ANON_VOTE=true` lets such a reader vote. The
  server accepts it only together with `VOTES_IP=true`, which refuses a second vote for the same comment from the
  same address for five minutes (`VOTES_IP_TIME`, the default). Both are in `remark42/compose.dev.yml`. The names
  and the defaults are from the page "Command-Line Interface parameters"; that the limit counts per comment was
  measured here, by a vote for a second comment straight after the first.
- Nobody can vote for their own comment, and nobody can vote twice the same way for one comment.

Measured on this machine: without a sign-in the server answered 401 to a vote. A reader signed in with a name voted
up for another reader's comment, and its score became 1. The same reader's vote for their own comment was refused,
and so was the same vote a second time. Several votes sent within a second got the answer 429, the same limit on
requests as for signing in (section 4).

The weak side of this rule is that a name costs nothing: the same person can sign in under another name and vote
again, and only the limit by address stands in the way. A reader who signs in with an account (Telegram, email,
another service) can vote without either setting. So on the real server the two settings are needed only if readers
who typed just a name are to vote there too; that belongs to the question of how readers sign in (section 13), and
`remark42/.env.example` does not carry them yet.

Three more settings shape the votes and are left at their defaults: `MAX_VOTES` (how many votes a comment takes; no
limit, and 0 switches voting off), `POSITIVE_SCORE` (a score is kept from going below zero; off) and `LOW_SCORE`
with `CRITICAL_SCORE` (two thresholds for a low score, -5 and -10; what the widget does at each was not looked at).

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
- Added later on 2026-12-15: a reader has no "Скрыть пользователя" any more (section 5). That button only hid a
  reader's comments in the browser of whoever pressed it. Hiding a reader for everybody is the admin's "block", one
  of the controls named above. It needs an admin, and who that is waits with the other questions of section 13.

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
- Docker Desktop for Windows, later the same day: version 4.102.0, with Docker Engine 29.10.1 and Docker Compose
  5.8.1. The command of section 4, typed in PowerShell in the root of the repository, downloaded the image and
  started the dev server in nine seconds. The server answered on `http://localhost:7791` and handed out `custom.css`
  byte for byte as it is in the repository. Four comments posted through its API were there after `down` and `up`.
  In headless Edge a post page of a spare dev server of the site showed the widget with those comments in the light
  and in the dark theme. The first of these browser runs showed "Комментарии сейчас недоступны" instead: Docker
  Desktop had just updated itself and restarted, which stopped the container (section 4). `remark42/compose.yml` was
  rehearsed the same way in a scratch folder (section 6.3).
- `npm run dev:all` with the comment server in it, the same day, on a spare port. From a Docker Desktop that was
  off: Docker Desktop, the container, the three services and the site came up, and the page of the test post had
  its four comments. A real Ctrl+C in that console stopped all of it in 16 seconds and left no port taken, no
  container and no Docker Desktop. Killing one of the services by hand did the same. With Docker Desktop already
  running only the container was started and stopped. A container started by hand beforehand was left running.
  Without the `docker` program on the path the script printed its one line of warning.
- Without Docker, later the same day, at the owner's word. `scripts/comments-docker.mjs` was run the way
  `dev-all.mjs` runs it, in a process whose path held either no `docker` program at all or a stand-in for one that
  fails in a chosen way; the real Docker of the machine was not touched. No `docker`: one line at once. A Docker
  Desktop that refuses to start: the two lines within a second, and no stop command on the way out. An engine that
  never answers: one line after 120 seconds. A container that does not come up: one line with Docker's own words,
  and `docker compose down` on the way out. In none of the four did the start throw or the process end with an
  error. The page was looked at in headless Edge with the address of the comment server made unreachable: the button,
  and after a press the line "Комментарии сейчас недоступны. Попробуйте открыть страницу позже.", readable in both
  themes. The whole of `npm run dev:all` was not run without Docker that day: a `dev:all` of the owner's was running
  and held the ports of the three services.
- Leaving Docker Desktop running, later the same day, with the whole of `npm run dev:all` on a spare port. Docker
  Desktop was off; the script started it and the comment server. Then a second container was started by hand, to
  stand for another program. A real Ctrl+C ended the script in 2 seconds: no port taken, the comment server gone,
  Docker Desktop and the second container still running. A Ctrl+C while Docker Desktop is still starting was tried
  on the stand-in only: the script sends Docker no further command.
- Stopping Docker only when nothing else runs in it, and Linux, later still the same day. On Windows five cases were
  tried on a stand-in for Docker Desktop. Docker was stopped when no container was left and when only the container of
  `compose.yml` was; it was left running when containers of other programs ran, when Docker did not answer, and when it
  had been running before. The whole of `npm run dev:all` ran with the real Docker Desktop already on, and left it on.
  Stopping the real Docker Desktop was not repeated with this version; it is the command measured earlier that day.
  Linux was a container with Node 20.20 and a real Docker Engine 29.5.2 of its own. It has no systemd, so `systemctl`
  was a stand-in that started and stopped the real engine. There `npm ci` and the whole of `npm run dev:all` ran: the
  site and the comment server answered, and after Ctrl+C no process of the site and no Docker was left. A second
  container kept Docker running, a Docker that ran before stayed, and both refusals (no right to start the service, a
  user outside the group `docker`) gave their one line. A real Linux machine, and Docker Desktop for Linux, were not
  tried.
- The sources for Linux: docs.docker.com, "Start the daemon", "Linux post-installation steps for Docker Engine",
  "Install Docker Desktop on Linux" and "docker container ls", and the manual page of systemctl on freedesktop.org. They
  were read on the sites, because the documentation servers `docker-docs` and `linux-docs` were not running.

The documentation used: Remark42 1.19.0, pages "Installation", "Command-Line Interface parameters", "Frontend
Configuration", "Custom styles", "Authorization", "Configure Instance on a different domain", "Configure with Nginx",
"Automatic and Manual Backup", "Migration from Disqus/WordPress/Commento to Remark42", "API", "Deploy with
Kubernetes", "Backend Development Guidelines", the list of the image's tags, and the notes of release 1.19.0; Docker,
the Compose file reference and the pages "Volumes" and "docker compose down"; Node.js 20, "Process" and "Child
process"; Astro 4.16, "Scripts and Event Handling" and "Using environment variables". All of them through the local
documentation servers `remark42-docs`, `docker-docs`, `nodejs-docs` and `astro-docs`.

The thumbs, the same day: screenshots of the widget in the light and in the dark theme, as a reader who signed in
and voted, as a visitor who did not sign in, with an open reply form and at a phone's width, set beside the thread of
the Disqus blog measured in the morning. The frame of the widget answers with the header `img-src *`, so a thumb
could not be a picture inside the stylesheet; it is cut out with `clip-path`, and that was looked at in Edge only.

The pages about votes ("Command-Line Interface parameters", "Frontend Configuration" and "API" again, and the
request number 1781) were read later that day on the project's own site, remark42.com, and on GitHub, without the
documentation server.

Deleting a comment, the same day, measured in headless Edge on the dev server, as a reader who signed in with a
name and wrote one comment. Without the rule: "Удалить" asks "Вы действительно хотите удалить этот комментарий?",
the widget sends one request and the server answers 200 and marks the comment deleted; the comment stays on the page
with its buttons; a second "Удалить" asks and sends the same again; the page opened again does not have the
comment. With the rule: the comment is gone right after the request, the four other comments of the test page stay,
and the list is exactly as tall as after a reload (532px there). On a page whose only comment it was, the line
"Прокомментируйте первым." appears, again as after a reload. The rule was also tried on markup changed by hand in
the frame: a comment with the class `comment_useless` alone stays, and so does a deleted comment with replies. Which
comments get that class, and where the widget puts its own words in place of a text, was read in the widget's own
script, `/web/remark.mjs`, as the dev server serves it; the documentation server `remark42-docs` was not running.
The browser versions for `:has()` are from MDN's browser-compat-data. Looked at in Edge only.

Hiding a user, the same day, in headless Edge on the dev server. As a reader who signed in and as a visitor who did
not, "Скрыть пользователя" is not drawn under any of the four test comments, and no lone dot is left where it stood.
Under the reader's own fresh comment "Ответить", "Редактировать" and "Удалить" are drawn, and "Удалить" deletes.
What the button does, who gets it and what a moderator has beside it were read in the widget's script; there is no
moderator on the dev server to look at. That the server refuses to delete a comment that has a reply was measured
through its API, on a thread no page shows: 400, "parent comment with reply can't be edited".

No documentation server covers Docker Desktop itself: `docker-docs` holds Docker Engine, Docker Build and Docker
Compose. What this file says about Docker Desktop was measured on this machine, or read from the program's own help,
`docker desktop --help`.

## 13. Open questions for the owner

Open, and first in line:

- Where will the comment server run, and under which address? Everything else waits for this. On 2026-12-15 the owner
  said how it gets answered: the colleague looks for a hosting where the container can be placed. Section 6.1 is the
  list to choose by.

Put off by the owner on 2026-12-15 until the hosting is found:

- Which ways of signing in should readers have? Anonymous is ready; Telegram, email and the accounts of other
  services each need something from the club (section 7).
- Who moderates?
- Should the sort order open on "Лучшие", as Disqus did, instead of Remark42's "Обновленные недавно"? It is one
  setting of the widget, `default_sort`.
