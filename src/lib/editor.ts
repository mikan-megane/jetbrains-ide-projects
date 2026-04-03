import { Application, getApplications } from "@raycast/api";
import path from "path";
import { isMac } from "./utils";

const bundleIdMap: Record<string, { macos: string; windows: string }> = {
  "IntelliJ IDEA": {
    macos: "com.jetbrains.intellij",
    windows: "idea64.exe",
  },
  "IntelliJ IDEA Ultimate": {
    macos: "com.jetbrains.intellij",
    windows: "idea64.exe",
  },
  "IntelliJ IDEA Community": {
    macos: "com.jetbrains.intellij.ce",
    windows: "idea64.exe",
  },
  PyCharm: {
    macos: "com.jetbrains.pycharm",
    windows: "pycharm64.exe",
  },
  "PyCharm Professional": {
    macos: "com.jetbrains.pycharm",
    windows: "pycharm64.exe",
  },
  "PyCharm Community": {
    macos: "com.jetbrains.pycharm.ce",
    windows: "pycharm64.exe",
  },
  WebStorm: {
    macos: "com.jetbrains.webstorm",
    windows: "webstorm64.exe",
  },
  PhpStorm: {
    macos: "com.jetbrains PhpStorm",
    windows: "phpstorm64.exe",
  },
  GoLand: {
    macos: "com.jetbrains.goland",
    windows: "goland64.exe",
  },
  RubyMine: {
    macos: "com.jetbrains.rubymine",
    windows: "rubymine64.exe",
  },
  DataGrip: {
    macos: "com.jetbrains.datagrip",
    windows: "datagrip64.exe",
  },
  Rider: {
    macos: "com.jetbrains.rider",
    windows: "rider64.exe",
  },
  "Android Studio": {
    macos: "com.google.android.studio",
    windows: "studio64.exe",
  },
  CLion: {
    macos: "com.jetbrains.clion",
    windows: "clion64.exe",
  },
  RustRover: {
    macos: "com.jetbrains.rustrover",
    windows: "rustrover64.exe",
  },
  AppCode: {
    macos: "com.jetbrains.appcode",
    windows: "appcode64.exe",
  },
};

export async function getEditorApplication(
  exePath: string,
): Promise<Application | undefined> {
  const apps = await getApplications();
  const exeName = path.basename(exePath);

  if (isMac) {
    for (const [, bundleIds] of Object.entries(bundleIdMap)) {
      const app = apps.find((a) => a.bundleId === bundleIds.macos);
      if (app) return app;
    }
  } else {
    const app = apps.find((a) => {
      const exeFromPath = path.basename(a.path);
      return exeFromPath === exeName;
    });
    if (app) return app;
  }
  return undefined;
}
