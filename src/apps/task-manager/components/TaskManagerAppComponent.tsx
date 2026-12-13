/**
 * Local addition (not upstream): Windows Task Manager. Its tasks are the site
 * owner's companies and projects, read from src/data/profile.json, which the
 * parent project writes from content/profile.json. Opening a task brings up
 * that entry's document.
 */
import { useMemo, useState, type KeyboardEvent, type PointerEvent } from "react";
import type { AppProps } from "@/apps/base/types";
import { AppWindowShell } from "@/components/shared/AppWindowShell";
import { ThemedIcon } from "@/components/shared/ThemedIcon";
import profile from "@/data/profile.json";
import { useThemeFlags } from "@/hooks/useThemeFlags";
import { openProfilePath } from "@/utils/profileDocuments";
import "../task-manager.css";

type Entry = (typeof profile.entries)[number];
type Tab = "applications" | "performance";

const STATUS: Record<string, string> = {
  running: "Running",
  ended: "Ended",
  concept: "Concept",
  experiment: "Experiment",
};
const statusOf = (entry: Entry) =>
  (entry.draft ? "Draft · " : "") + (STATUS[entry.status] ?? entry.status);

const entries: Entry[] = profile.entries;
const running = entries.filter((entry) => entry.status === "running").length;
/** Entries that report organic views, largest first. */
const viewed = entries
  .filter((entry): entry is Entry & { views: number } => typeof entry.views === "number")
  .sort((a, b) => b.views - a.views);
const mostViews = viewed.length ? viewed[0].views : 1;
/** Every figure of every entry, for the list under the bars. */
const figures = entries.flatMap((entry) =>
  entry.metrics.map((metric) => ({ metric, entry }))
);

function rowKeys(open: () => void) {
  return (event: KeyboardEvent<HTMLTableRowElement>) => {
    if (event.key === "Enter") {
      event.preventDefault();
      open();
    } else if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      const row = event.currentTarget;
      const next = event.key === "ArrowDown" ? row.nextElementSibling : row.previousElementSibling;
      if (next instanceof HTMLElement) {
        event.preventDefault();
        next.focus();
      }
    }
  };
}

export function TaskManagerAppComponent({
  isWindowOpen,
  onClose,
  isForeground,
  skipInitialSound,
  instanceId,
  onNavigateNext,
  onNavigatePrevious,
}: AppProps) {
  const { isWindowsTheme } = useThemeFlags();
  const [tab, setTab] = useState<Tab>("applications");
  const [selected, setSelected] = useState<string | null>(null);
  // The bar under the pointer or the focus, and where its readout sits.
  const [readout, setReadout] = useState<{ slug: string; x: number; y: number } | null>(null);

  const chosen = useMemo(
    () => entries.find((entry) => entry.slug === selected) ?? null,
    [selected]
  );
  const read = readout ? viewed.find((entry) => entry.slug === readout.slug) : undefined;

  const point = (slug: string) => (event: PointerEvent<HTMLTableRowElement>) => {
    const panel = event.currentTarget.closest(".taskmgr-panel");
    if (!panel) return;
    const box = panel.getBoundingClientRect();
    setReadout({ slug, x: event.clientX - box.left + 14, y: event.clientY - box.top + 16 });
  };
  const focus = (slug: string) => (event: { currentTarget: HTMLTableRowElement }) => {
    const panel = event.currentTarget.closest(".taskmgr-panel");
    if (!panel) return;
    const box = panel.getBoundingClientRect();
    const row = event.currentTarget.getBoundingClientRect();
    setReadout({ slug, x: row.left - box.left + 150, y: row.bottom - box.top + 2 });
  };

  return (
    <AppWindowShell
      isWindowOpen={isWindowOpen}
      isWindowsTheme={isWindowsTheme}
      isForeground={isForeground}
      menuBar={null}
      windowFrameProps={{
        title: "Windows Task Manager",
        onClose,
        isForeground,
        appId: "task-manager",
        skipInitialSound,
        instanceId,
        onNavigateNext,
        onNavigatePrevious,
      }}
    >
      <div className="taskmgr">
        <menu role="tablist" className="taskmgr-tabs" aria-label="Task Manager">
          <button
            type="button"
            role="tab"
            id="taskmgr-tab-applications"
            aria-selected={tab === "applications"}
            aria-controls="taskmgr-applications"
            onClick={() => setTab("applications")}
          >
            Applications
          </button>
          <button
            type="button"
            role="tab"
            id="taskmgr-tab-performance"
            aria-selected={tab === "performance"}
            aria-controls="taskmgr-performance"
            onClick={() => setTab("performance")}
          >
            Performance
          </button>
        </menu>

        {tab === "applications" ? (
          <article
            role="tabpanel"
            id="taskmgr-applications"
            aria-labelledby="taskmgr-tab-applications"
            className="taskmgr-panel"
          >
            <div className="taskmgr-list">
              <table>
                <thead>
                  <tr>
                    <th scope="col">Task</th>
                    <th scope="col">Status</th>
                    <th scope="col">Period</th>
                  </tr>
                </thead>
                <tbody>
                  {entries.map((entry) => (
                    <tr
                      key={entry.slug}
                      tabIndex={0}
                      aria-selected={selected === entry.slug}
                      className={selected === entry.slug ? "is-selected" : undefined}
                      onClick={() => setSelected(entry.slug)}
                      onFocus={() => setSelected(entry.slug)}
                      onDoubleClick={() => openProfilePath(entry.path)}
                      onKeyDown={rowKeys(() => openProfilePath(entry.path))}
                    >
                      <td>
                        <ThemedIcon name="/icons/default/file-text.png" alt="" className="taskmgr-icon" />
                        {entry.title}
                      </td>
                      <td>{statusOf(entry)}</td>
                      <td>{entry.period}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="taskmgr-actions">
              <span className="taskmgr-role">{chosen ? chosen.role : ""}</span>
              <button
                type="button"
                disabled={!chosen}
                onClick={() => chosen && openProfilePath(chosen.path)}
              >
                Switch To
              </button>
              <button type="button" onClick={() => openProfilePath(profile.resume)}>
                Résumé
              </button>
            </div>
          </article>
        ) : (
          <article
            role="tabpanel"
            id="taskmgr-performance"
            aria-labelledby="taskmgr-tab-performance"
            className="taskmgr-panel taskmgr-performance"
            onPointerLeave={() => setReadout(null)}
          >
            <fieldset>
              <legend>Organic views</legend>
              <table className="taskmgr-bars">
                <thead className="taskmgr-hidden">
                  <tr>
                    <th scope="col">Account</th>
                    <th scope="col">Organic views</th>
                  </tr>
                </thead>
                <tbody>
                  {viewed.map((entry) => (
                    <tr
                      key={entry.slug}
                      tabIndex={0}
                      className={readout?.slug === entry.slug ? "is-read" : undefined}
                      onPointerMove={point(entry.slug)}
                      onFocus={focus(entry.slug)}
                      onBlur={() => setReadout(null)}
                      onDoubleClick={() => openProfilePath(entry.path)}
                      onKeyDown={rowKeys(() => openProfilePath(entry.path))}
                    >
                      <th scope="row">{entry.viewsTitle || entry.title}</th>
                      <td>
                        <span className="taskmgr-track">
                          <span
                            className="taskmgr-bar"
                            style={{ width: `${(entry.views / mostViews) * 100}%` }}
                          />
                          <span className="taskmgr-value">{entry.viewsLabel}</span>
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </fieldset>
            <fieldset className="taskmgr-figures">
              <legend>Figures</legend>
              <div className="taskmgr-list">
                <table>
                  <thead>
                    <tr>
                      <th scope="col">Figure</th>
                      <th scope="col">From</th>
                    </tr>
                  </thead>
                  <tbody>
                    {figures.map(({ metric, entry }) => (
                      <tr
                        key={entry.slug + metric}
                        tabIndex={0}
                        onDoubleClick={() => openProfilePath(entry.path)}
                        onKeyDown={rowKeys(() => openProfilePath(entry.path))}
                      >
                        <td>{metric}</td>
                        <td>{entry.title}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </fieldset>
            {read && readout ? (
              <div className="taskmgr-readout" role="status" style={{ left: readout.x, top: readout.y }}>
                <strong>{read.viewsLabel} organic views</strong>
                <span>
                  {read.viewsTitle || read.title}
                  {read.period ? ", " + read.period : ""}
                </span>
              </div>
            ) : null}
          </article>
        )}

        <div className="status-bar taskmgr-status">
          <p className="status-bar-field">Entries: {entries.length}</p>
          <p className="status-bar-field">Running: {running}</p>
          <p className="status-bar-field">Double-click an entry to open it</p>
        </div>
      </div>
    </AppWindowShell>
  );
}
