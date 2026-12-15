// The comment server for local work, started and stopped for scripts/dev-all.mjs: Docker Desktop
// and the Remark42 container of remark42/compose.dev.yml (REMARK42.md, section 4). Added
// 2026-12-15, when one command was asked for in place of three (start Docker, start the
// container, start the site).
//
// It is not one more child in the list of dev-all.mjs, for two reasons.
// - The comments are optional. A child that ends takes the others down with it, and a machine
//   without Docker must still get the site and the three local services. Here every failure is
//   one line on the screen, and the pages say that the comments are unavailable.
// - The container does not belong to a process this script could kill. It lives in Docker, so
//   stopping it is a command of its own, `docker compose down`, and it has to be run by
//   dev-all.mjs itself, in the handler of its "exit" event, where only synchronous work is done
//   (Node.js 20, "Process", event "exit": "Listener functions must only perform synchronous
//   operations"). A child killed with taskkill /F would get no chance to run it.
//
// The rule for stopping is the rule of the whole project: stop what this run started and nothing
// else. Docker Desktop that was already running stays running. A comment server that was already
// running stays running too, so a second dev:all on another port does not take it away from the
// first. What this run started is remembered in `mine`, and each mark is set before the command
// that starts the thing, so that a start interrupted half-way is undone as well.
//
// Added later on 2026-12-15 at the owner's word: one more condition before Docker itself is
// stopped. Docker is shared, and while the site runs another program may have started containers
// of its own in it. So a Docker that this run started is stopped at the end only when every
// container still running in it belongs to this project; otherwise it stays, and so it does when
// it does not answer the question. A container is this project's when it was started from one of
// the two compose files in remark42/ (ownProjects below). What this cannot see is a container
// that another program starts in the moment between the question and the stop.
//
// The same day, also at the owner's word: the script tells Windows from Linux, in that order.
// - Windows: Docker is Docker Desktop, started and stopped with `docker desktop start` and
//   `docker desktop stop`.
// - Linux: Docker Desktop if it is installed, and otherwise Docker Engine, which is a service of
//   the system, started with `systemctl start docker` (Docker documentation, "Start the daemon").
//   That takes the rights of an administrator, and nobody can be asked for a password here: no
//   child of dev-all.mjs reads the keyboard. So the script tries without asking, and when it may
//   not, it prints the command for a person to type.
// - Anything else, a Mac for instance: Docker Desktop, as on Windows.
// This is for a machine somebody works on. The published comment server is started by
// remark42/compose.yml alone (REMARK42.md, section 6.3), and no script may ever stop its Docker.
//
// What the Docker commands do was read from their own help (`docker desktop --help`,
// `docker container inspect --help`) and measured on Docker Desktop 4.102.0 for Windows: no
// documentation server covers Docker Desktop. `docker compose down` stops and removes the
// container and its network and keeps the named volume with the comments (Docker documentation,
// "docker compose down").
import { spawn, spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
const composeFile = "remark42/compose.dev.yml";
// The two strings below repeat remark42/compose.dev.yml (container_name, the published port);
// change them together with that file.
const containerName = "remark42-dev";
const address = "http://localhost:7791";

// The names of the Compose projects in remark42/compose.dev.yml and remark42/compose.yml (their
// key `name`). Compose writes the name on every container it starts, as the label
// com.docker.compose.project (measured with Compose 5.8.1). A third compose file of this project
// has to be added here, or its containers count as somebody else's.
const ownProjects = ["klub-remark42-dev", "klub-remark42"];

// Windows first, then Linux (the header).
const isWindows = process.platform === "win32";
const isLinux = !isWindows && process.platform === "linux";

// `service` is the Docker Engine of a Linux system; `desktop` is Docker Desktop anywhere.
const mine = { desktop: false, service: false, container: false };
let cancelled = false;
let inFlight;

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Runs one docker command without a shell and never throws.
 * Changed later on 2026-12-15: `program` was added, because a Linux system starts Docker with a
 * program of its own, systemctl. What is said here about `docker` holds for it too; docker() below
 * is the short form for `docker` itself.
 *
 * @param {string} program the program to run, found on the path
 * @param {string[]} args the arguments after `docker`
 * @param {number} timeoutMs after this long the command is killed and counts as failed
 * @returns {Promise<{ ok: boolean, out: string }>} `ok` is false as well when there is no
 *   `docker` program at all; `out` is what the command printed, both streams together
 */
function run(program, args, timeoutMs) {
  return new Promise((resolve) => {
    let out = "";
    const child = spawn(program, args, {
      cwd: root,
      stdio: ["ignore", "pipe", "pipe"],
    });
    inFlight = child;
    const timer = setTimeout(() => child.kill(), timeoutMs);
    const done = (ok) => {
      clearTimeout(timer);
      if (inFlight === child) inFlight = undefined;
      resolve({ ok, out });
    };
    child.stdout.on("data", (chunk) => (out += chunk));
    child.stderr.on("data", (chunk) => (out += chunk));
    // "error" is what a missing program gives (measured: ENOENT), and then "close" may not come.
    child.on("error", () => done(false));
    child.on("close", (code) => done(code === 0));
  });
}

const docker = (args, timeoutMs) => run("docker", args, timeoutMs);

// The engine answers: Docker is installed, started, and past its own start-up.
const engine = () => docker(["info", "--format", "{{.ServerVersion}}"], 15_000);
const engineUp = async () => (await engine()).ok;

// Is the Docker Desktop program running, whether or not its engine answers yet? This decides
// whose it is: one that is already running, or still starting, was started by somebody else and
// is not stopped at the end.
async function desktopRunning() {
  if (isWindows) {
    // Windows is asked, not Docker: `docker desktop status` takes 16 seconds to say no while
    // Docker Desktop is off, and tasklist takes a tenth of one. com.docker.backend.exe is the
    // program behind Docker Desktop. Both measured on Docker Desktop 4.102.0.
    const list = spawnSync(
      "tasklist",
      ["/FI", "IMAGENAME eq com.docker.backend.exe", "/NH", "/FO", "CSV"],
      { encoding: "utf8" },
    );
    return list.status === 0 && list.stdout.includes("com.docker.backend.exe");
  }
  // Elsewhere the command itself: it fails while Docker Desktop is not running and succeeds
  // while it is running or still starting. Not measured outside Windows.
  return (await docker(["desktop", "status"], 30_000)).ok;
}

// systemctl without a question for a password (its option --no-ask-password): the command fails
// instead, and the caller says what a person can type.
const service = (verb, ...units) => ["--no-ask-password", verb, ...units];

// Starts the Docker of this system when it is not running, and marks it as this run's. Returns
// what went wrong as a sentence, or undefined when Docker was started or is starting already.
async function startDocker(say) {
  // On Linux the two kinds of Docker have to be told apart first. Docker Desktop brings the
  // command `docker desktop`, which Docker Engine alone does not have.
  if (isLinux && !(await docker(["desktop", "version"], 15_000)).ok) {
    // "active" or "activating": somebody else has started it, and it is theirs.
    const state = await run("systemctl", ["is-active", "docker"], 15_000);
    if (cancelled || /^(active|activating)/.test(state.out)) return;
    say("the Docker service is not running, starting it for the comments...");
    mine.service = true;
    const started = await run("systemctl", service("start", "docker"), 180_000);
    if (cancelled || started.ok) return;
    mine.service = false;
    return "the Docker service did not start (by hand: sudo systemctl start docker)";
  }
  // Only a Docker Desktop that is not running at all is started here, and so is ours.
  if ((await desktopRunning()) || cancelled) return;
  say("Docker Desktop is not running, starting it for the comments...");
  mine.desktop = true;
  const started = await docker(["desktop", "start"], 180_000);
  // Interrupted: the mark stays, so that the end stops what may have begun to start.
  if (cancelled) return;
  if (!started.ok) {
    mine.desktop = false;
    return "Docker Desktop did not start";
  }
  // A second guard for the same question: this is what the command prints when somebody
  // else got there first (measured wording, 4.102.0).
  if (/already running/i.test(started.out)) mine.desktop = false;
}

/**
 * Brings the comment server up in the background of dev-all.mjs. Returns when it is up, or when
 * it is clear that it will not be; it never rejects and never stops the site.
 *
 * @param {(line: string) => void} say prints one line for the person at the terminal
 */
export async function startComments(say) {
  const without =
    "the pages will say that the comments are unavailable (REMARK42.md, section 4)";
  try {
    if (!(await docker(["--version"], 15_000)).ok) {
      say(`Docker is not installed here; ${without}.`);
      return;
    }
    const first = await engine();
    if (!first.ok) {
      if (cancelled) return;
      // Linux: Docker runs, and this user may not talk to it. Starting it would not help.
      if (isLinux && /permission denied/i.test(first.out)) {
        say(
          `this user may not use Docker (it has to be in the group "docker"); ${without}.`,
        );
        return;
      }
      // Moved into startDocker() later on 2026-12-15, when Linux was added.
      const problem = await startDocker(say);
      if (cancelled) return;
      if (problem) {
        say(`${problem}; ${without}.`);
        return;
      }
      const deadline = Date.now() + 120_000;
      while (!(await engineUp())) {
        if (cancelled) return;
        if (Date.now() > deadline) {
          say(`Docker did not answer within two minutes; ${without}.`);
          return;
        }
        await sleep(2000);
      }
    }
    if (cancelled) return;
    const state = await docker(
      ["container", "inspect", "--format", "{{.State.Running}}", containerName],
      15_000,
    );
    if (state.ok && state.out.trim() === "true") {
      say(
        `comments: ${address}, already running; it is left running when this ends.`,
      );
      return;
    }
    if (cancelled) return;
    mine.container = true;
    // Ten minutes: the first start downloads the image, about 150 MB.
    const up = await docker(
      ["compose", "-f", composeFile, "up", "-d"],
      600_000,
    );
    if (cancelled) return;
    if (!up.ok) {
      say(`the comment server did not start; ${without}. Docker said:`);
      console.log(up.out.trim().split("\n").slice(-6).join("\n"));
      return;
    }
    say(
      `comments: ${address} (Remark42 in Docker; it stops with this script).`,
    );
  } catch (error) {
    say(`the comment server was not started (${error}); ${without}.`);
  }
}

/**
 * Tells a start that is still on its way to go no further. Cheap, so dev-all.mjs calls it the
 * moment it begins to stop; the stopping itself is stopCommentsSync().
 */
export function cancelComments() {
  cancelled = true;
  // A docker command still on its way (a start interrupted by Ctrl+C) must not finish its work
  // after this script is gone. On Windows kill() ends the process at once (Node.js 20,
  // "Process", "Signal events").
  if (inFlight) inFlight.kill();
}

// The running containers that are not this project's, by name; undefined when Docker does not say.
// `docker ps` lists the running ones only (Docker documentation, "docker container ls").
function otherContainers() {
  const list = spawnSync(
    "docker",
    ["ps", "--format", '{{.Names}}\t{{.Label "com.docker.compose.project"}}'],
    { encoding: "utf8", timeout: 15_000 },
  );
  if (list.status !== 0) return undefined;
  return list.stdout
    .split("\n")
    .map((line) => line.trim().split("\t"))
    .filter(([name, project]) => name && !ownProjects.includes(project))
    .map(([name]) => name);
}

/**
 * Stops what startComments() started, and only that. Synchronous on purpose: dev-all.mjs calls it
 * from the handler of its "exit" event. Safe to call when nothing was started, and twice.
 *
 * @param {(line: string) => void} say prints one line for the person at the terminal
 */
export function stopCommentsSync(say) {
  cancelComments();
  if (mine.container) {
    mine.container = false;
    say("stopping the comment server; the comments are kept...");
    spawnSync("docker", ["compose", "-f", composeFile, "down"], {
      cwd: root,
      stdio: "ignore",
      timeout: 60_000,
    });
  }
  if (!mine.desktop && !mine.service) return;
  const [program, args] = mine.desktop
    ? ["docker", ["desktop", "stop"]]
    : // The socket as well: while it listens, the next docker command starts the service again.
      ["systemctl", service("stop", "docker.service", "docker.socket")];
  mine.desktop = mine.service = false;
  // Asked after the container is down and right before the stop (the header).
  const others = otherContainers();
  if (!others) {
    say("Docker did not say what else runs in it, so it is left running.");
    return;
  }
  if (others.length > 0) {
    say(
      `Docker is left running: containers of other programs run in it (${others.join(", ")}).`,
    );
    return;
  }
  say(
    "no other program uses Docker; stopping it, as this script started it...",
  );
  spawnSync(program, args, { stdio: "ignore", timeout: 120_000 });
}
