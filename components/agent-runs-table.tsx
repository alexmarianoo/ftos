import { EmptyState, Badge, Table, Td, Th, THead, type BadgeTone } from "@/components/ui";
import { formatDateTime, formatNumber } from "@/lib/format";
import type { AgentRun } from "@/lib/types";

const STATUS_TONES: Record<string, BadgeTone> = {
  running: "warning",
  completed: "success",
  failed: "error",
};

const STATUS_LABELS: Record<string, string> = {
  running: "Running",
  completed: "Completed",
  failed: "Failed",
};

export function AgentRunsTable({ runs }: { runs: AgentRun[] }) {
  if (runs.length === 0) {
    return (
      <EmptyState
        title="No agent runs recorded yet"
        description="The agent_runs table is still empty. This screen monitors land searches and Census/USTA/OSM syncs."
        hint="Agents should call POST /api/ingest/runs at the start and end of each run with Authorization: Bearer INGEST_API_KEY. The listings endpoint can also record a run with the batch."
      />
    );
  }

  return (
    <Table>
      <THead>
        <tr className="border-b border-border">
          <Th>Agent</Th>
          <Th>Type</Th>
          <Th>Region</Th>
          <Th>Status</Th>
          <Th numeric>Found</Th>
          <Th numeric>Upserts</Th>
          <Th>Started</Th>
          <Th>Finished</Th>
          <Th>Summary</Th>
        </tr>
      </THead>
      <tbody>
        {runs.map((run) => (
          <tr key={run.id} className="border-t border-border hover:bg-accent">
            <Td className="font-medium text-foreground">{run.agent_name}</Td>
            <Td>{run.run_type}</Td>
            <Td>{run.region ?? "—"}</Td>
            <Td>
              <Badge tone={STATUS_TONES[run.status] ?? "neutral"}>
                {STATUS_LABELS[run.status] ?? run.status}
              </Badge>
            </Td>
            <Td numeric>{formatNumber(run.items_found)}</Td>
            <Td numeric>{formatNumber(run.items_upserted)}</Td>
            <Td className="text-xs text-muted-foreground">{formatDateTime(run.started_at)}</Td>
            <Td className="text-xs text-muted-foreground">{formatDateTime(run.finished_at)}</Td>
            <Td className="text-xs text-muted-foreground">{run.summary ?? "—"}</Td>
          </tr>
        ))}
      </tbody>
    </Table>
  );
}
