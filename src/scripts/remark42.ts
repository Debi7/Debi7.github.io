// The comments block of a post or a video page: the reveal button and the Remark42 widget behind
// it. Loaded by src/components/Remark42.astro, which renders every element this file looks up.
//
// Added 2026-12-15 at the owner's word, when the comments moved from Disqus to Remark42
// (REMARK42.md). The behaviour a visitor sees is the one Disqus.astro had: nothing is loaded from
// the comment server until the button is pressed, the button then hides and shows the block, and
// on a paid video the button appears only for a signed-in visitor.
//
// How the widget is started comes from the Remark42 1.19 documentation, not from its code:
// - "Installation", "Setup on Your Website": the page publishes its settings in the global
//   `remark_config`, then adds the server's /web/embed.mjs as a module script; that script mounts
//   the widget into the element with the id "remark42".
// - "Frontend Configuration", the options list: `host`, `site_id`, `url`, `components`, `theme`,
//   `locale`.
// - "Frontend Configuration", "Themes": the script publishes `window.REMARK42`, whose
//   `changeTheme` switches the look at run time and may be called as soon as the object exists.
//
// This file imports src/config.ts only, which imports nothing from Astro, so the page's bundle
// stays free of the content runtime (AGENTS.md, the pitfall about browser scripts).
import { site } from "../config";

const thread = document.getElementById("remark42");
const toggle = document.getElementById("comments-toggle");
const loader = document.getElementById("comments-loader");
const failure = document.getElementById("comments-error");

// A plain `if` and not an early return: this file is a module, and the top level of a module is
// inside no function, so a bare return there breaks the build (the note of 2026-09-18 in the
// Disqus component it replaces). On a page without comments - every page but a post and a video,
// and every published page while site.remark42.host is empty - nothing below runs.
if (thread && toggle) {
  const { host, siteId, url, locale } = thread.dataset;
  const { labelShow, labelHide } = toggle.dataset;

  // The site's theme is the class "dark" on the root element (src/scripts/site.ts, apply()).
  const pageTheme = (): Remark42Theme =>
    document.documentElement.classList.contains("dark") ? "dark" : "light";

  // A locked block (a paid video) shows its button once the page has confirmed a session. The
  // event is the only link between this script and src/scripts/paid-video.ts, which sends it; the
  // owner's decision of 2026-09-28 is on the `locked` prop in Remark42.astro.
  if (loader?.dataset.locked === "true") {
    document.addEventListener(
      site.videoAccess.signedInEvent,
      () => loader.classList.remove("hidden"),
      { once: true },
    );
  }

  let requested = false;

  function loadWidget() {
    if (requested || !host || !siteId || !url) return;
    requested = true;

    // The settings have to be in place before the widget's script runs: it reads them once.
    // `theme` is the theme the page is in right now, so that the widget does not open light and
    // then switch. `show_rss_subscription` is off because the widget would otherwise offer RSS
    // feeds of the thread, which the Disqus block this replaces never had.
    window.remark_config = {
      host,
      site_id: siteId,
      url,
      components: ["embed"],
      theme: pageTheme(),
      locale: locale ?? "en",
      show_rss_subscription: false,
    };

    const embed = document.createElement("script");
    embed.type = "module";
    embed.src = `${host}/web/embed.mjs`;
    // The comment server is the club's own machine and can be down. Disqus used to fail with a
    // dark line of text on a dark page, which nobody could read; here the page says so itself,
    // in its own colours.
    embed.addEventListener("error", () => failure?.classList.remove("hidden"));
    (document.head || document.body).appendChild(embed);

    // Follow the site's theme switch. The switch only toggles the class on the root element and
    // announces nothing, so the class is what is watched; a visitor who never opened the comments
    // never gets this observer.
    new MutationObserver(() =>
      window.REMARK42?.changeTheme(pageTheme()),
    ).observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class"],
    });
  }

  toggle.addEventListener("click", () => {
    const opening = thread.classList.contains("hidden");
    thread.classList.toggle("hidden", !opening);
    // The two labels are written once, in the component's markup, and read from there.
    toggle.textContent = (opening ? labelHide : labelShow) ?? "";
    toggle.setAttribute("aria-expanded", String(opening));
    if (opening) loadWidget();
  });
}
