import { OsTheme } from "./types";

/**
 * Windows 7 (Aero). Local addition, not upstream. Shares the Windows platform
 * rules with XP and 98. Visual values live in `src/styles/themes/tokens.css`,
 * `src/styles/themes/win7.css` and `public/css/win7-custom.css`.
 */
export const win7: OsTheme = {
  id: "win7",
  name: "7",
  metadata: {
    isWindows: true,
    isMac: false,
    hasDock: false,
    hasTaskbar: true,
    hasMenuBar: false,
    titleBarControlsPosition: "right",
    menuBarHeight: 0,
    taskbarHeight: 40,
    baseDockHeight: 0,
    supportsDarkMode: false,
  },
  wallpaperDefaults: {
    photo: "/wallpapers/photos/win7/bliss.jpg",
  },
};
