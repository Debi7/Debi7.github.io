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
// Changed later on 2026-12-15 at the owner's word: only the container is stopped at the end, and
// Docker Desktop never is, not even one that this run started. Docker Desktop is shared. Between
// the start and the end of this script another program may have put its own containers into it,
// and stopping Docker Desktop stops them all. Looking first whether other containers run would
// not settle it, because one may be started right after the look. So `mine` remembers the
// container alone. The price: a Docker Desktop started here stays running and keeps its memory
// until `docker desktop stop` or its own menu ends it; the line printed at its start says so.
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

const mine = { container: false };
let cancelled = false;
let inFlight;

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Runs one docker command without a shell and never throws.
 *
 * @param {string[]} args the arguments after `docker`
 * @param {number} timeoutMs after this long the command is killed and counts as failed
 * @returns {Promise<{ ok: boolean, out: string }>} `ok` is false as well when there is no
 *   `docker` program at all; `out` is what the command printed, both streams together
 */
function docker(args, timeoutMs) {
  return new Promise((resolve) => {
    let out = "";
    const child = spawn("docker", args, {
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

// The engine answers: Docker is installed, started, and past its own start-up.
const engineUp = async () =>
  (await docker(["info", "--format", "{{.ServerVersion}}"], 15_000)).ok;

// Is the Docker Desktop program running, whether or not its engine answers yet? This decides
// whose it is: one that is already running, or still starting, was started by somebody else and
// is not stopped at the end.
// Later on 2026-12-15: nothing is stopped by this answer any more (the header); it only decides
// whether there is a Docker Desktop to start.
async function desktopRunning() {
  if (process.platform === "win32") {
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
    if (!(await engineUp())) {
      if (cancelled) return;
      // Only a Docker Desktop that is not running at all is started here, and so is ours.
      // Later on 2026-12-15: ours or not, it is left running at the end (the header).
      if (!(await desktopRunning())) {
        if (cancelled) return;
        say(
          "Docker Desktop is not running, starting it for the comments; it stays running when this ends...",
        );
        const started = await docker(["desktop", "start"], 180_000);
        if (cancelled) return;
        if (!started.ok) {
          say(`Docker Desktop did not start; ${without}.`);
          return;
        }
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

/**
 * Stops what startComments() started, and only that. Synchronous on purpose: dev-all.mjs calls it
 * from the handler of its "exit" event. Safe to call when nothing was started, and twice.
 * Later on 2026-12-15: that is the container alone; Docker Desktop is never stopped (the header).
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
  // No `docker desktop stop` here, on purpose: the header says why.
}
