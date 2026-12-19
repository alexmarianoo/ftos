import { EmptyState, Badge } from "@/components/ui";
import { formatDateTime, formatNumber } from "@/lib/format";
import type { AgentRun } from "@/lib/types";

const STATUS_COLORS: Record<string, string> = {
  running: "#c9842a",
  completed: "#1f8a4c",
  failed: "#b42318",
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
    <div className="overflow-x-auto rounded-2xl border border-[var(--line)] bg-white">
      <table className="min-w-full text-left text-sm">
        <thead className="bg-[var(--panel)] text-xs uppercase tracking-wide text-[var(--muted)]">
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
            <tr key={run.id} className="border-t border-[var(--line)] align-top">
              <td className="px-3 py-3 font-medium">{run.agent_name}</td>
              <td className="px-3 py-3">{run.run_type}</td>
              <td className="px-3 py-3">{run.region ?? "—"}</td>
              <td className="px-3 py-3">
                <Badge color={STATUS_COLORS[run.status] ?? "#334155"}>
                  {STATUS_LABELS[run.status] ?? run.status}
                </Badge>
              </td>
              <td className="px-3 py-3">{formatNumber(run.items_found)}</td>
              <td className="px-3 py-3">{formatNumber(run.items_upserted)}</td>
              <td className="px-3 py-3 text-xs">{formatDateTime(run.started_at)}</td>
              <td className="px-3 py-3 text-xs">{formatDateTime(run.finished_at)}</td>
              <td className="px-3 py-3 text-xs text-[var(--muted)]">
                {run.summary ?? "—"}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
