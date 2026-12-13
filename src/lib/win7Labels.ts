// English names used while the Windows 7 theme is on. The apps and folders keep their
// upstream ids and their names in every other theme and language; only what is shown
// changes. Applied to every translated string by a post-processor in i18n.ts.
const WIN7_LABELS: Record<string, string> = {
  "apps.finder.name": "Windows Explorer",
  "apps.textedit.name": "WordPad",
  "apps.control-panels.name": "Control Panel",
  "apps.terminal.name": "Command Prompt",
  "apps.stickies.name": "Sticky Notes",
  "apps.preview.name": "Photo Viewer",
  "apps.dashboard.name": "Gadgets",
  "common.desktop.myComputer": "Computer",
  "common.dock.trash": "Recycle Bin",
  "common.menu.trash": "Recycle Bin",
  "apps.finder.folders.trash": "Recycle Bin",
  "apps.finder.folders.applications": "Programs",
  "apps.finder.folders.images": "Pictures",
  "apps.finder.window.macintoshHd": "Local Disk (C:)",
  "apps.finder.menu.moveToTrash": "Delete",
  "apps.finder.contextMenu.moveToTrash": "Delete",
  "apps.finder.menu.emptyTrash": "Empty Recycle Bin",
  "apps.finder.contextMenu.emptyTrash": "Empty Recycle Bin",
  "apps.finder.dialogs.emptyTrash.title": "Empty Recycle Bin",
  "apps.finder.dialogs.emptyTrash.description":
    "Are you sure you want to permanently delete these items?",
  "spotlight.placeholder": "Search programs and files",
};

export function win7Label(
  key: string | readonly string[],
  value: string,
  language: string | undefined
): string {
  if (
    typeof document === "undefined" ||
    document.documentElement.dataset.osTheme !== "win7" ||
    (language && !language.startsWith("en"))
  ) {
    return value;
  }
  const keys = typeof key === "string" ? [key] : key;
  for (const candidate of keys) {
    const label = WIN7_LABELS[candidate];
    if (label !== undefined) return label;
  }
  return value;
}
