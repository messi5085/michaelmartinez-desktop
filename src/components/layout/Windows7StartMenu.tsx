/**
 * Windows 7 Start button and two-column Start menu. Local addition, not upstream.
 *
 * Left: the owner's résumé and Task Manager pinned above recently used and
 * default programs, an All Programs list, and a search box that filters
 * programs and the owner's documents as you type. Right: folders and system places.
 * Every row does something. Styles: src/styles/themes/win7.css.
 */
import { useEffect, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import type { AnyApp } from "@/apps/base/types";
import type { AppId } from "@/config/appIds";
import { getAppIconPath } from "@/config/appRegistry";
import { ThemedIcon } from "@/components/shared/ThemedIcon";
import { AboutFinderDialog } from "@/components/dialogs/AboutFinderDialog";
import { useLaunchApp } from "@/hooks/useLaunchApp";
import { useAppStore } from "@/stores/useAppStore";
import { useChatsStore } from "@/stores/useChatsStore";
import { getTranslatedAppName } from "@/utils/i18n";
import { toggleSpotlightSearch } from "@/utils/appEventBus";
import { setNextBootMessage } from "@/utils/bootMessage";
import profile from "@/data/profile.json";
import { openProfilePath } from "@/utils/profileDocuments";
import { isEmbedded, requestEmbedClose } from "@/utils/embedBridge";

/** Shown on the left until there are enough recently used programs. */
const DEFAULT_PROGRAMS: AppId[] = [
  "internet-explorer",
  "finder",
  "textedit",
  "paint",
  "calculator",
  "ipod",
  "videos",
  "minesweeper",
  "terminal",
  "chats",
];
/** Two pinned rows sit above these. */
const LEFT_LIST_LENGTH = 8;
const PINNED_APP: AppId = "task-manager";
const DOCUMENT_ICON = "/icons/default/file-text.png";

/** The owner's documents, found by the search box. */
const DOCUMENTS: { path: string; name: string }[] = [
  { path: profile.resume, name: "Résumé" },
  { path: profile.timeline, name: "Timeline" },
  { path: profile.about, name: "About this desktop" },
  ...profile.entries.map((entry) => ({ path: entry.path, name: entry.title })),
];

const PLACES: { key: string; label: string; path: string }[] = [
  { key: "documents", label: "Documents", path: "/Documents" },
  { key: "work", label: "Work", path: "/Documents/Work" },
  { key: "pictures", label: "Pictures", path: "/Images" },
  { key: "music", label: "Music", path: "/Music" },
  { key: "videos", label: "Videos", path: "/Videos" },
];

interface Windows7StartMenuProps {
  apps: AnyApp[];
}

export function Windows7StartMenu({ apps }: Windows7StartMenuProps) {
  const { t } = useTranslation();
  const launchApp = useLaunchApp();
  const recentApps = useAppStore((s) => s.recentApps);
  const username = useChatsStore((s) => s.username);
  const [isOpen, setIsOpen] = useState(false);
  const [showAll, setShowAll] = useState(false);
  const [query, setQuery] = useState("");
  const [aboutOpen, setAboutOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const search = useRef<HTMLInputElement>(null);
  const embedded = isEmbedded();

  const label = (key: string, fallback: string) =>
    t(`common.startMenu.${key}`, { defaultValue: fallback });

  const programs = useMemo(() => {
    const known = new Map<string, { id: AppId; name: string }>();
    for (const app of apps) {
      if (app.id === "admin") continue;
      known.set(app.id, {
        id: app.id as AppId,
        name: getTranslatedAppName(app.id as AppId),
      });
    }
    return known;
    // Names follow the language, which `t` changes with.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [apps, t]);

  const allPrograms = useMemo(
    () => [...programs.values()].sort((a, b) => a.name.localeCompare(b.name)),
    [programs]
  );

  const leftPrograms = useMemo(() => {
    const ids = [...recentApps.map((recent) => recent.appId), ...DEFAULT_PROGRAMS];
    const seen = new Set<string>();
    const list: { id: AppId; name: string }[] = [];
    for (const id of ids) {
      const program = programs.get(id);
      if (!program || seen.has(id) || id === PINNED_APP) continue;
      seen.add(id);
      list.push(program);
      if (list.length === LEFT_LIST_LENGTH) break;
    }
    return list;
  }, [recentApps, programs]);

  const trimmed = query.trim().toLowerCase();
  const results = trimmed
    ? allPrograms.filter((program) => program.name.toLowerCase().includes(trimmed))
    : null;
  const listed = results ?? (showAll ? allPrograms : leftPrograms);
  const foundDocuments = trimmed
    ? DOCUMENTS.filter((document) => document.name.toLowerCase().includes(trimmed)).slice(0, 8)
    : [];
  const pinned = !results && !showAll ? programs.get(PINNED_APP) : undefined;
  const nothingFound = results !== null && results.length === 0 && foundDocuments.length === 0;

  const close = () => {
    setIsOpen(false);
    setShowAll(false);
    setQuery("");
  };

  const run = (action: () => void) => {
    close();
    action();
  };

  useEffect(() => {
    if (!isOpen) return;
    // Typing should search at once, but a phone keyboard should not jump up.
    if (window.matchMedia("(pointer: fine)").matches) search.current?.focus();

    const onPointerDown = (event: PointerEvent) => {
      if (root.current && !root.current.contains(event.target as Node)) {
        setIsOpen(false);
        setShowAll(false);
        setQuery("");
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      // Used here, so a framing page does not also act on it.
      event.preventDefault();
      event.stopPropagation();
      setIsOpen(false);
      setShowAll(false);
      setQuery("");
    };
    document.addEventListener("pointerdown", onPointerDown, true);
    document.addEventListener("keydown", onKeyDown, true);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown, true);
      document.removeEventListener("keydown", onKeyDown, true);
    };
  }, [isOpen]);

  const shutDown = () => {
    close();
    // Inside the portfolio page this folds the paper back over the desktop.
    if (requestEmbedClose()) return;
    setNextBootMessage(t("common.system.rebooting"));
    window.location.reload();
  };

  const startLabel = t("common.startMenu.start");

  return (
    <div ref={root} className="win7-start">
      <button
        type="button"
        className={isOpen ? "win7-start-button is-open" : "win7-start-button"}
        aria-label={startLabel}
        aria-haspopup="dialog"
        aria-expanded={isOpen}
        title={startLabel}
        onClick={() => (isOpen ? close() : setIsOpen(true))}
      >
        <img src="/assets/win7/orb.svg" alt="" draggable={false} />
      </button>

      {isOpen && (
        <div className="win7-start-menu" role="dialog" aria-label={startLabel}>
          <div className="win7-start-left">
            <ul className="win7-start-programs">
              {!results && !showAll && (
                <>
                  <li>
                    <button
                      type="button"
                      className="win7-start-program"
                      onClick={() => run(() => openProfilePath(profile.resume))}
                    >
                      <ThemedIcon name={DOCUMENT_ICON} alt="" />
                      <span>Résumé</span>
                    </button>
                  </li>
                  {pinned && (
                    <li>
                      <button
                        type="button"
                        className="win7-start-program"
                        onClick={() => run(() => launchApp(pinned.id))}
                      >
                        <ThemedIcon name={getAppIconPath(pinned.id)} alt="" />
                        <span>{pinned.name}</span>
                      </button>
                    </li>
                  )}
                  <li className="win7-start-divider" role="separator" />
                </>
              )}
              {listed.map((program) => (
                <li key={program.id}>
                  <button
                    type="button"
                    className="win7-start-program"
                    onClick={() => run(() => launchApp(program.id))}
                  >
                    <ThemedIcon name={getAppIconPath(program.id)} alt="" />
                    <span>{program.name}</span>
                  </button>
                </li>
              ))}
              {foundDocuments.map((document) => (
                <li key={document.path}>
                  <button
                    type="button"
                    className="win7-start-program"
                    onClick={() => run(() => openProfilePath(document.path))}
                  >
                    <ThemedIcon name={DOCUMENT_ICON} alt="" />
                    <span>{document.name}</span>
                  </button>
                </li>
              ))}
              {nothingFound && (
                <li className="win7-start-empty">
                  {label("noResults", "No items match your search.")}
                </li>
              )}
            </ul>

            {!results && (
              <button
                type="button"
                className="win7-start-all"
                aria-expanded={showAll}
                onClick={() => setShowAll((value) => !value)}
              >
                <span className="win7-start-all-arrow" aria-hidden="true">
                  {showAll ? "◂" : "▸"}
                </span>
                {showAll ? label("back", "Back") : label("allPrograms", "All Programs")}
              </button>
            )}

            <form
              className="win7-start-search"
              role="search"
              onSubmit={(event) => {
                event.preventDefault();
                const first = results?.[0];
                if (first) run(() => launchApp(first.id));
                else if (foundDocuments[0]) run(() => openProfilePath(foundDocuments[0].path));
              }}
            >
              <input
                ref={search}
                type="text"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder={label("search", "Search programs and files")}
                aria-label={label("search", "Search programs and files")}
                autoComplete="off"
                spellCheck={false}
              />
            </form>
          </div>

          <div className="win7-start-right">
            <div className="win7-start-user" aria-hidden="true">
              <svg viewBox="0 0 48 48">
                <rect width="48" height="48" fill="#c9e3f6" />
                <circle cx="24" cy="18" r="9" fill="#5b8fbf" />
                <path d="M6 48c1-12 8-18 18-18s17 6 18 18z" fill="#5b8fbf" />
              </svg>
            </div>
            <ul className="win7-start-places">
              <li>
                <button
                  type="button"
                  onClick={() => run(() => openProfilePath(profile.resume))}
                >
                  {username || profile.person.first}
                </button>
              </li>
              {PLACES.map((place) => (
                <li key={place.key}>
                  <button
                    type="button"
                    onClick={() =>
                      run(() => launchApp("finder", { initialPath: place.path }))
                    }
                  >
                    {label(place.key, place.label)}
                  </button>
                </li>
              ))}
              <li className="win7-start-divider" role="separator" />
              <li>
                <button
                  type="button"
                  onClick={() => run(() => launchApp("finder", { initialPath: "/" }))}
                >
                  {label("computer", "Computer")}
                </button>
              </li>
              <li className="win7-start-divider" role="separator" />
              <li>
                <button
                  type="button"
                  onClick={() => run(() => launchApp("control-panels"))}
                >
                  {label("controlPanel", "Control Panel")}
                </button>
              </li>
              <li>
                <button type="button" onClick={() => run(() => setAboutOpen(true))}>
                  {t("common.startMenu.aboutThisComputer")}
                </button>
              </li>
              <li>
                <button type="button" onClick={() => run(() => toggleSpotlightSearch())}>
                  {t("common.startMenu.run")}
                </button>
              </li>
            </ul>
            <div className="win7-start-power">
              <button type="button" onClick={shutDown}>
                {embedded ? label("shutDown", "Shut down") : label("restart", "Restart")}
              </button>
            </div>
          </div>
        </div>
      )}

      <AboutFinderDialog isOpen={aboutOpen} onOpenChange={setAboutOpen} />
    </div>
  );
}
