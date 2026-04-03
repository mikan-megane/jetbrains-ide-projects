import fs from "fs";
import path from "path";
import { homedir } from "os";
import { ApplicationInfo, ToolboxState } from "./types";
import { isWin } from "./utils";

const BLACKLISTED_TOOL_IDS = ["Space"];

function getToolboxStatePath(): string {
  if (isWin) {
    return path.join(
      homedir(),
      "AppData",
      "Local",
      "JetBrains",
      "Toolbox",
      "state.json",
    );
  }
  return path.join(
    homedir(),
    "Library",
    "Application Support",
    "JetBrains",
    "Toolbox",
    "state.json",
  );
}

function convertDisplayNameToProduct(displayName: string): string {
  if (displayName.startsWith("IntelliJ IDEA")) {
    return "(IntelliJIdea|IntelliJ|IdeaIC)";
  } else if (displayName.startsWith("PyCharm")) {
    return "PyCharm";
  } else if (displayName.startsWith("Android Studio")) {
    return "AndroidStudio";
  }
  return displayName;
}

export function getApplications(): ApplicationInfo[] {
  const statePath = getToolboxStatePath();

  if (!fs.existsSync(statePath)) {
    throw new Error(
      `File not found: ${statePath}. Is JetBrains Toolbox V2 installed?`,
    );
  }

  const stateContent = fs.readFileSync(statePath, "utf-8");
  const state: ToolboxState = JSON.parse(stateContent);

  const applications: ApplicationInfo[] = [];

  for (const tool of state.tools) {
    if (BLACKLISTED_TOOL_IDS.includes(tool.toolId) || !tool.launchCommand) {
      continue;
    }

    const exePath = path.isAbsolute(tool.launchCommand)
      ? tool.launchCommand
      : path.join(tool.installLocation, tool.launchCommand);

    applications.push({
      installLocation: tool.installLocation,
      exePath,
      buildNumber: tool.buildNumber,
      displayVersion: tool.displayVersion,
      displayName: tool.displayName,
      toolId: tool.toolId,
      channelId: tool.channelId,
    });
  }

  return applications;
}

export { convertDisplayNameToProduct };
