/**
 * Windows 7 taskbar. Local addition, not upstream.
 *
 * One button per application, icon only, as the Windows 7 default (always
 * combine, hide labels). A button with one window focuses, restores or
 * minimizes it. A button with several windows lists them. Pinned applications
 * stay on the bar and launch when clicked. Styles: src/styles/themes/win7.css.
 */
import { useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import type { AnyApp } from "@/apps/base/types";
import { getAppIconPath } from "@/config/appRegistry";
import type { AppId } from "@/config/appIds";
import { ThemedIcon } from "@/components/shared/ThemedIcon";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useAppStore, type AppInstance } from "@/stores/useAppStore";
import type { FileSystemItem } from "@/stores/useFilesStore";
import { useLaunchApp } from "@/hooks/useLaunchApp";
import { useInterval } from "@/hooks/useInterval";
import { useEffectiveTimezone } from "@/hooks/useEffectiveTimezone";
import { formatInTimeZone } from "@/lib/timezoneConfig";
import { requestAppLaunch } from "@/utils/appEventBus";
import { getTranslatedAppName } from "@/utils/i18n";
import { Windows7StartMenu } from "../Windows7StartMenu";
import { VolumeControl } from "./VolumeControl";
import { OfflineIndicator } from "./OfflineIndicator";
import { getAppName } from "./menuBarUtils";
import { getAppletDisplayInfo } from "./getAppletDisplayInfo";
import { desktopContentEdge } from "./menubarEdgePadding";

/** Applications kept on the bar while closed. */
const PINNED_APP_IDS: AppId[] = ["finder", "internet-explorer"];

export interface Windows7TaskbarProps {
  apps: AnyApp[];
  instances: Record<string, AppInstance>;
  foregroundInstanceId: string | null;
  bringInstanceToForeground: (instanceId: string) => void;
  restoreInstance: (instanceId: string) => void;
  getFileItem: (path: string) => FileSystemItem | undefined;
}

interface TaskGroup {
  appId: AppId;
  windows: AppInstance[];
}

function TaskbarClock() {
  const [now, setNow] = useState(() => new Date());
  const { i18n } = useTranslation();
  const timeZone = useEffectiveTimezone();
  useInterval(() => setNow(new Date()), 1000);
  const locale = i18n.language || "en";
  const time = formatInTimeZone(now, timeZone, locale, {
    hour: "numeric",
    minute: "2-digit",
  });
  const date = formatInTimeZone(now, timeZone, locale, {
    year: "numeric",
    month: "numeric",
    day: "numeric",
  });
  const full = formatInTimeZone(now, timeZone, locale, {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  return (
    <button
      type="button"
      className="win7-tray-clock"
      title={full}
      onClick={() => requestAppLaunch({ appId: "calendar" })}
    >
      <span>{time}</span>
      <span>{date}</span>
    </button>
  );
}

export function Windows7Taskbar({
  apps,
  instances,
  foregroundInstanceId,
  bringInstanceToForeground,
  restoreInstance,
  getFileItem,
}: Windows7TaskbarProps) {
  const { t } = useTranslation();
  const launchApp = useLaunchApp();
  const minimizeInstance = useAppStore((s) => s.minimizeInstance);
  // Windows that Show desktop minimized, so a second click brings them back.
  const hiddenByShowDesktop = useRef<string[]>([]);

  const groups = useMemo<TaskGroup[]>(() => {
    const open = Object.values(instances)
      .filter((instance) => instance.isOpen)
      .sort((a, b) => a.createdAt - b.createdAt);
    const byApp = new Map<AppId, AppInstance[]>();
    for (const appId of PINNED_APP_IDS) byApp.set(appId, []);
    for (const instance of open) {
      const list = byApp.get(instance.appId);
      if (list) list.push(instance);
      else byApp.set(instance.appId, [instance]);
    }
    return [...byApp].map(([appId, windows]) => ({ appId, windows }));
  }, [instances]);

  const focusWindow = (instance: AppInstance) => {
    if (instance.isMinimized) restoreInstance(instance.instanceId);
    else bringInstanceToForeground(instance.instanceId);
  };

  const activate = (group: TaskGroup) => {
    hiddenByShowDesktop.current = [];
    const [only] = group.windows;
    if (!only) {
      launchApp(group.appId);
      return;
    }
    if (!only.isMinimized && only.instanceId === foregroundInstanceId) {
      minimizeInstance(only.instanceId);
      return;
    }
    focusWindow(only);
  };

  const windowLabel = (instance: AppInstance) => {
    const applet =
      instance.appId === "applet-viewer"
        ? getAppletDisplayInfo(instance, getFileItem)
        : null;
    return (
      applet?.label ||
      instance.displayTitle ||
      instance.title ||
      getAppName(instance.appId)
    );
  };

  const showDesktop = () => {
    const visible = Object.values(instances).filter(
      (instance) => instance.isOpen && !instance.isMinimized
    );
    if (visible.length > 0) {
      hiddenByShowDesktop.current = visible.map((instance) => instance.instanceId);
      for (const instance of visible) minimizeInstance(instance.instanceId);
      return;
    }
    const back = hiddenByShowDesktop.current;
    hiddenByShowDesktop.current = [];
    for (const instanceId of back) {
      if (instances[instanceId]?.isOpen) restoreInstance(instanceId);
    }
  };

  const showDesktopLabel = t("common.taskbar.showDesktop", {
    defaultValue: "Show desktop",
  });

  return (
    <div
      className="win7-taskbar"
      data-win7-taskbar
      style={{
        left: desktopContentEdge("left"),
        right: desktopContentEdge("right"),
      }}
    >
      <div className="win7-taskbar-row">
        <Windows7StartMenu apps={apps} />

        <div className="win7-taskbar-items" role="toolbar">
          {groups.map((group) => {
            const count = group.windows.length;
            const isActive = group.windows.some(
              (instance) =>
                instance.instanceId === foregroundInstanceId &&
                !instance.isMinimized
            );
            const name = getTranslatedAppName(group.appId);
            const className = [
              "win7-task",
              count > 0 ? "is-running" : "",
              count > 1 ? "is-stacked" : "",
              isActive ? "is-active" : "",
            ]
              .filter(Boolean)
              .join(" ");
            const icon = (
              <ThemedIcon
                name={getAppIconPath(group.appId)}
                alt=""
                className="win7-task-icon"
              />
            );

            if (count <= 1) {
              return (
                <button
                  key={group.appId}
                  type="button"
                  className={className}
                  data-taskbar-app={group.appId}
                  title={count === 1 ? windowLabel(group.windows[0]) : name}
                  aria-label={name}
                  aria-pressed={count === 1 ? isActive : undefined}
                  onClick={() => activate(group)}
                >
                  {icon}
                </button>
              );
            }

            return (
              <DropdownMenu key={group.appId}>
                <DropdownMenuTrigger asChild>
                  <button
                    type="button"
                    className={className}
                    data-taskbar-app={group.appId}
                    title={name}
                    aria-label={`${name} (${count})`}
                  >
                    {icon}
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent
                  align="center"
                  side="top"
                  sideOffset={6}
                  className="px-0"
                >
                  {group.windows.map((instance) => (
                    <DropdownMenuItem
                      key={instance.instanceId}
                      onClick={() => {
                        hiddenByShowDesktop.current = [];
                        focusWindow(instance);
                      }}
                      className="text-md h-6 px-3 flex items-center gap-2"
                    >
                      <ThemedIcon
                        name={getAppIconPath(instance.appId)}
                        alt=""
                        className="w-4 h-4"
                      />
                      <span className="truncate text-xs">
                        {windowLabel(instance)}
                      </span>
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>
            );
          })}
        </div>

        <div className="win7-tray">
          <OfflineIndicator />
          <div className="hidden sm:flex h-full">
            <VolumeControl />
          </div>
          <TaskbarClock />
          <button
            type="button"
            className="win7-show-desktop"
            title={showDesktopLabel}
            aria-label={showDesktopLabel}
            onClick={showDesktop}
          />
        </div>
      </div>
    </div>
  );
}
