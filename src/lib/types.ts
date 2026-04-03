export type ApplicationInfo = {
  installLocation: string;
  exePath: string;
  buildNumber: string;
  displayVersion: string;
  displayName: string;
  toolId: string;
  channelId: string;
};

export type JetBrainsProject = {
  name: string;
  path: string;
  ide: ApplicationInfo;
  lastOpened: Date;
};

export type ToolboxTool = {
  channelId: string;
  toolId: string;
  buildNumber: string;
  installLocation: string;
  launchCommand: string;
  displayVersion: string;
  displayName: string;
};

export type ToolboxState = {
  tools: ToolboxTool[];
};
