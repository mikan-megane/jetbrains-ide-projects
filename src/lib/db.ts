import fs from "fs";
import path from "path";
import { homedir } from "os";
import { ApplicationInfo, JetBrainsProject } from "./types";
import { convertDisplayNameToProduct } from "./toolbox";
import { isWin } from "./utils";

function getConfigDirectoryPath(
  displayName: string,
  displayVersion: string,
): string | null {
  const conversion = convertDisplayNameToProduct(displayName);

  const parts = displayVersion.split(".");
  if (parts.length < 2) {
    console.log(`No version found for ${displayName}: ${displayVersion}`);
    return null;
  }
  const version = parts[0] + "." + parts[1];

  const homeDir = homedir();
  const appDataDir = isWin
    ? path.join(homeDir, "AppData", "Roaming")
    : path.join(homeDir, "Library", "Application Support");

  const parentDirName =
    displayName === "Android Studio" ? "Google" : "JetBrains";
  const parentDir = path.join(appDataDir, parentDirName);

  if (!fs.existsSync(parentDir)) {
    console.log(`Parent dir not found: ${parentDir}`);
    return null;
  }

  const subdirs = fs.readdirSync(parentDir).filter((dir) => {
    return new RegExp(`^${conversion}${version}`).test(dir);
  });

  if (subdirs.length === 0) {
    return null;
  }

  subdirs.sort((a, b) => {
    const statA = fs.statSync(path.join(parentDir, a));
    const statB = fs.statSync(path.join(parentDir, b));
    return statB.mtime.getTime() - statA.mtime.getTime();
  });

  return path.join(parentDir, subdirs[0]);
}

function getRecentProjectsXMLPath(configDir: string): string | null {
  const recentProjectsPath = path.join(
    configDir,
    "options",
    "recentProjects.xml",
  );
  const recentSolutionsPath = path.join(
    configDir,
    "options",
    "recentSolutions.xml",
  );

  if (fs.existsSync(recentProjectsPath)) {
    return recentProjectsPath;
  }
  if (fs.existsSync(recentSolutionsPath)) {
    return recentSolutionsPath;
  }
  return null;
}

function parseRecentProjectsXML(
  xmlPath: string,
  application: ApplicationInfo,
): JetBrainsProject[] {
  const projects: JetBrainsProject[] = [];

  const xmlContent = fs.readFileSync(xmlPath, "utf-8");

  const entryRegex =
    /<entry\s+key="([^"]*)"[^>]*>[\s\S]*?<value[^>]*>[\s\S]*?<RecentProjectMetaInfo[^>]*>([\s\S]*?)<\/RecentProjectMetaInfo>/g;

  let match;
  while ((match = entryRegex.exec(xmlContent)) !== null) {
    const key = match[1];
    const metaInfo = match[2];

    const userHome = isWin ? process.env.USERPROFILE || homedir() : homedir();
    const projectPath = key.replace(/\$USER_HOME\$/g, userHome);

    let projectName =
      projectPath.split("/").pop() || projectPath.split("\\").pop() || "";

    const displayNameMatch = metaInfo.match(/displayName="([^"]*)"/);
    if (displayNameMatch) {
      projectName = displayNameMatch[1];
    }

    const timestampMatch = metaInfo.match(
      /<option\s+name="projectOpenTimestamp"\s+value="([^"]*)"/,
    );
    if (timestampMatch) {
      const timestamp = parseInt(timestampMatch[1], 10);
      const lastOpened = new Date(timestamp);

      projects.push({
        name: projectName,
        path: projectPath,
        ide: application,
        lastOpened,
      });
    }
  }

  return projects;
}

export async function getRecentProjects(
  applications: ApplicationInfo[],
): Promise<JetBrainsProject[]> {
  const allProjects: JetBrainsProject[] = [];

  for (const application of applications) {
    if (!fs.existsSync(application.exePath)) {
      console.log(
        `Skipping ${application.displayName}: Exe not found at ${application.exePath}`,
      );
      continue;
    }

    const configDir = getConfigDirectoryPath(
      application.displayName,
      application.displayVersion,
    );

    if (!configDir) {
      console.log(
        `Skipping ${application.displayName}: Could not find config directory`,
      );
      continue;
    }

    const xmlPath = getRecentProjectsXMLPath(configDir);
    if (!xmlPath) {
      console.log(
        `Skipping ${application.displayName}: RecentProjects.xml not found`,
      );
      continue;
    }

    const projects = parseRecentProjectsXML(xmlPath, application);
    allProjects.push(...projects);
  }

  allProjects.sort((a, b) => b.lastOpened.getTime() - a.lastOpened.getTime());

  return allProjects;
}
