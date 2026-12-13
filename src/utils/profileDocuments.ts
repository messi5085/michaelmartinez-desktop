/**
 * Local addition (not upstream): opens one of the site owner's documents by
 * path. Only paths written from his profile are known here, so a request for
 * anything else is refused. The text comes from the build, not from storage,
 * so it is the published wording.
 */
import profile from "@/data/profile.json";
import { useAppStore } from "@/stores/useAppStore";
import { useTextEditStore } from "@/stores/useTextEditStore";

const documents: Record<string, string> = profile.documents;
const folders = new Set(
  profile.entries.map((entry) => entry.path.slice(0, entry.path.lastIndexOf("/")))
);

export function openProfilePath(path: string): boolean {
  const apps = useAppStore.getState();
  if (folders.has(path)) {
    apps.launchApp("finder", { path }, undefined, true);
    return true;
  }
  const content = documents[path];
  if (content === undefined) return false;

  const openId = useTextEditStore.getState().getInstanceIdByPath(path);
  const open = openId ? apps.instances[openId] : undefined;
  if (openId && open?.isOpen) {
    if (open.isMinimized) apps.restoreInstance(openId);
    apps.bringInstanceToForeground(openId);
    return true;
  }
  const id = apps.launchApp("textedit", { path, content }, undefined, true);
  // A reading size on a desktop screen. Phones keep their own full-width window.
  const made = useAppStore.getState().instances[id];
  if (made?.position && window.innerWidth >= 768) {
    apps.updateInstanceWindowState(id, made.position, {
      width: Math.min(640, window.innerWidth - made.position.x - 24),
      height: Math.min(660, window.innerHeight - made.position.y - 64),
    });
  }
  return true;
}
