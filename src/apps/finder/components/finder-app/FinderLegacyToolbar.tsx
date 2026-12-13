import { useState } from "react";
import type { RefObject, ChangeEvent, KeyboardEvent, DragEvent } from "react";
import { ArrowLeft, ArrowRight } from "@phosphor-icons/react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import type { TFunction } from "i18next";

export interface FinderLegacyToolbarProps {
  t: TFunction;
  isWindowsTheme: boolean;
  currentTheme: string;
  isAirDropView: boolean;
  currentPath: string;
  pathInputRef: RefObject<HTMLInputElement | null>;
  displayPath: string;
  canNavigateBack: () => boolean;
  canNavigateForward: () => boolean;
  navigateBack: () => void;
  navigateForward: () => void;
  navigateAwayFromAirDrop: () => void;
  navigateUp: () => void;
  /** Used by the Windows 7 address bar, whose path parts are buttons. */
  navigateToPath?: (path: string) => void;
  handlePathInputChange: (e: ChangeEvent<HTMLInputElement>) => void;
  handlePathInputKeyDown: (e: KeyboardEvent<HTMLInputElement>) => void;
  handleParentButtonDragOver: (e: DragEvent<HTMLButtonElement>) => void;
  handleParentButtonDragLeave: (e: DragEvent<HTMLButtonElement>) => void;
  handleParentButtonDrop: (e: DragEvent<HTMLButtonElement>) => void;
}

export function FinderLegacyToolbar({
  t,
  isWindowsTheme,
  currentTheme,
  isAirDropView,
  currentPath,
  pathInputRef,
  displayPath,
  canNavigateBack,
  canNavigateForward,
  navigateBack,
  navigateForward,
  navigateAwayFromAirDrop,
  navigateUp,
  navigateToPath,
  handlePathInputChange,
  handlePathInputKeyDown,
  handleParentButtonDragOver,
  handleParentButtonDragLeave,
  handleParentButtonDrop,
}: FinderLegacyToolbarProps) {
  // Windows 7: the address bar shows the path as buttons until it is clicked.
  const [isEditingPath, setIsEditingPath] = useState(false);

  if (currentTheme === "win7") {
    const parts = isAirDropView ? [] : currentPath.split("/").filter(Boolean);
    const crumbs = [
      {
        label: isAirDropView
          ? t("apps.finder.airdrop.title")
          : t("apps.finder.window.computer"),
        path: "/",
      },
      ...parts.map((part, index) => {
        let label = part;
        try {
          label = decodeURIComponent(part);
        } catch {
          // keep the raw part
        }
        return { label, path: "/" + parts.slice(0, index + 1).join("/") };
      }),
    ];
    const goBack = () =>
      isAirDropView ? navigateAwayFromAirDrop() : navigateBack();

    return (
      <div className="win7-explorer-bar">
        <button
          type="button"
          className="win7-nav-button"
          onClick={goBack}
          disabled={!isAirDropView && !canNavigateBack()}
          aria-label={t("apps.finder.menu.back")}
        >
          <ArrowLeft size={14} weight="bold" />
        </button>
        <button
          type="button"
          className="win7-nav-button"
          onClick={navigateForward}
          disabled={!canNavigateForward()}
          aria-label={t("apps.finder.menu.forward")}
        >
          <ArrowRight size={14} weight="bold" />
        </button>
        <button
          type="button"
          className="win7-up-button"
          onClick={navigateUp}
          disabled={currentPath === "/"}
          onDragOver={handleParentButtonDragOver}
          onDragLeave={handleParentButtonDragLeave}
          onDrop={handleParentButtonDrop}
          aria-label={t("apps.finder.menu.goUp")}
        >
          <ArrowLeft size={13} className="rotate-90" weight="bold" />
        </button>
        {isEditingPath && !isAirDropView ? (
          <input
            ref={pathInputRef}
            className="win7-address win7-address-input"
            value={displayPath}
            autoFocus
            spellCheck={false}
            onChange={handlePathInputChange}
            onBlur={() => setIsEditingPath(false)}
            onKeyDown={(event) => {
              if (event.key === "Escape") {
                // Used here, so a framing page does not also act on it.
                event.preventDefault();
                setIsEditingPath(false);
                return;
              }
              handlePathInputKeyDown(event);
              if (event.key === "Enter") setIsEditingPath(false);
            }}
            placeholder={t("apps.finder.placeholders.enterPath")}
            aria-label={t("apps.finder.placeholders.enterPath")}
          />
        ) : (
          <div
            className="win7-address"
            onClick={(event) => {
              if (event.target === event.currentTarget && !isAirDropView) {
                setIsEditingPath(true);
              }
            }}
          >
            {crumbs.map((crumb, index) => (
              <span key={crumb.path} className="win7-crumb-group">
                {index > 0 && (
                  <span className="win7-crumb-arrow" aria-hidden="true">
                    ▸
                  </span>
                )}
                <button
                  type="button"
                  className="win7-crumb"
                  aria-current={index === crumbs.length - 1 ? "page" : undefined}
                  onClick={() =>
                    isAirDropView
                      ? navigateAwayFromAirDrop()
                      : navigateToPath?.(crumb.path)
                  }
                >
                  {crumb.label}
                </button>
              </span>
            ))}
          </div>
        )}
      </div>
    );
  }

  return (
    <div
      className={cn(
        "flex flex-col gap-1 p-1",
        isWindowsTheme
          ? "border-b border-[#919b9c]"
          : currentTheme === "system7"
            ? "bg-neutral-100 border-b border-black"
            : "bg-neutral-100 border-b border-neutral-300"
      )}
      style={{
        background: isWindowsTheme ? "transparent" : undefined,
      }}
    >
      <div className="flex gap-2 items-center">
        <div className="flex gap-0 items-center">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => {
              if (isAirDropView) {
                navigateAwayFromAirDrop();
              } else {
                navigateBack();
              }
            }}
            disabled={!isAirDropView && !canNavigateBack()}
            className="size-8"
          >
            <ArrowLeft size={14} weight="bold" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            onClick={navigateForward}
            disabled={!canNavigateForward()}
            className="size-8"
          >
            <ArrowRight size={14} weight="bold" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            onClick={navigateUp}
            disabled={currentPath === "/"}
            className="size-8"
            onDragOver={handleParentButtonDragOver}
            onDragLeave={handleParentButtonDragLeave}
            onDrop={handleParentButtonDrop}
          >
            <ArrowLeft size={14} className="rotate-90" weight="bold" />
          </Button>
        </div>
        <Input
          ref={pathInputRef}
          value={displayPath}
          onChange={handlePathInputChange}
          onKeyDown={handlePathInputKeyDown}
          className={cn("flex-1 pl-2", isWindowsTheme ? "!text-[11px]" : "!text-[16px]")}
          placeholder={t("apps.finder.placeholders.enterPath")}
        />
      </div>
    </div>
  );
}
