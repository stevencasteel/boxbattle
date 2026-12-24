/**
 * The menus by gamepad. It presses, focuses and slides what is really on the page, so a new row works by itself.
 * D-pad or left stick moves, A presses, B goes back, the right stick scrolls. Back/Select leaves the title for the links.
 */

import type { Game } from "@/game/game";

type Way = "up" | "down" | "left" | "right";
const A = 0;
const B = 1;
const BACK = 8;
/** A held direction waits, then walks. */
const WAIT = 400;
const AGAIN = 120;
/** A press only counts if the menu was already up. The results come unasked, on top of jumping, so they wait longer. */
const SETTLE = 150;
const SETTLE_RESULTS = 600;

// Safari only learnt to say so in 17.4.
const shown = (el: Element | null): el is HTMLElement =>
  !!el &&
  (el.checkVisibility?.({ visibilityProperty: true }) ?? (el.getClientRects().length > 0 && getComputedStyle(el).visibility !== "hidden"));
const all = (root: ParentNode, q: string) => [...root.querySelectorAll<HTMLElement>(q)].filter(shown);
const find = (q: string) => document.querySelector<HTMLElement>(q);

const focus = (el: HTMLElement | undefined) => {
  // Said out loud, or a browser that last saw a mouse moves without showing where to.
  el?.focus({ focusVisible: true } as FocusOptions);
  el?.scrollIntoView({ block: "nearest" });
};

/** Starts it, and gives back what stops it. */
export function padMenu(game: Game): () => void {
  let raf = 0;
  let up: Element | null = null;
  let since = 0;
  /** At the title the pad is for playing, until Back says it is for the links. */
  let linking = false;
  const held: boolean[] = [];
  /** Which menu each button went down on. */
  const downOn: (Element | null)[] = [];
  let way: Way | null = null;
  let next = 0;

  const link = (on: boolean) => {
    linking = on;
    // While it is, the square keeps still.
    game.input.enabled = !on && !game.paused;
    if (on) focus(all(document, ".links button")[0]);
    // Only let go of a link: a panel that has just opened has its own place.
    else (document.activeElement as HTMLElement | null)?.closest<HTMLElement>(".links button")?.blur();
  };

  /** What the pad is working: a panel, the results, the links, or nothing. */
  const menu = () => find(".panel, .source") ?? find(".results") ?? (linking ? find(".links") : null);

  const walk = (items: HTMLElement[], by: 1 | -1, sheet: Element | null) => {
    const at = items.indexOf(document.activeElement as HTMLElement);
    // It stops at both ends, as the keys do. What is written past the last button can still be read.
    // Off the bottom of a sheet of settings is the first of them, as the keys have it. Never off the top.
    const round = by > 0 ? sheet?.querySelector<HTMLElement>(".settings input") : null;
    const to = at < 0 ? (items.find((i) => i.matches(".ticket")) ?? items[0]) : (items[at + by] ?? round);
    if (to) focus(to);
    else sheet?.scrollBy({ top: by * 60 });
  };

  /** The source is a list beside a page, so it isn't one line to walk. */
  const browse = (root: HTMLElement, dir: Way) => {
    const here = document.activeElement as HTMLElement;
    const by = dir === "up" || dir === "left" ? -1 : 1;
    const vertical = dir === "up" || dir === "down";
    const header = all(root, "header :is(button, a)");
    const nav = root.querySelector("nav")!;
    const rows = all(nav, "button");
    const page = root.querySelector("pre")!;
    const row = () => rows.find((r) => r.matches("[aria-current]")) ?? rows[0];
    if (here === page) {
      if (dir === "up" && page.scrollTop <= 0) focus(header[header.length - 1]);
      else if (vertical) page.scrollBy({ top: by * 80 });
      else if (dir === "left") {
        if (rows.length) focus(row());
        else find(".source .back")?.click();
      }
    } else if (rows.includes(here)) {
      if (dir === "up" && here === rows[0]) focus(header[header.length - 1]);
      else if (vertical) focus(rows[rows.indexOf(here) + by]);
      else if (dir === "right" && !here.hasAttribute("aria-expanded") && shown(page)) focus(page);
      // Folders open and shut the way they do for the keys.
      else here.dispatchEvent(new KeyboardEvent("keydown", { key: by < 0 ? "ArrowLeft" : "ArrowRight", bubbles: true }));
    } else if (dir === "down") focus(rows.length ? row() : page);
    else if (!vertical) walk(header, by, null);
    else focus(header[header.length - 1]);
  };

  const move = (root: HTMLElement, dir: Way) => {
    if (root.matches(".source")) return browse(root, dir);
    const here = document.activeElement as HTMLElement;
    const by = dir === "up" || dir === "left" ? -1 : 1;
    if (dir === "left" || dir === "right") {
      if (here instanceof HTMLInputElement && root.contains(here)) {
        if (by < 0) here.stepDown();
        else here.stepUp();
        here.dispatchEvent(new Event("input", { bubbles: true }));
        return;
      }
      if (root.matches(".panel")) return;
    }
    // Under the results are the links, and they are walked to from there.
    const roots = root.matches(".results") ? [root, ...all(document, ".links")] : [root];
    walk(
      roots.flatMap((r) => all(r, "button, input, a[href]")),
      by,
      root.querySelector(".sheet")
    );
  };

  const release = (root: HTMLElement, button: number) => {
    // Waiting for a key: the only thing a pad can say is never mind.
    if (find(".asking")) {
      if (button !== A) document.body.dispatchEvent(new KeyboardEvent("keydown", { code: "Escape", bubbles: true }));
    } else if (button === A) {
      const here = document.activeElement as HTMLElement;
      if (here.matches("button, a") && (root.contains(here) || here.closest(".links"))) here.click();
      else move(root, "down");
    } else if (button === B || button === BACK) {
      if (root.matches(".links")) link(false);
      else if (root.matches(".source")) all(root, ".back, .close")[0]?.click();
      else root.querySelector<HTMLElement>(".ticket")?.click();
    }
  };

  const frame = (now: number) => {
    raf = requestAnimationFrame(frame);
    const pads = [...(navigator.getGamepads?.() ?? [])].filter((p) => !!p && p.connected) as Gamepad[];
    const down = (i: number) => pads.some((p) => p.buttons[i]?.pressed);
    const axis = (i: number) => pads.reduce((v, p) => (Math.abs(p.axes[i] ?? 0) > Math.abs(v) ? p.axes[i] : v), 0);

    // Anything else taking over, or the game starting, ends the visit to the links.
    if (linking && (find(".panel, .source, .results") || !find(".links"))) link(false);
    const root = menu();
    if (root !== up) {
      up = root;
      since = now;
      // A direction already held does nothing here until it is let go.
      next = Infinity;
    }
    const settled = now - since >= (root?.matches(".results") ? SETTLE_RESULTS : SETTLE);

    // Buttons act as they are let go, so nothing is still held when the menu has gone.
    for (const i of [A, B, BACK]) {
      const is = down(i);
      if (is && !held[i]) downOn[i] = settled ? root : null;
      if (!is && held[i]) {
        if (root && downOn[i] === root) release(root, i);
        else if (!root && i === BACK && game.scene === "title" && find(".links")) link(true);
      }
      held[i] = is;
    }

    const [x, y] = [axis(0), axis(1)];
    const dir: Way | null =
      down(12) || y < -0.5 ? "up" : down(13) || y > 0.5 ? "down" : down(14) || x < -0.5 ? "left" : down(15) || x > 0.5 ? "right" : null;
    const live = menu();
    if (dir !== way) {
      way = dir;
      // One held since before the menu came does nothing until it is let go.
      next = settled ? now : Infinity;
    }
    if (live && dir && now >= next && !find(".asking")) {
      next = now + (next === now ? WAIT : AGAIN);
      move(live, dir);
    }

    const scroll = axis(3);
    if (live && Math.abs(scroll) > 0.25) live.querySelector(".sheet, pre")?.scrollBy({ top: scroll * 14 });
  };

  /** A hand on anything else takes the square back. */
  const leave = () => linking && link(false);
  window.addEventListener("keydown", leave, true);
  window.addEventListener("pointerdown", leave, true);
  raf = requestAnimationFrame(frame);

  return () => {
    cancelAnimationFrame(raf);
    window.removeEventListener("keydown", leave, true);
    window.removeEventListener("pointerdown", leave, true);
  };
}
