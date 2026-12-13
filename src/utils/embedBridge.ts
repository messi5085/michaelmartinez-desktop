/**
 * Local addition (not upstream): messages to a page that shows this desktop
 * inside a frame. The messages carry no data beyond their type.
 *
 * - `desktop:escape`: an Escape press nothing in here used.
 * - `desktop:close`: the desktop asks to be closed (Start menu, Shut down).
 *
 * One message comes the other way, from that page alone:
 *
 * - `paper:show` with a `path`: bring up one of the owner's documents. The
 *   path is only looked up among the documents built into this desktop.
 */

function readParentOrigin(): string | null {
  if (typeof window === "undefined" || window.parent === window) return null;
  try {
    return (
      window.location.ancestorOrigins?.[0] ??
      (document.referrer ? new URL(document.referrer).origin : null)
    );
  } catch {
    return null;
  }
}

const parentOrigin = readParentOrigin();

/** True when another page is showing this desktop inside a frame. */
export function isEmbedded(): boolean {
  return parentOrigin !== null;
}

/** Ask the framing page to close the desktop. False when there is none. */
export function requestEmbedClose(): boolean {
  if (!parentOrigin) return false;
  window.parent.postMessage({ type: "desktop:close" }, parentOrigin);
  return true;
}

export function installEmbedBridge(): void {
  if (!parentOrigin) return;
  const target = parentOrigin;

  window.addEventListener("keydown", (event) => {
    if (event.key !== "Escape" || event.defaultPrevented) return;
    window.parent.postMessage({ type: "desktop:escape" }, target);
  });

  window.addEventListener("message", (event) => {
    if (event.origin !== target || event.source !== window.parent) return;
    const data = event.data as { type?: unknown; path?: unknown } | null;
    if (!data || data.type !== "paper:show" || typeof data.path !== "string") return;
    const path = data.path;
    void import("./profileDocuments").then((module) => module.openProfilePath(path));
  });
}
