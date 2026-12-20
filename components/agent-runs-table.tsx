import { EmptyState, Badge, type BadgeTone } from "@/components/ui";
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
    <div className="overflow-x-auto rounded-[var(--radius-card)] border border-border bg-card">
      <table className="min-w-full text-left text-sm">
        <thead className="text-xs font-medium text-muted-foreground">
          <tr>
            <th className="px-3 py-3">Agent</th>
            <th className="px-3 py-3">Type</th>
            <th className="px-3 py-3">Region</th>
            <th className="px-3 py-3">Status</th>
            <th className="px-3 py-3">Found</th>
            <th className="px-3 py-3">Upserts</th>
            <th className="px-3 py-3">Started</th>
            <th className="px-3 py-3">Finished</th>
            <th className="px-3 py-3">Summary</th>
          </tr>
        </thead>
        <tbody>
          {runs.map((run) => (
            <tr key={run.id} className="border-t border-border align-top">
              <td className="px-3 py-3 font-medium">{run.agent_name}</td>
              <td className="px-3 py-3">{run.run_type}</td>
              <td className="px-3 py-3">{run.region ?? "—"}</td>
              <td className="px-3 py-3">
                <Badge tone={STATUS_TONES[run.status] ?? "neutral"}>
                  {STATUS_LABELS[run.status] ?? run.status}
                </Badge>
              </td>
              <td className="px-3 py-3">{formatNumber(run.items_found)}</td>
              <td className="px-3 py-3">{formatNumber(run.items_upserted)}</td>
              <td className="px-3 py-3 text-xs">{formatDateTime(run.started_at)}</td>
              <td className="px-3 py-3 text-xs">{formatDateTime(run.finished_at)}</td>
              <td className="px-3 py-3 text-xs text-muted-foreground">
                {run.summary ?? "—"}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
