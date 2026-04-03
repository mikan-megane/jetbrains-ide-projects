import {
  Action,
  ActionPanel,
  closeMainWindow,
  Icon,
  List,
  open,
  showToast,
  Toast,
} from "@raycast/api";
import { usePromise } from "@raycast/utils";
import { useState } from "react";
import { getApplications } from "./lib/toolbox";
import { getRecentProjects } from "./lib/db";
import { JetBrainsProject } from "./lib/types";
import { exec } from "child_process";
import path from "path";

const PAGE_SIZE = 50;

export default function Command() {
  const { data: projects, isLoading } = usePromise(
    async () => {
      try {
        const apps = getApplications();
        return await getRecentProjects(apps);
      } catch (e) {
        console.log("Error loading projects:", e);
        throw e;
      }
    },
    [],
    {
      onError: () => {
        showToast({
          style: Toast.Style.Failure,
          title: "Failed to load recent projects",
          message: "Make sure JetBrains Toolbox is installed.",
        });
      },
    },
  );

  const [ideFilter, setIdeFilter] = useState<string | null>(null);
  const [page, setPage] = useState(0);

  const handleIdeFilterChange = (newFilter: string | null) => {
    setIdeFilter(newFilter);
    setPage(0);
  };

  const filtered = (projects ?? []).filter((project) => {
    if (!ideFilter) return true;
    return project.ide.displayName === ideFilter;
  });

  const paginated = filtered.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE);
  const hasMore = filtered.length > (page + 1) * PAGE_SIZE;

  const uniqueIdes = [
    ...new Set((projects ?? []).map((p) => p.ide.displayName)),
  ];

  return (
    <List
      isLoading={isLoading}
      searchBarPlaceholder="Search recent JetBrains projects..."
      searchBarAccessory={
        <IDEDropdown ides={uniqueIdes} onChange={handleIdeFilterChange} />
      }
    >
      {paginated.length === 0 && !isLoading ? (
        <List.EmptyView
          title="No recent projects found"
          description="Open some projects in your JetBrains IDE first"
          icon={Icon.Folder}
        />
      ) : (
        <>
          {paginated.map((project: JetBrainsProject, index: number) => (
            <ProjectItem key={`${page}-${index}`} project={project} />
          ))}
          {hasMore && (
            <List.Item
              title="Load more..."
              actions={
                <ActionPanel>
                  <Action
                    title="Load More"
                    onAction={() => setPage(page + 1)}
                  />
                </ActionPanel>
              }
            />
          )}
        </>
      )}
    </List>
  );
}

function IDEDropdown(props: {
  ides: string[];
  onChange: (filter: string | null) => void;
}) {
  return (
    <List.Dropdown
      tooltip="Filter by IDE"
      defaultValue="All IDEs"
      onChange={(value) => props.onChange(value === "All IDEs" ? null : value)}
    >
      <List.Dropdown.Item title="All IDEs" value="All IDEs" />
      <List.Dropdown.Section>
        {props.ides.sort().map((ide) => (
          <List.Dropdown.Item key={ide} title={ide} value={ide} />
        ))}
      </List.Dropdown.Section>
    </List.Dropdown>
  );
}

function ProjectItem(props: { project: JetBrainsProject }) {
  const { project } = props;
  const projectPath = project.path;
  const subtitle = path.dirname(projectPath);

  const handleOpen = () => {
    try {
      const exePath = project.ide.exePath;
      const command = `cmd /c start "" "${exePath}" "${projectPath}"`;
      exec(command);
      closeMainWindow();
    } catch (e) {
      console.log("Error opening project:", e);
    }
  };

  return (
    <List.Item
      title={project.name}
      subtitle={subtitle}
      icon={{ fileIcon: project.ide.exePath }}
      accessories={[
        {
          text: project.ide.displayName,
        },
      ]}
      actions={
        <ActionPanel>
          <ActionPanel.Section>
            <Action
              title={`Open in ${project.ide.displayName}`}
              onAction={handleOpen}
            />
            <Action.ShowInFinder path={projectPath} />
            <Action.OpenWith path={projectPath} />
          </ActionPanel.Section>
          <ActionPanel.Section>
            <Action.CopyToClipboard
              title="Copy Name"
              content={project.name}
              shortcut={{ modifiers: ["cmd"], key: "." }}
            />
            <Action.CopyToClipboard
              title="Copy Path"
              content={projectPath}
              shortcut={{ modifiers: ["cmd", "shift"], key: "." }}
            />
          </ActionPanel.Section>
        </ActionPanel>
      }
    />
  );
}
